# Test di Atlas

Prove automatiche che aprono l'app vera in un browser (Chromium) e la usano come farebbe una persona.
Il server Supabase è sostituito da un finto server in memoria (`mock-supabase.js`): **nessun dato reale, nessuna connessione esterna**.
Tutti i dati nei test sono inventati.

## Avvio

```bash
pip install -r tests/requirements.txt
python -m playwright install chromium
cd tests && python -m pytest             # suite completa
python3 tools/test_mirati.py             # dalla cartella principale: solo le parti toccate
```

Un test rosso significa che una modifica ha rotto qualcosa che prima funzionava.

I test girano **in parallelo**, un browser per processore (`pytest-xdist`, impostato in `pytest.ini`): circa 1 minuto con 4 processori.
Ogni test apre una sessione nuova con dati propri: non deve dipendere da altri test né dall'ordine.
Per seguirne uno solo: `python -m pytest -n 0 test_casa.py -k bolletta`.

`tools/test_mirati.py` guarda i file cambiati rispetto a `origin/main` e sceglie i test (`--elenco` per vedere solo la scelta).
Serve mentre si lavora. Se la modifica tocca le fondamenta, o un file che non conosce, lancia tutto.
La suite completa resta obbligatoria e GitHub la rifà su ogni PR.

## Cosa viene controllato

| File | Cosa protegge |
|---|---|
| `test_core.py` | tutte le schermate si aprono; la barra capisce date e ore; **sul server arriva solo testo cifrato**; i dati tornano identici dopo blocco e sblocco; il backup è cifrato e ripristina; la carta di credito non duplica i movimenti |
| `test_sicurezza.py` | pagina e memoria pulite dopo blocco e uscita, coda offline che non perde né sovrascrive modifiche, frasi deboli rifiutate, indirizzi strani |
| `test_faceid.py` | sblocco con Face ID (autenticatore virtuale), import da Apple Pay tramite appunti |
| `test_intents.py` | ogni domanda alla barra ha una risposta; le proposte del cervello sono valide e non duplicate |
| `test_avvisi.py` | cifratura degli avvisi identica all'esempio dello standard, firma valida, nessun testo in chiaro verso il server, errori spiegati, il service worker mostra sempre l'avviso; quali avvisi veri partono e a che ora, coda rifatta a ogni modifica e svuotata quando si disattiva |
| `test_casa.py` | costi delle utenze, **pagare una bolletta non cambia il "disponibile vero"**, promemoria nel brief e nel calendario, lettura di una bolletta incollata, manutenzione con costo, ogni pagamento una volta sola, attività senza data non urgenti |
| `test_altro.py` | Altro: menu con lo stato, sicurezza e backup raggiungibili, prova di Apple Pay, promemoria, opportunità |
| `test_crescita.py` | anamnesi e programma, progressione solo con serie segnate, calorie mai sotto il metabolismo basale, import dati salute e prontezza, panoramica Oggi, corsi, inglese |
| `test_listen.py` | il motore d'ascolto riconosce le note su segnali sintetici |
| `test_avvio.py` | si entra davvero con le animazioni accese (gli altri test usano «Riduci movimento»): blocco, sblocco, Face ID annullato, avvio a freddo, campi toccabili; foglio di stile senza parentesi aperte |
| `test_aggiornamento.py` | una versione guasta già installata sparisce con l'aggiornamento, con service worker e impronte veri, anche senza rete |
| `test_sfera.py` | la Home con la sfera: ordine, frasi, domande con risposta, scena dell'ora vera, testi e importi lunghi a 390 e 320, anche senza WebGL |
| `test_home.py` | il Punto non ripete la stessa cosa, il bollino di ogni area conta le sue cose da decidere, nessun controllo risulta a posto se è rimandato o senza dati, la sera chiude la giornata e mostra domani, le urgenze restano in vista, nessuna proposta o segnale va perso |
| `test_finanze.py` | «Pagata» registra la spesa e chiude la scadenza, i consigli aprono la parte giusta del Piano, «indietro» torna in Finanze, niente consigli ripetuti, confronto fra mesi a parità di giorni, scadenze scadute tolte dal disponibile |
| `test_agenda.py` | ogni voce una volta sola, pagamenti dalla Giornata, scadute che restano su oggi, manutenzione chiusa dalla sua attività, «Salta solo», ritorno a oggi, file .ics con eccezioni e fine ripetizione |
| `test_attese.py` | «Tengo d'occhio»: frasi riconosciute nella barra, silenzio fino alla data, una sola volta in Home, sollecito chiuso insieme all'attesa, avviso del mattino, impaginazione |
| `test_comandi.py` | comandi della barra: frasi riconosciute e no, niente cambia prima del sì, risposte a voce, impegni ripetuti, sovrapposizioni, voci simili, pagamenti, voce cambiata nel frattempo, blocco, impaginazione |
| `test_layout.py` | a 390 pt e, per margine, a 320 pt, in ogni schermata, filtro e foglio: niente fuori schermo, testo tagliato, sovrapposizioni, etichette che escono dal pulsante |
| `test_movimenti.py` | collegamenti specifici, filtri, «Da controllare», categoria e verifica al volo |
| `test_scorciatoie.py` | «Un tocco e registri»: conto visibile, scelta prima del tocco, conto cancellato, impaginazione |
| `test_conti.py` | saldo, allineamento con movimenti in attesa, verifica conto |
| `test_corsi.py` | contenuti dei corsi validi (risposte, battute, dita), modulo nuovo e ripasso dei precedenti, ascolto in 3/4, due ascolti di fila, microfono che tace, metronomo dopo il microfono, spunta che non sposta la pagina, impaginazione di ogni lezione e verifica |
| `test_inglese.py` | tre livelli diversi, nessuna frase ripetuta nella tappa |
| `test_microfono.py` | il microfono della barra in Home non resta mai acceso: si ferma da solo, al secondo tocco, uscendo dalla Home, anche nell'app installata su iPhone |
| `test_teoria.py` | scale e accordi giusti, ogni generatore valido su 300 domande, sessione completa e sblocco |
| `test_accantonamenti.py` | dopo il pagamento la quota riparte da zero |
| `test_squadra.py` | Opportunità dice dove arrivano i risultati degli agenti; una decisione parte solo con gettone attivo e feedback acceso; il gettone si annulla davvero e si ricrea |

## Come funziona l'aggancio

`conftest.py` serve i file del repo da un indirizzo finto (`https://app.test`), toglie l'SRI solo per il test,
blocca il service worker e aggiunge in coda ad `app.js` un oggetto `window.__t` con le funzioni interne da verificare.
L'accesso è quello vero, passo per passo: `open_app` aspetta che compaia la schermata successiva, non un tempo fisso
(un'attesa fissa è lenta quando il computer è veloce e fallisce quando è carico).
Se una funzione elencata in `HOOKS` viene rinominata, il test fallisce subito: è voluto.
