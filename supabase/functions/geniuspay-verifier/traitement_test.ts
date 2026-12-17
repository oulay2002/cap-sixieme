import { assertEquals } from 'jsr:@std/assert@1';
import { AUTRE, CONFIG_TEST, fauxGeniusPay, fauxSupabase, PARENT, requete } from '../_shared/faux_test_utils.ts';
import { creerHandler } from './traitement.ts';

const P1 = '55555555-5555-4555-8555-555555555555';
const P2 = '66666666-6666-4666-8666-666666666666';

function monter() {
  const sb = fauxSupabase();
  const gp = fauxGeniusPay();
  const h = creerHandler({ optionsContexte: { creerClientServeur: () => sb.client }, config: CONFIG_TEST, fetch: gp.fetch });
  return { sb, gp, h };
}

Deno.test('paiement d\'un autre compte : 404', async () => {
  const { h, sb, gp } = monter();
  sb.tables.cap6_paiements.push({ id: P1, user_id: AUTRE, formule: 'annee', statut: 'en_cours', reference: 'REF_1', cree_le: '2026-12-17' });
  assertEquals((await h(requete({ demande: P1 }))).status, 404);
  assertEquals(gp.requetes.length, 0);
});

Deno.test('déjà validé : confirmé sans rappeler GeniusPay', async () => {
  const { h, sb, gp } = monter();
  sb.tables.cap6_paiements.push({ id: P1, user_id: PARENT.id, formule: 'annee', statut: 'validee', reference: 'REF_1', cree_le: '2026-12-17' });
  sb.tables.cap6_abonnements.push({ paiement_id: P1, fin: '2027-12-17T00:00:00Z' });
  const j = await (await h(requete({ demande: P1 }))).json();
  assertEquals(j, { etat: 'confirme', formule: 'annee', fin_premium: '2027-12-17T00:00:00Z' });
  assertEquals(gp.requetes.length, 0);
});

Deno.test('retour du parent avant le webhook : relu chez GeniusPay et confirmé', async () => {
  const { h, sb, gp } = monter();
  sb.tables.cap6_paiements.push({ id: P1, user_id: PARENT.id, formule: 'trimestre', statut: 'en_cours', reference: 'REF_1', cree_le: '2026-12-17' });
  gp.paiements.set('REF_1', { reference: 'REF_1', status: 'completed', amount: 4000, currency: 'XOF', environment: 'sandbox' });
  sb.rpc.cap6_confirmer_paiement = () => ({ data: { resultat: 'validee', fin_premium: '2027-03-19T00:00:00Z' } });
  const j = await (await h(requete({ demande: P1 }))).json();
  assertEquals(j, { etat: 'confirme', formule: 'trimestre', fin_premium: '2027-03-19T00:00:00Z' });
});

Deno.test('montant différent : à vérifier, pas de Premium', async () => {
  const { h, sb, gp } = monter();
  sb.tables.cap6_paiements.push({ id: P1, user_id: PARENT.id, formule: 'trimestre', statut: 'en_cours', reference: 'REF_1', cree_le: '2026-12-17' });
  gp.paiements.set('REF_1', { reference: 'REF_1', status: 'completed', amount: 400, currency: 'XOF' });
  sb.rpc.cap6_confirmer_paiement = () => ({ data: { resultat: 'montant_incorrect' } });
  const j = await (await h(requete({ demande: P1 }))).json();
  assertEquals(j.etat, 'verification');
  assertEquals(j.fin_premium, null);
});

Deno.test('devise autre que XOF : montant tenu pour inconnu', async () => {
  const { h, sb, gp } = monter();
  sb.tables.cap6_paiements.push({ id: P1, user_id: PARENT.id, formule: 'trimestre', statut: 'en_cours', reference: 'REF_1', cree_le: '2026-12-17' });
  gp.paiements.set('REF_1', { reference: 'REF_1', status: 'completed', amount: 4000, currency: 'EUR' });
  sb.rpc.cap6_confirmer_paiement = () => ({ data: { resultat: 'montant_incorrect' } });
  await (await h(requete({ demande: P1 }))).json();
  assertEquals(sb.appels[0].args.p_montant, null);
});

Deno.test('sans identifiant : dernier paiement du parent, ou « aucun »', async () => {
  const { h, sb } = monter();
  assertEquals((await (await h(requete({}))).json()).etat, 'aucun');
  sb.tables.cap6_paiements.push(
    { id: P1, user_id: PARENT.id, formule: 'trimestre', statut: 'echouee', reference: 'REF_1', cree_le: '2026-12-16' },
    { id: P2, user_id: PARENT.id, formule: 'annee', statut: 'echouee', reference: null, cree_le: '2026-12-17' },
  );
  const j = await (await h(requete({}))).json();
  assertEquals(j, { etat: 'echec', formule: 'annee', fin_premium: null });
});

Deno.test('identifiant mal formé : 400', async () => {
  const { h } = monter();
  assertEquals((await h(requete({ demande: 'x' }))).status, 400);
  assertEquals((await h(requete({ reference: 'a b' }))).status, 400);
});
