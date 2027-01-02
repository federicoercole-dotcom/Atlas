# Atlas · architettura

Documento di riferimento per chiunque lavori sul codice (anche una nuova chat con Claude). Aggiornarlo a ogni cambio strutturale.

## Cos'è

App web installabile (PWA) per iPhone, senza framework, ospitata su GitHub Pages. Unica dipendenza esterna: `@supabase/supabase-js` (in `vendor/`).
I dati personali sono **cifrati sul telefono** prima di partire: Supabase conserva solo righe illeggibili.

## Regole che non si toccano

1. Ogni modifica passa da una PR approvata dal proprietario. Si approvano solo PR annunciate in chat.
2. Nessun dato personale nei file statici (sono pubblici): niente nomi reali, importi reali, IBAN, carte. Nei testi si usa `{name}`.
3. Nessun dato personale verso servizi AI. L'assistente gira in locale (regole), l'AI esterna è in stand-by.
4. Gli SQL su Supabase li esegue il proprietario; Claude non ha accesso al database.
5. Il codice si scrive in `src/`; `app.js` è generato (`python3 tools/build.py`) e non si tocca a mano.
   Ogni rilascio passa da `python3 tools/release.py VERSIONE` (rigenera `app.js`, aggiorna SRI, `?v=`, service worker, `version.json`).
6. **Grafica**: ogni modifica visiva si progetta e si controlla a **390 pt** (iPhone 13 Pro) e, per margine di sicurezza, a **320 pt** (iPhone piccoli o con testo ingrandito), compresi i fogli che si aprono dal basso. I test di impaginazione aprono ogni schermata, ogni filtro e ogni foglio e bocciano: elementi fuori schermo, testo tagliato, elementi sovrapposti, etichette che escono dal pulsante. Campi di testo sempre a 16 px (sotto, iPhone ingrandisce la pagina). Prima della PR: screenshot a 320 pt delle schermate toccate, guardati uno per uno.
7. Prima di aprire una PR: `npm run lint` senza problemi e i test pertinenti verdi (`python3 tools/test_mirati.py`). GitHub fa girare la suite completa su ogni PR: si approva solo con la spunta verde "Test".

## File

| File | Ruolo |
|---|---|
| `index.html` | guscio, CSP, caricamento script con SRI |
| `config.js` | URL e chiave pubblica Supabase (pubblica per natura) |
| `vault.js` | cifratura: AES-GCM 256, PBKDF2 600k, HKDF, codice di recupero, Face ID con WebAuthn PRF |
| `src/` | **sorgente dell'app** in 38 moduli (mappa in `src/README.md`) |
| `app.js` | generato da `src/`: è il file unico che scarica il telefono |
| `tools/build.py` | unisce i moduli; `--check` verifica che `app.js` sia allineato |
| `tools/lint.mjs` | controllo del codice (ESLint) con errori riportati al modulo; `--deps` mostra da quali moduli dipende ciascuno |
| `package.json` | solo strumenti di controllo: l'app non usa pacchetti npm |
| `growth.js` | dati del coach: esercizi, progressioni, alimentazione, salute |
| `courses.js` | lezioni di pianoforte, chitarra, inglese |
| `listen.js` | ascolto dal microfono: altezza note (autocorrelazione), cromagramma, accordi |
| `style.css` | grafica |
| `sw.js` | service worker: offline e aggiornamenti |
| `supabase/04-avvisi.sql` | coda degli avvisi (buste chiuse e orario) e orologio che ogni minuto sveglia la funzione `avvisi` (lo esegue il proprietario) |
| `supabase/functions/avvisi/` | funzione che consegna ad Apple gli avvisi già cifrati e firmati dal telefono (la incolla il proprietario) |
| `supabase/05-sicurezza.sql` | permessi stretti sulla coda degli avvisi; versioni precedenti di dati e chiavi, cifrate, conservate 30 giorni (lo esegue il proprietario, dopo 04) |
| `supabase/06-ripristino.sql` | solo in emergenza: riporta dati e chiavi a un momento degli ultimi 30 giorni |
| `supabase/verifica.sql` | controllo in sola lettura: ogni riga deve dire OK |
| `supabase/*.sql` | tabelle `vault`, `vault_keys`, regole RLS + obbligo 2FA (aal2) |
| `tools/release.py` | rilascio |
| `tools/test_mirati.py` | mentre si lavora: lancia solo i test delle parti toccate (nel dubbio, tutti) |
| `tests/` | prove automatiche (vedi `tests/README.md`) |

## Dati

- Tabella `vault`: una riga per record cifrato. Il tipo (`_k`) sta **dentro** la parte cifrata.
- Tipi principali: `ev` impegno, `task` attività, `tx` movimento, `util` utenza, `bill` bolletta, `maint` manutenzione, `daylog` salute del giorno, `coach` anamnesi, record dei corsi.
- `S.settings` (cifrato): conti, categorie, ricorrenze, scadenze, preferenze.
- Copia locale cifrata per l'uso offline; sincronizzazione incrementale (`syncDelta`).
- Coda delle modifiche offline (`flushQueue`): un'operazione esce dalla coda solo quando il server l'ha accettata. Finché resta, la voce si vede (`overlayQ`) e un avviso lo dice (`S.held`). Una scrittura più recente toglie dalla coda le versioni vecchie della stessa voce (`dropQ`).
- Blocco e uscita passano da `wipePlain()`: niente dati in chiaro in memoria o nella pagina. Un nuovo campo di `S` con dati personali va aggiunto lì. `closeSheet()` svuota il foglio: leggere i campi prima di chiuderlo.

## Come è fatto il codice

38 moduli in `src/`, uniti in ordine in un solo `app.js`. Le aree, nell'ordine:
utilità · stato · dati · offline · backup · finanze (accantonamenti, debiti, disponibile vero, fondo emergenza, patrimonio) ·
accesso e 2FA · cassaforte · viste · macroaree e briefing · opportunità · assistente locale · consulente · inserimento rapido ·
moduli · CSV · eventi · blocco automatico · aggiornamenti · avvio.

Meccanica: stato globale `S`, una funzione `draw()` ridisegna la vista corrente, un solo ascoltatore di clic smista
`data-act` (azioni), `data-g` (crescita) e `data-go` (navigazione). I moduli usano `openForm(tipo,id)`; il salvataggio
passa da `saveItems`, `saveRows`, `mutateSettings`.

Collegamenti: ogni segnalazione (cervello, briefing, Consulente, Piano) porta al punto esatto. `openMov({cat, acc, per, type, avoid, label})` apre Movimenti già filtrati; `lnkA(x)` genera il collegamento da `x.mov` o `x.go`; con `x.sec` (la chiave di un `fold`) apre anche il riquadro giusto della scheda. Una segnalazione nuova deve avere il suo.

Cosa conta adesso (`src/125-cosa-conta.js`): solo dati, senza grafica, perché lo stesso giudizio serva alla Home e a chi verrà dopo. `dayPhase()` dice mattina, giorno o sera (dalle 20); `areaNums()` dà numero e destinazione delle quattro aree; `areaChecks(area, todoList())` dà l'esito dei controlli: da decidere, rimandato da te, a posto, dati mancanti. Ogni segnale porta il nome del suo controllo (`c`; per il cervello la tabella `BRAIN_C`): un controllo risulta a posto solo se nessun segnale lo riguarda. Una regola nuova va collegata a un controllo.

Home (`src/148-home-sfera.js`): dall'alto la sfera con il prossimo impegno e l'anello delle 24 ore, la frase (`homeSay`), saldo, prossimi tre impegni, scadenze e bollette entro 30 giorni. Toccare la sfera accende il microfono; la tastiera in alto apre la stessa barra (`S.chiedi`) senza microfono; la risposta prende il posto della frase e la lastra di cui parla viene avanti (`jarTema`). Fuori dalla Home si va con la pillola in alto a sinistra, che porta al Punto.

Scena e vetro (`src/147-scena-vetro.js`, immagini in `scena/`): un solo canvas WebGL2 disegna il paesaggio dell'ora vera (`jarMomento`, dal sole di Roma) e le lastre. Ogni elemento con `data-vetro` riceve una lastra con quel raggio: per un riquadro nuovo basta l'attributo. Il motore `Jar` gira solo in Home, si ferma dopo 40 secondi senza tocchi, con un foglio aperto, in secondo piano, con «Riduci movimento» o con la scena ferma (Altro). Senza WebGL la classe `jfisso` lascia immagine fissa e vetro CSS. Le immagini stanno in un archivio a parte del service worker: se se ne cambia una, aumentare il numero di `CSCENA` in `sw.js`. La barra di stato è trasparente (`black-translucent`): fuori dalla Home la copre `html::before`.

Accesso (`authPage` in `src/070`): login, codici, frase e sblocco usano la stessa scena e la stessa sfera; con Face ID attivo la sfera è il pulsante che sblocca. Le misure del vetro sono relative a `#jar`, perché con la tastiera aperta iPhone sposta anche gli elementi fissi; `body.kb` e `--kb` dicono quanto spazio copre la tastiera.

Il Punto (`punto`, `src/150`): le quattro aree (il bollino conta le cose da decidere, il tocco apre il foglio dei controlli), la lista «Da decidere» e la giornata. La sera propone di spostare ciò che è rimasto aperto e mostra domani. `todoList(area)` (senza area: il Punto; `'fin'`: Riepilogo di Finanze) unisce proposte del cervello (`brainList`), segnali (`homeBrief`) e voci da mettere nel calendario, senza doppioni: una segnalazione nuova va aggiunta a una di queste fonti, non come nuovo riquadro. Le urgenze (`p<=1`) restano sempre in vista, fino a tre.

Finanze: ogni informazione ha una sola scheda. Riepilogo = oggi e prossimi 10 giorni; Movimenti = elenco e cose da controllare; Piano = tetti, quote, scadenze, debiti; Consulente = consigli e confronti. I riquadri chiusi mostrano la cifra nel titolo.

Agenda: `dayPlan(d)` è l'unica fonte di ciò che riguarda un giorno (impegni, attività, manutenzioni, scadenze, bollette) per Home, Giornata e Calendario; `planRow` è l'unica riga: toccarla apre la voce, il cerchio la chiude. `S.agDay` nullo significa oggi e si azzera entrando o uscendo dall'area (`agReset`). `taskClose` chiude anche la manutenzione da cui nasce un'attività (`mref`).

Tengo d'occhio (`src/132-attese.js`): record cifrato `wait` (`title`, `who`, `since`, `due`, `done`) per ciò che si aspetta dagli altri. Fino a `due` sta in silenzio nella riga chiusa della Home e in Agenda, Attività; dal giorno dopo la regola `wait:` del cervello lo porta in «Da decidere» (Arrivato, Sollecita oggi, Altri 7 giorni) e `pushList()` lo conta nell'avviso del mattino, una volta sola. Il sollecito è un'attività con `wref`: `waitToggle` la chiude insieme all'attesa. `parseWait(testo)` riconosce «aspetto…» e «tieni d'occhio…» prima di spese e date; con un orario resta un impegno.

Comandi (`src/145-comandi.js`): «sposta…», «segna fatta…», «annulla…» su voci esistenti, dalla barra in Home, da Agenda, Attività e da Siri. `parseCmd` capisce la frase (`sure:false` = vale come comando solo se trova la voce), `cmdFind` trova le voci, `cmdAsk` mostra la conferma; scrive solo `cmdRun`, dopo il sì e solo se la voce non è cambiata nel frattempo. Di un impegno ripetuto cambia sempre e solo la volta indicata. Scadenze, bollette e manutenzioni si chiudono da qui, ma si spostano dalla loro scheda. La conferma aperta sta in `S.cmd` e si cancella al blocco.

Casa: Stato = cosa fare nei prossimi 14 giorni (`casaAgenda`, `casaRow`: toccare apre, il pulsante chiude); Interventi = tutte le manutenzioni; Utenze = pagamenti aperti, poi un riquadro chiuso per utenza con il costo nel titolo. Una bolletta aperta compare solo in «Da pagare».

Avvisi ad app chiusa (`src/045-avvisi.js`): il telefono cifra l'avviso per la propria iscrizione (RFC 8291) e firma il permesso di spedirlo con una chiave VAPID che sta nella cassaforte (`pushkeys`). La funzione `avvisi` su Supabase non ha chiavi: riceve busta chiusa, firma e indirizzo di Apple, e consegna. Il server vede quando e a quale dispositivo, mai il testo. I testi restano comunque generici, perché compaiono sullo schermo bloccato. `pushList()` decide quali: prima di ogni impegno con un'ora, la mattina e la sera solo se c'è qualcosa; mai importi, e i nomi solo se il proprietario lo sceglie. `pushPlan()` li prepara per 14 giorni e sostituisce la coda sul server (`avvisi_programma`) a ogni sblocco, ritorno nell'app e modifica: finché Atlas resta chiuso i dati non cambiano, quindi gli avvisi restano giusti. L'iscrizione del telefono sta nella cassaforte (`pushkeys.sub`), così anche Atlas aperto sul computer prepara avvisi per il telefono. Sul server `pg_cron` sveglia la funzione con un biglietto usa e getta (`giro`): niente chiavi segrete; tre tentativi se Apple non risponde. La funzione va tenuta con «Verify JWT» spento, perché i controlli li fa da sé.

## Piano di riorganizzazione (in corso)

| PR | Contenuto | Stato |
|---|---|---|
| 1 | test nel repo + questo documento | fatta (#33) |
| 2 | GitHub Actions: i test girano da soli su ogni PR (`.github/workflows/test.yml`) | fatta (#34) |
| 3 | `app.js` diviso in 38 moduli in `src/`, riuniti da `tools/build.py`. Il file generato è identico byte per byte al precedente | fatta (#35) |
| 4 | controllo del codice su ogni PR (variabili inesistenti o inutilizzate, chiavi doppie, codice irraggiungibile), mappa delle dipendenze, azioni GitHub fissate all'impronta | fatta (#36) |

Non fatto, di proposito: il controllo dei tipi (TypeScript/JSDoc). Sul codice attuale produrrebbe centinaia di segnalazioni da annotare a mano; conviene introdurlo modulo per modulo quando un modulo viene riscritto.

Perché un file unico per il telefono ma sorgente diviso: il sorgente diviso serve a chi scrive il codice;
il pacchetto unico serve al telefono (un solo controllo d'integrità, nessun rischio di versioni miste dopo un aggiornamento, meno richieste).
