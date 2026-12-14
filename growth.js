/* Atlas · Crescita: contenuti dei programmi (coach e studio).
   Solo contenuti statici: la logica è in app.js. Nessun dato personale qui. */
window.GROWTH = (() => {
  /* ===================== FITNESS ===================== */
  // Ogni "schema" ha una scala di livelli: si sale quando completi il massimo delle ripetizioni in tutte le serie.
  const FIT = {
    ladders: {
      casa: {
        squat: { n: 'Gambe (squat)', lv: ['Squat su sedia: siediti e rialzati', 'Squat a corpo libero', 'Squat con pausa di 2 secondi in basso', 'Affondi alternati', 'Split squat bulgaro (piede dietro su una sedia)', 'Squat bulgaro lento (3 secondi giù)'], r: [8, 15] },
        spinta: { n: 'Spinta (petto e braccia)', lv: ['Piegamenti al muro', 'Piegamenti inclinati (mani sul tavolo)', 'Piegamenti sulle ginocchia', 'Piegamenti', 'Piegamenti con piedi rialzati', 'Piegamenti arciere'], r: [6, 15] },
        tirata: { n: 'Tirata (schiena)', lv: ['Superman a terra (tieni 2 secondi)', 'Rematore con asciugamano alla maniglia della porta', 'Rematore inverso sotto un tavolo robusto, ginocchia piegate', 'Rematore inverso sotto il tavolo, gambe tese'], r: [8, 15] },
        cerniera: { n: 'Glutei e catena posteriore', lv: ['Ponte glutei', 'Ponte glutei con pausa di 2 secondi', 'Ponte glutei a una gamba', 'Stacco rumeno a una gamba a corpo libero'], r: [10, 20] },
        spalle: { n: 'Spalle', lv: ['Alzate a Y a terra', 'Piegamenti a V (pike) sulle ginocchia', 'Piegamenti a V (pike)', 'Pike con piedi rialzati'], r: [6, 12] },
        core: { n: 'Addome (secondi)', lv: ['Plank sulle ginocchia', 'Plank', 'Plank con tocco alla spalla', 'Plank laterale (per lato)'], r: [20, 60], time: true }
      },
      palestra: {
        squat: { n: 'Gambe', lv: ['Goblet squat con manubrio', 'Leg press', 'Squat con bilanciere'], r: [8, 12], load: 2.5 },
        spinta: { n: 'Spinta', lv: ['Chest press alla macchina', 'Panca piana con manubri', 'Panca piana con bilanciere'], r: [8, 12], load: 2 },
        tirata: { n: 'Tirata', lv: ['Lat machine', 'Rematore al cavo basso', 'Rematore con manubrio'], r: [8, 12], load: 2.5 },
        cerniera: { n: 'Catena posteriore', lv: ['Hip thrust alla macchina o bilanciere', 'Stacco rumeno con manubri'], r: [8, 12], load: 2.5 },
        spalle: { n: 'Spalle', lv: ['Shoulder press alla macchina', 'Lento avanti con manubri'], r: [8, 12], load: 1 },
        core: { n: 'Addome', lv: ['Plank (secondi)', 'Crunch al cavo'], r: [20, 60], time: true }
      }
    },
    // Due sedute che si alternano (A, B, A, B...). 60 minuti: riscaldamento 10, forza 35, condizionamento 10, mobilità 5.
    sessions: {
      A: { n: 'Seduta A', ex: ['squat', 'spinta', 'tirata', 'core'] },
      B: { n: 'Seduta B', ex: ['cerniera', 'spalle', 'tirata', 'spinta'] }
    },
    warmup: ['5 minuti di marcia sul posto o camminata veloce', 'Circonduzioni di spalle e anche, 10 per lato', '1 serie facile del primo esercizio'],
    conditioning: {
      casa: '10 minuti a intervalli: 30 secondi attivi (marcia veloce, step su gradino, jumping jack a basso impatto) e 30 di recupero',
      palestra: '10 minuti di cyclette o ellittica: 1 minuto sostenuto e 1 minuto facile'
    },
    mobility: ['Allungamento flessori dell\'anca, 30 secondi per lato', 'Gatto-mucca, 10 ripetizioni', 'Respirazione lenta a terra, 1 minuto'],
    rest: 90,
    // Abitudini alimentari: una a settimana, a rotazione (indicazioni generali, non un piano dietetico).
    habits: [
      ['Proteine a ogni pasto', 'Una porzione di proteine (carne, pesce, uova, legumi, yogurt greco) a colazione, pranzo e cena.'],
      ['Mezzo piatto di verdure', 'A pranzo e a cena metà del piatto è verdura.'],
      ['Acqua, non calorie liquide', 'Bevande zuccherate e alcol solo nel fine settimana; acqua durante il giorno.'],
      ['Spuntini programmati', 'Se hai fame tra i pasti: frutta, yogurt o frutta secca in porzione, scelti prima.'],
      ['Mangiare con calma', 'Pasti di almeno 15 minuti, senza telefono: ti accorgi prima di essere sazio.'],
      ['Cena entro 2 ore dal sonno', 'Una cena più leggera e non troppo tardi aiuta il sonno e il recupero.'],
      ['Porzioni con la mano', 'Proteine: un palmo. Carboidrati: un pugno. Grassi: un pollice. Verdure: due pugni.'],
      ['Pianifica la spesa', 'Lista della spesa con proteine e verdure per la settimana: meno improvvisazione, meno sgarri.']
    ],
    safety: 'Partendo da sedentario, fai un controllo dal medico prima di aumentare i carichi. Fermati se senti dolore articolare (diverso dalla fatica muscolare).'
  };

  /* ===================== STUDIO ===================== */
  // Ogni materia: unità da 4 settimane; ogni settimana ha le sue sessioni; ogni unità finisce con una verifica.
  // Verifica musica: criteri da superare tutti (li segni tu). Verifica inglese: quiz corretto da Atlas (soglia 70%).
  const S = (t, d, tasks) => ({ t, d, tasks });
  const PIANO = {
    n: 'Pianoforte', ic: 'music', perWeek: 2, dur: 60, level: 'Da zero, con tastiera',
    template: 'Ogni sessione: riscaldamento 10 min · tecnica 15 · lettura 15 · brano 15 · ripasso 5. Usa sempre il metronomo.',
    units: [
      { t: 'Primi passi', g: 'Postura, numeri delle dita, posizione di Do, prime note in chiave di violino e di basso.', weeks: [
        [S('Postura e posizione di Do', 'Mano destra', ['Siediti con avambracci paralleli alla tastiera, dita curve come a tenere una pallina', 'Trova tutti i Do: sono a sinistra dei due tasti neri', 'Numeri delle dita: pollice 1, mignolo 5', 'Do-Re-Mi-Fa-Sol con la destra (dita 1-5), legato, metronomo a 60, 5 minuti']),
         S('Mano sinistra e ritmo', 'Mano sinistra', ['Pentacordo Do-Sol con la sinistra un\'ottava sotto (dita 5-1)', 'Mani separate su e giù, 60 bpm', 'Batti le mani: semiminima (1 tempo), minima (2), semibreve (4)', 'Ripasso mano destra'])],
        [S('Leggere le note', 'Chiave di violino', ['Note Do4-Sol4 sul pentagramma: 10 minuti con carte o app di lettura', 'Inno alla gioia (Beethoven), mano destra, prima frase', 'Suona lento e conta ad alta voce']),
         S('Inno alla gioia', 'Mano destra completa', ['Inno alla gioia con la destra tutto il brano a 60 bpm', 'Pentacordo legato e staccato', 'Lettura: 5 minuti'])],
        [S('Chiave di basso', 'Mano sinistra', ['Note Do3-Sol3 in chiave di basso', 'Sinistra su note lunghe (semibrevi)', 'Inno alla gioia: aggiungi Do o Sol al basso all\'inizio di ogni battuta']),
         S('Mani insieme', 'Coordinazione', ['Pentacordo a mani insieme, moto parallelo, 60 bpm', 'Inno alla gioia mani insieme, prima frase, lentissimo', 'Ripasso lettura'])],
        [S('Fra Martino', 'Nuovo brano', ['Fra Martino con la destra', 'Inno alla gioia a mani insieme', 'Ripasso di tutti gli esercizi']),
         S('Prova della verifica', 'Simulazione', ['Prova ogni criterio della verifica dell\'unità', 'Segna quelli che non riescono ancora e ripetili', 'Quando sei pronto, fai la verifica'])]
      ], test: ['Postura corretta e dita curve per tutta la prova', 'Pentacordo di Do a mani insieme, su e giù, 3 volte a 60 bpm senza errori', 'Leggi 10 note (Do4-Sol4 e Do3-Sol3) in meno di 30 secondi', 'Inno alla gioia a mani insieme (prima frase) a 60 bpm senza fermarti', 'Batti un ritmo con semiminime, minime e semibrevi a tempo col metronomo'] },
      { t: 'Scala di Do e primi accordi', g: 'Passaggio del pollice, scala di Do, accordi Do-Fa-Sol, primo minuetto.', weeks: [
        [S('Passaggio del pollice', 'Scala di Do, destra', ['Diteggiatura 1-2-3-1-2-3-4-5', 'Scala di Do un\'ottava, destra, 50 bpm', 'Lettura: estendi a La4-Do5']),
         S('Scala di Do, sinistra', 'Scala e lettura', ['Diteggiatura 5-4-3-2-1-3-2-1', 'Scala di Do un\'ottava, sinistra, 50 bpm', 'Lettura in chiave di basso: 5 minuti'])],
        [S('Accordi Do, Fa, Sol', 'Sinistra a blocchi', ['Triadi Do-Mi-Sol, Fa-La-Do, Sol-Si-Re', 'Cambi lenti Do-Fa-Sol-Do', 'Scale a 60 bpm']),
         S('Melodia e accompagnamento', 'I-IV-V', ['Melodia semplice con la destra (Inno alla gioia)', 'Accordi Do-Fa-Sol con la sinistra sul primo tempo', 'Mani insieme lento'])],
        [S('Minuetto in Sol', 'Destra, battute 1-8', ['Minuetto in Sol (attribuito a Bach, versione semplificata), destra, battute 1-8', 'Crome: conta 1-e-2-e', 'Scala di Do a 60 bpm']),
         S('Minuetto, sinistra', 'Sinistra, battute 1-8', ['Minuetto con la sinistra, battute 1-8', 'Accordi Do-Fa-Sol puliti', 'Lettura a prima vista: 4 battute'])],
        [S('Minuetto a mani insieme', 'Battute 1-8', ['Mani insieme a 50 bpm', 'Scala di Do mani separate a 70 bpm', 'Ripasso accordi']),
         S('Prova della verifica', 'Simulazione', ['Prova ogni criterio della verifica', 'Ripeti i punti deboli', 'Quando sei pronto, fai la verifica'])]
      ], test: ['Scala di Do, un\'ottava, mani separate a 70 bpm senza errori', 'Accordi Do-Fa-Sol-Do con la sinistra, cambi puliti a 60 bpm', 'Melodia con accompagnamento I-IV-V per 8 battute', 'Minuetto in Sol, battute 1-8, a mani insieme a 50 bpm', 'Leggi e suoni a prima vista 4 battute semplici'] },
      { t: 'Mani indipendenti e crome', g: 'Ritmi diversi tra le mani, crome e punto, brani a due voci.' },
      { t: 'Tonalità di Sol e Fa', g: 'Diesis e bemolle, scale di Sol e Fa, brani in nuove tonalità.' },
      { t: 'Accordi rivoltati e accompagnamento', g: 'Rivolti, giri armonici pop, accompagnare una melodia cantata.' },
      { t: 'Il tuo primo brano completo', g: 'Un brano intero con dinamiche e pedale, da suonare a qualcuno.' }
    ]
  };
  const CHITARRA = {
    n: 'Chitarra', ic: 'music', perWeek: 2, dur: 60, level: 'Conosci qualche accordo',
    template: 'Ogni sessione: riscaldamento 5 min · cambi di accordo 15 · ritmo 15 · tecnica o scala 10 · brano 15.',
    units: [
      { t: 'Accordi aperti solidi', g: 'Gli 8 accordi aperti puliti, cambi veloci, ritmi base a tempo.', weeks: [
        [S('Accordi puliti', 'Controllo', ['Mi, La, Re, Sol, Do, Mi-, La-, Re-: suona corda per corda, ognuna deve suonare', 'Cambi in un minuto: Mi-La e La-Re, annota quanti ne fai', 'Pennata giù in 4/4 a 70 bpm']),
         S('Primo ritmo', 'Ritmo', ['Schema giù-giù-su-su-giù-su a 70 bpm', 'Cambi in un minuto: Sol-Do e Do-Re', 'Sequenza Sol-Re-Mi--Do lenta'])],
        [S('Le coppie difficili', 'Cambi', ['Un minuto ciascuna, due volte: Sol-Do, Do-La-, Mi--Do', 'Sequenza Sol-Re-Mi--Do (il giro di moltissime canzoni pop)', 'Ritmo a 75 bpm']),
         S('3/4 e 6/8', 'Ritmo', ['Ritmo in tre (valzer): giù-su-su', '6/8 base', 'Una canzone a scelta con Sol-Re-Mi--Do'])],
        [S('Stoppato e accenti', 'Tecnica ritmica', ['Palm mute: il palmo appoggiato vicino al ponte', 'Accento sul 2 e sul 4', 'Cambia accordo in anticipo, sull\'ultimo ottavo']),
         S('Primo Fa', 'Nuovo accordo', ['Fa semplificato su 4 corde', 'Sequenza La--Fa-Do-Sol', 'Cambi in un minuto: Do-Fa'])],
        [S('Canzone completa', 'Brano', ['Una canzone a 4 accordi dall\'inizio alla fine senza fermarti', 'Annota i tuoi cambi al minuto', 'Ripasso ritmi']),
         S('Prova della verifica', 'Simulazione', ['Prova ogni criterio', 'Ripeti i punti deboli', 'Quando sei pronto, fai la verifica'])]
      ], test: ['Tutti gli 8 accordi aperti puliti: ogni corda suona', 'Almeno 40 cambi al minuto Sol-Do e Do-Re', 'Ritmo giù-giù-su-su-giù-su a 80 bpm per 2 minuti senza perdere il tempo', 'Una canzone con Sol-Re-Mi--Do dall\'inizio alla fine senza fermarti'] },
      { t: 'Barré e pentatonica', g: 'Il Fa barré, la scala pentatonica minore, i primi assoli e il fingerpicking.', weeks: [
        [S('Verso il barré', 'Tecnica', ['Mini-barré su 2 corde, poi su 4', 'Esercizio di pressione dell\'indice, 5 minuti, con pause', 'Cambi Do-Fa']),
         S('Pentatonica minore', 'Scala', ['Pentatonica minore di La, prima posizione (V tasto), su e giù a 60 bpm', 'Pennata alternata giù-su', 'Ritmo: ripasso'])],
        [S('Fa completo', 'Barré', ['Fa barré al primo tasto: costruiscilo corda per corda', 'Sequenza Do-Fa-Sol', 'Non stringere: usa il peso del braccio']),
         S('Primi assoli', 'Improvvisazione', ['Pentatonica a 70 bpm', 'Bending di mezzo tono sul terzo tasto della corda di Sol', 'Improvvisa 2 minuti su una base in La minore'])],
        [S('Si minore barré', 'Barré forma La-', ['Si- al secondo tasto', 'Sequenza Mi--Si--Do-Re', 'Cambi in un minuto: Sol-Si-']),
         S('Fingerpicking', 'Arpeggio', ['Schema p-i-m-a (pollice, indice, medio, anulare)', 'Su Do, La-, Fa, Sol', 'Lento e regolare, 60 bpm'])],
        [S('Canzone con barré', 'Brano', ['Una canzone con almeno un barré', 'Pentatonica a 80 bpm', 'Improvvisazione 2 minuti']),
         S('Prova della verifica', 'Simulazione', ['Prova ogni criterio', 'Ripeti i punti deboli', 'Quando sei pronto, fai la verifica'])]
      ], test: ['Fa barré completo che suona pulito (almeno 5 corde su 6)', 'Cambio Do-Fa: almeno 25 al minuto', 'Pentatonica minore di La su e giù a 80 bpm, pennata alternata, senza errori', 'Fingerpicking p-i-m-a su 4 accordi per un minuto', 'Un minuto di improvvisazione sulla base con la pentatonica'] },
      { t: 'Ritmi e generi', g: 'Pop, rock, ballad, reggae: ritmi tipici e cambi in velocità.' },
      { t: 'Barré mobili', g: 'Forme Mi e La: ogni accordo in ogni tonalità.' },
      { t: 'Scale e assoli', g: 'Pentatonica completa, scala maggiore, frasi e fraseggio.' },
      { t: 'Repertorio', g: 'Tre brani completi e un tuo arrangiamento.' }
    ]
  };
  const Q = (q, o, a) => ({ q, o, a });
  const INGLESE = {
    n: 'Inglese', ic: 'book', perWeek: 3, dur: 20, level: 'Base (A1-A2) verso B1',
    template: 'Tre sessioni da 20 minuti: 1) grammatica, 2) lessico e ascolto, 3) parlare e scrivere. Leggi sempre ad alta voce.',
    units: [
      { t: 'Present simple e routine', g: 'Parlare della tua giornata, abitudini e orari.', weeks: [
        [S('Present simple', 'Grammatica', ['I work, you work, he/she works: la -s alla terza persona', 'Verbi in -sh, -ch, -o: watches, goes', 'Scrivi 8 frasi su di te']),
         S('La routine', 'Lessico e ascolto', ['20 parole: wake up, get up, have breakfast, commute, start work, have lunch, finish work, go to bed…', 'Ascolta un episodio per principianti (es. BBC Learning English) e ripeti 5 frasi', 'Ripassa le parole ad alta voce']),
         S('La mia giornata', 'Parlare e scrivere', ['Scrivi 6 frasi sulla tua giornata', 'Leggile ad alta voce, poi ripetile senza leggere', 'Registrati: 30 secondi'])],
        [S('Negativa e domande', 'Grammatica', ['I don\'t / she doesn\'t', 'Do you…? Does he…?', '10 frasi: trasforma in negativa e domanda']),
         S('Il lavoro', 'Lessico e ascolto', ['Lessico dell\'ufficio: meeting, email, colleague, deadline, client…', 'Ascolto: un dialogo di lavoro semplice', 'Scrivi 5 frasi sul tuo lavoro']),
         S('Domande e risposte', 'Parlare', ['Rispondi a voce a 8 domande: Do you…? What time do you…?', 'Short answers: Yes, I do / No, he doesn\'t', 'Ripasso lessico'])],
        [S('Avverbi di frequenza', 'Grammatica', ['always, usually, often, sometimes, never', 'Posizione: prima del verbo, dopo be (I am never late)', '8 frasi con gli avverbi']),
         S('Orari e giorni', 'Lessico', ['at 8 o\'clock, on Monday, in the morning, in December', 'Ascolto: orari e appuntamenti', 'Scrivi la tua settimana tipo']),
         S('La mia settimana', 'Parlare', ['Descrivi la tua settimana per un minuto', 'Registrati e riascoltati', 'Correggi 3 errori'])],
        [S('Ripasso', 'Grammatica', ['Rileggi le regole dell\'unità', 'Rifai le frasi in cui sbagliavi', 'Lessico: 10 parole più difficili']),
         S('Mini prova', 'Esercizio', ['Prova la verifica in modalità allenamento', 'Annota gli errori', 'Ripassa i punti deboli']),
         S('Verifica', 'Unità 1', ['Fai la verifica dell\'unità in Atlas: 10 domande, soglia 70%'])]
      ], test: [
        Q('She ___ to work by bus.', ['go', 'goes', 'going'], 1),
        Q('___ you like coffee?', ['Do', 'Does', 'Are'], 0),
        Q('He ___ work on Sundays.', ['don\'t', 'doesn\'t', 'isn\'t'], 1),
        Q('I ___ get up at 7.', ['usually', 'usual', 'am usually'], 0),
        Q('The meeting is ___ Monday.', ['at', 'on', 'in'], 1),
        Q('We have dinner ___ 8 o\'clock.', ['in', 'on', 'at'], 2),
        Q('"How often do you go to the gym?"', ['Twice a week.', 'Yes, I go.', 'In the gym.'], 0),
        Q('My brother ___ TV every evening.', ['watchs', 'watches', 'watching'], 1),
        Q('Where ___ your sister live?', ['do', 'does', 'is'], 1),
        Q('Quale frase è corretta?', ['I never am late.', 'I am never late.', 'Never I am late.'], 1)
      ] },
      { t: 'Present continuous, can, there is', g: 'Descrivere cosa succede ora, la casa, i negozi, le tue abilità.', weeks: [
        [S('Present continuous', 'Grammatica', ['am/is/are + -ing', 'Ora, in questo momento: now, at the moment', '8 frasi su cosa stai facendo']),
         S('La casa', 'Lessico e ascolto', ['Stanze e oggetti della casa', 'Ascolto: descrizione di una casa', 'Descrivi la tua cucina in 5 frasi']),
         S('Cosa vedo', 'Parlare', ['Guarda fuori dalla finestra: descrivi cosa succede', 'Registrati 30 secondi', 'Ripasso'])],
        [S('Simple o continuous?', 'Grammatica', ['Abitudine (I usually drink tea) o adesso (I\'m drinking coffee)', '10 frasi da scegliere', 'Correggi gli errori']),
         S('Negozi e prezzi', 'Lessico', ['Vestiti, taglie, prezzi: How much is it?', 'Ascolto: un dialogo in negozio', 'Numeri e prezzi ad alta voce']),
         S('In negozio', 'Parlare', ['Recita il dialogo del negozio nei due ruoli', 'Can I try it on? Do you have it in…?', 'Ripasso'])],
        [S('Can e can\'t', 'Grammatica', ['Abilità: I can play the guitar', 'Permesso: Can I…?', 'Domande con can']),
         S('Hobby e sport', 'Lessico e ascolto', ['Lessico: hobby, strumenti, sport', 'Ascolto: qualcuno parla dei suoi hobby', 'Scrivi 5 frasi sui tuoi']),
         S('I miei hobby', 'Parlare', ['Parla per un minuto di chitarra, pianoforte e allenamento', 'Registrati', 'Correggi 3 errori'])],
        [S('There is / there are', 'Grammatica', ['There is a…, there are some…', 'some / any', 'Descrivi la tua città']),
         S('Indicazioni', 'Lessico', ['next to, opposite, between, turn left/right, go straight on', 'Ascolto: chiedere indicazioni', 'Disegna una mappa e descrivila']),
         S('Verifica', 'Unità 2', ['Fai la verifica dell\'unità in Atlas: 10 domande, soglia 70%'])]
      ], test: [
        Q('Look! It ___ .', ['rains', 'is raining', 'rain'], 1),
        Q('I ___ a book at the moment.', ['read', 'am reading', 'reads'], 1),
        Q('She usually ___ tea, but today she ___ coffee.', ['drinks / is drinking', 'is drinking / drinks', 'drink / drinking'], 0),
        Q('___ you swim? Yes, I can.', ['Do', 'Can', 'Are'], 1),
        Q('There ___ two chairs in the kitchen.', ['is', 'are', 'be'], 1),
        Q('Is there ___ milk in the fridge?', ['some', 'any', 'a'], 1),
        Q('I\'d like ___ apples, please.', ['any', 'some', 'a'], 1),
        Q('How much ___ this jacket?', ['is', 'are', 'cost'], 0),
        Q('He can ___ the guitar.', ['plays', 'play', 'playing'], 1),
        Q('Turn left and the bank is ___ the supermarket.', ['next to', 'next', 'near of'], 0)
      ] },
      { t: 'Past simple', g: 'Raccontare il passato: verbi regolari e irregolari più comuni.' },
      { t: 'Il futuro', g: 'going to, will e present continuous per i programmi.' },
      { t: 'Confronti ed esperienze', g: 'Comparativi, superlativi e present perfect di base.' },
      { t: 'Verso il B1', g: 'Conversazioni pratiche, email, ascolti autentici.' }
    ]
  };
  return { fit: FIT, edu: { piano: PIANO, chitarra: CHITARRA, inglese: INGLESE } };
})();
