-- Cap Sixième — compteur anonyme des élèves + statistiques pour l'administrateur (demande de Jean Paul, 22/12).
-- Ce qui est gardé : un identifiant tiré au hasard par profil d'élève (sans lien avec l'enfant ni la famille),
-- la classe, le jour et la version de l'appli. Aucun prénom, aucune réponse, aucun e-mail.
-- Une ligne au plus par profil et par jour. Personne ne peut lire la table avec la clé publique.
-- Idempotent : compatible `supabase db push` et le SQL Editor.

create table if not exists public.cap6_presence (
  appareil text not null check (appareil ~ '^[a-z0-9]{8,40}$'),
  jour date not null,
  classe text not null check (classe in ('CE1', 'CE2', 'CM1', 'CM2')),
  app_version text check (app_version is null or char_length(app_version) <= 20),
  created_at timestamptz not null default now(),
  primary key (appareil, jour)
);

create index if not exists idx_cap6_presence_jour on public.cap6_presence (jour);

alter table public.cap6_presence enable row level security;
alter table public.cap6_presence force row level security;
revoke all on table public.cap6_presence from public, anon, authenticated;

-- Liste des comptes administrateurs (remplie à la main, jamais par l'appli).
create table if not exists public.cap6_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.cap6_admins enable row level security;
alter table public.cap6_admins force row level security;
revoke all on table public.cap6_admins from public, anon, authenticated;

-- Signal envoyé par l'appli au plus une fois par jour. La date est celle du serveur.
create or replace function public.cap6_signal(p_appareil text, p_classe text, p_version text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_appareil is null or p_appareil !~ '^[a-z0-9]{8,40}$' then
    raise exception 'appareil invalide' using errcode = '22023';
  end if;
  if p_classe is null or p_classe not in ('CE1', 'CE2', 'CM1', 'CM2') then
    raise exception 'classe invalide' using errcode = '22023';
  end if;
  insert into public.cap6_presence (appareil, jour, classe, app_version)
  values (p_appareil, (now() at time zone 'utc')::date, p_classe, left(p_version, 20))
  on conflict (appareil, jour) do update set classe = excluded.classe, app_version = excluded.app_version;
end;
$$;

revoke execute on function public.cap6_signal(text, text, text) from public;
grant execute on function public.cap6_signal(text, text, text) to anon, authenticated;

-- Statistiques : seulement pour un compte inscrit dans cap6_admins (vérifié ici, côté serveur).
create or replace function public.cap6_stats_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_jour date := (now() at time zone 'utc')::date;
  v_out jsonb;
begin
  if auth.uid() is null or not exists (select 1 from public.cap6_admins a where a.user_id = auth.uid()) then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;

  with derniere as (
    select distinct on (p.appareil) p.appareil, p.classe, p.jour
    from public.cap6_presence p
    order by p.appareil, p.jour desc
  ),
  classes(classe, ordre) as (values ('CE1', 1), ('CE2', 2), ('CM1', 3), ('CM2', 4))
  select jsonb_build_object(
    'jour', v_jour,
    'depuis', (select min(jour) from public.cap6_presence),
    'total', (select count(*) from derniere),
    'actifs_7j', (select count(*) from derniere d where d.jour >= v_jour - 6),
    'aujourdhui', (select count(*) from derniere d where d.jour = v_jour),
    'par_classe', (
      select jsonb_agg(jsonb_build_object(
        'classe', c.classe,
        'total', (select count(*) from derniere d where d.classe = c.classe),
        'actifs_7j', (select count(*) from derniere d where d.classe = c.classe and d.jour >= v_jour - 6)
      ) order by c.ordre)
      from classes c
    )
  ) into v_out;
  return v_out;
end;
$$;

revoke execute on function public.cap6_stats_admin() from public, anon;
grant execute on function public.cap6_stats_admin() to authenticated;
