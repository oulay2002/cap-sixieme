-- Cap Sixième — avis des testeurs (formulaire /avis). Aucune donnée personnelle (ni nom, ni téléphone).
-- Le public peut seulement INSÉRER une ligne ; personne ne peut lire avec la clé publique (aucune politique SELECT).
-- Lecture : tableau de bord Supabase (Table Editor) ou rôle de service.
create table if not exists public.cap6_avis (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ecole text check (ecole is null or ecole in ('Gamaliel', 'Institut Thomas Edison', 'Autre')),
  classe text not null check (classe in ('CE1', 'CE2', 'CM1', 'CM2')),
  envie text not null check (envie in ('oui', 'un peu', 'non')),
  bloque text check (bloque is null or char_length(bloque) <= 600),
  commentaire text check (commentaire is null or char_length(commentaire) <= 600),
  app_version text check (app_version is null or char_length(app_version) <= 20)
);

alter table public.cap6_avis enable row level security;
alter table public.cap6_avis force row level security;

revoke all on table public.cap6_avis from public, anon, authenticated;
grant insert (ecole, classe, envie, bloque, commentaire, app_version) on table public.cap6_avis to anon, authenticated;

drop policy if exists cap6_avis_insert_public on public.cap6_avis;
create policy cap6_avis_insert_public on public.cap6_avis
  for insert to anon, authenticated
  with check (true);
