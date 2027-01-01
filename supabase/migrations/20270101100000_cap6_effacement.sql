-- Cap Sixième — effacement à la demande d'un parent : le numéro du comptage anonyme, et le compte en ligne.
-- L'effacement de la sauvegarde seule existe déjà : delete_my_cloud_backups().
-- Idempotent : compatible `supabase db push` et le SQL Editor.

-- Efface les lignes du comptage d'un numéro tiré au hasard. Il faut connaître ce numéro : il n'existe que sur le téléphone de la famille,
-- et la table n'est lisible par personne avec la clé publique. La fonction ne dit pas si le numéro existait.
create or replace function public.cap6_oublier(p_appareil text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_appareil is null or p_appareil !~ '^[a-z0-9]{8,40}$' then
    raise exception 'appareil invalide' using errcode = '22023';
  end if;
  delete from public.cap6_presence where appareil = p_appareil;
end;
$$;

revoke execute on function public.cap6_oublier(text) from public;
grant execute on function public.cap6_oublier(text) to anon, authenticated;

-- Supprime le compte de la personne connectée, et lui seul. Profil, sauvegarde et anciennes versions partent avec (on delete cascade).
-- Un compte administrateur ne peut pas se supprimer depuis l'appli : il faut d'abord le retirer de cap6_admins.
create or replace function public.cap6_supprimer_compte()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := auth.uid();
begin
  if v_id is null then
    raise exception 'connexion nécessaire' using errcode = '42501';
  end if;
  if exists (select 1 from public.cap6_admins a where a.user_id = v_id) then
    raise exception 'Ce compte est administrateur : il ne se supprime pas depuis l''appli.' using errcode = '42501';
  end if;
  delete from auth.users where id = v_id;
end;
$$;

revoke execute on function public.cap6_supprimer_compte() from public, anon;
grant execute on function public.cap6_supprimer_compte() to authenticated;
