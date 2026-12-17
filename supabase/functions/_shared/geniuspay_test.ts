import { assertEquals } from 'jsr:@std/assert@1';
import { configGeniusPay, environnementDeCle, signer, verifierSignature } from './geniuspay.ts';

Deno.test('environnement : live seulement avec pk_live_', () => {
  assertEquals(environnementDeCle('pk_live_abc'), 'live');
  assertEquals(environnementDeCle('pk_sandbox_abc'), 'sandbox');
  assertEquals(environnementDeCle('n_importe_quoi'), 'sandbox');
});

Deno.test('configuration : null sans les deux secrets, URL https seulement', () => {
  assertEquals(configGeniusPay(() => undefined), null);
  assertEquals(configGeniusPay((n) => (n === 'GENIUSPAY_API_KEY' ? 'pk' : undefined)), null);
  const env: Record<string, string> = { GENIUSPAY_API_KEY: 'pk', GENIUSPAY_API_SECRET: 'sk', GENIUSPAY_BASE_URL: 'http://evil' };
  assertEquals(configGeniusPay((n) => env[n]), null);
});

Deno.test('signature : hex, base64, préfixes sha256= et v1=, fenêtre de 300 s', async () => {
  const secret = 'whsec_abc';
  const corps = '{"a":1}';
  const hex = await signer(secret, '1000', corps);
  const b64 = btoa(String.fromCharCode(...hex.match(/../g)!.map((x) => parseInt(x, 16))));
  const v = (sig: string, ts = '1000', maintenant = 1000) => verifierSignature(secret, { signature: sig, horodatage: ts }, corps, maintenant);
  assertEquals(await v(hex), 'ok');
  assertEquals(await v(`sha256=${hex}`), 'ok');
  assertEquals(await v(`v1=${b64}`), 'ok');
  assertEquals(await v(hex, '1000', 1301), 'horodatage');
  assertEquals(await v(hex.replace(/^./, hex[0] === 'a' ? 'b' : 'a')), 'invalide');
  assertEquals(await verifierSignature(secret, { signature: null, horodatage: '1000' }, corps, 1000), 'absente');
});
