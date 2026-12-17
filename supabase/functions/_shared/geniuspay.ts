// Client GeniusPay et règles communes aux fonctions geniuspay-paiement, geniuspay-webhook et
// geniuspay-verifier de Cap Sixième. Repris du modèle MathFlow (même API, même signature de webhook).
//
// - API marchande : en-têtes X-API-Key (pk_sandbox_… ou pk_live_… : l'environnement suit la clé)
//   et X-API-Secret. POST /payments (sans payment_method : page de paiement hébergée) ;
//   GET /payments/{reference} pour relire l'état. fetch injectable pour les tests.
// - Webhook : seulement un déclencheur. Signature HMAC-SHA256 de `${timestamp}.${corps brut}` avec
//   le secret whsec_ (encodage non documenté : hexadécimal ou base64 acceptés, comparaison en temps
//   constant), horodatage à ±300 s. L'état n'est jamais lu dans le webhook : il est relu chez
//   GeniusPay (appliquerPaiement).
// - La base décide (cap6_confirmer_paiement, cap6_echouer_paiement), de façon idempotente.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.118.0';
import { ErreurHttp } from './erreurs.ts';
import { octetsEgaux } from './secrets.ts';

export const URL_API_PAR_DEFAUT = 'https://pay.genius.ci/api/v1/merchant';
export const MONTANT_MINIMUM = 200;
export const FENETRE_SIGNATURE_S = 300;
// GeniusPay répond souvent en 10 à 25 s (mesuré le 2026-11-01) : 15 s coupait les paiements.
const DELAI_API_MS = 45_000;

export const MESSAGE_INDISPONIBLE = "Le paiement n'est pas encore ouvert.";
export const MESSAGE_SERVICE = 'Le service de paiement ne répond pas. Réessaie dans un instant.';

export type Environnement = 'sandbox' | 'live';
export type StatutGeniusPay =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'expired'
  | 'cancelled'
  | 'refunded'
  | 'inconnu';
const STATUTS: readonly StatutGeniusPay[] = [
  'pending',
  'processing',
  'completed',
  'failed',
  'expired',
  'cancelled',
  'refunded',
];
export const STATUTS_ECHEC = new Set<StatutGeniusPay>(['failed', 'expired', 'cancelled']);

export interface ConfigGeniusPay {
  cleApi: string;
  secretApi: string;
  urlApi: string;
}

// Secrets des Edge Functions ; null s'il en manque un (paiement automatique indisponible).
export function configGeniusPay(lire: (nom: string) => string | undefined = (n) => Deno.env.get(n)): ConfigGeniusPay | null {
  const cleApi = lire('GENIUSPAY_API_KEY')?.trim();
  const secretApi = lire('GENIUSPAY_API_SECRET')?.trim();
  if (!cleApi || !secretApi) return null;
  const url = lire('GENIUSPAY_BASE_URL')?.trim() || URL_API_PAR_DEFAUT;
  if (!/^https:\/\//.test(url)) return null;
  return { cleApi, secretApi, urlApi: url.replace(/\/+$/, '') };
}

// pk_live_… → live ; tout le reste (pk_sandbox_…, inconnu) → sandbox : jamais « live » par défaut.
export function environnementDeCle(cle: string): Environnement {
  return /^pk_live_/.test(cle) ? 'live' : 'sandbox';
}

// Environnement annoncé par GeniusPay (« live », « production », « sandbox », « test »), sinon celui de la clé.
export function normaliserEnvironnement(valeur: unknown, cle: string): Environnement {
  const v = typeof valeur === 'string' ? valeur.trim().toLowerCase() : '';
  if (v === 'live' || v === 'production' || v === 'prod') return 'live';
  if (v === 'sandbox' || v === 'test') return 'sandbox';
  return environnementDeCle(cle);
}

export interface PaiementGeniusPay {
  reference: string;
  statut: StatutGeniusPay;
  montant: number | null;
  frais: number | null;
  net: number | null;
  // Devise annoncée par GeniusPay (null si absente) : seul XOF est accepté à la confirmation.
  devise: string | null;
  environnement: Environnement;
  urlPaiement: string | null;
  metadata: Record<string, unknown>;
}

export interface ClientPayeur {
  nom: string;
  email?: string | null;
  telephone?: string | null;
}

export interface DemandePaiement {
  montant: number;
  description: string;
  client: ClientPayeur;
  urlSucces: string;
  urlEchec: string;
  metadata: Record<string, string | number>;
}

// Montant XOF : nombre ou texte (« 600 », « 600.00 ») ; null si illisible.
function montant(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.round(n) : null;
}

export const FORMAT_REFERENCE = /^[A-Za-z0-9_-]{4,64}$/;

function lirePaiementJson(json: unknown, cle: string): PaiementGeniusPay | null {
  // deno-lint-ignore no-explicit-any
  const racine = (json ?? {}) as any;
  const d = racine.data && typeof racine.data === 'object' ? racine.data : racine;
  const reference = typeof d.reference === 'string' ? d.reference : null;
  if (!reference || !FORMAT_REFERENCE.test(reference)) return null;
  const s = typeof d.status === 'string' ? d.status.trim().toLowerCase() : '';
  const statut = (STATUTS as readonly string[]).includes(s) ? s as StatutGeniusPay : 'inconnu';
  const url = [d.checkout_url, d.payment_url].find((u) => typeof u === 'string' && /^https:\/\//.test(u)) ?? null;
  return {
    reference,
    statut,
    montant: montant(d.amount),
    frais: montant(d.fees),
    net: montant(d.net_amount),
    devise: typeof d.currency === 'string' && d.currency.trim() ? d.currency.trim().toUpperCase() : null,
    environnement: normaliserEnvironnement(d.environment ?? racine.environment, cle),
    urlPaiement: url,
    metadata: d.metadata && typeof d.metadata === 'object' ? d.metadata : {},
  };
}

// Téléphone ivoirien au format accepté (chiffres, + facultatif), ou undefined.
function telephone(t: string | null | undefined): string | undefined {
  const n = String(t ?? '').replace(/[\s.()-]/g, '');
  return /^\+?[0-9]{8,15}$/.test(n) ? n : undefined;
}

export function clientGeniusPay(config: ConfigGeniusPay, f: typeof fetch = fetch) {
  const entetes = {
    'X-API-Key': config.cleApi,
    'X-API-Secret': config.secretApi,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  async function appeler(chemin: string, init: RequestInit): Promise<{ statut: number; json: unknown }> {
    let reponse: Response;
    try {
      reponse = await f(`${config.urlApi}${chemin}`, { ...init, headers: entetes, signal: AbortSignal.timeout(DELAI_API_MS) });
    } catch (e) {
      console.error('GeniusPay injoignable :', e instanceof Error ? e.message : e);
      throw new ErreurHttp(502, MESSAGE_SERVICE);
    }
    const texte = await reponse.text();
    let json: unknown = null;
    try {
      json = texte ? JSON.parse(texte) : null;
    } catch {
      json = null;
    }
    return { statut: reponse.status, json };
  }

  return {
    // Crée le paiement (page hébergée) → paiement lu dans la réponse (référence, page, environnement).
    async creerPaiement(p: DemandePaiement): Promise<PaiementGeniusPay> {
      const corps = {
        amount: p.montant,
        currency: 'XOF',
        description: p.description.slice(0, 500),
        customer: {
          name: p.client.nom.slice(0, 100),
          ...(p.client.email ? { email: p.client.email } : {}),
          ...(telephone(p.client.telephone) ? { phone: telephone(p.client.telephone) } : {}),
          country: 'CI',
        },
        success_url: p.urlSucces,
        error_url: p.urlEchec,
        metadata: p.metadata,
      };
      const { statut, json } = await appeler('/payments', { method: 'POST', body: JSON.stringify(corps) });
      const paiement = statut >= 200 && statut < 300 ? lirePaiementJson(json, config.cleApi) : null;
      if (!paiement || !paiement.urlPaiement) {
        // deno-lint-ignore no-explicit-any
        const erreur = (json as any)?.error ?? (json as any)?.message;
        console.error('Création du paiement GeniusPay refusée :', statut, typeof erreur === 'string' ? erreur : JSON.stringify(erreur ?? null));
        throw new ErreurHttp(502, MESSAGE_SERVICE);
      }
      return paiement;
    },

    // État actuel d'un paiement ; null s'il est inconnu de GeniusPay (404).
    async lirePaiement(reference: string): Promise<PaiementGeniusPay | null> {
      if (!FORMAT_REFERENCE.test(reference)) return null;
      const { statut, json } = await appeler(`/payments/${encodeURIComponent(reference)}`, { method: 'GET' });
      if (statut === 404) return null;
      const paiement = statut >= 200 && statut < 300 ? lirePaiementJson(json, config.cleApi) : null;
      if (!paiement || paiement.reference !== reference) {
        console.error('Lecture du paiement GeniusPay impossible :', statut);
        throw new ErreurHttp(502, MESSAGE_SERVICE);
      }
      return paiement;
    },
  };
}

export type ClientGeniusPay = ReturnType<typeof clientGeniusPay>;

// ---------- Signature du webhook ----------

function hexEnOctets(s: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/i.test(s) || s.length % 2) return null;
  const o = new Uint8Array(s.length / 2);
  for (let i = 0; i < o.length; i++) o[i] = parseInt(s.slice(2 * i, 2 * i + 2), 16);
  return o;
}

function base64EnOctets(s: string): Uint8Array<ArrayBuffer> | null {
  try {
    const normal = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(normal + '='.repeat((4 - (normal.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

// Signatures candidates de l'en-tête : « <hex> », « <base64> », « sha256=<…> », « v1=<…> »,
// « v1,<…> », éventuellement plusieurs séparées par des espaces.
function signaturesRecues(entete: string): Uint8Array[] {
  const resultat: Uint8Array[] = [];
  for (const brut of entete.trim().split(/\s+/)) {
    const valeur = brut.replace(/^(sha256|v1)[=,]/i, '');
    const octets = (/^[0-9a-f]{64}$/i.test(valeur) ? hexEnOctets(valeur) : null) ?? base64EnOctets(valeur);
    if (octets && octets.length === 32) resultat.push(octets);
  }
  return resultat;
}

// Clés HMAC essayées : le secret tel quel, puis (format « whsec_<base64> ») sa partie décodée.
function clesCandidates(secret: string): Uint8Array<ArrayBuffer>[] {
  const enc = new TextEncoder();
  const cles: Uint8Array<ArrayBuffer>[] = [enc.encode(secret)];
  const m = /^whsec_(.+)$/.exec(secret);
  if (m) {
    const decode = base64EnOctets(m[1]);
    if (decode && decode.length >= 16) cles.push(decode);
  }
  return cles;
}

async function hmac(cle: Uint8Array<ArrayBuffer>, message: string): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', cle, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(message)));
}

export type VerdictSignature = 'ok' | 'absente' | 'horodatage' | 'invalide';

// Vérifie la signature d'un webhook sur le corps brut. maintenantS : secondes Unix.
export async function verifierSignature(
  secret: string,
  entetes: { signature: string | null; horodatage: string | null },
  corps: string,
  maintenantS: number,
): Promise<VerdictSignature> {
  if (!entetes.signature || !entetes.horodatage) return 'absente';
  if (!/^\d{1,16}$/.test(entetes.horodatage.trim())) return 'horodatage';
  let ts = Number(entetes.horodatage.trim());
  if (ts > 1e12) ts = Math.floor(ts / 1000); // millisecondes
  if (Math.abs(maintenantS - ts) > FENETRE_SIGNATURE_S) return 'horodatage';
  const recues = signaturesRecues(entetes.signature);
  if (recues.length === 0) return 'invalide';
  const message = `${entetes.horodatage.trim()}.${corps}`;
  let valide = false;
  for (const cle of clesCandidates(secret)) {
    const attendue = await hmac(cle, message);
    for (const r of recues) valide = octetsEgaux(attendue, r) || valide;
  }
  return valide ? 'ok' : 'invalide';
}

// Signature hexadécimale (outil des tests et du guide).
export async function signer(secret: string, horodatage: string, corps: string): Promise<string> {
  const o = await hmac(new TextEncoder().encode(secret), `${horodatage}.${corps}`);
  return Array.from(o, (b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Application de l'état relu ----------

// etat : confirme (Premium ouvert), en_cours (pas encore payé), echec (n'a pas abouti), verification
// (payé mais à vérifier : montant ou environnement inattendu, remboursement), introuvable.
export type EtatPaiement = 'confirme' | 'en_cours' | 'echec' | 'verification' | 'introuvable';

export interface Bilan {
  etat: EtatPaiement;
  resultat?: string;
  fin_premium?: string | null;
}

// Applique en base l'état relu chez GeniusPay (jamais celui du webhook).
export async function appliquerPaiement(client: SupabaseClient, p: PaiementGeniusPay): Promise<Bilan> {
  if (p.statut === 'completed') {
    // Devise autre que XOF : montant tenu pour inconnu → la base refuse (montant_incorrect) et
    // prévient les admins, sans ouvrir l'accès.
    const deviseOk = p.devise === null || p.devise === 'XOF';
    if (!deviseOk) console.error('Paiement GeniusPay dans une devise inattendue :', p.devise, p.reference);
    const { data, error } = await client.rpc('cap6_confirmer_paiement', {
      p_reference: p.reference,
      p_montant: deviseOk ? p.montant : null,
      p_frais: p.frais,
      p_net: p.net,
      p_environnement: p.environnement,
    });
    if (error) throw error;
    const resultat = String(data?.resultat ?? '');
    if (resultat === 'validee' || resultat === 'deja_validee') {
      return { etat: 'confirme', resultat, fin_premium: data?.fin_premium ?? null };
    }
    if (resultat === 'introuvable') return { etat: 'introuvable', resultat };
    console.error('Paiement GeniusPay à vérifier :', resultat, p.reference);
    return { etat: 'verification', resultat };
  }
  if (STATUTS_ECHEC.has(p.statut)) {
    const { data, error } = await client.rpc('cap6_echouer_paiement', {
      p_reference: p.reference,
      p_statut: p.statut,
    });
    if (error) throw error;
    const resultat = String(data?.resultat ?? '');
    if (resultat === 'deja_validee') return { etat: 'confirme', resultat };
    if (resultat === 'introuvable') return { etat: 'introuvable', resultat };
    return { etat: 'echec', resultat };
  }
  if (p.statut === 'refunded') {
    // Remboursement après validation : décision humaine (l'accès n'est pas retiré automatiquement).
    console.error('Paiement GeniusPay remboursé, à traiter par un admin :', p.reference);
    return { etat: 'verification', resultat: 'rembourse' };
  }
  return { etat: 'en_cours', resultat: p.statut };
}
