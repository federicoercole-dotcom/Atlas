-- Atlas · passo 1 di 2: archivio cifrato end-to-end
-- Da eseguire UNA volta in Supabase → SQL Editor, PRIMA di aprire la nuova versione dell'app.
-- Sul server restano solo dati cifrati: senza la tua frase segreta non sono leggibili.

-- 1) chiavi pubbliche (la chiave principale è salvata solo cifrata dalla frase e dal codice di recupero)
create table if not exists public.vault_keys(
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  v int not null default 1,
  salt text not null, iter int not null, wrapped text not null,
  rsalt text not null, riter int not null, rwrapped text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vk_size check (length(wrapped)<200 and length(rwrapped)<200 and iter>=100000 and riter>=100000)
);

-- 2) righe cifrate: id opaco (HMAC), k = 's' impostazioni | 'r' record, iv + testo cifrato
create table if not exists public.vault(
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  k text not null check (k in ('s','r')),
  iv text not null check (length(iv)=16),
  ct text not null check (length(ct)<1000000),
  updated_at timestamptz not null default now(),
  primary key(user_id,id)
);

alter table public.vault_keys enable row level security;
alter table public.vault enable row level security;
alter table public.vault_keys force row level security;
alter table public.vault force row level security;

revoke all on public.vault_keys, public.vault from anon;
revoke all on public.vault_keys, public.vault from authenticated;
grant select, insert, update on public.vault_keys to authenticated;
grant select, insert, update, delete on public.vault to authenticated;

drop policy if exists "own rows" on public.vault_keys;
drop policy if exists "require aal2" on public.vault_keys;
drop policy if exists "own rows" on public.vault;
drop policy if exists "require aal2" on public.vault;

create policy "own rows" on public.vault_keys for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "require aal2" on public.vault_keys as restrictive for all to authenticated
  using (((select auth.jwt())->>'aal')='aal2') with check (((select auth.jwt())->>'aal')='aal2');
create policy "own rows" on public.vault for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "require aal2" on public.vault as restrictive for all to authenticated
  using (((select auth.jwt())->>'aal')='aal2') with check (((select auth.jwt())->>'aal')='aal2');

-- 3) le vecchie tabelle in chiaro: da ora si possono solo leggere e svuotare (serve alla migrazione).
--    Una vecchia versione dell'app rimasta aperta non può più scriverci dati in chiaro.
revoke insert, update on public.transactions from authenticated, anon;
revoke insert, update on public.settings from authenticated, anon;
