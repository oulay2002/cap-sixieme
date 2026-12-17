-- Cap Sixième v284 — rls_auto_enable() est une fonction de déclencheur d'événement (SECURITY DEFINER)
-- exposée par l'API (/rest/v1/rpc/rls_auto_enable). Personne n'a besoin de l'appeler : elle est lancée
-- par PostgreSQL à chaque CREATE TABLE. On retire le droit d'appel aux visiteurs et aux comptes connectés
-- (alerte Supabase 0028/0029). Sans effet si la fonction n'existe pas (base neuve, base d'essai).
DO $$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
  END IF;
END
$$;
