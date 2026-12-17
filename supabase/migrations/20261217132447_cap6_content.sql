-- Cap Sixième : contenus pédagogiques dynamiques (textes des cours, sujets, quiz).
-- Lecture publique (anon) ; aucune écriture depuis l'application.
-- On modifie le contenu depuis le tableau de bord Supabase ou avec `npm run content:push`
-- (clé service_role sur ton ordinateur uniquement, jamais dans Vercel ni dans le code).
-- rev = 0 : identique aux textes intégrés dans l'appli ; rev > 0 : modifié depuis l'import,
-- l'appli téléchargera ce bloc et l'utilisera à l'ouverture suivante.
create table if not exists public.cap6_content (
  key text primary key check (key ~ '^[A-Z][A-Z0-9_]{2,63}$'),
  data jsonb not null,
  rev integer not null default 0 check (rev >= 0),
  updated_at timestamptz not null default now()
);

alter table public.cap6_content enable row level security;

drop policy if exists "cap6_content lecture publique" on public.cap6_content;
create policy "cap6_content lecture publique" on public.cap6_content
  for select to anon, authenticated using (true);

revoke all on table public.cap6_content from anon, authenticated;
grant select on table public.cap6_content to anon, authenticated;

create or replace function public.cap6_content_bump()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.data is distinct from old.data and new.rev = old.rev then
    new.rev := old.rev + 1;
  end if;
  return new;
end;
$$;

revoke execute on function public.cap6_content_bump() from public, anon, authenticated;

drop trigger if exists cap6_content_bump on public.cap6_content;
create trigger cap6_content_bump
  before insert or update on public.cap6_content
  for each row execute function public.cap6_content_bump();
