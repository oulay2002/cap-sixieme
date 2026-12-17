import { assert, assertEquals } from 'jsr:@std/assert@1';
import { CONFIG_TEST, fauxGeniusPay, fauxSupabase, PARENT, requete } from '../_shared/faux_test_utils.ts';
import { creerHandler } from './traitement.ts';

const PID = '44444444-4444-4444-8444-444444444444';

function monter(config = CONFIG_TEST as typeof CONFIG_TEST | null) {
  const sb = fauxSupabase();
  const gp = fauxGeniusPay();
  sb.rpc.cap6_creer_paiement = () => ({
    data: { paiement_id: PID, formule: 'trimestre', libelle: 'Trimestre', montant: 4000, duree_jours: 92, reference: null, checkout_url: null, reutilise: false },
  });
  const h = creerHandler({ optionsContexte: { creerClientServeur: () => sb.client }, config, fetch: gp.fetch });
  return { sb, gp, h };
}

Deno.test('sans connexion : 401', async () => {
  const { h, gp } = monter();
  assertEquals((await h(requete({ formule: 'trimestre' }, null))).status, 401);
  assertEquals((await h(requete({ formule: 'trimestre' }, 'faux'))).status, 401);
  assertEquals(gp.requetes.length, 0);
});

Deno.test('formule invalide : 400', async () => {
  const { h } = monter();
  assertEquals((await h(requete({ formule: '../x' }))).status, 400);
  assertEquals((await h(requete('pas du json'))).status, 400);
});

Deno.test('secrets absents : 409, rien chez GeniusPay', async () => {
  const { h, gp, sb } = monter(null);
  const r = await h(requete({ formule: 'trimestre' }));
  assertEquals(r.status, 409);
  assertEquals((await r.json()).code, 'paiement_indisponible');
  assertEquals(gp.requetes.length, 0);
  assertEquals(sb.appels.length, 0);
});

Deno.test('clés de test et parent non admin (refus de la base) : 409', async () => {
  const { h, gp, sb } = monter();
  sb.rpc.cap6_creer_paiement = () => ({ error: { code: '42501', message: 'réservé aux administrateurs' } });
  const r = await h(requete({ formule: 'trimestre' }));
  assertEquals(r.status, 409);
  assertEquals(gp.requetes.length, 0);
});

Deno.test('paiement éteint (refus de la base) : 409', async () => {
  const { h, sb } = monter();
  sb.rpc.cap6_creer_paiement = () => ({ error: { code: '55000', message: 'pas encore ouvert' } });
  assertEquals((await h(requete({ formule: 'trimestre' }))).status, 409);
});

Deno.test('ouvre le paiement : montant de la base, aucune donnée d\'enfant, retour vers capsixieme.app', async () => {
  const { h, gp, sb } = monter();
  const r = await h(requete({ formule: 'trimestre', prix: 1, prenom: 'Awa' }));
  assertEquals(r.status, 200);
  const j = await r.json();
  assertEquals(j, { checkout_url: 'https://pay.genius.ci/checkout/REF_1', reference: 'REF_1', paiement_id: PID, reutilise: false });
  assertEquals(sb.appels[0], { nom: 'cap6_noter_environnement', args: { p_environnement: 'sandbox' } });
  assertEquals(sb.appels[1].args, { p_user: PARENT.id, p_formule: 'trimestre', p_environnement: 'sandbox' });
  const envoi = gp.requetes[0];
  assertEquals(envoi.corps.amount, 4000);
  assertEquals(envoi.corps.currency, 'XOF');
  assertEquals(envoi.corps.customer, { name: 'Parent Cap Sixième', email: PARENT.email, country: 'CI' });
  assertEquals(envoi.corps.success_url, `https://www.capsixieme.app/?paiement=retour&demande=${PID}`);
  assertEquals(envoi.corps.error_url, `https://www.capsixieme.app/?paiement=echec&demande=${PID}`);
  assertEquals(envoi.corps.metadata, { paiement_id: PID, formule: 'trimestre', app: 'cap6' });
  assert(!JSON.stringify(envoi.corps).includes('Awa'));
  assertEquals(envoi.entetes['X-API-Key'], 'pk_sandbox_test');
  assertEquals(sb.appels[2], {
    nom: 'cap6_attacher_reference',
    args: { p_paiement: PID, p_reference: 'REF_1', p_environnement: 'sandbox', p_checkout_url: 'https://pay.genius.ci/checkout/REF_1' },
  });
});

Deno.test('paiement ouvert récemment : réutilisé sans rappeler GeniusPay', async () => {
  const { h, gp, sb } = monter();
  sb.rpc.cap6_creer_paiement = () => ({
    data: { paiement_id: PID, montant: 4000, duree_jours: 92, reference: 'REF_9', checkout_url: 'https://pay.genius.ci/checkout/REF_9', reutilise: true },
  });
  const j = await (await h(requete({ formule: 'trimestre' }))).json();
  assertEquals(j.reutilise, true);
  assertEquals(j.reference, 'REF_9');
  assertEquals(gp.requetes.length, 0);
});

Deno.test('GeniusPay injoignable : 502, aucune référence attachée', async () => {
  const sb = fauxSupabase();
  sb.rpc.cap6_creer_paiement = () => ({ data: { paiement_id: PID, libelle: 'Trimestre', montant: 4000, duree_jours: 92, reutilise: false } });
  const h = creerHandler({ optionsContexte: { creerClientServeur: () => sb.client }, config: CONFIG_TEST, fetch: fauxGeniusPay({ enPanne: true }).fetch });
  assertEquals((await h(requete({ formule: 'trimestre' }))).status, 502);
  assert(!sb.appels.some((a) => a.nom === 'cap6_attacher_reference'));
});

Deno.test('OPTIONS : CORS', async () => {
  const { h } = monter();
  const r = await h(new Request('https://x/', { method: 'OPTIONS' }));
  assertEquals(r.status, 200);
  await r.text();
});
