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
5. Ogni rilascio passa da `python3 tools/release.py VERSIONE` (aggiorna SRI, `?v=`, service worker, `version.json`).
6. Prima di aprire una PR: `cd tests && python -m pytest` tutto verde. GitHub li rifà da solo su ogni PR: si approva solo con la spunta verde "Test".

## File

| File | Ruolo |
|---|---|
| `index.html` | guscio, CSP, caricamento script con SRI |
| `config.js` | URL e chiave pubblica Supabase (pubblica per natura) |
| `vault.js` | cifratura: AES-GCM 256, PBKDF2 600k, HKDF, codice di recupero, Face ID con WebAuthn PRF |
| `app.js` | tutta l'app: stato, dati, viste, assistente, moduli |
| `growth.js` | dati del coach: esercizi, progressioni, alimentazione, salute |
| `courses.js` | lezioni di pianoforte, chitarra, inglese |
| `listen.js` | ascolto dal microfono: altezza note (autocorrelazione), cromagramma, accordi |
| `style.css` | grafica |
| `sw.js` | service worker: offline e aggiornamenti |
| `supabase/*.sql` | tabelle `vault`, `vault_keys`, regole RLS + obbligo 2FA (aal2) |
| `tools/release.py` | rilascio |
| `tests/` | prove automatiche (vedi `tests/README.md`) |

## Dati

- Tabella `vault`: una riga per record cifrato. Il tipo (`_k`) sta **dentro** la parte cifrata.
- Tipi principali: `ev` impegno, `task` attività, `tx` movimento, `util` utenza, `bill` bolletta, `maint` manutenzione, `daylog` salute del giorno, `coach` anamnesi, record dei corsi.
- `S.settings` (cifrato): conti, categorie, ricorrenze, scadenze, preferenze.
- Copia locale cifrata per l'uso offline; sincronizzazione incrementale (`syncDelta`).

## Come è fatto `app.js` (oggi)

Un solo file, diviso in sezioni marcate da `/* ===== nome ===== */`:
utilità · stato · dati · offline · backup · finanze (accantonamenti, debiti, disponibile vero, fondo emergenza, patrimonio) ·
accesso e 2FA · cassaforte · viste · macroaree e briefing · opportunità · assistente locale · consulente · inserimento rapido ·
moduli · CSV · eventi · blocco automatico · aggiornamenti · avvio.

Meccanica: stato globale `S`, una funzione `draw()` ridisegna la vista corrente, un solo ascoltatore di clic smista
`data-act` (azioni), `data-g` (crescita) e `data-go` (navigazione). I moduli usano `openForm(tipo,id)`; il salvataggio
passa da `saveItems`, `saveRows`, `mutateSettings`.

## Piano di riorganizzazione (in corso)

| PR | Contenuto | Stato |
|---|---|---|
| 1 | test nel repo + questo documento | fatta (#33) |
| 2 | GitHub Actions: i test girano da soli su ogni PR (`.github/workflows/test.yml`) | questa |
| 3 | `app.js` diviso in ~15 moduli in `src/`; il telefono continua a scaricare un unico file, generato da esbuild in `release.py` (stesso SRI, aggiornamenti coerenti, avvio veloce). Comportamento identico, verificato da test e confronto immagini | da fare |
| 4 | controlli automatici: variabili non dichiarate/inutilizzate, tipi graduali (JSDoc) | da fare |

Perché un file unico per il telefono ma sorgente diviso: il sorgente diviso serve a chi scrive il codice;
il pacchetto unico serve al telefono (un solo controllo d'integrità, nessun rischio di versioni miste dopo un aggiornamento, meno richieste).
