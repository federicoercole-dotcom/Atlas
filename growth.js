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

  return { fit: FIT };
})();
