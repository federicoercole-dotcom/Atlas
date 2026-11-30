-- Atlas · passo 2 di 2: da eseguire SOLO dopo aver aperto la nuova app e visto il messaggio
-- "Dati cifrati" (la migrazione svuota le vecchie tabelle). Controllo di sicurezza: se le tabelle
-- contengono ancora righe, lo script si ferma senza cancellare nulla.
do $$
begin
  if exists(select 1 from public.transactions) or exists(select 1 from public.settings) then
    raise exception 'Le vecchie tabelle contengono ancora dati: apri prima la nuova app e completa la migrazione.';
  end if;
end $$;

drop table public.transactions;
drop table public.settings;
