-- Cap Sixième — Durcissement sécurité PostgreSQL / Supabase
-- Corrige search_path sur cap6_set_updated_at(), révoque EXECUTE sur les fonctions trigger,
-- et force la RLS sur cap6_content.

ALTER FUNCTION public.cap6_set_updated_at() SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.cap6_set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cap6_handle_family_backup_write() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cap6_handle_new_user() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.cap6_content FORCE ROW LEVEL SECURITY;
