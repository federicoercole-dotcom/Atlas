"""Teoria musicale: generatori corretti e sempre diversi, teoria giusta, sessione completa, impaginazione."""

def test_musica_giusta(app):
    r = app.js("""(()=>{const t=__t,N=(s,a)=>t.tN(t.tD(s),a||0);return {
      sol:t.tList(t.tScale(N('G4'))),re:t.tList(t.tScale(N('D4'))),fa:t.tList(t.tScale(N('F4'))),sib:t.tList(t.tScale(N('B3',-1))),
      reM:t.tList(t.tTriad(N('D4'),'maggiore')),lam:t.tList(t.tTriad(N('A4'),'minore')),sid:t.tList(t.tTriad(N('B4'),'diminuito')),
      sol7:t.tList(t.tSev(N('G4'),'7')),domaj7:t.tList(t.tSev(N('C4'),'maj7')),rem7:t.tList(t.tSev(N('D4'),'m7'))}})()""")
    assert r['sol'] == 'Sol – La – Si – Do – Re – Mi – Fa♯'
    assert r['re'] == 'Re – Mi – Fa♯ – Sol – La – Si – Do♯'
    assert r['fa'] == 'Fa – Sol – La – Si♭ – Do – Re – Mi'
    assert r['sib'] == 'Si♭ – Do – Re – Mi♭ – Fa – Sol – La'
    assert r['reM'] == 'Re – Fa♯ – La' and r['lam'] == 'La – Do – Mi' and r['sid'] == 'Si – Re – Fa'
    assert r['sol7'] == 'Sol – Si – Re – Fa' and r['domaj7'] == 'Do – Mi – Sol – Si' and r['rem7'] == 'Re – Fa – La – Do'


def test_ogni_generatore_produce_domande_valide(app):
    bad = app.js("""(()=>{const out=[],U=window.COURSES.teoria.units;for(const g of Object.keys(__t.TGEN))for(let i=0;i<300;i++){
      const u=U.find(x=>x.gen.includes(g)),q=__t.TGEN[g](u),txt=JSON.stringify(q);
      if(!q.o.includes(q.ans))out.push(g+': risposta non tra le opzioni');
      if(new Set(q.o).size!==q.o.length)out.push(g+': opzioni doppie '+q.o.join('|'));
      if(q.o.length<2)out.push(g+': poche opzioni');
      if(/undefined|NaN|♯♯|♭♭|\\?\\?/.test(txt))out.push(g+': testo errato '+txt.slice(0,120))}
      return [...new Set(out)].slice(0,10)})()""")
    assert not bad, bad


def test_sessione_varia(app):
    qs = app.js("__t.teoQuestions(0).map(q=>JSON.stringify([q.q,q.ans,q.fig||'',q.play||'']))")
    assert len(qs) == 20 and len(set(qs)) >= 18      # 20 domande, praticamente tutte diverse


def test_unita_completata_e_sblocco(app):
    app.go('teoria', 300)
    app.click('[data-act=teounit][data-v="0"]', 300)
    assert 'pentagramma' in app.text().lower()
    app.click('[data-act=teostart][data-v="0"]', 300)
    for i in range(20):
        k = app.js("(()=>{const e=__t.S.teo.qs[__t.S.teo.i];return e.o.indexOf(e.ans)})()")
        app.click(f'[data-act=teoans][data-v="{k}"]', 120)
        app.click('[data-act=teonext]', 150)
    assert '20 su 20' in app.text()
    assert app.js("__t.teoRec().u.t1.done") is True
    app.click('[data-act=teoclose]', 300)
    assert app.pg.locator('[data-act=teounit][data-v="1"]').count() >= 1     # unità 2 sbloccata


def test_scheda_nei_corsi(app):
    for v in ['pianoforte', 'chitarra']:
        app.go(v, 400)
        assert app.pg.locator('[data-act=teogo]').count() == 1, v
    app.click('[data-act=teogo]', 400)
    assert app.js('__t.S.view') == 'teoria'
