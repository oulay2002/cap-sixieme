// geniuspay-paiement : ouvre un paiement GeniusPay (page hébergée : Wave, Orange Money, MTN, Moov…)
// pour l'abonnement Cap Sixième d'un parent connecté (verify_jwt = false, jeton vérifié ici).
//
// POST { formule } → { checkout_url, reference, paiement_id, reutilise }
// 409 si le paiement est éteint (cap6_reglages.paiement_actif), si les secrets GENIUSPAY_API_KEY /
// GENIUSPAY_API_SECRET manquent, ou si les clés sont de test (pk_sandbox_…) et que le parent n'est
// pas dans cap6_admins. Le mode des clés est noté dans cap6_reglages.environnement
// (cap6_mon_abonnement n'affiche le bouton aux familles qu'en live).
// 1. cap6_creer_paiement : tarif lu en base ; paiement ouvert depuis moins de 24 h réutilisé.
// 2. POST /payments chez GeniusPay. Aucune donnée d'enfant : seulement l'e-mail du compte parent.
//    Retour vers https://www.capsixieme.app/?paiement=retour|echec&demande=<id>.
// 3. cap6_attacher_reference : référence, environnement et page de paiement.
import { contexte, type OptionsContexte } from '../_shared/auth.ts';
import { repondre } from '../_shared/cors.ts';
import { ErreurHttp, traiter } from '../_shared/erreurs.ts';
import {
  clientGeniusPay,
  type ConfigGeniusPay,
  configGeniusPay,
  environnementDeCle,
  MESSAGE_INDISPONIBLE,
} from '../_shared/geniuspay.ts';

export const ORIGINE_SITE = 'https://www.capsixieme.app';
const FORMAT_FORMULE = /^[a-z0-9_]{2,30}$/;
// Messages de la base destinés au parent (migration 20261218000001_cap6_abonnement_geniuspay.sql).
// 42501 (clés de test, parent non admin) et 55000 (paiement éteint) : « pas encore ouvert ».
const CODES_MESSAGE = new Map([['22023', 400], ['P0002', 404]]);
const CODES_INDISPONIBLE = new Set(['42501', '55000']);

export interface Dependances {
  optionsContexte?: OptionsContexte;
  // undefined : lue dans l'environnement ; null : secrets absents.
  config?: ConfigGeniusPay | null;
  fetch?: typeof fetch;
}

export const urlRetour = (paiement: string, issue: 'retour' | 'echec') =>
  `${ORIGINE_SITE}/?paiement=${issue}&demande=${encodeURIComponent(paiement)}`;

const indisponible = () => new ErreurHttp(409, MESSAGE_INDISPONIBLE, { code: 'paiement_indisponible' });

export function creerHandler(deps: Dependances = {}) {
  return traiter(async (req) => {
    if (req.method !== 'POST') throw new ErreurHttp(405, 'Méthode non autorisée.');
    const ctx = await contexte(req, deps.optionsContexte);

    let corps: { formule?: unknown };
    try {
      corps = await req.json();
    } catch {
      throw new ErreurHttp(400, 'Requête invalide.');
    }
    const formule = typeof corps?.formule === 'string' ? corps.formule.trim() : '';
    if (!FORMAT_FORMULE.test(formule)) throw new ErreurHttp(400, 'Formule invalide.');

    const config = deps.config !== undefined ? deps.config : configGeniusPay();
    if (!config) {
      console.error('geniuspay-paiement : secrets GENIUSPAY_API_KEY / GENIUSPAY_API_SECRET absents');
      throw indisponible();
    }
    // Mode des clés (jamais « live » par défaut), noté pour cap6_mon_abonnement.
    const environnement = environnementDeCle(config.cleApi);
    const { error: erreurMode } = await ctx.clientServeur.rpc('cap6_noter_environnement', { p_environnement: environnement });
    if (erreurMode) console.error('geniuspay-paiement : mode des clés non noté', erreurMode.message);

    const { data: demande, error } = await ctx.clientServeur.rpc('cap6_creer_paiement', {
      p_user: ctx.user.id,
      p_formule: formule,
      p_environnement: environnement,
    });
    if (error) {
      if (CODES_INDISPONIBLE.has(error.code ?? '')) throw indisponible();
      const statut = CODES_MESSAGE.get(error.code ?? '');
      if (statut) throw new ErreurHttp(statut, error.message);
      throw error;
    }
    if (demande.reutilise && demande.checkout_url && demande.reference) {
      return repondre({
        checkout_url: demande.checkout_url,
        reference: demande.reference,
        paiement_id: demande.paiement_id,
        reutilise: true,
      });
    }

    const paiement = await clientGeniusPay(config, deps.fetch).creerPaiement({
      montant: demande.montant,
      description: `Cap Sixième : abonnement ${demande.libelle} (${demande.duree_jours} jours)`,
      client: { nom: 'Parent Cap Sixième', email: ctx.user.email },
      urlSucces: urlRetour(demande.paiement_id, 'retour'),
      urlEchec: urlRetour(demande.paiement_id, 'echec'),
      metadata: { paiement_id: demande.paiement_id, formule, app: 'cap6' },
    });

    const { error: erreurAttache } = await ctx.clientServeur.rpc('cap6_attacher_reference', {
      p_paiement: demande.paiement_id,
      p_reference: paiement.reference,
      p_environnement: paiement.environnement,
      p_checkout_url: paiement.urlPaiement,
    });
    if (erreurAttache) throw erreurAttache;

    return repondre({
      checkout_url: paiement.urlPaiement,
      reference: paiement.reference,
      paiement_id: demande.paiement_id,
      reutilise: false,
    });
  });
}
