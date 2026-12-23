"""Inglese: tre livelli diversi e nessuna frase ripetuta finché non sono state viste tutte."""

RUN = """async(i)=>{const D=__t.duoSession(0,false);__t.S.duo=D;for(const e of D.ex)if(e.item)D.res[e.item.id]=true;
  const r={lv:D.lv,types:D.ex.map(e=>e.type),used:D.used};await __t.duoFinish();__t.S.duo=null;__t.S.duoEnd=false;return r}"""


def test_tre_sessioni_senza_ripetizioni(app):
    used, lv, types = [], [], []
    for i in range(3):
        r = app.js(RUN, i)
        used += r['used']; lv.append(r['lv']); types.append(r['types'])
    assert lv == [0, 1, 2]
    assert len(used) == len(set(used)), 'una frase o domanda è tornata nella stessa tappa'
    assert len([u for u in used if u.startswith('s1:s')]) == 18                # 18 frasi diverse in 3 sessioni
    assert not ({'type', 'speak'} & set(types[0]))                  # livello 1: solo capire
    assert 'tiles_en' in types[1] or 'listen' in types[1]           # livello 2: comporre e ascoltare
    assert 'type' in types[2] or 'speak' in types[2]                # livello 3: scrivere o parlare
    assert app.js("__t.duoRec().sk.s1") == 3


def test_ogni_tappa_ha_abbastanza_contenuto(app):
    for sk in app.js("__t.GR?0:window.COURSES.inglese.duo.skills.map(s=>[s.id,s.sents.length,s.words.length,(s.gram||[]).length])"):
        assert sk[1] >= 24 and sk[2] >= 8 and sk[3] == 4, sk


def test_risposte_alternative_e_forme_contratte(app):
    r = app.js("""(()=>{const sk=window.COURSES.inglese.duo.skills.find(s=>s.id==='s2'),it=__t.duoItems(sk).find(x=>x.it==='Lavo i piatti.'),
      e={type:'type',target:it.en.replace(/[.]/g,'').split(' '),item:it},neg={type:'type',target:['I','do','not','understand'],item:{alt:[]}};
      return [it.en,__t.duoCheck(e,null,'i wash the dishes'),__t.duoCheck(e,null,'I do the washing-up'),__t.duoCheck(e,null,'I wash the plate'),
        __t.duoCheck(neg,null,"I don't understand"),__t.duoCheck(neg,null,'I don’t understand')]})()""")
    assert r == ['I wash the dishes.', True, True, False, True, True]


def test_microfono_non_blocca(app):
    # un riconoscimento vocale che non risponde mai (come capita nelle app aggiunte alla Home su iPhone)
    app.js("""(()=>{window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=()=>{};this.abort=()=>{this.aborted=true};this.stop=()=>{}};
      const D=__t.duoSession(0,false);D.ex[0]={type:'speak',q:'Leggi',prompt:'I start work at nine.',target:['I','start','work','at','nine'],say:'',item:null};__t.S.duo=D;__t.draw()})()""")
    app.go('inglese', 200)
    app.click('[data-g=dspeak]', 300)
    assert app.js("__t.S.duo.rec") is True
    app.click('[data-g=dspeak]', 300)                      # secondo tocco: smette di ascoltare
    assert app.js("__t.S.duo.rec") is False
    app.click('[data-g=dspeak]', 300)
    app.pg.wait_for_timeout(8600)                          # da solo dopo 8 secondi
    assert app.js("__t.S.duo.rec") is False
    assert app.pg.locator('[data-g=duoquit]').count() == 1  # l'app risponde ancora
