# Codice sorgente di Atlas

`app.js` (quello che scarica il telefono) è **generato** da questi moduli con `python3 tools/build.py`.
Non si modifica mai a mano: i test e GitHub lo bloccano.

I moduli vengono uniti **nell'ordine del numero iniziale**: l'ordine conta, perché una costante va dichiarata
prima del codice che la usa all'avvio. Per un modulo nuovo si sceglie un numero libero nel punto giusto (es. `185-...`).
Tutti i moduli condividono lo stesso spazio di nomi (stato `S`, `draw()`, `esc()`...): nessun `import`/`export`.

| Moduli | Area |
|---|---|
| 010–070 | fondamenta: utilità, stato, dati, archivio cifrato e offline, agenti, avvisi ad app chiusa (045), backup, calcoli finanziari, accesso e cassaforte |
| 080–095 | disegno delle viste, macroaree e navigazione, panoramiche stile Atlas di Finanze, Agenda e Casa |
| 100, 170 | Agenda: dati e viste |
| 110, 180 | Casa: dati (bollette, costi, pagamenti) e viste |
| 147 | paesaggio della Home e lastre di vetro in WebGL2: solo pixel, nessun dato |
| 148 | Home: sfera, frase, lastre, scena dell'ora vera, motore che disegna solo quando serve |
| 145 | comandi della barra: spostare, chiudere, togliere voci esistenti dopo una conferma |
| 120–150 | brief generale, cosa conta adesso (125: momento del giorno, numeri e controlli delle aree, solo dati), cervello a regole, cose attese dagli altri (132), voce e comprensione delle domande, il Punto (150) |
| 160, 250 | navigazione fluida, inserimento universale, Apple Pay/Siri, inserimento rapido |
| 190, 260 | moduli (form) delle aree e di Finanze |
| 200 | calendario del telefono, import .ics |
| 210, 212, 215, 240 | viste di Finanze e Altro, Movimenti (lista con filtri e collegamenti `openMov`), verifica di un conto, consulente finanziario |
| 220–230 | opportunità, assistente locale |
| 270–290 | CSV, avvisi, gestore unico dei tocchi, blocco automatico, aggiornamenti, service worker |
| 300–370 | Crescita: coach, salute, panoramica Oggi, corsi, inglese (livelli veri, frasi senza ripetizioni), teoria musicale (365: esercizi generati e suoni) |
| 380 | avvio |
