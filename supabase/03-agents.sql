-- Atlas · squadra di agenti: cassetta delle lettere cifrata
-- Da eseguire UNA volta in Supabase → SQL Editor.
-- Gli agenti NON possono leggere i tuoi dati: depositano solo proposte cifrate con la chiave pubblica
-- di Atlas, che solo il tuo telefono può aprire. Il gettone degli agenti serve solo a depositare.

-- 1) gettone degli agenti (sul server solo l'impronta SHA-256, mai il gettone)
create table if not exists public.agent_tokens(
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  token_hash text not null check (length(token_hash)=64),
  created_at timestamptz not null default now()
);
-- 2) chiave pubblica di Atlas (pubblica per definizione: serve agli agenti per cifrare)
create table if not exists public.agent_pub(
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  enc_pub text not null check (length(enc_pub)<2000),
  sign_pub text check (length(sign_pub)<2000),
  updated_at timestamptz not null default now()
);
-- 3) le tue decisioni sulle proposte (titolo, approvata/scartata, motivo): gli agenti le leggono per imparare
create table if not exists public.agent_feedback(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(title) between 1 and 120),
  verdict text not null check (verdict in ('ok','no')),
  reason text check (length(reason)<=200),
  created_at timestamptz not null default now()
);
-- 4) cassetta delle lettere: contenuti cifrati, leggibili solo da Atlas
create table if not exists public.inbox(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('proposal','report')),
  payload text not null check (length(payload)<300000),
  created_at timestamptz not null default now()
);

alter table public.agent_tokens enable row level security;
alter table public.agent_pub enable row level security;
alter table public.agent_feedback enable row level security;
alter table public.inbox enable row level security;
-- niente FORCE: le due funzioni qui sotto (security definer) devono poter scrivere/leggere al posto dell'utente

revoke all on public.agent_tokens, public.agent_pub, public.agent_feedback, public.inbox from anon, authenticated;
grant select, insert, update, delete on public.agent_tokens to authenticated;
grant select, insert, update on public.agent_pub to authenticated;
grant select, insert, delete on public.agent_feedback to authenticated;
grant select, delete on public.inbox to authenticated;

do $$ declare t text; begin
  foreach t in array array['agent_tokens','agent_pub','agent_feedback','inbox'] loop
    execute format('drop policy if exists "own rows" on public.%I',t);
    execute format('drop policy if exists "require aal2" on public.%I',t);
    execute format('create policy "own rows" on public.%I for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)',t);
    execute format('create policy "require aal2" on public.%I as restrictive for all to authenticated using (((select auth.jwt())->>''aal'')=''aal2'') with check (((select auth.jwt())->>''aal'')=''aal2'')',t);
  end loop; end $$;

-- 5) funzioni per gli agenti: depositare (max 40 al giorno) e leggere chiave pubblica + decisioni
create or replace function public.agent_inbox_put(p_token text, p_kind text, p_payload text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid; n int; r uuid;
begin
  if p_token is null or length(p_token)<32 then raise exception 'denied'; end if;
  select user_id into u from public.agent_tokens where token_hash = encode(sha256(convert_to(p_token,'UTF8')),'hex');
  if u is null then raise exception 'denied'; end if;
  select count(*) into n from public.inbox where user_id=u and created_at > now() - interval '1 day';
  if n >= 40 then raise exception 'rate limit'; end if;
  insert into public.inbox(user_id,kind,payload) values (u,p_kind,p_payload) returning id into r;
  return r;
end $$;

create or replace function public.agent_context(p_token text)
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  if p_token is null or length(p_token)<32 then raise exception 'denied'; end if;
  select user_id into u from public.agent_tokens where token_hash = encode(sha256(convert_to(p_token,'UTF8')),'hex');
  if u is null then raise exception 'denied'; end if;
  return json_build_object(
    'enc_pub', (select enc_pub from public.agent_pub where user_id=u),
    'feedback', coalesce((select json_agg(json_build_object('title',title,'verdict',verdict,'reason',reason,'at',created_at) order by created_at desc)
                 from (select * from public.agent_feedback where user_id=u order by created_at desc limit 150) f),'[]'::json));
end $$;

revoke all on function public.agent_inbox_put(text,text,text) from public;
revoke all on function public.agent_context(text) from public;
grant execute on function public.agent_inbox_put(text,text,text) to anon;
grant execute on function public.agent_context(text) to anon;
