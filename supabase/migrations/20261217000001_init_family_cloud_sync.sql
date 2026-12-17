-- Cap Sixième — Sauvegarde cloud familiale optionnelle (Espace Parent)
-- Idempotent : compatible `supabase db push` et exécution directe dans le SQL Editor Supabase.

-- 1. Profils adultes (Parent / Enseignant) liés à auth.users
CREATE TABLE IF NOT EXISTS public.family_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 80),
  role text NOT NULL DEFAULT 'parent' CHECK (role IN ('parent', 'maitre')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Sauvegarde courante de la famille (1 ligne par compte adulte)
CREATE TABLE IF NOT EXISTS public.family_backups (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  app_version text NOT NULL DEFAULT '' CHECK (char_length(app_version) <= 24),
  device_label text NOT NULL DEFAULT '' CHECK (char_length(device_label) <= 80),
  children_summary jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(children_summary) = 'array' AND octet_length(children_summary::text) <= 8192),
  payload jsonb NOT NULL
    CHECK (
      jsonb_typeof(payload) = 'object'
      AND payload->>'app' = 'cap-sixieme'
      AND octet_length(payload::text) <= 3145728
    ),
  payload_bytes integer NOT NULL DEFAULT 0 CHECK (payload_bytes >= 0 AND payload_bytes <= 3145728),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Historique des 5 dernières révisions archivées par famille
CREATE TABLE IF NOT EXISTS public.family_backup_revisions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  revision integer NOT NULL,
  app_version text NOT NULL DEFAULT '',
  device_label text NOT NULL DEFAULT '',
  children_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  payload jsonb NOT NULL,
  payload_bytes integer NOT NULL DEFAULT 0,
  archived_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_family_backup_revisions_user_archived
  ON public.family_backup_revisions (user_id, archived_at DESC);

-- 4. Fonctions & Triggers
CREATE OR REPLACE FUNCTION public.cap6_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_family_profiles_updated_at ON public.family_profiles;
CREATE TRIGGER trg_family_profiles_updated_at
  BEFORE UPDATE ON public.family_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.cap6_set_updated_at();

CREATE OR REPLACE FUNCTION public.cap6_handle_family_backup_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.payload_bytes := octet_length(NEW.payload::text);

  IF TG_OP = 'INSERT' THEN
    NEW.revision := 1;
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  -- UPDATE : archiver l'ancienne version si le contenu a changé et garder 5 révisions max
  IF OLD.payload IS DISTINCT FROM NEW.payload THEN
    INSERT INTO public.family_backup_revisions (
      user_id,
      revision,
      app_version,
      device_label,
      children_summary,
      payload,
      payload_bytes,
      archived_at
    )
    VALUES (
      OLD.user_id,
      OLD.revision,
      OLD.app_version,
      OLD.device_label,
      OLD.children_summary,
      OLD.payload,
      OLD.payload_bytes,
      now()
    );

    DELETE FROM public.family_backup_revisions
    WHERE user_id = OLD.user_id
      AND id NOT IN (
        SELECT id
        FROM public.family_backup_revisions
        WHERE user_id = OLD.user_id
        ORDER BY archived_at DESC, id DESC
        LIMIT 5
      );
  END IF;

  NEW.revision := OLD.revision + 1;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_family_backups_write ON public.family_backups;
CREATE TRIGGER trg_family_backups_write
  BEFORE INSERT OR UPDATE ON public.family_backups
  FOR EACH ROW
  EXECUTE FUNCTION public.cap6_handle_family_backup_write();

CREATE OR REPLACE FUNCTION public.cap6_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_name text;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'parent');
  IF v_role NOT IN ('parent', 'maitre') THEN
    v_role := 'parent';
  END IF;
  v_name := left(COALESCE(NEW.raw_user_meta_data->>'display_name', ''), 80);

  INSERT INTO public.family_profiles (user_id, display_name, role)
  VALUES (NEW.id, v_name, v_role)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.cap6_handle_new_user();

-- 5. RPC : suppression complète des données cloud du parent connecté
CREATE OR REPLACE FUNCTION public.delete_my_cloud_backups()
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentification requise';
  END IF;

  DELETE FROM public.family_backup_revisions WHERE user_id = auth.uid();
  DELETE FROM public.family_backups WHERE user_id = auth.uid();
END;
$$;

-- 6. Row Level Security (RLS) & Privilèges minimaux
ALTER TABLE public.family_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.family_backups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_backups FORCE ROW LEVEL SECURITY;

ALTER TABLE public.family_backup_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_backup_revisions FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.family_profiles FROM anon, PUBLIC;
REVOKE ALL ON public.family_backups FROM anon, PUBLIC;
REVOKE ALL ON public.family_backup_revisions FROM anon, PUBLIC;
REVOKE ALL ON FUNCTION public.delete_my_cloud_backups() FROM anon, PUBLIC;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_backups TO authenticated;
GRANT SELECT, DELETE ON public.family_backup_revisions TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_my_cloud_backups() TO authenticated;

-- Politiques family_profiles
DROP POLICY IF EXISTS "family_profiles_select_own" ON public.family_profiles;
CREATE POLICY "family_profiles_select_own"
  ON public.family_profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "family_profiles_insert_own" ON public.family_profiles;
CREATE POLICY "family_profiles_insert_own"
  ON public.family_profiles FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "family_profiles_update_own" ON public.family_profiles;
CREATE POLICY "family_profiles_update_own"
  ON public.family_profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "family_profiles_delete_own" ON public.family_profiles;
CREATE POLICY "family_profiles_delete_own"
  ON public.family_profiles FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Politiques family_backups
DROP POLICY IF EXISTS "family_backups_select_own" ON public.family_backups;
CREATE POLICY "family_backups_select_own"
  ON public.family_backups FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "family_backups_insert_own" ON public.family_backups;
CREATE POLICY "family_backups_insert_own"
  ON public.family_backups FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "family_backups_update_own" ON public.family_backups;
CREATE POLICY "family_backups_update_own"
  ON public.family_backups FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "family_backups_delete_own" ON public.family_backups;
CREATE POLICY "family_backups_delete_own"
  ON public.family_backups FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Politiques family_backup_revisions
DROP POLICY IF EXISTS "family_backup_revisions_select_own" ON public.family_backup_revisions;
CREATE POLICY "family_backup_revisions_select_own"
  ON public.family_backup_revisions FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "family_backup_revisions_delete_own" ON public.family_backup_revisions;
CREATE POLICY "family_backup_revisions_delete_own"
  ON public.family_backup_revisions FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
