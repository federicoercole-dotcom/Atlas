-- Atlas · SOLO IN EMERGENZA: riporta dati e chiavi a com'erano in un certo momento (al massimo 30 giorni fa).
-- Tornano anche le voci cancellate dopo quel momento. Prima: esci da tutti i dispositivi e cambia la password.
-- Scrivere data e ora nella riga qui sotto, poi eseguire tutto insieme.
begin;
create temp table quando on commit drop as select timestamptz '2000-01-01 00:00 Europe/Rome' as t;
do $$ begin if (select t from quando) < now() - interval '30 days' or (select t from quando) > now() then raise exception 'Scrivi prima la data e l''ora giuste (ultimi 30 giorni)'; end if; end $$;
insert into public.vault(user_id,id,k,iv,ct,updated_at)
  select distinct on (user_id,id) user_id,id,k,iv,ct,now() from public.vault_storia where salvata > (select t from quando) order by user_id,id,n
  on conflict (user_id,id) do update set k=excluded.k, iv=excluded.iv, ct=excluded.ct, updated_at=excluded.updated_at;
update public.vault_keys v set salt=r->>'salt', iter=(r->>'iter')::int, wrapped=r->>'wrapped', rsalt=r->>'rsalt', riter=(r->>'riter')::int, rwrapped=r->>'rwrapped', updated_at=now()
  from (select distinct on (user_id) user_id, riga as r from public.vault_keys_storia where salvata > (select t from quando) order by user_id,n) h where h.user_id=v.user_id;
commit;
