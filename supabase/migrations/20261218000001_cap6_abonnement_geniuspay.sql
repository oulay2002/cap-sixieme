-- Cap Sixième — Abonnement Premium payé par GeniusPay (Mobile Money, page de paiement hébergée).
-- Repris du modèle MathFlow (20261106000001_geniuspay.sql), simplifié : pas de paiement manuel.
--
-- Parcours : l'Edge Function geniuspay-paiement crée la demande (cap6_creer_paiement), ouvre le
-- paiement chez GeniusPay puis attache sa référence (cap6_attacher_reference). Le webhook
-- geniuspay-webhook et le retour du parent (geniuspay-verifier) relisent TOUJOURS l'état chez
-- GeniusPay, puis appellent cap6_confirmer_paiement (completed) ou cap6_echouer_paiement.
-- Le navigateur ne peut rien écrire : il lit seulement son état (cap6_mon_abonnement).
--
-- Interrupteurs (tous éteints par défaut) dans cap6_reglages :
--   paiement_actif : le bouton « Payer » apparaît ;
--   paywall_actif  : l'appli réserve les épreuves d'examen aux abonnés (après l'essai gratuit).
-- Clés de test (pk_sandbox_…) : paiement réservé aux comptes de cap6_admins ; un paiement de test
-- n'ouvre jamais Premium à une famille.
-- Idempotent : compatible `supabase db push` et exécution directe dans le SQL Editor.

-- 1. Formules (prix en FCFA, lus par tous)
CREATE TABLE IF NOT EXISTS public.cap6_formules (
  code text PRIMARY KEY CHECK (code ~ '^[a-z0-9_]{2,30}$'),
  libelle text NOT NULL CHECK (char_length(libelle) BETWEEN 1 AND 60),
  prix_fcfa integer NOT NULL CHECK (prix_fcfa >= 200),
  duree_jours integer NOT NULL CHECK (duree_jours BETWEEN 1 AND 400),
  ordre integer NOT NULL DEFAULT 0,
  actif boolean NOT NULL DEFAULT true
);
INSERT INTO public.cap6_formules (code, libelle, prix_fcfa, duree_jours, ordre) VALUES
  ('trimestre', 'Trimestre', 4000, 92, 1),
  ('annee', 'Année scolaire', 10000, 365, 2)
ON CONFLICT (code) DO NOTHING;

-- 2. Réglages (une seule ligne) et administrateurs (ajoutés à la main dans le SQL Editor)
CREATE TABLE IF NOT EXISTS public.cap6_reglages (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  paiement_actif boolean NOT NULL DEFAULT false,
  paywall_actif boolean NOT NULL DEFAULT false,
  essai_jours integer NOT NULL DEFAULT 7 CHECK (essai_jours BETWEEN 0 AND 60),
  environnement text CHECK (environnement IN ('sandbox', 'live')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.cap6_reglages (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.cap6_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Paiements et abonnements
CREATE TABLE IF NOT EXISTS public.cap6_paiements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  formule text NOT NULL REFERENCES public.cap6_formules(code),
  montant_fcfa integer NOT NULL CHECK (montant_fcfa >= 200),
  duree_jours integer NOT NULL CHECK (duree_jours >= 1),
  statut text NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_cours', 'validee', 'echouee')),
  environnement text NOT NULL CHECK (environnement IN ('sandbox', 'live')),
  reference text UNIQUE CHECK (reference ~ '^[A-Za-z0-9_-]{4,64}$'),
  geniuspay_statut text CHECK (char_length(geniuspay_statut) <= 30),
  checkout_url text CHECK (checkout_url ~ '^https://' AND char_length(checkout_url) <= 2048),
  frais_fcfa integer CHECK (frais_fcfa >= 0),
  net_fcfa integer,
  cree_le timestamptz NOT NULL DEFAULT now(),
  traitee_le timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS cap6_paiements_un_en_cours ON public.cap6_paiements (user_id) WHERE statut = 'en_cours';
CREATE INDEX IF NOT EXISTS cap6_paiements_user_idx ON public.cap6_paiements (user_id, cree_le DESC);

CREATE TABLE IF NOT EXISTS public.cap6_abonnements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  paiement_id uuid NOT NULL UNIQUE REFERENCES public.cap6_paiements(id),
  formule text NOT NULL,
  environnement text NOT NULL CHECK (environnement IN ('sandbox', 'live')),
  debut timestamptz NOT NULL,
  fin timestamptz NOT NULL CHECK (fin > debut),
  cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cap6_abonnements_user_fin_idx ON public.cap6_abonnements (user_id, fin DESC);

-- 4. RLS : chaque famille ne lit que ses lignes ; aucune écriture depuis le navigateur.
ALTER TABLE public.cap6_formules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cap6_reglages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cap6_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cap6_paiements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cap6_abonnements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.cap6_formules, public.cap6_reglages, public.cap6_admins,
  public.cap6_paiements, public.cap6_abonnements FROM anon, authenticated;
GRANT SELECT ON public.cap6_formules TO anon, authenticated;
GRANT SELECT ON public.cap6_paiements, public.cap6_abonnements TO authenticated;

DROP POLICY IF EXISTS cap6_formules_lecture ON public.cap6_formules;
CREATE POLICY cap6_formules_lecture ON public.cap6_formules FOR SELECT TO anon, authenticated USING (actif);
DROP POLICY IF EXISTS cap6_paiements_lecture ON public.cap6_paiements;
CREATE POLICY cap6_paiements_lecture ON public.cap6_paiements FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS cap6_abonnements_lecture ON public.cap6_abonnements;
CREATE POLICY cap6_abonnements_lecture ON public.cap6_abonnements FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
-- cap6_reglages et cap6_admins : aucune politique, donc illisibles depuis le navigateur.

-- 5. État lu par l'appli : interrupteurs, essai, formules, fin du Premium (live seulement, ou test
-- pour un admin), dernier paiement ouvert.
CREATE OR REPLACE FUNCTION public.cap6_mon_abonnement() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_r public.cap6_reglages;
  v_admin boolean := false;
  v_fin timestamptz;
  v_ouvert jsonb;
BEGIN
  SELECT * INTO v_r FROM public.cap6_reglages WHERE id = 1;
  IF v_uid IS NOT NULL THEN
    v_admin := EXISTS (SELECT 1 FROM public.cap6_admins a WHERE a.user_id = v_uid);
    SELECT max(a.fin) INTO v_fin FROM public.cap6_abonnements a
     WHERE a.user_id = v_uid AND (a.environnement = 'live' OR v_admin);
    SELECT jsonb_build_object('id', p.id, 'formule', p.formule, 'cree_le', p.cree_le) INTO v_ouvert
      FROM public.cap6_paiements p WHERE p.user_id = v_uid AND p.statut = 'en_cours' LIMIT 1;
  END IF;
  RETURN jsonb_build_object(
    'connecte', v_uid IS NOT NULL,
    'paywall_actif', coalesce(v_r.paywall_actif, false),
    'essai_jours', coalesce(v_r.essai_jours, 7),
    'paiement_disponible', coalesce(v_r.paiement_actif, false) AND v_uid IS NOT NULL
       AND (coalesce(v_r.environnement, '') = 'live' OR v_admin),
    'mode_test', coalesce(v_r.environnement, 'sandbox') <> 'live',
    'fin_premium', v_fin,
    'premium', v_fin IS NOT NULL AND v_fin > now(),
    'paiement_en_cours', v_ouvert,
    'formules', coalesce((SELECT jsonb_agg(jsonb_build_object('code', f.code, 'libelle', f.libelle,
       'prix_fcfa', f.prix_fcfa, 'duree_jours', f.duree_jours) ORDER BY f.ordre)
       FROM public.cap6_formules f WHERE f.actif), '[]'::jsonb));
END $$;
REVOKE ALL ON FUNCTION public.cap6_mon_abonnement() FROM public;
GRANT EXECUTE ON FUNCTION public.cap6_mon_abonnement() TO anon, authenticated;

-- 6. Création d'une demande (service seulement). Réutilise un paiement ouvert de moins de 24 h
-- pour la même formule ; sinon le remplace.
CREATE OR REPLACE FUNCTION public.cap6_creer_paiement(p_user uuid, p_formule text, p_environnement text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_f public.cap6_formules;
  v_r public.cap6_reglages;
  v_ouvert public.cap6_paiements;
  v_p public.cap6_paiements;
BEGIN
  IF p_user IS NULL THEN RAISE EXCEPTION 'Connexion requise.' USING errcode = '42501'; END IF;
  IF p_environnement IS NULL OR p_environnement NOT IN ('sandbox', 'live') THEN
    RAISE EXCEPTION 'Environnement GeniusPay inconnu.' USING errcode = '22023';
  END IF;
  SELECT * INTO v_r FROM public.cap6_reglages WHERE id = 1;
  IF NOT coalesce(v_r.paiement_actif, false) THEN
    RAISE EXCEPTION 'Le paiement n''est pas encore ouvert.' USING errcode = '55000';
  END IF;
  IF p_environnement <> 'live' AND NOT EXISTS (SELECT 1 FROM public.cap6_admins a WHERE a.user_id = p_user) THEN
    RAISE EXCEPTION 'Le paiement est en test : réservé aux administrateurs.' USING errcode = '42501';
  END IF;
  SELECT * INTO v_f FROM public.cap6_formules f WHERE f.code = p_formule AND f.actif;
  IF NOT FOUND THEN RAISE EXCEPTION 'Formule indisponible.' USING errcode = '22023'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text, 6));
  SELECT * INTO v_ouvert FROM public.cap6_paiements p WHERE p.user_id = p_user AND p.statut = 'en_cours' FOR UPDATE;
  IF FOUND THEN
    IF v_ouvert.formule = v_f.code AND v_ouvert.montant_fcfa = v_f.prix_fcfa
       AND v_ouvert.environnement = p_environnement AND v_ouvert.cree_le > now() - interval '24 hours'
       AND v_ouvert.reference IS NOT NULL AND v_ouvert.checkout_url IS NOT NULL THEN
      RETURN jsonb_build_object('paiement_id', v_ouvert.id, 'formule', v_f.code, 'libelle', v_f.libelle,
        'montant', v_ouvert.montant_fcfa, 'duree_jours', v_ouvert.duree_jours,
        'reference', v_ouvert.reference, 'checkout_url', v_ouvert.checkout_url, 'reutilise', true);
    END IF;
    UPDATE public.cap6_paiements SET statut = 'echouee', geniuspay_statut = 'remplace', traitee_le = now()
     WHERE id = v_ouvert.id;
  END IF;
  INSERT INTO public.cap6_paiements (user_id, formule, montant_fcfa, duree_jours, environnement)
  VALUES (p_user, v_f.code, v_f.prix_fcfa, v_f.duree_jours, p_environnement) RETURNING * INTO v_p;
  RETURN jsonb_build_object('paiement_id', v_p.id, 'formule', v_f.code, 'libelle', v_f.libelle,
    'montant', v_p.montant_fcfa, 'duree_jours', v_p.duree_jours, 'reference', null, 'checkout_url', null,
    'reutilise', false);
END $$;

-- 7. Référence et page de paiement renvoyées par GeniusPay (idempotent pour la même référence).
CREATE OR REPLACE FUNCTION public.cap6_attacher_reference(p_paiement uuid, p_reference text, p_environnement text, p_checkout_url text)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_p public.cap6_paiements;
BEGIN
  SELECT * INTO v_p FROM public.cap6_paiements WHERE id = p_paiement FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Paiement introuvable.' USING errcode = 'P0002'; END IF;
  IF v_p.reference IS NOT NULL THEN
    IF v_p.reference = p_reference THEN RETURN; END IF;
    RAISE EXCEPTION 'Ce paiement a déjà une référence.' USING errcode = '55000';
  END IF;
  IF v_p.statut <> 'en_cours' THEN RAISE EXCEPTION 'Ce paiement est déjà traité.' USING errcode = '55000'; END IF;
  IF v_p.environnement IS DISTINCT FROM p_environnement THEN
    RAISE EXCEPTION 'Environnement différent de celui du paiement.' USING errcode = '22023';
  END IF;
  UPDATE public.cap6_paiements SET reference = p_reference, checkout_url = p_checkout_url, geniuspay_statut = 'pending'
   WHERE id = v_p.id;
END $$;

-- 8. Confirmation (état « completed » relu chez GeniusPay). Idempotente. Montant et environnement
-- doivent correspondre ; un paiement de test n'ouvre Premium qu'à un admin. Le Premium s'ajoute à
-- la fin d'un abonnement encore en cours.
CREATE OR REPLACE FUNCTION public.cap6_confirmer_paiement(p_reference text, p_montant integer, p_frais integer, p_net integer, p_environnement text)
RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_p public.cap6_paiements;
  v_debut timestamptz;
  v_fin timestamptz;
BEGIN
  SELECT * INTO v_p FROM public.cap6_paiements WHERE reference = p_reference FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('resultat', 'introuvable'); END IF;
  IF v_p.statut = 'validee' THEN
    RETURN jsonb_build_object('resultat', 'deja_validee', 'paiement_id', v_p.id,
      'fin_premium', (SELECT a.fin FROM public.cap6_abonnements a WHERE a.paiement_id = v_p.id));
  END IF;
  IF p_environnement IS DISTINCT FROM v_p.environnement THEN
    RETURN jsonb_build_object('resultat', 'environnement_incorrect', 'paiement_id', v_p.id);
  END IF;
  IF v_p.environnement = 'sandbox' AND NOT EXISTS (SELECT 1 FROM public.cap6_admins a WHERE a.user_id = v_p.user_id) THEN
    RETURN jsonb_build_object('resultat', 'sandbox_refuse', 'paiement_id', v_p.id);
  END IF;
  IF p_montant IS DISTINCT FROM v_p.montant_fcfa THEN
    UPDATE public.cap6_paiements SET geniuspay_statut = 'montant_incorrect' WHERE id = v_p.id;
    RETURN jsonb_build_object('resultat', 'montant_incorrect', 'paiement_id', v_p.id);
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_p.user_id::text, 6));
  SELECT greatest(now(), coalesce(max(a.fin), now())) INTO v_debut FROM public.cap6_abonnements a
   WHERE a.user_id = v_p.user_id AND a.environnement = v_p.environnement;
  v_fin := v_debut + make_interval(days => v_p.duree_jours);
  UPDATE public.cap6_paiements SET statut = 'validee', geniuspay_statut = 'completed', traitee_le = now(),
    frais_fcfa = greatest(coalesce(p_frais, 0), 0), net_fcfa = coalesce(p_net, p_montant - coalesce(p_frais, 0))
   WHERE id = v_p.id;
  INSERT INTO public.cap6_abonnements (user_id, paiement_id, formule, environnement, debut, fin)
  VALUES (v_p.user_id, v_p.id, v_p.formule, v_p.environnement, v_debut, v_fin);
  RETURN jsonb_build_object('resultat', 'validee', 'paiement_id', v_p.id, 'fin_premium', v_fin);
END $$;

-- 9. Échec (failed, expired, cancelled relus chez GeniusPay). Idempotent ; un paiement validé
-- n'est jamais touché.
CREATE OR REPLACE FUNCTION public.cap6_echouer_paiement(p_reference text, p_statut text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_p public.cap6_paiements;
BEGIN
  IF p_statut IS NULL OR p_statut NOT IN ('failed', 'expired', 'cancelled') THEN
    RAISE EXCEPTION 'Statut d''échec inconnu.' USING errcode = '22023';
  END IF;
  SELECT * INTO v_p FROM public.cap6_paiements WHERE reference = p_reference FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('resultat', 'introuvable'); END IF;
  IF v_p.statut = 'validee' THEN RETURN jsonb_build_object('resultat', 'deja_validee', 'paiement_id', v_p.id); END IF;
  IF v_p.statut = 'echouee' THEN RETURN jsonb_build_object('resultat', 'deja_close', 'paiement_id', v_p.id); END IF;
  UPDATE public.cap6_paiements SET statut = 'echouee', geniuspay_statut = p_statut, traitee_le = now() WHERE id = v_p.id;
  RETURN jsonb_build_object('resultat', 'echouee', 'paiement_id', v_p.id);
END $$;

-- 10. Mode des clés noté par l'Edge Function (service seulement).
CREATE OR REPLACE FUNCTION public.cap6_noter_environnement(p_environnement text) RETURNS void
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.cap6_reglages SET environnement = p_environnement, updated_at = now()
   WHERE id = 1 AND p_environnement IN ('sandbox', 'live') AND environnement IS DISTINCT FROM p_environnement;
$$;

-- Fonctions d'écriture : réservées au service (Edge Functions).
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.cap6_creer_paiement(uuid, text, text)',
    'public.cap6_attacher_reference(uuid, text, text, text)',
    'public.cap6_confirmer_paiement(text, integer, integer, integer, text)',
    'public.cap6_echouer_paiement(text, text)',
    'public.cap6_noter_environnement(text)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM public, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END $$;
