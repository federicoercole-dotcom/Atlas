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
