/* Atlas · Crescita: contenuti del coach (allenamento, alimentazione, salute).
   Solo contenuti statici e generici: la logica e i tuoi dati sono in app.js, cifrati. Nessun dato personale qui.
   Le indicazioni sono generali e non sostituiscono medico, fisioterapista o nutrizionista. */
window.GROWTH = (() => {
  /* ===================== ESERCIZI =====================
     id: chiave stabile · n: nome · pat: schema motorio · pl: casa | palestra
     lv: difficoltà (0 = più facile) · r: intervallo di ripetizioni (o secondi se time)
     avoid: dolori per cui l'esercizio viene escluso · eq: attrezzo richiesto (a casa)
     uni: per lato · load: incremento in kg quando si sale di carico · cue: come eseguirlo bene */
  const E = (id, n, pat, pl, lv, r, cue, o) => ({ id, n, pat, pl, lv, r, cue, avoid: [], eq: null, ...(o || {}) });
  const EX = [
    // ---- Gambe, ginocchio dominante (casa)
    E('sq_chair', 'Squat su sedia: siediti e rialzati', 'squat', 'casa', 0, [8, 15], 'Piedi larghi come le spalle, peso sui talloni. Sfiora la sedia e risali spingendo il pavimento, senza slancio.'),
    E('sq_box', 'Squat parziale alla sedia', 'squat', 'casa', 1, [10, 15], 'Scendi solo fino a sfiorare la sedia, ginocchia in linea con le punte dei piedi. Lento in discesa.'),
    E('sq_bw', 'Squat a corpo libero', 'squat', 'casa', 1, [10, 20], 'Petto alto, ginocchia che seguono le punte. Scendi finché la schiena resta dritta.', { avoid: ['ginocchia'] }),
    E('sq_wall', 'Muro: seduta isometrica', 'squat', 'casa', 2, [20, 60], 'Schiena al muro, cosce quasi parallele al pavimento, ginocchia sopra le caviglie. Respira.', { time: true }),
    E('sq_pause', 'Squat con pausa di 2 secondi', 'squat', 'casa', 2, [8, 15], 'Fermati 2 secondi in basso senza perdere la tensione, poi risali deciso.', { avoid: ['ginocchia'] }),
    E('sq_goblet', 'Goblet squat con manubrio', 'squat', 'casa', 2, [8, 15], 'Manubrio al petto, gomiti verso il basso. Scendi tra le ginocchia, risali spingendo coi talloni.', { eq: 'manubri', avoid: ['ginocchia'], load: 2 }),
    E('sq_split', 'Affondo statico (split squat)', 'squat', 'casa', 3, [8, 12], 'Passo lungo, busto dritto. Il ginocchio dietro scende verso il pavimento, quello davanti resta sopra la caviglia.', { uni: true, avoid: ['ginocchia', 'anche'] }),
    E('sq_rlunge', 'Affondi indietro alternati', 'squat', 'casa', 4, [8, 12], 'Fai un passo indietro e scendi controllato. Torna su spingendo col piede davanti.', { uni: true, avoid: ['ginocchia', 'anche'] }),
    E('sq_bulg', 'Squat bulgaro (piede dietro sulla sedia)', 'squat', 'casa', 5, [6, 12], 'Piede dietro sulla sedia, busto leggermente avanti. È l\'esercizio di gambe più efficace senza attrezzi.', { uni: true, avoid: ['ginocchia', 'anche'] }),
    // ---- Glutei e catena posteriore (casa)
    E('hg_bridge', 'Ponte glutei', 'cerniera', 'casa', 0, [10, 20], 'A terra, piedi vicini ai glutei. Spingi coi talloni e stringi i glutei in alto, senza inarcare la schiena.'),
    E('hg_bridge_p', 'Ponte glutei con pausa di 2 secondi', 'cerniera', 'casa', 1, [10, 15], 'Come il ponte, ma tieni 2 secondi in alto stringendo forte i glutei.'),
    E('hg_thrust', 'Hip thrust con le spalle sul divano', 'cerniera', 'casa', 2, [10, 20], 'Spalle sul bordo del divano, mento verso il petto. Bacino su fino a formare una linea da spalle a ginocchia.'),
    E('hg_bridge_1', 'Ponte glutei a una gamba', 'cerniera', 'casa', 3, [8, 15], 'Una gamba tesa in alto, bacino che resta orizzontale. Se ruota, torna al ponte con pausa.', { uni: true }),
    E('hg_rdl1', 'Stacco rumeno a una gamba a corpo libero', 'cerniera', 'casa', 4, [8, 12], 'Ginocchio morbido, busto che scende mentre la gamba dietro sale. Schiena sempre dritta: tocca il muro se serve.', { uni: true, avoid: ['schiena'] }),
    E('hg_rdl_db', 'Stacco rumeno con manubri', 'cerniera', 'casa', 3, [8, 12], 'Manubri lungo le cosce, spingi indietro il bacino come per chiudere una porta. Schiena neutra.', { eq: 'manubri', avoid: ['schiena'], load: 2 }),
    // ---- Spinta orizzontale (casa)
    E('pu_wall', 'Piegamenti al muro', 'spinta', 'casa', 0, [8, 15], 'Mani al muro all\'altezza del petto. Corpo dritto come una tavola, petto che va verso il muro.'),
    E('pu_incl', 'Piegamenti inclinati (mani sul tavolo)', 'spinta', 'casa', 1, [8, 15], 'Mani sul bordo di un tavolo robusto. Gomiti a 45 gradi dal corpo, non aperti a T.'),
    E('pu_knee', 'Piegamenti sulle ginocchia', 'spinta', 'casa', 2, [8, 15], 'Linea dritta da ginocchia a testa. Petto a un pugno dal pavimento.', { avoid: ['polsi'] }),
    E('pu', 'Piegamenti', 'spinta', 'casa', 3, [6, 15], 'Addome e glutei contratti, corpo rigido. Scendi in 2 secondi, risali in 1.', { avoid: ['polsi'] }),
    E('pu_decl', 'Piegamenti con piedi rialzati', 'spinta', 'casa', 4, [6, 12], 'Piedi su una sedia bassa: più carico su petto e spalle.', { avoid: ['polsi', 'spalle'] }),
    E('pu_arch', 'Piegamenti arciere', 'spinta', 'casa', 5, [4, 10], 'Mani larghe, scendi verso un lato tenendo l\'altro braccio quasi teso. Preparazione ai piegamenti a un braccio.', { uni: true, avoid: ['polsi', 'spalle'] }),
    E('pu_db', 'Distensioni con manubri a terra', 'spinta', 'casa', 2, [8, 12], 'Sdraiato a terra, gomiti che toccano il pavimento in basso: è una panca senza panca.', { eq: 'manubri', load: 2 }),
    // ---- Tirata (casa)
    E('pl_ytw', 'Alzate Y-T a pancia in giù', 'tirata', 'casa', 0, [8, 15], 'A pancia in giù, pollici verso l\'alto. Alza le braccia a Y e poi a T stringendo le scapole.'),
    E('pl_super', 'Superman a terra (tieni 2 secondi)', 'tirata', 'casa', 0, [8, 15], 'Alza braccia e petto di pochi centimetri, sguardo a terra.', { avoid: ['schiena'] }),
    E('pl_towel', 'Rematore con asciugamano alla maniglia', 'tirata', 'casa', 1, [8, 15], 'Asciugamano attorno alla maniglia di una porta chiusa a chiave. Più i piedi sono vicini alla porta, più è difficile.'),
    E('pl_band', 'Rematore con elastico', 'tirata', 'casa', 1, [10, 20], 'Elastico fissato all\'altezza del petto. Tira i gomiti indietro e stringi le scapole.', { eq: 'elastico' }),
    E('pl_db_row', 'Rematore con manubrio', 'tirata', 'casa', 2, [8, 12], 'Una mano e un ginocchio sulla sedia, schiena piatta. Tira il manubrio verso il fianco.', { eq: 'manubri', uni: true, load: 2 }),
    E('pl_inv_k', 'Rematore inverso sotto il tavolo, ginocchia piegate', 'tirata', 'casa', 2, [6, 12], 'Sotto un tavolo molto robusto, mani sul bordo. Porta il petto verso il tavolo.'),
    E('pl_inv', 'Rematore inverso, gambe tese', 'tirata', 'casa', 3, [6, 12], 'Come prima, ma gambe tese: corpo dritto dalla testa ai talloni.'),
    E('pl_chin_neg', 'Trazioni negative alla sbarra', 'tirata', 'casa', 4, [3, 6], 'Sali con un salto o una sedia, poi scendi lentissimo in 4-5 secondi.', { eq: 'sbarra', avoid: ['spalle'] }),
    // ---- Spalle (casa)
    E('sh_slide', 'Scivolamenti al muro (wall slide)', 'spalle', 'casa', 0, [8, 15], 'Schiena e braccia al muro, fai scivolare le braccia in alto senza staccarle. Ottimo per la postura.'),
    E('sh_y', 'Alzate a Y a terra', 'spalle', 'casa', 0, [10, 15], 'A pancia in giù, braccia a Y, pollici in alto. Movimento piccolo e controllato.'),
    E('sh_face', 'Face pull con elastico', 'spalle', 'casa', 1, [12, 20], 'Elastico all\'altezza del viso, tira verso la fronte aprendo i gomiti.', { eq: 'elastico' }),
    E('sh_pike_k', 'Piegamenti a V sulle ginocchia', 'spalle', 'casa', 1, [6, 12], 'Bacino alto, testa che scende tra le mani: spingi verso l\'alto.', { avoid: ['spalle', 'polsi'] }),
    E('sh_pike', 'Piegamenti a V (pike)', 'spalle', 'casa', 2, [6, 12], 'Corpo a V rovesciata, gomiti verso dietro, non aperti.', { avoid: ['spalle', 'polsi'] }),
    E('sh_db_press', 'Lento avanti con manubri, seduto', 'spalle', 'casa', 2, [8, 12], 'Seduto con la schiena appoggiata, spingi i manubri in alto senza inarcare.', { eq: 'manubri', avoid: ['spalle'], load: 1 }),
    E('sh_pike_e', 'Pike con piedi rialzati', 'spalle', 'casa', 3, [5, 10], 'Piedi su una sedia, bacino sopra le spalle. Preparazione alla verticale.', { avoid: ['spalle', 'polsi'] }),
    // ---- Addome anti-estensione (casa)
    E('co_dead', 'Dead bug', 'core', 'casa', 0, [6, 12], 'Schiena bassa schiacciata a terra. Allunga braccio e gamba opposti, lentamente.', { uni: true }),
    E('co_plank_k', 'Plank sulle ginocchia', 'core', 'casa', 1, [20, 45], 'Gomiti sotto le spalle, linea dritta da ginocchia a testa.', { time: true }),
    E('co_plank', 'Plank', 'core', 'casa', 2, [20, 60], 'Glutei contratti e addome dentro: niente bacino che cede.', { time: true }),
    E('co_plank_tap', 'Plank con tocco alla spalla', 'core', 'casa', 3, [8, 16], 'Piedi larghi, tocca la spalla opposta senza far ruotare il bacino.', { avoid: ['polsi'] }),
    // ---- Addome anti-rotazione e laterale (casa)
    E('co_bird', 'Bird dog', 'core2', 'casa', 0, [6, 12], 'In quadrupedia allunga braccio e gamba opposti, tieni 2 secondi. Schiena immobile.', { uni: true }),
    E('co_side_k', 'Plank laterale sulle ginocchia', 'core2', 'casa', 1, [15, 40], 'Gomito sotto la spalla, bacino alto. Per lato.', { time: true, uni: true }),
    E('co_side', 'Plank laterale', 'core2', 'casa', 2, [20, 45], 'Piedi uno sopra l\'altro, corpo dritto. Per lato.', { time: true, uni: true }),
    E('co_pallof', 'Pallof press con elastico', 'core2', 'casa', 2, [8, 12], 'Di fianco all\'elastico, spingi le mani avanti senza farti ruotare.', { eq: 'elastico', uni: true }),
    // ---- Palestra
    E('g_legpress', 'Leg press', 'squat', 'palestra', 0, [10, 15], 'Schiena ben appoggiata, scendi finché il bacino non si stacca.', { load: 5 }),
    E('g_goblet', 'Goblet squat con manubrio', 'squat', 'palestra', 1, [8, 12], 'Manubrio al petto, scendi tra le ginocchia.', { avoid: ['ginocchia'], load: 2 }),
    E('g_squat', 'Squat con bilanciere', 'squat', 'palestra', 2, [6, 10], 'Fatti seguire le prime volte da un istruttore della palestra.', { avoid: ['ginocchia', 'schiena'], load: 2.5 }),
    E('g_legcurl', 'Leg curl', 'cerniera', 'palestra', 0, [10, 15], 'Movimento controllato, niente slanci.', { load: 2.5 }),
    E('g_thrust', 'Hip thrust', 'cerniera', 'palestra', 0, [8, 12], 'Spalle sulla panca, spingi coi talloni e stringi i glutei in alto.', { load: 5 }),
    E('g_rdl', 'Stacco rumeno con manubri', 'cerniera', 'palestra', 1, [8, 12], 'Bacino indietro, schiena neutra, manubri vicini alle gambe.', { avoid: ['schiena'], load: 2 }),
    E('g_chest', 'Chest press alla macchina', 'spinta', 'palestra', 0, [8, 12], 'Maniglie all\'altezza del petto, scapole appoggiate allo schienale.', { load: 2.5 }),
    E('g_dbbench', 'Panca piana con manubri', 'spinta', 'palestra', 1, [8, 12], 'Scapole strette sulla panca, manubri che scendono ai lati del petto.', { load: 2 }),
    E('g_bench', 'Panca piana con bilanciere', 'spinta', 'palestra', 2, [6, 10], 'Con qualcuno che ti assiste quando aumenti il carico.', { avoid: ['spalle'], load: 2.5 }),
    E('g_lat', 'Lat machine', 'tirata', 'palestra', 0, [8, 12], 'Tira la barra al petto portando i gomiti verso i fianchi.', { load: 2.5 }),
    E('g_cable', 'Rematore al cavo basso', 'tirata', 'palestra', 0, [8, 12], 'Busto fermo, tira verso l\'ombelico stringendo le scapole.', { load: 2.5 }),
    E('g_dbrow', 'Rematore con manubrio', 'tirata', 'palestra', 1, [8, 12], 'Mano e ginocchio sulla panca, schiena piatta.', { uni: true, load: 2 }),
    E('g_face', 'Face pull al cavo', 'spalle', 'palestra', 0, [12, 15], 'Corda all\'altezza del viso, tira aprendo i gomiti. Salute delle spalle.', { load: 2.5 }),
    E('g_lateral', 'Alzate laterali con manubri', 'spalle', 'palestra', 0, [12, 15], 'Braccia fino all\'altezza delle spalle, senza slancio.', { load: 1 }),
    E('g_shpress', 'Shoulder press alla macchina', 'spalle', 'palestra', 1, [8, 12], 'Schiena appoggiata, spingi in alto senza bloccare i gomiti.', { avoid: ['spalle'], load: 2.5 }),
    E('g_plank', 'Plank', 'core', 'palestra', 0, [20, 60], 'Glutei e addome contratti.', { time: true }),
    E('g_crunch', 'Crunch al cavo', 'core', 'palestra', 1, [10, 15], 'In ginocchio, arrotola il busto verso il basso.', { avoid: ['schiena'], load: 2.5 }),
    E('g_pallof', 'Pallof press al cavo', 'core2', 'palestra', 0, [8, 12], 'Spingi le mani avanti senza ruotare il busto.', { uni: true, load: 2.5 }),
    E('g_side', 'Plank laterale', 'core2', 'palestra', 1, [20, 45], 'Corpo dritto, per lato.', { time: true, uni: true })
  ];

  /* Sedute: schemi in ordine di priorità. La durata decide quanti se ne fanno (30 min: 3, 45: 4, 60: 5). */
  const SPLITS = {
    2: { n: 'Corpo completo A/B', s: { A: ['squat', 'spinta', 'tirata', 'core', 'cerniera', 'spalle'], B: ['cerniera', 'tirata', 'spinta', 'core2', 'spalle', 'squat'] }, order: ['A', 'B'] },
    3: { n: 'Corpo completo A/B/C', s: { A: ['squat', 'spinta', 'tirata', 'core', 'cerniera', 'spalle'], B: ['cerniera', 'tirata', 'spalle', 'core2', 'spinta', 'squat'], C: ['squat', 'tirata', 'spinta', 'cerniera', 'core2', 'core'] }, order: ['A', 'B', 'C'] },
    4: { n: 'Parte alta / parte bassa', s: { U: ['spinta', 'tirata', 'spalle', 'core', 'core2'], L: ['squat', 'cerniera', 'core2', 'core', 'squat'] }, order: ['U', 'L', 'U', 'L'] }
  };
  const SES_N = { A: 'Seduta A', B: 'Seduta B', C: 'Seduta C', U: 'Parte alta', L: 'Parte bassa' };
  const PAT_N = { squat: 'Gambe', cerniera: 'Glutei e catena posteriore', spinta: 'Spinta (petto)', tirata: 'Tirata (schiena)', spalle: 'Spalle', core: 'Addome', core2: 'Addome laterale' };

  /* Obiettivi: cambiano recupero, condizionamento e note. */
  const GOALS = {
    grasso: { n: 'Perdere grasso', rest: 60, cond: 1.5, focus: 'Forza per mantenere il muscolo, condizionamento e passi per consumare di più. Il grosso lo fa l\'alimentazione.' },
    forza: { n: 'Più forza e muscolo', rest: 90, cond: 0.6, focus: 'Progressione costante su ogni esercizio: ripetizioni, poi livello o carico.' },
    resistenza: { n: 'Più energia e resistenza', rest: 45, cond: 1.5, focus: 'Recuperi brevi e più condizionamento: il cuore si allena insieme ai muscoli.' },
    salute: { n: 'Salute e postura', rest: 75, cond: 1, focus: 'Equilibrio tra forza, mobilità e attività quotidiana. Molta attenzione alla tecnica.' }
  };

  /* Condizionamento: a basso impatto se ci sono dolori alle ginocchia o si parte da zero. */
  const COND = {
    basso: { n: 'Intervalli a basso impatto', x: 'Alterna 30 secondi attivi e 30 di recupero: marcia veloce, step su un gradino, pugni nell\'aria (shadow boxing), squat parziali.' },
    medio: { n: 'Intervalli', x: 'Alterna 30 secondi attivi e 30 di recupero: jumping jack, mountain climber lenti, affondi alternati, burpee senza salto.' },
    palestra: { n: 'Cardio a intervalli', x: 'Cyclette o ellittica: 1 minuto sostenuto e 1 minuto facile.' },
    leggero: { n: 'Camminata', x: 'Oggi niente intervalli: 15-20 minuti di camminata a passo svelto, respirando dal naso.' }
  };
  const WARMUP = ['3 minuti di marcia sul posto o camminata veloce', 'Circonduzioni di spalle, anche e caviglie: 10 per lato', 'Gatto-mucca: 8 ripetizioni', '1 serie facile del primo esercizio'];
  const COOL = ['Allungamento dei flessori dell\'anca: 30 secondi per lato', 'Allungamento del petto al muro: 30 secondi per lato', 'Respirazione lenta a terra: 1 minuto'];

  /* ===================== ANAMNESI ===================== */
  const PAINS = [['ginocchia', 'Ginocchia'], ['schiena', 'Schiena bassa'], ['spalle', 'Spalle'], ['polsi', 'Polsi'], ['anche', 'Anche']];
  const EQUIP = [['manubri', 'Manubri'], ['elastico', 'Elastici'], ['sbarra', 'Sbarra per trazioni'], ['tappetino', 'Tappetino']];
  // Questionario di idoneità all'attività fisica (adattamento delle domande generali del PAR-Q+).
  const PARQ = [
    'Un medico ti ha mai detto che hai un problema al cuore o la pressione alta?',
    'Senti dolore al petto a riposo, nelle attività di tutti i giorni o quando fai attività fisica?',
    'Negli ultimi 12 mesi hai perso l\'equilibrio per un capogiro o hai perso conoscenza?',
    'Ti è stata diagnosticata un\'altra malattia cronica, oltre a cuore o pressione?',
    'Prendi farmaci prescritti per una malattia cronica?',
    'Hai, o hai avuto negli ultimi 12 mesi, un problema a ossa, articolazioni o muscoli che potrebbe peggiorare con l\'attività fisica?',
    'Un medico ti ha detto di fare attività fisica solo sotto controllo medico?'
  ];
  const PARQ_YES = 'Hai risposto sì ad almeno una domanda: prima di aumentare l\'intensità parlane con il tuo medico. Nel frattempo il coach ti propone solo sedute leggere, a basso impatto, e non ti spinge oltre una fatica di 6 su 10.';
  // Test iniziali: si ripetono alla fine di ogni ciclo di 4 settimane.
  const TESTS = [
    { k: 'push', n: 'Piegamenti', u: 'ripetizioni', x: 'Quanti piegamenti fai di fila con buona tecnica? Se non riesci a farne uno completo, fai quelli sulle ginocchia e segna il numero diviso 2.' },
    { k: 'squat', n: 'Squat in 60 secondi', u: 'ripetizioni', x: 'Quanti squat (fino a sfiorare una sedia) in un minuto, senza fermarti a lungo. Con dolore alle ginocchia salta questo test.' },
    { k: 'plank', n: 'Plank', u: 'secondi', x: 'Quanti secondi tieni il plank sui gomiti con il corpo dritto. Ti fermi quando il bacino cede.' },
    { k: 'rhr', n: 'Battito a riposo', u: 'battiti al minuto', x: 'Al mattino prima di alzarti, oppure il valore dell\'Apple Watch. Facoltativo.' }
  ];

  /* ===================== ALIMENTAZIONE =====================
     Un'abitudine ogni due settimane: si passa alla successiva quando la rispetti almeno 5 giorni su 7. */
  const HABITS = [
    { t: 'Bevi acqua durante il giorno', q: 'Hai bevuto circa 2 litri di acqua?', w: 'La sete si confonde spesso con la fame, e anche una piccola disidratazione abbassa la resa in allenamento.', how: ['Due bicchieri appena sveglio', 'Una bottiglia sempre sulla scrivania', 'Un bicchiere prima di ogni pasto'] },
    { t: 'Proteine a ogni pasto', q: 'Hai mangiato proteine a colazione, pranzo e cena?', w: 'Le proteine saziano di più e servono a mantenere e costruire muscolo mentre ti alleni.', how: ['Un palmo di mano a pasto', 'A colazione: yogurt greco, uova, ricotta o fesa di tacchino', 'Tieni in casa proteine pronte: tonno, legumi in vasetto, uova sode'] },
    { t: 'Metà piatto di verdura', q: 'A pranzo e a cena metà piatto era verdura?', w: 'Volume, fibre e sazietà con poche calorie: è il modo più semplice per mangiare meno senza fame.', how: ['Inizia il pasto dalla verdura', 'Verdure surgelate per le sere di fretta', 'Un contorno anche al ristorante'] },
    { t: 'Mangia con calma', q: 'Hai fatto i pasti principali in almeno 15 minuti?', w: 'Il segnale di sazietà arriva dopo 15-20 minuti: mangiando veloce si va oltre senza accorgersene.', how: ['Posate giù tra un boccone e l\'altro', 'Niente telefono a tavola', 'Smetti quando sei sazio all\'80%'] },
    { t: 'Spuntini scelti prima', q: 'Gli spuntini di oggi erano programmati?', w: 'Lo spuntino improvvisato è quello che sfugge di mano. Deciso prima, diventa un aiuto.', how: ['Frutta più yogurt o una manciata di frutta secca', 'Tieni gli spuntini già porzionati', 'Se non hai fame, non serve'] },
    { t: 'Bevande zuccherate e alcol solo nel weekend', q: 'Oggi niente bevande zuccherate o alcol?', w: 'Sono calorie che non saziano: toglierle in settimana è spesso il taglio più facile.', how: ['Acqua frizzante con limone', 'Al bar: caffè o acqua tonica zero', 'Nel weekend: un bicchiere, non la bottiglia'] },
    { t: 'Porzioni con la mano', q: 'Hai misurato le porzioni con la mano?', w: 'Le mani sono proporzionate al corpo e le hai sempre con te: niente bilancia.', how: ['Proteine: un palmo (due per gli uomini)', 'Carboidrati: un pugno', 'Grassi: un pollice', 'Verdure: due pugni'] },
    { t: 'Prepara in anticipo', q: 'Avevi già deciso cosa mangiare oggi?', w: 'Chi pianifica sgarra meno: la decisione è già presa quando arriva la fame.', how: ['Lista della spesa con proteine e verdure per 3-4 giorni', 'La domenica cuoci una base: riso, legumi, verdure al forno', 'Pranzo al sacco i giorni in ufficio'] },
    { t: 'Cena 2-3 ore prima di dormire', q: 'Hai cenato almeno 2 ore prima di andare a letto?', w: 'Dormire con lo stomaco pieno peggiora il sonno, e il sonno scarso aumenta la fame del giorno dopo.', how: ['Cena più leggera nelle sere tardi', 'Se hai fame dopo cena: tisana o yogurt', 'Cucina dopo l\'allenamento? Prepara prima'] },
    { t: 'Il pasto intorno all\'allenamento', q: 'Nei giorni di allenamento hai curato il pasto prima e dopo?', w: 'Energia per allenarti bene prima, proteine e carboidrati dopo per recuperare.', how: ['Prima (2-3 ore): pasto normale con carboidrati e proteine', 'Prima (30-60 minuti): banana o yogurt', 'Dopo (entro 2 ore): proteine e carboidrati'] }
  ];
  const PROTEIN = {
    onnivoro: 'Carne bianca, pesce, uova, yogurt greco, ricotta, legumi, bresaola, tonno.',
    vegetariano: 'Uova, yogurt greco, skyr, ricotta, formaggi magri, legumi, tofu, tempeh, seitan.',
    vegano: 'Legumi, tofu, tempeh, seitan, edamame, bevanda di soia, proteine di pisello. Combina legumi e cereali nella giornata.'
  };
  const TRAIN_FOOD = {
    pre: 'Prima di allenarti: un pasto normale 2-3 ore prima, oppure uno spuntino leggero 30-60 minuti prima (banana, yogurt, una fetta di pane con marmellata).',
    post: 'Dopo: entro 2 ore un pasto con proteine e carboidrati (pasta e tonno, riso e pollo, uova e pane, yogurt greco e frutta).',
    rest: 'Giorno di riposo: proteine come sempre, più verdura, carboidrati in porzione normale. Niente digiuni di compensazione.'
  };
  const TIPS = [
    'Leggi l\'etichetta partendo dagli ingredienti: sono in ordine di quantità. Se lo zucchero è tra i primi tre, è un dolce.',
    'Il pane integrale vero ha la farina integrale come primo ingrediente, non "farina di grano tenero tipo 0 e crusca".',
    'Pasta: un pugno da crudo è circa 80 grammi. Con verdure e una fonte proteica diventa un piatto unico completo.',
    'L\'olio extravergine fa bene ma è il condimento più calorico: misuralo col cucchiaio, non a filo.',
    'I legumi contano come proteine e come carboidrati: perfetti al posto della pasta, non insieme.',
    'Al ristorante: scegli un secondo con contorno, oppure un primo con proteine. Il pane è già un primo.',
    'La frutta va bene anche la sera: la frutta da sola non fa ingrassare, contano le calorie totali.',
    'Fame nervosa? Aspetta 10 minuti e bevi un bicchiere d\'acqua: se passa, non era fame.',
    'Le verdure surgelate sono nutrienti quanto quelle fresche e ti salvano le sere di corsa.',
    'Yogurt greco bianco più frutta: dolce, proteico, pronto in un minuto. Meglio degli yogurt alla frutta zuccherati.',
    'Uova: due uova sono circa 12 grammi di proteine. Sode, in frittata al forno o strapazzate.',
    'Il weekend conta come la settimana: due giorni di eccessi possono annullare cinque giorni buoni.',
    'Pesati sempre alle stesse condizioni: al mattino, dopo il bagno, prima di mangiare. Guarda la tendenza, non il singolo giorno.',
    'Dopo un pasto abbondante non saltare il successivo: riprendi semplicemente le abitudini.',
    'Il caffè va bene. Lo zucchero nel caffè, tre volte al giorno, sono circa 300 calorie a settimana.',
    'Frutta secca: una manciata è circa 30 grammi. Ottima, ma un sacchetto aperto davanti alla TV non è una manciata.',
    'La pizza si può mangiare: una a settimana, con un\'insalata prima, sta in qualsiasi programma.',
    'Pochi minuti di cammino dopo i pasti aiutano la digestione e alzano i passi della giornata.',
    'Pianifica il pranzo del giorno dopo mentre prepari la cena: cucina una porzione in più.',
    'I succhi di frutta non sono frutta: meglio il frutto intero, che sazia grazie alle fibre.',
    'La sete conta: in allenamento bevi a piccoli sorsi, anche se non hai sete.',
    'Sonno e fame sono collegati: dopo una notte corta la fame aumenta. Tienine conto, non è mancanza di volontà.'
  ];

  /* ===================== SALUTE ===================== */
  const HEALTH = {
    shortcut: 'Atlas Salute',
    steps: [
      ['Apri l\'app Comandi', 'Tocca + in alto a destra e chiama il comando esattamente «Atlas Salute».'],
      ['Passi di ieri', 'Aggiungi l\'azione «Trova campioni di Salute» (Find Health Samples): tipo Passi, data di inizio «ieri». Poi «Calcola statistiche» (Calculate Statistics) con Somma.'],
      ['Energia attiva e minuti di esercizio', 'Stessa cosa per Energia attiva e per Minuti di esercizio: trova i campioni di ieri e fai la somma.'],
      ['Battito a riposo, HRV, VO2 max e peso', 'Per ciascuno: «Trova campioni di Salute», ordina per data di inizio dal più recente, limite 1.'],
      ['Sonno', 'Trova i campioni di Analisi del sonno delle ultime 24 ore con valore «Dormendo» (core, profondo e REM), poi la somma della durata.'],
      ['Componi il testo', 'Aggiungi un\'azione «Testo» con questa riga, sostituendo ogni valore con la variabile corrispondente: ATLAS-SALUTE passi=… kcal=… esercizio=… riposo=… hrv=… vo2=… sonno=… peso=…'],
      ['Copia', 'Aggiungi «Copia negli appunti». Fatto: dal tasto in Atlas il comando parte, copia i dati e tu torni qui a toccare Importa.']
    ],
    note: 'I nomi delle azioni possono cambiare un po\' tra versioni di iOS. Se un valore manca, Atlas importa gli altri. Il sonno va bene in ore, minuti o secondi: Atlas lo riconosce.'
  };

  return { fit: { EX, SPLITS, SES_N, PAT_N, GOALS, COND, WARMUP, COOL, PAINS, EQUIP, PARQ, PARQ_YES, TESTS }, food: { HABITS, PROTEIN, TRAIN_FOOD, TIPS }, health: HEALTH };
})();
