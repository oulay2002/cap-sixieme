// geniuspay-verifier : au retour du parent sur l'appli (avant ou sans le webhook), relit l'état de
// SON paiement chez GeniusPay et l'applique (mêmes fonctions idempotentes que le webhook).
// Parent connecté (verify_jwt = false, jeton vérifié ici).
//
// POST { demande } (id renvoyé dans l'adresse de retour), { reference }, ou {} (dernier paiement)
// → { etat: 'confirme'|'en_cours'|'echec'|'verification'|'aucun', formule, fin_premium }
// 404 si le paiement n'existe pas ou appartient à un autre compte.
import { contexte, type OptionsContexte } from '../_shared/auth.ts';
import { repondre } from '../_shared/cors.ts';
import { ErreurHttp, traiter } from '../_shared/erreurs.ts';
import {
  appliquerPaiement,
  clientGeniusPay,
  type ConfigGeniusPay,
  configGeniusPay,
  FORMAT_REFERENCE,
  MESSAGE_INDISPONIBLE,
} from '../_shared/geniuspay.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTROUVABLE = 'Paiement introuvable.';

export interface Dependances {
  optionsContexte?: OptionsContexte;
  config?: ConfigGeniusPay | null;
  fetch?: typeof fetch;
}

export function creerHandler(deps: Dependances = {}) {
  return traiter(async (req) => {
    if (req.method !== 'POST') throw new ErreurHttp(405, 'Méthode non autorisée.');
    const ctx = await contexte(req, deps.optionsContexte);

    let corps: { demande?: unknown; reference?: unknown };
    try {
      corps = await req.json();
    } catch {
      throw new ErreurHttp(400, 'Requête invalide.');
    }
    const id = typeof corps?.demande === 'string' && UUID.test(corps.demande) ? corps.demande : null;
    const ref = typeof corps?.reference === 'string' && FORMAT_REFERENCE.test(corps.reference) ? corps.reference : null;
    if ((corps?.demande != null && !id) || (corps?.reference != null && !ref)) {
      throw new ErreurHttp(400, 'Paiement à vérifier invalide.');
    }

    let requete = ctx.clientServeur.from('cap6_paiements')
      .select('id, user_id, formule, statut, reference')
      .eq('user_id', ctx.user.id);
    if (id) requete = requete.eq('id', id);
    else if (ref) requete = requete.eq('reference', ref);
    else requete = requete.order('cree_le', { ascending: false }).limit(1);
    const { data: paiementBase, error } = await requete.maybeSingle();
    if (error) throw error;
    if (!paiementBase) {
      if (!id && !ref) return repondre({ etat: 'aucun', formule: null, fin_premium: null });
      throw new ErreurHttp(404, INTROUVABLE);
    }

    const finAbonnement = async () => {
      const { data } = await ctx.clientServeur.from('cap6_abonnements').select('fin').eq('paiement_id', paiementBase.id).maybeSingle();
      return data?.fin ?? null;
    };
    const sansGeniusPay = () =>
      repondre({ etat: paiementBase.statut === 'echouee' ? 'echec' : 'en_cours', formule: paiementBase.formule, fin_premium: null });

    if (paiementBase.statut === 'validee') {
      return repondre({ etat: 'confirme', formule: paiementBase.formule, fin_premium: await finAbonnement() });
    }
    // Paiement jamais ouvert chez GeniusPay (échec à la création) ou déjà clos.
    if (!paiementBase.reference || paiementBase.statut === 'echouee') return sansGeniusPay();

    const config = deps.config !== undefined ? deps.config : configGeniusPay();
    if (!config) throw new ErreurHttp(409, MESSAGE_INDISPONIBLE, { code: 'paiement_indisponible' });

    const lu = await clientGeniusPay(config, deps.fetch).lirePaiement(paiementBase.reference);
    if (!lu) return sansGeniusPay();
    const bilan = await appliquerPaiement(ctx.clientServeur, lu);
    const etat = bilan.etat === 'introuvable' ? 'en_cours' : bilan.etat;
    return repondre({
      etat,
      formule: paiementBase.formule,
      fin_premium: etat === 'confirme' ? (bilan.fin_premium ?? await finAbonnement()) : null,
    });
  });
}
