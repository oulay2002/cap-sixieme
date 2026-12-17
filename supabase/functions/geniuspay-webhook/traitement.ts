// geniuspay-webhook (Cap Sixième) : notifications de GeniusPay (payment.success, payment.failed,
// payment.cancelled, payment.expired…). Sans connexion (verify_jwt = false) : la signature fait foi.
// Repris tel quel du modèle MathFlow ; seules les fonctions de la base changent (cap6_…).
//
// 1. Signature HMAC-SHA256 de `${X-Webhook-Timestamp}.${corps brut}` avec GENIUSPAY_WEBHOOK_SECRET
//    (hexadécimal ou base64), horodatage à ±300 s → sinon 401.
// 2. Le contenu n'est qu'un déclencheur : l'état est relu par GET /payments/{reference} puis
//    appliqué en base (confirmer / echouer, idempotents : les renvois sont sans effet).
// 3. Toujours 200 pour une signature valide, même référence inconnue ou événement ignoré ; 503 si
//    GeniusPay ne répond pas ou si la base échoue (GeniusPay peut renvoyer la notification).
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.118.0';
import { creerClientServeur } from '../_shared/auth.ts';
import { repondre } from '../_shared/cors.ts';
import { ErreurHttp, traiter } from '../_shared/erreurs.ts';
import {
  appliquerPaiement,
  clientGeniusPay,
  type ConfigGeniusPay,
  configGeniusPay,
  FORMAT_REFERENCE,
  verifierSignature,
} from '../_shared/geniuspay.ts';

const TAILLE_MAX = 64 * 1024;

export interface Dependances {
  secret?: string | null;
  config?: ConfigGeniusPay | null;
  fetch?: typeof fetch;
  creerClient?: () => SupabaseClient;
  maintenantS?: () => number;
}

export function creerHandler(deps: Dependances = {}) {
  return traiter(async (req) => {
    if (req.method !== 'POST') throw new ErreurHttp(405, 'Méthode non autorisée.');
    const secret = deps.secret !== undefined ? deps.secret : Deno.env.get('GENIUSPAY_WEBHOOK_SECRET');
    if (!secret) {
      console.error('geniuspay-webhook : GENIUSPAY_WEBHOOK_SECRET absent');
      throw new ErreurHttp(503, 'Webhook non configuré.');
    }

    const corps = await req.text();
    if (corps.length > TAILLE_MAX) throw new ErreurHttp(413, 'Notification trop volumineuse.');
    const maintenant = deps.maintenantS?.() ?? Math.floor(Date.now() / 1000);
    const verdict = await verifierSignature(secret, {
      signature: req.headers.get('X-Webhook-Signature'),
      horodatage: req.headers.get('X-Webhook-Timestamp'),
    }, corps, maintenant);
    if (verdict !== 'ok') {
      console.error('geniuspay-webhook : signature refusée', verdict);
      throw new ErreurHttp(401, 'Signature invalide.');
    }

    // deno-lint-ignore no-explicit-any
    let charge: any = null;
    try {
      charge = JSON.parse(corps);
    } catch {
      return repondre({ recu: true, ignore: 'illisible' });
    }
    const evenement = String(charge?.event ?? req.headers.get('X-Webhook-Event') ?? '');
    const reference = charge?.data?.reference;
    if (evenement.startsWith('webhook.') || typeof reference !== 'string' || !FORMAT_REFERENCE.test(reference)) {
      return repondre({ recu: true, ignore: evenement || 'sans_reference' });
    }

    const config = deps.config !== undefined ? deps.config : configGeniusPay();
    if (!config) {
      console.error('geniuspay-webhook : secrets GENIUSPAY_API_KEY / GENIUSPAY_API_SECRET absents');
      throw new ErreurHttp(503, 'Paiement automatique non configuré.');
    }

    let paiement;
    try {
      paiement = await clientGeniusPay(config, deps.fetch).lirePaiement(reference);
    } catch {
      throw new ErreurHttp(503, 'GeniusPay injoignable.');
    }
    if (!paiement) return repondre({ recu: true, ignore: 'inconnue_chez_geniuspay' });

    const client = (deps.creerClient ?? creerClientServeur)();
    let bilan;
    try {
      bilan = await appliquerPaiement(client, paiement);
    } catch (e) {
      console.error('geniuspay-webhook : base indisponible', e);
      throw new ErreurHttp(503, 'Traitement momentanément impossible.');
    }
    console.log('geniuspay-webhook', JSON.stringify({ evenement, statut: paiement.statut, etat: bilan.etat, resultat: bilan.resultat }));
    return repondre({ recu: true, etat: bilan.etat });
  });
}
