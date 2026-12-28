-- Atlas · controllo di sicurezza in sola lettura: non modifica niente. Supabase → SQL Editor, incollare tutto ed eseguire.
-- Ogni riga deve dire OK.
with t as (select c.oid, c.relname as n, c.relrowsecurity as rls,
    exists(select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname and p.permissive='RESTRICTIVE' and p.qual like '%aal2%' and p.with_check like '%aal2%') as aal2,
    exists(select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname and p.permissive='PERMISSIVE') as regole,
    not exists(select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname and p.permissive='PERMISSIVE' and coalesce(p.qual,p.with_check) not like '%auth.uid()%user_id%') as proprie,
    has_any_column_privilege('anon',c.oid,'select,insert,update') or has_table_privilege('anon',c.oid,'delete') as anon,
    has_any_column_privilege('authenticated',c.oid,'select,insert,update') or has_table_privilege('authenticated',c.oid,'delete') as utenti
  from pg_class c where c.relnamespace='public'::regnamespace and c.relkind in ('r','p')),
r(ord,controllo,ok,dettaglio) as (
  select 1, 'tabella '||n, rls and (not utenti or (aal2 and regole and proprie)) and not (anon and regole and not aal2),
    concat_ws(', ', case when not rls then 'regole di accesso spente' end, case when utenti and not aal2 then 'secondo fattore non obbligatorio' end, case when utenti and not proprie then 'regola non limitata al proprietario' end, case when anon then 'permessi a chi non ha fatto l''accesso' end) from t
  union all select 2, 'viste esposte', count(*)=0, string_agg(relname,', ') from pg_class where relnamespace='public'::regnamespace and relkind in ('v','m')
  union all select 3, 'un solo account', count(*)=1, count(*)||' account' from auth.users
  union all select 4, 'registrazioni bloccate dal database', count(*)>0, coalesce(string_agg(tgname,', '),'nessun blocco: controllare le impostazioni di accesso') from pg_trigger where tgrelid='auth.users'::regclass and not tgisinternal and tgenabled<>'D' and tgtype & 4 = 4
  union all select 5, 'biglietto degli avvisi riservato', not has_column_privilege('authenticated','public.avvisi_coda','giro','select') and not has_column_privilege('authenticated','public.avvisi_coda','giro','insert'), ''
  union all select 6, 'versioni precedenti attive', count(*)=2, count(*)||' controlli su 2' from pg_trigger where tgname='ricorda' and tgenabled<>'D' and tgrelid in ('public.vault'::regclass,'public.vault_keys'::regclass)
  union all select 7, 'funzioni aperte senza accesso', coalesce(bool_and(proname in ('agent_inbox_put','agent_context','avvisi_ritira','avvisi_esito')),true), string_agg(proname,', ') from pg_proc where pronamespace='public'::regnamespace and prorettype<>'trigger'::regtype and has_function_privilege('anon',oid,'execute'))
select case when ok then 'OK' else 'DA GUARDARE' end as esito, controllo, dettaglio from r order by ok, ord, controllo;
