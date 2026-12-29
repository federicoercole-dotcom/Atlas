-- Atlas · avvisi ad app chiusa: coda delle buste già cifrate
-- Da eseguire in Supabase → SQL Editor, DOPO aver aggiornato la funzione «avvisi». Si può rieseguire senza danni.
-- Il server vede quando spedire e a quale dispositivo. Il testo è cifrato dal telefono: qui non è leggibile.
-- Non serve nessuna chiave segreta: la chiave qui sotto è quella pubblica di config.js.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- 1) la coda. giro = biglietto usa e getta con cui la funzione ritira gli avvisi del momento
create table if not exists public.avvisi_coda(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  at timestamptz not null,
  ttl int not null check (ttl between 60 and 14400),
  endpoint text not null check (length(endpoint)<1000 and endpoint ~ '^https://[a-z0-9.-]+\.push\.apple\.com/'),
  auth text not null check (length(auth)<1000),
  body text not null check (length(body)<5500),
  tries int not null default 0,
  giro uuid, preso timestamptz, ritirato boolean not null default false,
  stato int, motivo text check (length(motivo)<=60)
);
create index if not exists avvisi_coda_at on public.avvisi_coda(at) where stato is null;
create index if not exists avvisi_coda_user on public.avvisi_coda(user_id);

alter table public.avvisi_coda enable row level security;
-- niente FORCE: le funzioni di spedizione qui sotto lavorano per conto del proprietario
revoke all on public.avvisi_coda from anon, authenticated;
-- solo le colonne che servono all'app
grant select(id,user_id,at,ttl,stato,motivo), insert(at,ttl,endpoint,auth,body), delete on public.avvisi_coda to authenticated;
drop policy if exists "own rows" on public.avvisi_coda;
drop policy if exists "require aal2" on public.avvisi_coda;
create policy "own rows" on public.avvisi_coda for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "require aal2" on public.avvisi_coda as restrictive for all to authenticated
  using (((select auth.jwt())->>'aal')='aal2') with check (((select auth.jwt())->>'aal')='aal2');

-- 2) il telefono sostituisce in un colpo solo tutti gli avvisi futuri. Quelli già scaduti e non ancora partiti restano
create or replace function public.avvisi_programma(p jsonb)
returns int language plpgsql security invoker set search_path = '' as $$
declare n int;
begin
  if (select auth.uid()) is null or jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > 80 then raise exception 'richiesta non valida'; end if;
  delete from public.avvisi_coda where user_id=(select auth.uid()) and stato is null and (at > now() or jsonb_array_length(p)=0);
  insert into public.avvisi_coda(at,ttl,endpoint,auth,body)
    select x.at, x.ttl, x.endpoint, x.auth, x.body
    from jsonb_to_recordset(p) as x(at timestamptz, ttl int, endpoint text, auth text, body text)
    where x.at > now() and x.at < now() + interval '21 days';
  get diagnostics n = row_count;
  return n;
end $$;

-- 3) ogni minuto: se c'è qualcosa da spedire, sveglia la funzione «avvisi» con un biglietto nuovo. Al massimo 3 tentativi
create or replace function public.avvisi_giro()
returns void language plpgsql security invoker set search_path = '' as $$
declare g uuid := gen_random_uuid();
begin
  delete from public.avvisi_coda where at < now() - interval '2 days';
  update public.avvisi_coda set giro=g, preso=now(), ritirato=false, tries=tries+1
    where stato is null and at <= now() and at > now() - make_interval(secs => ttl) and tries < 3
      and (preso is null or preso < now() - interval '90 seconds');
  if found then
    perform net.http_post(
      url := 'https://pbzjbelodocnmvsdokyr.supabase.co/functions/v1/avvisi',
      headers := jsonb_build_object('Content-Type','application/json','apikey','sb_publishable_FFOi1Q42s-fhE_j5dAi-HA_pr0WQ253'),
      body := jsonb_build_object('giro',g),
      timeout_milliseconds := 20000);
  end if;
end $$;

-- 4) la funzione «avvisi» ritira le buste: solo con il biglietto, una volta sola, entro due minuti
create or replace function public.avvisi_ritira(p_giro uuid)
returns table(id uuid, ttl int, endpoint text, auth text, body text) language sql security definer set search_path = '' as $$
  update public.avvisi_coda c set ritirato=true
    where c.giro=p_giro and not c.ritirato and c.stato is null and c.preso > now() - interval '2 minutes'
    returning c.id, c.ttl, c.endpoint, c.auth, c.body;
$$;

-- 5) e riferisce com'è andata: intoppo momentaneo = si riprova; iscrizione cancellata da Apple = inutile spedire gli altri
create or replace function public.avvisi_esito(p_giro uuid, p_id uuid, p_stato int, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select c.endpoint, c.user_id into r from public.avvisi_coda c where c.id=p_id and c.giro=p_giro and c.ritirato and c.stato is null for update;
  if not found then return; end if;
  if p_stato is null or p_stato=0 or p_stato=429 or p_stato>=500 then
    update public.avvisi_coda set motivo=left(p_motivo,60) where id=p_id;
  else
    update public.avvisi_coda set stato=p_stato, motivo=left(p_motivo,60), auth='', body='' where id=p_id;
    if p_stato in (404,410) then
      delete from public.avvisi_coda c where c.user_id=r.user_id and c.endpoint=r.endpoint and c.stato is null;
    end if;
  end if;
end $$;

-- Supabase concede da solo l'esecuzione a tutti: si toglie e si ridà solo a chi serve
revoke all on function public.avvisi_programma(jsonb), public.avvisi_giro(), public.avvisi_ritira(uuid), public.avvisi_esito(uuid,uuid,int,text) from public, anon, authenticated;
grant execute on function public.avvisi_programma(jsonb) to authenticated;
grant execute on function public.avvisi_ritira(uuid), public.avvisi_esito(uuid,uuid,int,text) to anon;

-- 6) l'orologio: ogni minuto la spedizione, ogni notte la pulizia del suo registro
select cron.schedule('avvisi', '* * * * *', 'select public.avvisi_giro()');
select cron.schedule('avvisi-pulizia', '17 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
notify pgrst, 'reload schema';
