-- Atlas · irrobustimento del database
-- Da eseguire in Supabase → SQL Editor, dopo 04-avvisi.sql. Si può rieseguire senza danni.

-- 1) avvisi: il biglietto (giro) apre le buste di tutti gli utenti di quel minuto, quindi nessun utente deve poterlo leggere o scrivere
revoke all on public.avvisi_coda from authenticated;
grant select(id,user_id,at,ttl,stato,motivo), insert(at,ttl,endpoint,auth,body), delete on public.avvisi_coda to authenticated;

-- 2) storia: chi ruba una sessione non può leggere i dati, ma potrebbe cancellarli o rovinare le chiavi. Le versioni precedenti
--    restano 30 giorni in tabelle che l'app non può toccare: si recuperano solo da qui. Sono cifrate come gli originali.
create table if not exists public.vault_storia(
  n bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null, k text not null, iv text not null, ct text not null, updated_at timestamptz, op text not null,
  salvata timestamptz not null default now());
create index if not exists vault_storia_riga on public.vault_storia(user_id,id,salvata desc);
create table if not exists public.vault_keys_storia(
  n bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  riga jsonb not null, salvata timestamptz not null default now());
alter table public.vault_storia enable row level security;
alter table public.vault_keys_storia enable row level security;
revoke all on public.vault_storia, public.vault_keys_storia from public, anon, authenticated;

create or replace function public.vault_ricorda() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- account eliminato: la cancellazione a cascata non lascia storia
  if not exists(select 1 from auth.users u where u.id=old.user_id) then return null; end if;
  -- ogni versione sostituita o cancellata; oltre 30 modifiche della stessa riga in un'ora si smette di copiare, per non riempire lo spazio
  if tg_op='DELETE' or (select count(*) from public.vault_storia s where s.user_id=old.user_id and s.id=old.id and s.salvata > now() - interval '1 hour') < 30 then
    insert into public.vault_storia(user_id,id,k,iv,ct,updated_at,op) values(old.user_id,old.id,old.k,old.iv,old.ct,old.updated_at,tg_op);
  end if;
  return null;
end $$;
create or replace function public.vault_keys_ricorda() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.vault_keys_storia(user_id,riga) values(old.user_id,to_jsonb(old));
  return null;
end $$;
revoke all on function public.vault_ricorda(), public.vault_keys_ricorda() from public, anon, authenticated;
drop trigger if exists ricorda on public.vault;
create trigger ricorda after update or delete on public.vault for each row execute function public.vault_ricorda();
drop trigger if exists ricorda on public.vault_keys;
create trigger ricorda after update on public.vault_keys for each row execute function public.vault_keys_ricorda();
-- ogni notte: via ciò che ha più di 30 giorni; dopo 2 giorni basta la prima versione di ogni ora
create or replace function public.storia_pulizia() returns void language sql security invoker set search_path = '' as $$
  delete from public.vault_storia where salvata < now() - interval '30 days';
  delete from public.vault_keys_storia where salvata < now() - interval '30 days';
  delete from public.vault_storia s where s.op='UPDATE' and s.salvata < now() - interval '2 days'
    and exists(select 1 from public.vault_storia p where p.user_id=s.user_id and p.id=s.id and p.n < s.n and date_trunc('hour',p.salvata)=date_trunc('hour',s.salvata));
$$;
revoke all on function public.storia_pulizia() from public, anon, authenticated;
select cron.schedule('storia-pulizia','37 3 * * *','select public.storia_pulizia()');

-- 3) squadra di agenti ferma: togliere i due trattini per annullare il gettone (se ne crea uno nuovo da Atlas)
-- delete from public.agent_tokens;

notify pgrst, 'reload schema';
