/* Atlas · Crescita: i corsi (pianoforte, chitarra, inglese).
   Solo contenuti statici scritti a mano. Formato di una lezione:
   {id, t, min, intro, blocks:[...], check:[...]}
   Blocchi: p (spiegazione), kb (tastiera), staff (pentagramma), chord (diagramma accordo), table, tip,
            ex (esercizio con metronomo o timer), drill (lettura delle note), say (frase inglese da ascoltare),
            vocab (lessico con ascolto), onemin (cambi in un minuto con contatore).
   Controlli: {q, o:[...], a} scelta multipla, {q, fill:'risposta|alternativa'} completamento. */
window.COURSES = (() => {
  const P = (x, h) => ({ k: 'p', x, h }), TIP = x => ({ k: 'tip', x }), TB = (rows, h) => ({ k: 'table', rows, h });
  const KB = (from, to, marks, cap) => ({ k: 'kb', from, to, marks, cap });
  const ST = (clef, notes, cap, names) => ({ k: 'staff', clef, notes, cap, names });
  const EX = (t, x, o) => ({ k: 'ex', t, x, ...(o || {}) });
  const DR = (clef, pool, n) => ({ k: 'drill', clef, pool, n: n || 10 });
  const CH = (name, frets, fingers, cap) => ({ k: 'chord', name, frets, fingers, cap });
  const OM = (a, b, goal) => ({ k: 'onemin', a, b, goal });
  const SAY = (en, it) => ({ k: 'say', en, it }), VOC = list => ({ k: 'vocab', list });
  const M = (q, o, a) => ({ q, o, a }), F = (q, fill) => ({ q, fill });
  const LS = (notes, t, x, bpm, pass) => ({ k: 'listen', mode: 'seq', notes, t, x, bpm, pass }), LP = (pool, n, x, pass) => ({ k: 'listen', mode: 'play', pool, n, x, pass }),
        LC = (chords, t, x, pass) => ({ k: 'listen', mode: 'chords', chords, t, x, pass }), LR = (bpm, beats, sub, t, x, pass) => ({ k: 'listen', mode: 'rhythm', bpm, beats, sub, t, x, pass }), TUN = { k: 'listen', mode: 'tuner', x: 'Suona una corda a vuoto alla volta, dalla 6ª alla 1ª: Mi, La, Re, Sol, Si, Mi. Gira la chiavetta finché la barra resta al centro.' };

  /* ============================== PIANOFORTE ============================== */
  const piano = {
    n: 'Pianoforte', teacher: { name: 'Clara', role: 'la tua maestra di pianoforte', hello: 'Ciao, sono Clara. Partiamo da zero e andiamo piano, nel senso buono: poche cose, fatte bene, ogni volta. Tieni la tastiera accesa e il telefono appoggiato sul leggio.' },
    level: 'Da zero, con tastiera', perWeek: 2, dur: 60,
    modules: [
      { t: 'Primi passi', g: 'La tastiera, la postura, la posizione di Do, le prime note sul pentagramma e il tuo primo brano a mani insieme.', lessons: [
        { id: 'p1', t: 'La tastiera e la postura', min: 45,
          intro: 'Oggi non suoniamo ancora una melodia: impariamo a orientarci sulla tastiera e a sederci bene. Sembra poco, ma è la base di tutto.',
          blocks: [
            P('I tasti neri sono divisi in **gruppi di due e di tre**, che si ripetono per tutta la tastiera. È la tua mappa: grazie a loro trovi qualunque nota senza contare.', 'Come leggere la tastiera'),
            P('Il **Do** è sempre il tasto bianco **subito a sinistra del gruppo di due tasti neri**. Da un Do al successivo ci sono 7 tasti bianchi: Do, Re, Mi, Fa, Sol, La, Si. Questa distanza si chiama **ottava**.'),
            KB('C3', 'C5', { C3: 'Do', C4: 'Do', C5: 'Do' }, 'I Do evidenziati. Quello al centro della tastiera è il Do centrale: qui lo chiamiamo Do4, come nella notazione internazionale (alcuni metodi italiani lo chiamano Do3).'),
            P('Siediti al centro della tastiera, all\'altezza del Do centrale. Gli **avambracci sono paralleli al pavimento**, i gomiti leggermente davanti al busto, le spalle rilassate. Le **dita sono curve**, come se tenessi una pallina da tennis nel palmo: suoni con il polpastrello, non con il piatto del dito.', 'La postura'),
            P('Ogni dito ha un numero, uguale per le due mani: **pollice 1, indice 2, medio 3, anulare 4, mignolo 5**. Sugli spartiti per principianti i numeri sopra le note ti dicono quale dito usare.', 'I numeri delle dita'),
            TB([['Dito', 'Numero'], ['Pollice', '1'], ['Indice', '2'], ['Medio', '3'], ['Anulare', '4'], ['Mignolo', '5']]),
            EX('Trova tutti i Do', 'Partendo dal tasto più a sinistra, suona tutti i Do della tastiera con il dito 3 della mano destra. Poi torna indietro con la sinistra. Guarda i gruppi di due tasti neri, non contare.', { min: 3 }),
            EX('Do, Mi, Sol ovunque', 'Ora trova tutti i Mi (tra i due tasti neri, a destra) e tutti i Sol (dentro il gruppo di tre, primo spazio). Suonali lentamente, uno al secondo.', { bpm: 60, min: 4 }),
            LS(['C3', 'C4', 'C5'], 'Suona i tre Do', 'Dal grave all\'acuto: Do3, Do centrale, Do5. Uno alla volta, lascia suonare ogni nota. Appoggia il telefono vicino alla tastiera.', 0, 100),
            EX('Controllo della postura', 'Appoggia la mano destra sui tasti da Do a Sol, un dito per tasto. Controlla: polso dritto, dita curve, unghie che non toccano i tasti. Tieni la posizione 30 secondi, rilassa, ripeti 5 volte.', { min: 3 }),
            TIP('Se dopo qualche minuto senti tensione al polso o alle spalle, fermati e scuoti le mani. Suonare non deve mai far male.')
          ],
          check: [M('Dove si trova il Do sulla tastiera?', ['A sinistra del gruppo di due tasti neri', 'A destra del gruppo di tre tasti neri', 'Tra due tasti neri qualsiasi'], 0), M('Quante note bianche ci sono in un\'ottava?', ['5', '7', '12'], 1), M('Che numero ha il pollice?', ['1', '5', '0'], 0), M('Come devono essere le dita?', ['Tese e piatte', 'Curve, si suona con il polpastrello', 'Sollevate il più possibile'], 1)] },
        { id: 'p2', t: 'La posizione di Do, mano destra', min: 50,
          intro: 'Ora le cinque dita della destra trovano casa: è la posizione di Do, da cui partono i primi brani.',
          blocks: [
            P('Metti il **pollice destro sul Do centrale** e le altre dita sui tasti bianchi successivi: indice sul Re, medio sul Mi, anulare sul Fa, mignolo sul Sol. Un dito per tasto: è la **posizione di Do**.', 'Cinque dita, cinque note'),
            KB('C4', 'A4', { C4: '1', D4: '2', E4: '3', F4: '4', G4: '5' }, 'Mano destra in posizione di Do: i numeri sono le dita.'),
            P('Suonare **legato** significa che una nota finisce esattamente quando inizia la successiva: il dito si alza nello stesso istante in cui il dito dopo abbassa il tasto. Il suono deve essere continuo, come una linea.', 'Legato'),
            P('Il **metronomo** dà il tempo: ogni clic è una pulsazione. All\'inizio lo usi lento, a 60 clic al minuto (uno al secondo). Una nota per clic.'),
            EX('Pentacordo su e giù', 'Do-Re-Mi-Fa-Sol-Fa-Mi-Re-Do, una nota per clic, legato. Ripeti 5 volte. Se sbagli, rallenta: la precisione viene prima della velocità.', { bpm: 60, min: 6 }),
            EX('Indipendenza delle dita', 'Suona 1-3, 2-4, 3-5 e ritorno (Do-Mi, Re-Fa, Mi-Sol). Le dita che non suonano restano appoggiate sui tasti, senza alzarsi.', { bpm: 60, min: 5 }),
            LS(['C4', 'D4', 'E4', 'F4', 'G4', 'F4', 'E4', 'D4', 'C4'], 'Pentacordo a tempo', 'Dopo il conto di quattro, una nota per lampeggio. Atlas controlla le note e quanto sei regolare.', 60, 90),
            EX('Forte e piano', 'Suona il pentacordo prima forte (dita più pesanti) poi piano (leggero). Lo stesso tasto può suonare in tanti modi: è il bello del pianoforte.', { bpm: 60, min: 4 }),
            TIP('Guarda le mani il meno possibile: prova a suonare il pentacordo a occhi chiusi. Le dita sanno dove andare più di quanto pensi.')
          ],
          check: [M('Nella posizione di Do, quale dito suona il Fa?', ['3', '4', '5'], 1), M('Cosa significa legato?', ['Suonare staccando ogni nota', 'Le note si collegano senza silenzi tra una e l\'altra', 'Suonare due note insieme'], 1), M('A 60 bpm, ogni clic del metronomo dura…', ['mezzo secondo', 'un secondo', 'due secondi'], 1)] },
        { id: 'p3', t: 'Mano sinistra e i primi ritmi', min: 50,
          intro: 'La sinistra fa la stessa posizione, ma a specchio. E iniziamo a contare: la musica è fatta di note e di tempo.',
          blocks: [
            P('La sinistra va un\'ottava sotto: **mignolo sul Do3**, anulare sul Re, medio sul Mi, indice sul Fa, **pollice sul Sol**. Le dita sono le stesse, ma invertite: è come uno specchio.', 'Posizione di Do, mano sinistra'),
            KB('C3', 'A3', { C3: '5', D3: '4', E3: '3', F3: '2', G3: '1' }, 'Mano sinistra in posizione di Do.'),
            P('Ogni nota dura un certo numero di **tempi** (i clic del metronomo). Le tre durate di oggi:', 'Le durate'),
            TB([['Figura', 'Tempi', 'Come contare'], ['Semiminima', '1', 'UNO'], ['Minima', '2', 'UNO-due'], ['Semibreve', '4', 'UNO-due-tre-quattro']]),
            EX('Pentacordo sinistro', 'Do-Re-Mi-Fa-Sol e ritorno con la sinistra, legato, una nota per clic. 5 volte.', { bpm: 60, min: 5 }),
            LS(['C3', 'D3', 'E3', 'F3', 'G3', 'F3', 'E3', 'D3', 'C3'], 'Pentacordo sinistro a tempo', 'Mano sinistra, una nota per lampeggio, legato.', 60, 90),
            EX('Batti il ritmo', 'Batti le mani contando ad alta voce: 4 semiminime (UNO UNO UNO UNO), 2 minime (UNO-due UNO-due), 1 semibreve (UNO-due-tre-quattro). Ripeti la sequenza 4 volte senza perdere il tempo.', { bpm: 60, min: 4 }),
            EX('Ritmo con le note', 'Con la destra suona Do-Re-Mi-Fa-Sol: prima tutte semiminime, poi tutte minime (tieni ogni nota 2 clic), poi semibrevi. Conta ad alta voce.', { bpm: 60, min: 6 }),
            TIP('Contare ad alta voce sembra infantile, ma è il trucco dei professionisti per non correre.')
          ],
          check: [M('Nella posizione di Do della sinistra, il pollice suona…', ['Do', 'Sol', 'Mi'], 1), M('Quanti tempi dura una minima?', ['1', '2', '4'], 1), M('Quanti tempi dura una semibreve?', ['2', '3', '4'], 2), F('Una semiminima dura ___ tempo (scrivi il numero).', '1|uno')] },
        { id: 'p4', t: 'Il pentagramma: la chiave di violino', min: 50,
          intro: 'Impariamo a leggere: le note scritte non sono un codice segreto, sono una mappa. Oggi la mano destra.',
          blocks: [
            P('Il **pentagramma** è fatto di 5 linee e 4 spazi. Più la nota è in alto, più è acuta. All\'inizio c\'è la **chiave di violino**, che si usa per la mano destra: la sua spirale si avvolge attorno alla seconda linea, che è il **Sol**.', 'Cinque linee'),
            ST('treble', ['C4', 'D4', 'E4', 'F4', 'G4'], 'Le note della posizione di Do. Il Do centrale sta su un taglio addizionale sotto il pentagramma.', true),
            P('Le note si alternano: **linea, spazio, linea, spazio**. Il Do4 è su una lineetta sotto il pentagramma, il Re è appena sotto la prima linea, il **Mi sulla prima linea**, il Fa nel primo spazio, il **Sol sulla seconda linea**.'),
            TIP('Trucco: impara a memoria due note "àncora", il Mi (prima linea) e il Sol (seconda linea). Le altre le trovi contando da lì.'),
            DR('treble', ['C4', 'D4', 'E4', 'F4', 'G4'], 10),
            LP(['C4', 'D4', 'E4', 'F4', 'G4'], 10, 'Ora al contrario: Atlas ti mostra la nota e tu la **suoni**. È la lettura vera, quella che userai con gli spartiti.', 90),
            EX('Scrivi a mano', 'Disegna un pentagramma su un foglio e scrivi Do-Re-Mi-Fa-Sol. Scrivere aiuta a ricordare.', { min: 5 })
          ],
          check: [M('Quale nota sta sulla prima linea in chiave di violino?', ['Do', 'Mi', 'Sol'], 1), M('Quale nota sta sulla seconda linea?', ['Sol', 'Fa', 'La'], 0), M('Dove sta il Do centrale?', ['Sul primo spazio', 'Su un taglio addizionale sotto il pentagramma', 'Sulla terza linea'], 1)] },
        { id: 'p5', t: 'Il tuo primo brano: Inno alla gioia', min: 55,
          intro: 'È il momento: la melodia di Beethoven sta tutta nelle cinque dita della destra. Andiamo frase per frase.',
          blocks: [
            P('L\'**Inno alla gioia** (Beethoven, 1824) usa solo le note da Do a Sol: perfetto per la posizione di Do. Ogni nota dura un tempo, tranne quelle segnate "lunga" (due tempi).', 'Il brano'),
            ST('treble', ['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4'], 'Prima frase, parte 1: Mi Mi Fa Sol · Sol Fa Mi Re', true),
            ST('treble', ['C4', 'C4', 'D4', 'E4', 'E4', 'D4', 'D4'], 'Prima frase, parte 2: Do Do Re Mi · Mi Re Re (lunga)', true),
            TB([['Note', 'Dita'], ['Mi Mi Fa Sol', '3 3 4 5'], ['Sol Fa Mi Re', '5 4 3 2'], ['Do Do Re Mi', '1 1 2 3'], ['Mi Re Re (lunga)', '3 2 2']], 'Diteggiatura'),
            EX('Parte 1, lenta', 'Suona solo la parte 1 (Mi Mi Fa Sol Sol Fa Mi Re), una nota per clic. 5 volte senza errori prima di andare avanti.', { bpm: 60, min: 8 }),
            EX('Parte 2', 'Ora la parte 2 (Do Do Re Mi Mi Re Re). L\'ultimo Re dura due clic.', { bpm: 60, min: 8 }),
            LS(['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4', 'C4', 'C4', 'D4', 'E4', 'E4', 'D4', 'D4'], 'Inno alla gioia, prima frase', 'Una nota per lampeggio (l\'ultimo Re puoi tenerlo lungo). Atlas segue la melodia e ti dice dove inciampi.', 60, 90),
            EX('Tutta la frase', 'Unisci le due parti. Poi la seconda frase è quasi uguale: cambia solo la fine, "Re Do Do (lunga)".', { bpm: 60, min: 10 }),
            TIP('Se inciampi sempre nello stesso punto, suona solo quelle 2-3 note dieci volte. Poi rimettile nel brano.')
          ],
          check: [M('Con quale dito suoni il Sol nella posizione di Do?', ['3', '4', '5'], 2), M('La prima frase inizia con…', ['Do Do Re Mi', 'Mi Mi Fa Sol', 'Sol Fa Mi Re'], 1), M('Come finisce la seconda frase?', ['Re Do Do (lunga)', 'Mi Re Re (lunga)', 'Sol Sol Sol'], 0)] },
        { id: 'p6', t: 'Il pentagramma: la chiave di basso', min: 50,
          intro: 'La sinistra ha la sua chiave. Sembra un altro alfabeto, ma con due note àncora diventa facile.',
          blocks: [
            P('Per la mano sinistra si usa la **chiave di basso**: i due puntini circondano la quarta linea, che è il **Fa**. Le note della sinistra in posizione di Do (Do3-Sol3) stanno nella metà alta del pentagramma.', 'La chiave di Fa'),
            ST('bass', ['C3', 'D3', 'E3', 'F3', 'G3'], 'Do3 nel secondo spazio, Re3 sulla terza linea, Mi3 nel terzo spazio, Fa3 sulla quarta linea, Sol3 nel quarto spazio.', true),
            TIP('Note àncora per la chiave di basso: il **Fa sulla quarta linea** (dove ci sono i due puntini) e il **Do nel secondo spazio**.'),
            DR('bass', ['C3', 'D3', 'E3', 'F3', 'G3'], 10),
            LP(['C3', 'D3', 'E3', 'F3', 'G3'], 10, 'Atlas mostra una nota in chiave di basso, tu la suoni con la sinistra.', 90),
            EX('Note lunghe', 'Con la sinistra suona Do3-Sol3-Do3-Sol3, ognuna lunga quattro tempi (semibrevi). Ascolta il suono finché non si spegne.', { bpm: 60, min: 5 })
          ],
          check: [M('In chiave di basso, quale nota è sulla quarta linea?', ['Fa', 'Sol', 'Do'], 0), M('Dove sta il Do3 in chiave di basso?', ['Nel secondo spazio', 'Sulla prima linea', 'Sopra il pentagramma'], 0), M('La chiave di basso si usa per…', ['la mano destra', 'la mano sinistra', 'il metronomo'], 1)] },
        { id: 'p7', t: 'Mani insieme', min: 55,
          intro: 'Il momento più difficile per tutti: due mani che fanno cose insieme. Lo dividiamo in passi piccolissimi.',
          blocks: [
            P('**Moto parallelo**: le due mani si muovono nella stessa direzione (destra Do-Re-Mi, sinistra Do-Re-Mi un\'ottava sotto). Le dita però sono diverse: la destra parte dal pollice, la sinistra dal mignolo.', 'Due modi di muoversi'),
            P('**Moto contrario**: le mani partono dal Do e si allontanano (destra sale, sinistra scende). Qui le dita sono uguali nelle due mani: 1 con 1, 2 con 2. È più facile di quanto sembri.'),
            KB('C3', 'G4', { C3: '5', D3: '4', E3: '3', F3: '2', G3: '1', C4: '1', D4: '2', E4: '3', F4: '4', G4: '5' }, 'Entrambe le mani in posizione di Do.'),
            EX('Moto contrario', 'Pollici sui Do, dita 1-2-3-4-5 e ritorno, mani insieme. È il più naturale: inizia da qui.', { bpm: 50, min: 6 }),
            EX('Moto parallelo', 'Destra da Do4 con il pollice, sinistra da Do3 con il mignolo: salite insieme fino a Sol e tornate. Lento.', { bpm: 50, min: 8 }),
            EX('Inno alla gioia con il basso', 'Suona la prima frase con la destra. Con la sinistra aggiungi solo un Do3 lungo all\'inizio di ogni gruppo di quattro note. Poi prova con un Sol3 sotto "Sol Fa Mi Re".', { bpm: 50, min: 10 }),
            TIP('Se le mani "si confondono", suona prima solo il punto dove si incontrano, lentissimo. Il cervello impara la coordinazione con le ripetizioni, non con lo sforzo.')
          ],
          check: [M('Nel moto contrario partendo dai Do, le dita delle due mani sono…', ['uguali (1 con 1, 2 con 2)', 'opposte (1 con 5)', 'casuali'], 0), M('Nel moto parallelo le mani…', ['vanno in direzioni opposte', 'vanno nella stessa direzione', 'restano ferme'], 1), M('Quando le mani si confondono conviene…', ['accelerare', 'rallentare e isolare il punto difficile', 'suonare solo la destra per sempre'], 1)] },
        { id: 'p8', t: 'Fra Martino e ripasso', min: 55,
          intro: 'Ultima lezione del modulo: un nuovo brano che usa le due mani e un ripasso di tutto per prepararti alla verifica.',
          blocks: [
            P('**Fra Martino** usa la destra in posizione di Do più due note fuori posizione: il **La** (sposta il mignolo di un tasto) e un **Sol basso**, che suoni con il pollice della sinistra.', 'Il brano'),
            TB([['Frase', 'Note (ognuna ripetuta 2 volte)'], ['1', 'Do Re Mi Do'], ['2', 'Mi Fa Sol (lunga)'], ['3', 'Sol La Sol Fa Mi Do'], ['4', 'Do · Sol basso (sinistra) · Do (lunga)']]),
            EX('Frasi 1 e 2', 'Due volte ciascuna, una nota per clic. Sol lungo = due clic.', { bpm: 60, min: 8 }),
            EX('Frase 3', 'Sol La Sol Fa Mi Do: quando arrivi al La, allunga il mignolo e poi rientra.', { bpm: 60, min: 8 }),
            EX('Frase 4 con la sinistra', 'Do (destra, pollice) · Sol3 (sinistra, pollice) · Do (destra, lungo). Le due mani si passano la melodia.', { bpm: 60, min: 6 }),
            LS(['C4', 'D4', 'E4', 'C4', 'C4', 'D4', 'E4', 'C4', 'E4', 'F4', 'G4', 'E4', 'F4', 'G4'], 'Fra Martino, prime due frasi', 'Atlas ascolta le prime due frasi, due volte ciascuna. Senza metronomo: suona al tuo passo, ma senza fermarti.', 0, 90),
            EX('Prova generale', 'Rifai tutto quello che chiede la verifica del modulo: pentacordo a mani insieme, lettura delle note, Inno alla gioia a mani insieme. Segna quello che non va ancora e ripetilo.', { min: 15 })
          ],
          check: [M('In Fra Martino, il La si suona…', ['spostando il mignolo destro di un tasto', 'con la sinistra', 'non c\'è il La'], 0), M('Il Sol basso dell\'ultima frase si suona con…', ['il pollice della sinistra', 'il mignolo della destra', 'l\'indice destro'], 0), M('Prima della verifica conviene…', ['saltare il ripasso', 'rifare le prove e ripetere i punti deboli', 'suonare più veloce possibile'], 1)] }
      ],
        test: { quiz: [M('Il Do è…', ['a sinistra dei due tasti neri', 'a destra dei tre tasti neri', 'tra Mi e Fa'], 0), M('Una minima dura…', ['1 tempo', '2 tempi', '4 tempi'], 1), M('Nella chiave di violino, sulla seconda linea c\'è…', ['Mi', 'Sol', 'Si'], 1), M('Nella chiave di basso, sulla quarta linea c\'è…', ['Fa', 'Do', 'Re'], 0), M('Moto contrario dai Do: dita…', ['uguali nelle due mani', 'opposte', 'qualsiasi'], 0)],
          drill: { clef: 'mix', pool: ['C4', 'D4', 'E4', 'F4', 'G4', 'C3', 'D3', 'E3', 'F3', 'G3'], n: 10, min: 8 },
          listen: [LS(['C4', 'D4', 'E4', 'F4', 'G4', 'F4', 'E4', 'D4', 'C4'], 'Pentacordo, mano destra', 'A tempo, dopo il conto.', 60, 85), LS(['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4', 'C4', 'C4', 'D4', 'E4', 'E4', 'D4', 'D4'], 'Inno alla gioia, prima frase', 'A tempo, dopo il conto.', 60, 85), LP(['C4', 'D4', 'E4', 'F4', 'G4', 'C3', 'D3', 'E3', 'F3', 'G3'], 10, 'Leggi e suona: 10 note.', 80)],
          practical: ['Postura corretta e dita curve per tutta la prova', 'Pentacordo a mani insieme (moto parallelo), su e giù, 3 volte a 60 bpm senza errori', 'Inno alla gioia, prima frase, a mani insieme con il basso, senza fermarti', 'Fra Martino dall\'inizio alla fine senza fermarti'] } },
      { t: 'Scala di Do e primi accordi', g: 'Passaggio del pollice, scala di Do, accordi Do-Fa-Sol, primo minuetto.' },
      { t: 'Mani indipendenti e crome', g: 'Ritmi diversi tra le mani, crome e punto, brani a due voci.' },
      { t: 'Tonalità di Sol e Fa', g: 'Diesis e bemolle, scale di Sol e Fa, brani in nuove tonalità.' },
      { t: 'Accordi rivoltati e accompagnamento', g: 'Rivolti, giri armonici pop, accompagnare una melodia cantata.' },
      { t: 'Il tuo primo brano completo', g: 'Un brano intero con dinamiche e pedale, da suonare a qualcuno.' }
    ]
  };

  /* ============================== CHITARRA ============================== */
  // corde dalla 6a (Mi basso) alla 1a (Mi cantino): -1 = non suonare, 0 = a vuoto
  const CHORDS = {
    'Mi': [[0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]], 'La': [[-1, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]], 'Re': [[-1, -1, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]],
    'Sol': [[3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]], 'Do': [[-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]], 'Mi-': [[0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]],
    'La-': [[-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]], 'Re-': [[-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]], 'Fa': [[-1, -1, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1]]
  };
  const C = (n, cap) => CH(n, CHORDS[n][0], CHORDS[n][1], cap), CS = names => ({ k: 'chords', list: names.map(n => [n, CHORDS[n][0], CHORDS[n][1]]) });
  const chitarra = {
    n: 'Chitarra', teacher: { name: 'Leo', role: 'il tuo maestro di chitarra', hello: 'Ciao, sono Leo. Qualche accordo lo sai già: bene, partiamo da lì e lo rendiamo solido. Accorda la chitarra prima di ogni lezione: un\'app accordatore gratuita va benissimo.' },
    level: 'Conosci qualche accordo', perWeek: 2, dur: 60,
    modules: [
      { t: 'Accordi aperti solidi', g: 'Gli 8 accordi aperti che suonano puliti, cambi veloci, i ritmi base e il giro più usato del pop.', lessons: [
        { id: 'g1', t: 'Leggere gli accordi e suonarli puliti', min: 50,
          intro: 'Prima di andare veloci, facciamo un controllo: ogni accordo deve suonare pulito, corda per corda. È la cosa che distingue chi "strimpella" da chi suona.',
          blocks: [
            P('Prima di tutto: una chitarra scordata fa suonare male anche gli accordi giusti. Ogni lezione inizia accordando.', 'Accordatura'),
            TUN,
            P('Un diagramma è la tastiera vista di fronte, con la chitarra in piedi: le **linee verticali sono le corde** (a sinistra il Mi basso, la 6ª, a destra il Mi cantino, la 1ª), le **orizzontali i tasti**. La linea spessa in alto è il capotasto.', 'Come si legge un diagramma'),
            P('I **pallini** dicono dove premere e il numero dentro dice **quale dito**: 1 indice, 2 medio, 3 anulare, 4 mignolo. Il **cerchio vuoto** sopra una corda = suonala a vuoto. La **×** = non suonarla.'),
            C('Sol', 'Sol: medio al 3° tasto del Mi basso, indice al 2° della corda di La, anulare al 3° del Mi cantino. Le tre corde centrali a vuoto.'),
            P('Gli 8 accordi aperti che userai sempre. Due sono maggiori "luminosi" (Mi, La, Re, Sol, Do), tre sono minori "malinconici" (Mi-, La-, Re-): il segno **-** vuol dire minore.', 'La tua base'),
            CS(['Mi', 'La', 'Re', 'Sol', 'Do', 'Mi-', 'La-', 'Re-']),
            P('Perché un accordo suoni pulito: **punta delle dita**, dita **vicine al tasto** (non al centro), **pollice dietro il manico** all\'altezza del medio, polso morbido. Se una corda "frigge", di solito il dito è lontano dal tasto o un altro dito la tocca.', 'Le regole del suono pulito'),
            EX('Controllo corda per corda', 'Per ognuno degli 8 accordi: premi, poi suona una corda alla volta dalla più grave. Ogni corda deve suonare chiara. Se una non suona, aggiusta quel dito e riprova. Segna gli accordi "difficili".', { min: 15 }),
            LC(['Mi', 'La', 'Re', 'Sol', 'Do', 'Mi-', 'La-', 'Re-'], 'Gli 8 accordi', 'Una pennata decisa per accordo, nell\'ordine, lasciando suonare. Atlas riconosce l\'accordo dalle note che sente.', 85),
            EX('Premi e rilascia', 'Forma l\'accordo, suonalo, poi rilascia le dita sollevandole di 1 cm e riformalo. 10 volte per accordo, su quelli difficili. Allena la memoria delle dita.', { min: 10 }),
            TIP('Il dolore ai polpastrelli nelle prime settimane è normale e passa con i calli. Il dolore al polso no: rilassa il pollice e non stringere.')
          ],
          check: [M('Nel diagramma, la × sopra una corda significa…', ['suonala a vuoto', 'non suonarla', 'premila al 1° tasto'], 1), M('Il numero 3 nel pallino indica…', ['il 3° tasto', 'l\'anulare', 'la 3ª corda'], 1), M('Una corda "frigge" spesso perché…', ['il dito è lontano dal tasto', 'la chitarra è nuova', 'il plettro è morbido'], 0), M('Il segno "-" dopo il nome (es. La-) vuol dire…', ['maggiore', 'minore', 'senza basso'], 1)] },
        { id: 'g2', t: 'Cambi veloci: il metodo del minuto', min: 50,
          intro: 'La differenza tra un principiante e uno che suona canzoni sono i cambi. Oggi impari come allenarli e inizi a misurarli.',
          blocks: [
            P('Tre trucchi che usano tutti i chitarristi: **1) dita àncora**, se un dito sta nello stesso posto in due accordi, non alzarlo; **2) movimento minimo**, le dita restano vicine alle corde; **3) guarda avanti**, pensa al prossimo accordo mentre suoni quello attuale.', 'Come si cambia accordo'),
            P('Il **metodo del minuto**: avvii un timer di 60 secondi e passi da un accordo all\'altro il più velocemente possibile, suonando ogni volta tutte le corde. Conti i cambi. È noioso, ma è l\'esercizio che fa progredire di più in assoluto, e i numeri ti mostrano i progressi.', 'Il metodo del minuto'),
            OM('Mi', 'La', 40), OM('La', 'Re', 40),
            LC(['Mi', 'La', 'Mi', 'La', 'Re', 'La', 'Re', 'La'], 'Cambi riconosciuti', 'Una pennata per accordo, senza fretta: conta che ogni accordo sia giusto prima di cambiare.', 85),
            EX('Lentissimo e pulito', 'Prima del minuto: cambia tra Mi e La 10 volte lentamente, controllando che tutte le corde suonino. La velocità arriva da sola.', { min: 5 }),
            TIP('Annota sempre il risultato: tra qualche settimana guarderai i numeri e non crederai a quanto sei migliorato.')
          ],
          check: [M('Un "dito àncora" è…', ['un dito che resta fermo tra due accordi', 'il pollice dietro il manico', 'il mignolo'], 0), M('Durante il minuto conti…', ['le pennate', 'i cambi completi', 'gli errori'], 1), M('Prima di andare veloce conviene…', ['saltare il riscaldamento', 'fare qualche cambio lento e pulito', 'non usare il timer'], 1)] },
        { id: 'g3', t: 'Il ritmo: pennate a tempo', min: 50,
          intro: 'Un accordo giusto con il ritmo sbagliato suona peggio di un accordo un po\' sporco a tempo. Oggi il braccio destro.',
          blocks: [
            P('Il braccio destro si muove **sempre**, come un pendolo: giù su ogni battito, su a metà tra un battito e l\'altro. Quando "salti" una pennata, il braccio passa sopra le corde senza toccarle. È il segreto per non perdere il tempo.', 'Il pendolo'),
            TB([['Conta', '1', 'e', '2', 'e', '3', 'e', '4', 'e'], ['Braccio', '↓', '↑', '↓', '↑', '↓', '↑', '↓', '↑'], ['Schema base', '↓', '', '↓', '↑', '', '↑', '↓', '↑']], 'Lo schema giù-giù-su-su-giù-su'),
            P('Lo schema della tabella (**giù, giù-su, su-giù-su**) è il ritmo più usato nel pop acustico. Contalo ad alta voce: "UNO, DUE-e, e-QUATTRO-e".'),
            EX('Solo giù', 'Accordo di Sol, solo pennate giù, una per clic. 2 minuti senza fermarti.', { bpm: 70, min: 3 }),
            EX('Il pendolo', 'Giù e su continui (otto pennate per battuta), sempre sul Sol. Il braccio non si ferma mai.', { bpm: 70, min: 4 }),
            LR(70, 16, 1, 'Pennate giù a tempo', 'Dopo il conto di quattro, una pennata giù per lampeggio, 16 volte. Atlas misura quanto sei preciso sul battito.', 85),
            LR(70, 16, 2, 'Il pendolo a tempo', 'Giù e su continui: due pennate per battito, 16 in tutto.', 80),
            EX('Lo schema base', 'Giù, giù-su, su-giù-su su un solo accordo. Quando è stabile, cambia accordo ogni 2 battute: Sol, Do.', { bpm: 70, min: 10 }),
            TIP('Se perdi il tempo, rallenta il metronomo di 10. Meglio lento e regolare che veloce e traballante.')
          ],
          check: [M('Il braccio che pennella…', ['si ferma quando non suona', 'si muove sempre, come un pendolo', 'va solo verso il basso'], 1), M('Le pennate su cadono…', ['sui battiti', 'a metà tra i battiti (sulle "e")', 'solo sul 4'], 1), M('Se perdi il tempo conviene…', ['accelerare', 'rallentare il metronomo', 'togliere il metronomo'], 1)] },
        { id: 'g4', t: 'Il giro pop: Sol, Re, Mi-, Do', min: 55,
          intro: 'Quattro accordi, migliaia di canzoni. Oggi impari il giro più famoso della musica pop.',
          blocks: [
            P('Il giro **Sol - Re - Mi- - Do** (in teoria I - V - vi - IV) è alla base di un\'enorme quantità di canzoni pop, rock e italiane. Imparato questo, puoi accompagnarne moltissime.', 'Perché proprio questi quattro'),
            CS(['Sol', 'Re', 'Mi-', 'Do']),
            P('Le coppie difficili sono **Sol → Re** e **Mi- → Do**. Tra Mi- e Do c\'è un trucco: le dita si spostano "in blocco" di una corda verso il basso.'),
            OM('Sol', 'Re', 40), OM('Mi-', 'Do', 40),
            LC(['Sol', 'Re', 'Mi-', 'Do', 'Sol', 'Re', 'Mi-', 'Do'], 'Il giro, due volte', 'Una pennata per accordo: Atlas verifica che ogni accordo del giro sia quello giusto.', 85),
            EX('Il giro a 4 tempi', 'Sol (4 pennate giù), Re (4), Mi- (4), Do (4). Ripeti il giro 8 volte senza fermarti.', { bpm: 70, min: 6 }),
            EX('Il giro con lo schema', 'Lo stesso giro con lo schema giù-giù-su-su-giù-su, un accordo per battuta.', { bpm: 70, min: 10 }),
            TIP('Cerca "canzoni con Sol Re Mi- Do" in internet: suonane una sopra la registrazione. Ascoltare l\'originale ti aiuta a sentire il ritmo.')
          ],
          check: [M('Il giro pop in Sol è…', ['Sol - Re - Mi- - Do', 'Do - Fa - Sol - Do', 'Mi - La - Re - Sol'], 0), M('Nel cambio Mi- → Do le dita…', ['si spostano in blocco di una corda', 'restano tutte ferme', 'cambiano completamente'], 0), F('Quante pennate giù fai per accordo nel primo esercizio? (numero)', '4|quattro')] },
        { id: 'g5', t: 'Ritmo in tre: il valzer', min: 45,
          intro: 'Non tutta la musica va in quattro. Oggi il tempo ternario, quello delle ballate e dei valzer.',
          blocks: [
            P('Nel **3/4** ogni battuta ha tre battiti: UNO-due-tre, con l\'accento sull\'uno. Lo schema tipico è: **basso (corda grave da sola) – giù – giù**, oppure **giù – giù-su – giù-su**.', 'UNO-due-tre'),
            TB([['Conta', '1', '2', 'e', '3', 'e'], ['Valzer', 'basso', '↓', '', '↓', ''], ['Ballata', '↓', '↓', '↑', '↓', '↑']]),
            EX('Basso e accordo', 'Sul Sol: suona solo la 6ª corda sull\'uno, poi due pennate giù sul due e sul tre. Poi fai lo stesso sul Do (basso sulla 5ª corda).', { bpm: 80, min: 6 }),
            EX('Valzer sul giro', 'Sol - Re - Mi- - Do, una battuta in tre per accordo, schema "ballata".', { bpm: 80, min: 8 }),
            LR(80, 12, 1, 'In tre, a tempo', '12 pennate giù sul battito: pensa "UNO-due-tre" con l\'accento sull\'uno.', 85),
            TIP('Il basso giusto è la nota che dà il nome all\'accordo: per il Sol la 6ª corda, per il Do la 5ª, per il Re la 4ª.')
          ],
          check: [M('Una battuta in 3/4 ha…', ['due battiti', 'tre battiti', 'quattro battiti'], 1), M('Nel valzer il basso si suona…', ['sull\'uno', 'sul tre', 'mai'], 0), M('Per il Do il basso è sulla…', ['6ª corda', '5ª corda', '1ª corda'], 1)] },
        { id: 'g6', t: 'Stoppato e accenti', min: 45,
          intro: 'Due tecniche che fanno suonare subito la chitarra più "professionale": il palm mute e gli accenti.',
          blocks: [
            P('Appoggia il lato del palmo destro sulle corde, **proprio sopra il ponticello**: il suono diventa corto e sordo. Se sposti il palmo troppo avanti le note spariscono; troppo indietro non succede niente. È il suono del rock.', 'Palm mute'),
            P('Un **accento** è una pennata più forte delle altre. Nel pop e nel rock l\'accento cade sul **2 e sul 4** (dove il batterista suona il rullante): fa "ballare" il ritmo.', 'Gli accenti'),
            EX('Trova il punto', 'Sul Mi-, pennate giù in ottavi con palm mute. Sposta il palmo avanti e indietro finché il suono è sordo ma l\'accordo si riconosce.', { bpm: 80, min: 5 }),
            EX('Accento sul 2 e sul 4', 'Schema giù su tutti gli ottavi, più forte sul 2 e sul 4. Poi sul giro Sol - Re - Mi- - Do.', { bpm: 75, min: 8 }),
            EX('Cambio anticipato', 'Nell\'ultima pennata su della battuta (l\'ultima "e") lascia le corde a vuoto e vai già sul prossimo accordo. Lo fanno tutti: nessuno se ne accorge.', { bpm: 70, min: 6 })
          ],
          check: [M('Per il palm mute il palmo va…', ['sopra il ponticello', 'sulla buca', 'sul manico'], 0), M('Nel pop gli accenti cadono di solito…', ['sull\'1 e sul 3', 'sul 2 e sul 4', 'su tutti i battiti'], 1), M('Il cambio anticipato si fa…', ['sull\'ultima pennata su della battuta', 'sul primo battito', 'mai'], 0)] },
        { id: 'g7', t: 'Il primo Fa', min: 50,
          intro: 'Il Fa è lo spauracchio di tutti. Iniziamo dalla versione semplificata: 4 corde e un mini barré.',
          blocks: [
            P('Nel **Fa semplificato** l\'indice preme due corde insieme (Si e Mi cantino) al 1° tasto: è un **mini barré**. Medio sul 2° tasto della corda di Sol, anulare sul 3° della corda di Re. Le due corde gravi non si suonano.', 'Il Fa a 4 corde'),
            C('Fa', 'Fa semplificato: l\'indice "sdraiato" sulle prime due corde.'),
            P('Il segreto del barré non è la forza: è **ruotare leggermente l\'indice** sul lato osseo e usare il peso del braccio, non la stretta del pollice.'),
            OM('Do', 'Fa', 25),
            LC(['Do', 'Fa', 'Do', 'Fa', 'La-', 'Fa', 'Do', 'Sol'], 'Il Fa riconosciuto', 'Una pennata per accordo. Se il Fa non viene riconosciuto, controlla che l\'indice prema bene le prime due corde.', 75),
            EX('Il giro con il Fa', 'La- - Fa - Do - Sol, 4 pennate per accordo. È un altro giro famosissimo.', { bpm: 65, min: 10 }),
            TIP('Se dopo 5 minuti l\'indice fa male, fermati: tornaci domani. Il barré si costruisce in settimane, non in un pomeriggio.')
          ],
          check: [M('Nel Fa semplificato l\'indice preme…', ['una sola corda', 'due corde al 1° tasto', 'tutte le corde'], 1), M('Il segreto del barré è…', ['stringere fortissimo con il pollice', 'ruotare l\'indice e usare il peso del braccio', 'premere al centro del tasto'], 1), M('Nel Fa semplificato le due corde gravi…', ['non si suonano', 'si suonano a vuoto', 'si premono al 3° tasto'], 0)] },
        { id: 'g8', t: 'Una canzone completa e ripasso', min: 55,
          intro: 'Mettiamo insieme tutto: una canzone dall\'inizio alla fine, senza fermarti. Poi prepariamo la verifica.',
          blocks: [
            P('Scegli una canzone che ti piace con gli accordi del modulo (Sol, Re, Mi-, Do, La-, Fa semplificato). Cerca "accordi" e il titolo: trovi il testo con gli accordi sopra le parole.', 'La tua canzone'),
            P('La regola d\'oro: **non fermarti mai**. Se sbagli un accordo, continua il ritmo con la mano destra e rientra al cambio successivo. Il pubblico perdona un accordo sbagliato, non un buco nel ritmo.'),
            EX('Prova la canzone', 'Suonala tutta sopra la registrazione originale, anche semplificando il ritmo (4 pennate giù per accordo).', { min: 15 }),
            EX('Senza registrazione', 'Ora da solo con il metronomo, al tempo più lento che serve per non fermarti.', { bpm: 70, min: 10 }),
            OM('Sol', 'Do', 40),
            EX('Prova generale', 'Rifai le prove della verifica del modulo e ripeti quelle che non vanno ancora.', { min: 15 })
          ],
          check: [M('Se sbagli un accordo durante una canzone…', ['ti fermi e ricominci', 'continui il ritmo e rientri al cambio successivo', 'cambi canzone'], 1), M('Per non fermarti conviene…', ['suonare più veloce', 'scegliere un tempo lento', 'saltare i cambi difficili'], 1), M('Il giro La- - Fa - Do - Sol usa…', ['il Fa semplificato', 'il Fa barré completo', 'nessun Fa'], 0)] }
      ],
        test: { quiz: [M('Nel diagramma, il cerchio vuoto significa…', ['corda a vuoto', 'non suonare', 'dito 0 sul 1° tasto'], 0), M('Il giro pop in Sol è…', ['Sol - Re - Mi- - Do', 'Re - La - Sol - Do', 'Do - Mi - Fa - Sol'], 0), M('Le pennate su cadono…', ['sui battiti', 'tra un battito e l\'altro', 'solo alla fine'], 1), M('In 3/4 i battiti per battuta sono…', ['2', '3', '4'], 1), M('Nel pop gli accenti cadono…', ['sul 2 e sul 4', 'sull\'1', 'sul 3'], 0)],
          listen: [LC(['Mi', 'La', 'Re', 'Sol', 'Do', 'Mi-', 'La-', 'Re-'], 'Gli 8 accordi', 'Una pennata per accordo, nell\'ordine.', 85), LR(80, 16, 2, 'Il pendolo a 80 bpm', 'Giù e su continui, 16 pennate.', 75), LC(['Sol', 'Re', 'Mi-', 'Do', 'Sol', 'Re', 'Mi-', 'Do'], 'Il giro pop', 'Due giri, una pennata per accordo.', 85)],
          practical: ['Ogni corda degli 8 accordi si sente (controllo corda per corda)', 'Almeno 40 cambi al minuto Sol ↔ Do e Sol ↔ Re', 'Schema giù-giù-su-su-giù-su a 80 bpm per 2 minuti senza perdere il tempo', 'Una canzone completa dall\'inizio alla fine senza fermarti'] } },
      { t: 'Barré e pentatonica', g: 'Il Fa barré completo, la scala pentatonica, i primi assoli e il fingerpicking.' },
      { t: 'Ritmi e generi', g: 'Pop, rock, ballad, reggae: ritmi tipici e cambi in velocità.' },
      { t: 'Barré mobili', g: 'Forme Mi e La: ogni accordo in ogni tonalità.' },
      { t: 'Scale e assoli', g: 'Pentatonica completa, scala maggiore, frasi e fraseggio.' },
      { t: 'Repertorio', g: 'Tre brani completi e un tuo arrangiamento.' }
    ]
  };

  /* ============================== INGLESE ============================== */
  const inglese = {
    n: 'Inglese', teacher: { name: 'Emma', role: 'la tua insegnante di inglese', hello: 'Hi, I\'m Emma! Ti parlo in italiano finché serve, poi sempre più in inglese. Lezioni brevi, 20 minuti: la costanza conta più della durata. Leggi sempre ad alta voce, anche se ti senti ridicolo.' },
    level: 'Base (A1-A2) verso B1', perWeek: 3, dur: 20,
    modules: [
      { t: 'Present simple e routine', g: 'Parlare della tua giornata, del lavoro e delle abitudini: il present simple in tutte le forme, gli orari e gli avverbi di frequenza.', lessons: [
        { id: 'e1', t: 'Present simple: la forma affermativa', min: 20,
          intro: 'Il present simple è il tempo delle abitudini e dei fatti: quello che fai di solito. È il primo mattone, e ha una sola regola da ricordare.',
          blocks: [
            P('Si usa per **abitudini** (I drink coffee every morning), **fatti** (Water boils at 100 degrees) e **orari** (The train leaves at 8). Il verbo è uguale all\'infinito senza "to"…', 'A cosa serve'),
            P('…tranne alla **terza persona singolare (he, she, it)**, dove si aggiunge **-s**. È l\'errore più comune degli italiani: "she work" è sbagliato, si dice **she works**.', 'L\'unica regola'),
            TB([['Persona', 'Verbo'], ['I / you / we / they', 'work'], ['he / she / it', 'work**s**']]),
            TB([['Il verbo finisce in…', 'Terza persona', 'Esempio'], ['-sh, -ch, -ss, -x, -o', '+ es', 'watch → watch**es**, go → go**es**'], ['consonante + y', '-y → ies', 'study → stud**ies**'], ['have', 'irregolare', 'have → **has**']], 'Le eccezioni'),
            SAY('I work in an office.', 'Lavoro in un ufficio.'), SAY('She works from home on Fridays.', 'Lei lavora da casa il venerdì.'), SAY('My brother watches TV every evening.', 'Mio fratello guarda la TV ogni sera.'), SAY('He has a big family.', 'Lui ha una famiglia numerosa.'),
            EX('Ripeti ad alta voce', 'Ascolta ogni frase qui sopra e ripetila due volte, imitando la pronuncia. La -s finale si sente: "works", "watches".', { min: 5 }),
            EX('Scrivi di te', 'Scrivi 5 frasi su di te (I live…, I work…, I like…) e 3 su una persona che conosci (She lives…, He works…). Controlla la -s.', { min: 6 })
          ],
          check: [M('She ___ in Milan.', ['live', 'lives', 'living'], 1), M('He ___ coffee every morning.', ['drink', 'drinks', 'drinkes'], 1), F('My sister ___ (study) English. Scrivi il verbo giusto.', 'studies'), F('He ___ (have) two cats.', 'has')] },
        { id: 'e2', t: 'La routine quotidiana: il lessico', min: 20,
          intro: 'Venti espressioni per raccontare una giornata qualsiasi. Ascoltale, ripetile, e la prossima volta le userai per descrivere la tua.',
          blocks: [
            P('In inglese molte azioni quotidiane si fanno con **have** (have breakfast, have a shower) e con **get** (get up, get dressed, get home). Imparale come blocchi unici, non parola per parola.', 'Le espressioni'),
            VOC([['wake up', 'svegliarsi'], ['get up', 'alzarsi'], ['have a shower', 'fare la doccia'], ['get dressed', 'vestirsi'], ['have breakfast', 'fare colazione'], ['go to work', 'andare al lavoro'], ['start work', 'iniziare a lavorare'], ['have lunch', 'pranzare'], ['finish work', 'finire di lavorare'], ['get home', 'arrivare a casa'], ['cook dinner', 'preparare la cena'], ['have dinner', 'cenare'], ['go to the gym', 'andare in palestra'], ['practise the guitar', 'esercitarsi con la chitarra'], ['relax', 'rilassarsi'], ['go to bed', 'andare a letto']]),
            SAY('I wake up at seven and I have breakfast at half past seven.', 'Mi sveglio alle sette e faccio colazione alle sette e mezza.'),
            SAY('After work, I go to the gym or I practise the piano.', 'Dopo il lavoro vado in palestra o mi esercito al pianoforte.'),
            EX('Ascolta e ripeti', 'Tocca ogni espressione, ascoltala e ripetila ad alta voce. Poi coprile la traduzione e prova a dirle in inglese partendo dall\'italiano.', { min: 8 }),
            EX('In ordine', 'Scrivi le espressioni nell\'ordine in cui le fai tu in una giornata tipo.', { min: 5 })
          ],
          check: [M('"Fare colazione" si dice…', ['make breakfast', 'have breakfast', 'do breakfast'], 1), M('"Alzarsi" (dal letto) si dice…', ['get up', 'wake up', 'stand'], 0), F('"Andare a letto": go to ___', 'bed'), M('"Arrivare a casa" si dice…', ['arrive house', 'get home', 'come in home'], 1)] },
        { id: 'e3', t: 'La mia giornata: leggere e scrivere', min: 20,
          intro: 'Oggi leggi un breve testo, lo capisci, e poi scrivi il tuo. Usi insieme grammatica e lessico delle due lezioni precedenti.',
          blocks: [
            P('Leggi il testo ad alta voce, frase per frase. Tocca 🔊 per sentire la pronuncia.', 'Il testo'),
            SAY('Tom lives in London. He works in a bank.', 'Tom vive a Londra. Lavora in una banca.'), SAY('He gets up at half past six and he has a quick breakfast.', 'Si alza alle sei e mezza e fa una colazione veloce.'), SAY('He goes to work by train. Work starts at nine.', 'Va al lavoro in treno. Il lavoro inizia alle nove.'), SAY('In the evening he cooks dinner and he plays the guitar.', 'La sera prepara la cena e suona la chitarra.'), SAY('He goes to bed at eleven.', 'Va a letto alle undici.'),
            TIP('Nota tutte le -s: lives, works, gets, has, goes, starts, cooks, plays. Tom è "he": terza persona.'),
            EX('Ora tocca a te', 'Scrivi 6-8 frasi sulla tua giornata, sul modello del testo di Tom (I get up at…, I go to work by…). Poi leggile ad alta voce due volte.', { min: 8 }),
            EX('Registrati', 'Leggi il tuo testo e registrati con il telefono (app Memo vocali). Riascoltati: dove esiti? Rileggi quelle frasi.', { min: 4 })
          ],
          check: [M('Come va Tom al lavoro?', ['By bus', 'By train', 'By car'], 1), M('A che ora inizia il lavoro di Tom?', ['At nine', 'At half past six', 'At eleven'], 0), F('Tom ___ (play) the guitar in the evening.', 'plays'), M('Quale frase è corretta?', ['He go to bed at eleven.', 'He goes to bed at eleven.', 'He going to bed at eleven.'], 1)] },
        { id: 'e4', t: 'La negativa: don\'t e doesn\'t', min: 20,
          intro: 'Per dire che non fai qualcosa serve un aiutante: do. Una volta capito il meccanismo, vale per tutti i verbi.',
          blocks: [
            P('La negativa si fa con **don\'t** (do not) + verbo base. Alla terza persona si usa **doesn\'t** (does not) e il verbo **perde la -s**: la -s "si sposta" su does.', 'Il meccanismo'),
            TB([['Persona', 'Negativa'], ['I / you / we / they', 'don\'t work'], ['he / she / it', 'doesn\'t work (non: doesn\'t works)']]),
            SAY('I don\'t drink coffee.', 'Non bevo caffè.'), SAY('She doesn\'t work on Saturdays.', 'Lei non lavora il sabato.'), SAY('We don\'t live in the city centre.', 'Non viviamo in centro.'), SAY('My boss doesn\'t like long meetings.', 'Al mio capo non piacciono le riunioni lunghe.'),
            TIP('Errore classico: "she doesn\'t works". Ricorda: la -s c\'è una volta sola, o sul verbo (she works) o su does (she doesn\'t work).'),
            EX('Trasforma', 'Prendi le frasi che hai scritto su di te e trasformane 5 in negativa (I live in Rome → I don\'t live in Rome).', { min: 6 }),
            EX('Vero per te?', 'Di\' ad alta voce 5 cose che NON fai mai (I don\'t eat meat, I don\'t watch football…).', { min: 4 })
          ],
          check: [M('He ___ like fish.', ['don\'t', 'doesn\'t', 'isn\'t'], 1), M('Qual è corretta?', ['She doesn\'t works here.', 'She doesn\'t work here.', 'She don\'t work here.'], 1), F('I ___ (non) speak German. Scrivi la forma contratta.', 'don\'t|do not|dont'), F('My father ___ (non) drive. Forma contratta.', 'doesn\'t|does not|doesnt')] },
        { id: 'e5', t: 'Le domande e le risposte brevi', min: 20,
          intro: 'Fare domande è metà di una conversazione. Lo stesso aiutante di prima, do, va all\'inizio.',
          blocks: [
            P('Domanda: **Do / Does + soggetto + verbo base**. Alla terza persona: Does she work…? (il verbo, ancora, senza -s).', 'La struttura'),
            TB([['Domanda', 'Risposta breve sì', 'Risposta breve no'], ['Do you like jazz?', 'Yes, I do.', 'No, I don\'t.'], ['Does he live here?', 'Yes, he does.', 'No, he doesn\'t.']]),
            P('In inglese non si risponde solo "Yes" o "No": suona brusco. Si usa la **risposta breve** con do/does.'),
            SAY('Do you work at the weekend? No, I don\'t.', 'Lavori nel fine settimana? No.'), SAY('Does your wife speak English? Yes, she does.', 'Tua moglie parla inglese? Sì.'), SAY('Do they live near you? Yes, they do.', 'Abitano vicino a te? Sì.'),
            EX('Domande e risposte', 'Rispondi ad alta voce con la risposta breve: Do you like coffee? Do you play the piano? Does your friend work in an office? Do you go to the gym?', { min: 5 }),
            EX('Fai tu le domande', 'Scrivi 6 domande che faresti a un collega straniero al primo incontro (Do you live…? Do you like…?).', { min: 6 })
          ],
          check: [M('___ she speak French?', ['Do', 'Does', 'Is'], 1), M('Do you like tea? — Yes, I ___.', ['like', 'do', 'am'], 1), M('Does he work here? — No, he ___.', ['don\'t', 'doesn\'t', 'isn\'t'], 1), F('___ your parents live in Italy? (Do o Does)', 'do')] },
        { id: 'e6', t: 'Il lavoro: lessico e dialogo', min: 20,
          intro: 'Parlare del proprio lavoro è la conversazione più comune con uno straniero. Oggi prepari le tue frasi.',
          blocks: [
            VOC([['colleague', 'collega'], ['meeting', 'riunione'], ['customer / client', 'cliente'], ['deadline', 'scadenza'], ['email', 'email'], ['office', 'ufficio'], ['part-time', 'part-time'], ['company', 'azienda'], ['manager', 'responsabile'], ['to be in charge of', 'occuparsi di']]),
            SAY('What do you do? — I work in sales and marketing.', 'Che lavoro fai? — Lavoro nelle vendite e nel marketing.'), SAY('I have two part-time jobs.', 'Ho due lavori part-time.'), SAY('I\'m in charge of customers and quotes.', 'Mi occupo di clienti e preventivi.'), SAY('I have a lot of meetings on Mondays.', 'Il lunedì ho molte riunioni.'),
            TIP('"What do you do?" non vuol dire "cosa fai adesso", ma "che lavoro fai". È una delle prime domande in ogni conversazione.'),
            EX('Il tuo lavoro', 'Scrivi 5 frasi sul tuo lavoro: dove lavori, cosa fai, con chi, quando. Usa almeno 4 parole del lessico.', { min: 7 }),
            EX('Dialogo', 'Rispondi ad alta voce: What do you do? Where do you work? Do you like your job? Do you work at the weekend?', { min: 4 })
          ],
          check: [M('"What do you do?" significa…', ['Cosa stai facendo?', 'Che lavoro fai?', 'Cosa fai stasera?'], 1), M('"Scadenza" si dice…', ['deadline', 'meeting', 'colleague'], 0), F('"Collega" in inglese:', 'colleague'), M('I ___ in charge of customers.', ['am', 'do', 'have'], 0)] },
        { id: 'e7', t: 'Avverbi di frequenza', min: 20,
          intro: 'Always, usually, sometimes, never: dicono quanto spesso fai qualcosa. E hanno un posto preciso nella frase.',
          blocks: [
            TB([['Avverbio', 'Quanto spesso'], ['always', '100% sempre'], ['usually', '80% di solito'], ['often', '60% spesso'], ['sometimes', '40% a volte'], ['rarely', '10% raramente'], ['never', '0% mai']]),
            P('La posizione è il punto chiave: **prima del verbo** (I **usually** get up at 7), ma **dopo il verbo be** (I am **never** late).', 'Dove vanno'),
            SAY('I always have breakfast at home.', 'Faccio sempre colazione a casa.'), SAY('She is usually tired on Fridays.', 'Il venerdì di solito è stanca.'), SAY('We sometimes go out for dinner.', 'A volte usciamo a cena.'), SAY('He never drinks coffee after six.', 'Non beve mai caffè dopo le sei.'),
            TIP('Con never la frase è già negativa: "I never eat meat", non "I don\'t never eat".'),
            EX('Le tue abitudini', 'Scrivi una frase con ogni avverbio della tabella, sulle tue abitudini reali (I always…, I never…).', { min: 7 }),
            EX('Leggi e ascoltati', 'Leggi le tue 6 frasi ad alta voce. Attenzione alla posizione dell\'avverbio con il verbo be.', { min: 3 })
          ],
          check: [M('Qual è corretta?', ['I go usually to work by car.', 'I usually go to work by car.', 'Usually I go usually to work.'], 1), M('Qual è corretta?', ['She is always late.', 'She always is late.', 'Always she late.'], 0), M('"A volte" si dice…', ['often', 'sometimes', 'usually'], 1), M('Qual è corretta?', ['I don\'t never smoke.', 'I never smoke.', 'I smoke never.'], 1)] },
        { id: 'e8', t: 'Preposizioni di tempo: at, on, in', min: 20,
          intro: 'In italiano diciamo "alle otto", "lunedì", "a dicembre". In inglese servono tre preposizioni diverse, ma la logica è semplice.',
          blocks: [
            TB([['Preposizione', 'Quando', 'Esempi'], ['at', 'ore e momenti precisi', 'at 8 o\'clock, at noon, at night, at the weekend'], ['on', 'giorni e date', 'on Monday, on Fridays, on 25th December'], ['in', 'periodi lunghi: mesi, anni, stagioni, parti del giorno', 'in December, in 2027, in summer, in the morning']]),
            TIP('Trucco: dal più piccolo al più grande. Un punto preciso → at. Un giorno → on. Un periodo → in.'),
            SAY('The meeting is on Monday at ten.', 'La riunione è lunedì alle dieci.'), SAY('I go to the gym in the evening.', 'Vado in palestra la sera.'), SAY('My birthday is in June.', 'Il mio compleanno è a giugno.'), SAY('I don\'t work at the weekend.', 'Non lavoro nel fine settimana.'),
            EX('La tua settimana', 'Scrivi 6 frasi sulla tua settimana usando at, on, in (I study English on Wednesdays at nine…).', { min: 7 })
          ],
          check: [M('The meeting is ___ Monday.', ['at', 'on', 'in'], 1), M('I get up ___ 7 o\'clock.', ['at', 'on', 'in'], 0), M('My holiday is ___ August.', ['at', 'on', 'in'], 2), F('I read ___ the evening.', 'in')] },
        { id: 'e9', t: 'Che ore sono? Gli orari', min: 20,
          intro: 'Dire l\'ora in inglese ha due sistemi. Ti insegno quello più semplice e ti faccio riconoscere l\'altro.',
          blocks: [
            P('Il modo semplice: **ora + minuti**, come in digitale. 7:30 = **seven thirty**, 9:15 = **nine fifteen**. Funziona sempre e tutti ti capiscono.', 'Il sistema digitale'),
            P('Il modo tradizionale: **past** (dopo) fino alla mezz\'ora, **to** (a) dopo. 7:30 = half past seven, 9:15 = a quarter past nine, 8:45 = a quarter to nine. Devi almeno riconoscerlo quando lo senti.', 'Il sistema tradizionale'),
            TB([['Ora', 'Digitale', 'Tradizionale'], ['7:00', 'seven o\'clock', 'seven o\'clock'], ['7:15', 'seven fifteen', 'a quarter past seven'], ['7:30', 'seven thirty', 'half past seven'], ['7:45', 'seven forty-five', 'a quarter to eight']]),
            SAY('What time is it? It\'s half past seven.', 'Che ore sono? Sono le sette e mezza.'), SAY('What time do you start work? At nine o\'clock.', 'A che ora inizi a lavorare? Alle nove.'),
            TIP('Attenzione: "half past seven" sono le 7:30, non le 6:30 come il tedesco "halb acht".'),
            EX('Di\' l\'ora', 'Guarda l\'ora del telefono 5 volte oggi e dilla ad alta voce in inglese, in entrambi i sistemi.', { min: 3 }),
            EX('I tuoi orari', 'Rispondi scrivendo: What time do you get up / start work / have lunch / go to bed?', { min: 5 })
          ],
          check: [M('"Half past seven" è…', ['6:30', '7:30', '7:50'], 1), M('"A quarter to nine" è…', ['8:45', '9:15', '9:45'], 0), F('Scrivi 9:30 in inglese (sistema digitale, in lettere): nine ___', 'thirty'), M('Come si chiede l\'ora?', ['What hour is it?', 'What time is it?', 'How time is it?'], 1)] },
        { id: 'e10', t: 'Le domande con Wh-', min: 20,
          intro: 'Where, what, when, what time, how often: le domande aperte, quelle che fanno parlare l\'altro.',
          blocks: [
            P('Struttura: **parola interrogativa + do/does + soggetto + verbo**. È la stessa delle domande sì/no, con una parola davanti.', 'La struttura'),
            TB([['Parola', 'Significato', 'Esempio'], ['Where', 'dove', 'Where do you live?'], ['What', 'cosa / che', 'What do you do?'], ['When', 'quando', 'When does the shop open?'], ['What time', 'a che ora', 'What time do you finish work?'], ['How often', 'quanto spesso', 'How often do you go to the gym?'], ['Why', 'perché', 'Why do you study English?']]),
            SAY('How often do you play the guitar? Twice a week.', 'Quanto spesso suoni la chitarra? Due volte a settimana.'), SAY('Where does your brother work? He works in a hospital.', 'Dove lavora tuo fratello? Lavora in un ospedale.'), SAY('Why do you study English? Because I need it for work.', 'Perché studi inglese? Perché mi serve per il lavoro.'),
            TIP('Con how often si risponde con once a week (una volta a settimana), twice a week (due), three times a week (tre)…'),
            EX('Intervista', 'Scrivi 6 domande Wh- da fare a un nuovo collega, e rispondi tu stesso come se fossi lui.', { min: 8 })
          ],
          check: [M('___ do you live? — In Turin.', ['What', 'Where', 'When'], 1), M('How often do you go to the gym?', ['Three times a week.', 'At seven.', 'In the gym.'], 0), M('___ does she finish work? — At six.', ['What time', 'Where', 'Why'], 0), F('"Due volte a settimana": ___ a week', 'twice')] },
        { id: 'e11', t: 'Ripasso guidato', min: 20,
          intro: 'Mettiamo insieme tutto il modulo. Se qualcosa non ti torna, torna alla lezione corrispondente prima della verifica.',
          blocks: [
            TB([['Argomento', 'Regola in una riga'], ['Present simple', 'he/she/it + -s: she works'], ['Negativa', 'don\'t / doesn\'t + verbo base: he doesn\'t work'], ['Domande', 'Do / Does + soggetto + verbo base: Does he work?'], ['Frequenza', 'prima del verbo, dopo be: I usually…, I\'m never…'], ['Tempo', 'at ore · on giorni · in periodi'], ['Wh-', 'Where / What time / How often + do/does…']]),
            SAY('My name is {name}. I live in Italy and I have two part-time jobs.', 'Mi chiamo {name}. Vivo in Italia e ho due lavori part-time.'), SAY('I usually get up at seven and I go to the gym three times a week.', 'Di solito mi alzo alle sette e vado in palestra tre volte a settimana.'), SAY('In the evening I practise the piano or the guitar.', 'La sera mi esercito al pianoforte o alla chitarra.'),
            EX('Correggi gli errori', 'Trova e correggi: "She work in a shop. She don\'t like it. Do she want a new job? She go always to work at 8."', { min: 5 }),
            EX('Ripeti le lezioni deboli', 'Riguarda i controlli delle lezioni dove hai sbagliato di più e rifai gli esercizi.', { min: 8 })
          ],
          check: [M('Correggi: "She work in a shop."', ['She works in a shop.', 'She working in a shop.', 'She is work in a shop.'], 0), M('Correggi: "Do she want a new job?"', ['Does she wants a new job?', 'Does she want a new job?', 'Is she want a new job?'], 1), M('Correggi: "She go always to work at 8."', ['She always goes to work at 8.', 'She goes always to work at 8.', 'Always she go to work at 8.'], 0), F('"I ___ (non) like it." (forma contratta)', 'don\'t|do not|dont')] },
        { id: 'e12', t: 'Presentati: la conversazione', min: 20,
          intro: 'Ultima lezione del modulo: prepari una presentazione di te di un minuto. È la prova che sai usare quello che hai imparato.',
          blocks: [
            P('Una buona presentazione ha 4 parti: **chi sei** (name, where you live), **lavoro** (what you do), **giornata tipo** (when, how often), **passioni** (what you like, what you study).', 'La struttura'),
            SAY('Hi, I\'m {name}. I live in Italy.', 'Ciao, sono {name}. Vivo in Italia.'), SAY('I work in sales and marketing. I\'m in charge of customers.', 'Lavoro nelle vendite e nel marketing. Mi occupo dei clienti.'), SAY('On weekdays I get up at seven. I usually go to the gym in the evening.', 'Nei giorni feriali mi alzo alle sette. Di solito vado in palestra la sera.'), SAY('I love music: I play the guitar and I\'m learning the piano. I study English three times a week.', 'Amo la musica: suono la chitarra e sto imparando il pianoforte. Studio inglese tre volte a settimana.'),
            TIP('"I\'m learning" è il present continuous: lo studiamo nel prossimo modulo. Per ora usalo come frase fatta.'),
            EX('Scrivi la tua presentazione', 'Scrivi la tua versione, 8-10 frasi, con le 4 parti.', { min: 8 }),
            EX('Un minuto, ad alta voce', 'Dilla ad alta voce cronometrandoti: un minuto senza leggere. Registrati e riascoltati.', { min: 5 })
          ],
          check: [M('Per dire che lavoro fai usi…', ['I work in… / I\'m a…', 'I am working usually…', 'My work is do…'], 0), M('Qual è corretta?', ['I go to the gym usually in the evening.', 'I usually go to the gym in the evening.', 'I usually am go to the gym.'], 1), F('I study English three ___ a week.', 'times'), M('"Hi, I\'m {name}" è…', ['una presentazione informale', 'una domanda', 'una frase negativa'], 0)] }
      ],
        test: { quiz: [M('She ___ to work by bus.', ['go', 'goes', 'going'], 1), M('___ you like coffee?', ['Do', 'Does', 'Are'], 0), M('He ___ work on Sundays.', ['don\'t', 'doesn\'t', 'isn\'t'], 1), M('Qual è corretta?', ['I never am late.', 'I am never late.', 'Never I am late.'], 1), M('The meeting is ___ Monday.', ['at', 'on', 'in'], 1), M('We have dinner ___ 8 o\'clock.', ['in', 'on', 'at'], 2), M('My birthday is ___ June.', ['at', 'on', 'in'], 2), M('"How often do you go to the gym?"', ['Twice a week.', 'Yes, I go.', 'In the gym.'], 0), M('My brother ___ TV every evening.', ['watchs', 'watches', 'watching'], 1), M('Where ___ your sister live?', ['do', 'does', 'is'], 1), M('Does he like jazz? — No, he ___.', ['don\'t', 'doesn\'t', 'not'], 1), M('"A quarter past nine" è…', ['8:45', '9:15', '9:45'], 1), F('She ___ (study) Spanish.', 'studies'), F('I ___ (non) live in Rome. (contratta)', 'don\'t|do not|dont'), F('What ___ do you start work? — At nine.', 'time')] } },
      { t: 'Present continuous, can, there is', g: 'Descrivere cosa succede ora, la casa, i negozi, le tue abilità.' },
      { t: 'Past simple', g: 'Raccontare il passato: verbi regolari e irregolari più comuni.' },
      { t: 'Il futuro', g: 'going to, will e present continuous per i programmi.' },
      { t: 'Confronti ed esperienze', g: 'Comparativi, superlativi e present perfect di base.' },
      { t: 'Verso il B1', g: 'Conversazioni pratiche, email, ascolti autentici.' }
    ]
  };

  /* Percorso stile Duolingo: una tappa per lezione di Emma. Frasi [inglese, italiano] e parole [inglese, italiano].
     Gli esercizi (tessere, ascolto, coppie, scelta, scrittura, pronuncia) li genera Atlas da qui. */
  inglese.duo = { skills: [
    { id: 's1', t: 'Present simple', lesson: 'e1', sents: [['I work in an office.', 'Lavoro in un ufficio.'], ['She lives in Milan.', 'Lei vive a Milano.'], ['He drinks coffee every morning.', 'Lui beve caffè ogni mattina.'], ['We live in Italy.', 'Viviamo in Italia.'], ['My brother watches TV.', 'Mio fratello guarda la TV.'], ['He has two cats.', 'Lui ha due gatti.'], ['They work from home.', 'Loro lavorano da casa.'], ['She studies English.', 'Lei studia inglese.']], words: [['work', 'lavorare'], ['live', 'vivere'], ['drink', 'bere'], ['watch', 'guardare'], ['study', 'studiare'], ['have', 'avere']] },
    { id: 's2', t: 'La routine', lesson: 'e2', sents: [['I get up at seven.', 'Mi alzo alle sette.'], ['I have breakfast at home.', 'Faccio colazione a casa.'], ['She has a shower in the morning.', 'Lei fa la doccia la mattina.'], ['I go to work by car.', 'Vado al lavoro in macchina.'], ['We have lunch at one.', 'Pranziamo all\'una.'], ['He gets home at six.', 'Lui arriva a casa alle sei.'], ['I go to bed at eleven.', 'Vado a letto alle undici.']], words: [['wake up', 'svegliarsi'], ['get up', 'alzarsi'], ['have breakfast', 'fare colazione'], ['have lunch', 'pranzare'], ['go to bed', 'andare a letto'], ['get home', 'arrivare a casa'], ['cook dinner', 'preparare la cena'], ['relax', 'rilassarsi']] },
    { id: 's3', t: 'La giornata di Tom', lesson: 'e3', sents: [['Tom works in a bank.', 'Tom lavora in una banca.'], ['He goes to work by train.', 'Va al lavoro in treno.'], ['Work starts at nine.', 'Il lavoro inizia alle nove.'], ['He cooks dinner in the evening.', 'Prepara la cena la sera.'], ['He plays the guitar.', 'Suona la chitarra.'], ['He has a quick breakfast.', 'Fa una colazione veloce.']], words: [['bank', 'banca'], ['train', 'treno'], ['evening', 'sera'], ['quick', 'veloce'], ['guitar', 'chitarra']] },
    { id: 's4', t: 'Don\'t e doesn\'t', lesson: 'e4', sents: [['I don\'t drink coffee.', 'Non bevo caffè.'], ['She doesn\'t work on Saturdays.', 'Lei non lavora il sabato.'], ['We don\'t live in the city centre.', 'Non viviamo in centro.'], ['They don\'t speak German.', 'Loro non parlano tedesco.'], ['My father doesn\'t drive.', 'Mio padre non guida.'], ['He doesn\'t like fish.', 'A lui non piace il pesce.']], words: [['speak', 'parlare'], ['drive', 'guidare'], ['like', 'piacere'], ['German', 'tedesco'], ['fish', 'pesce']] },
    { id: 's5', t: 'Le domande', lesson: 'e5', sents: [['Do you like jazz?', 'Ti piace il jazz?'], ['Does she speak French?', 'Lei parla francese?'], ['Do they live near you?', 'Abitano vicino a te?'], ['Does your wife work?', 'Tua moglie lavora?'], ['Do you work at the weekend?', 'Lavori nel fine settimana?'], ['Does he play the piano?', 'Lui suona il pianoforte?']], words: [['near', 'vicino'], ['weekend', 'fine settimana'], ['French', 'francese'], ['wife', 'moglie'], ['piano', 'pianoforte']] },
    { id: 's6', t: 'Il lavoro', lesson: 'e6', sents: [['What do you do?', 'Che lavoro fai?'], ['I work in sales.', 'Lavoro nelle vendite.'], ['I have two part-time jobs.', 'Ho due lavori part-time.'], ['I have a meeting with a client.', 'Ho una riunione con un cliente.'], ['The deadline is on Friday.', 'La scadenza è venerdì.'], ['My colleague is very nice.', 'Il mio collega è molto simpatico.']], words: [['colleague', 'collega'], ['meeting', 'riunione'], ['client', 'cliente'], ['deadline', 'scadenza'], ['company', 'azienda'], ['office', 'ufficio']] },
    { id: 's7', t: 'Quanto spesso', lesson: 'e7', sents: [['I always have breakfast at home.', 'Faccio sempre colazione a casa.'], ['She is usually tired on Fridays.', 'Il venerdì di solito è stanca.'], ['We sometimes go out for dinner.', 'A volte usciamo a cena.'], ['He never drinks coffee after six.', 'Non beve mai caffè dopo le sei.'], ['I often go to the gym.', 'Vado spesso in palestra.'], ['I am never late.', 'Non sono mai in ritardo.']], words: [['always', 'sempre'], ['usually', 'di solito'], ['often', 'spesso'], ['sometimes', 'a volte'], ['never', 'mai'], ['rarely', 'raramente']] },
    { id: 's8', t: 'At, on, in', lesson: 'e8', sents: [['The meeting is on Monday.', 'La riunione è lunedì.'], ['I start work at nine.', 'Inizio a lavorare alle nove.'], ['My birthday is in June.', 'Il mio compleanno è a giugno.'], ['I read in the evening.', 'Leggo la sera.'], ['I don\'t work at the weekend.', 'Non lavoro nel fine settimana.'], ['We go on holiday in August.', 'Andiamo in vacanza ad agosto.']], words: [['Monday', 'lunedì'], ['June', 'giugno'], ['birthday', 'compleanno'], ['holiday', 'vacanza'], ['August', 'agosto']] },
    { id: 's9', t: 'Che ore sono?', lesson: 'e9', sents: [['What time is it?', 'Che ore sono?'], ['It\'s half past seven.', 'Sono le sette e mezza.'], ['It\'s a quarter to nine.', 'Sono le nove meno un quarto.'], ['What time do you finish work?', 'A che ora finisci di lavorare?'], ['I finish work at six.', 'Finisco di lavorare alle sei.'], ['The train leaves at ten.', 'Il treno parte alle dieci.']], words: [['half', 'mezzo'], ['quarter', 'quarto'], ['o\'clock', 'in punto'], ['leave', 'partire'], ['finish', 'finire']] },
    { id: 's10', t: 'Dove, quando, perché', lesson: 'e10', sents: [['Where do you live?', 'Dove vivi?'], ['Where does your brother work?', 'Dove lavora tuo fratello?'], ['How often do you play the guitar?', 'Quanto spesso suoni la chitarra?'], ['Why do you study English?', 'Perché studi inglese?'], ['When does the shop open?', 'Quando apre il negozio?'], ['I play twice a week.', 'Suono due volte a settimana.']], words: [['where', 'dove'], ['when', 'quando'], ['why', 'perché'], ['how often', 'quanto spesso'], ['twice', 'due volte'], ['shop', 'negozio']] },
    { id: 's11', t: 'Ripasso', lesson: 'e11', sents: [['She works in a shop.', 'Lei lavora in un negozio.'], ['She doesn\'t like it.', 'Non le piace.'], ['Does she want a new job?', 'Lei vuole un nuovo lavoro?'], ['She always goes to work at eight.', 'Lei va sempre al lavoro alle otto.'], ['I don\'t like it.', 'Non mi piace.']], words: [['want', 'volere'], ['new', 'nuovo'], ['job', 'lavoro']] },
    { id: 's12', t: 'Presentati', lesson: 'e12', sents: [['Hi, I\'m {name}.', 'Ciao, sono {name}.'], ['I live in Italy.', 'Vivo in Italia.'], ['I work in sales and marketing.', 'Lavoro nelle vendite e nel marketing.'], ['I usually go to the gym in the evening.', 'Di solito vado in palestra la sera.'], ['I play the guitar.', 'Suono la chitarra.'], ['I study English three times a week.', 'Studio inglese tre volte a settimana.']], words: [['learn', 'imparare'], ['music', 'musica'], ['love', 'amare']] }
  ] };
  return { piano, chitarra, inglese, CHORDS };
})();
