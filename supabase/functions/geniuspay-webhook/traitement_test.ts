import { assertEquals } from 'jsr:@std/assert@1';
import { CONFIG_TEST, fauxGeniusPay, fauxSupabase } from '../_shared/faux_test_utils.ts';
import { signer } from '../_shared/geniuspay.ts';
import { creerHandler } from './traitement.ts';

const SECRET = 'whsec_secret_de_test';
const MAINTENANT = 1_800_000_000;

async function notifier(corps: string, opts: { horodatage?: number; secret?: string } = {}) {
  const ts = String(opts.horodatage ?? MAINTENANT);
  const sig = await signer(opts.secret ?? SECRET, ts, corps);
  return new Request('https://x/functions/v1/geniuspay-webhook', {
    method: 'POST',
    headers: { 'X-Webhook-Signature': sig, 'X-Webhook-Timestamp': ts, 'Content-Type': 'application/json' },
    body: corps,
  });
}

function monter(enPanne = false) {
  const sb = fauxSupabase();
  const gp = fauxGeniusPay({ enPanne });
  const h = creerHandler({ secret: SECRET, config: CONFIG_TEST, fetch: gp.fetch, creerClient: () => sb.client, maintenantS: () => MAINTENANT });
  return { sb, gp, h };
}

Deno.test('signature fausse ou absente : 401, rien en base', async () => {
  const { h, sb } = monter();
  const corps = JSON.stringify({ event: 'payment.success', data: { reference: 'REF_1' } });
  assertEquals((await h(await notifier(corps, { secret: 'autre' }))).status, 401);
  assertEquals((await h(new Request('https://x/', { method: 'POST', body: corps }))).status, 401);
  assertEquals(sb.appels.length, 0);
});

Deno.test('horodatage trop vieux : 401', async () => {
  const { h } = monter();
  const corps = JSON.stringify({ event: 'payment.success', data: { reference: 'REF_1' } });
  assertEquals((await h(await notifier(corps, { horodatage: MAINTENANT - 301 }))).status, 401);
});

Deno.test('payé : état relu chez GeniusPay (pas celui du webhook), puis confirmé en base', async () => {
  const { h, sb, gp } = monter();
  gp.paiements.set('REF_1', { reference: 'REF_1', status: 'completed', amount: 4000, currency: 'XOF', fees: 120, net_amount: 3880, environment: 'sandbox' });
  sb.rpc.cap6_confirmer_paiement = () => ({ data: { resultat: 'validee', fin_premium: '2027-03-19T00:00:00Z' } });
  // Le webhook annonce un faux montant : il est ignoré.
  const corps = JSON.stringify({ event: 'payment.success', data: { reference: 'REF_1', amount: 1, status: 'completed' } });
  const r = await h(await notifier(corps));
  assertEquals(r.status, 200);
  assertEquals((await r.json()).etat, 'confirme');
  assertEquals(gp.requetes[0].chemin, '/payments/REF_1');
  assertEquals(sb.appels[0], {
    nom: 'cap6_confirmer_paiement',
    args: { p_reference: 'REF_1', p_montant: 4000, p_frais: 120, p_net: 3880, p_environnement: 'sandbox' },
  });
});

Deno.test('webhook « payé » mais GeniusPay dit en attente : rien n\'est ouvert', async () => {
  const { h, sb, gp } = monter();
  gp.paiements.set('REF_1', { reference: 'REF_1', status: 'pending', amount: 4000 });
  const r = await h(await notifier(JSON.stringify({ event: 'payment.success', data: { reference: 'REF_1' } })));
  assertEquals((await r.json()).etat, 'en_cours');
  assertEquals(sb.appels.length, 0);
});

Deno.test('échec : cap6_echouer_paiement', async () => {
  const { h, sb, gp } = monter();
  gp.paiements.set('REF_2', { reference: 'REF_2', status: 'expired', amount: 4000 });
  sb.rpc.cap6_echouer_paiement = () => ({ data: { resultat: 'echouee' } });
  const r = await h(await notifier(JSON.stringify({ event: 'payment.expired', data: { reference: 'REF_2' } })));
  assertEquals((await r.json()).etat, 'echec');
  assertEquals(sb.appels[0], { nom: 'cap6_echouer_paiement', args: { p_reference: 'REF_2', p_statut: 'expired' } });
});

Deno.test('événement de test ou sans référence : 200 ignoré', async () => {
  const { h, sb, gp } = monter();
  const r = await h(await notifier(JSON.stringify({ event: 'webhook.test' })));
  assertEquals(r.status, 200);
  assertEquals((await r.json()).recu, true);
  assertEquals(gp.requetes.length + sb.appels.length, 0);
});

Deno.test('GeniusPay injoignable : 503 (GeniusPay renverra la notification)', async () => {
  const { h } = monter(true);
  const r = await h(await notifier(JSON.stringify({ event: 'payment.success', data: { reference: 'REF_1' } })));
  assertEquals(r.status, 503);
  await r.text();
});

Deno.test('secret du webhook absent : 503', async () => {
  const h = creerHandler({ secret: null, config: CONFIG_TEST });
  const r = await h(new Request('https://x/', { method: 'POST', body: '{}' }));
  assertEquals(r.status, 503);
  await r.text();
});
