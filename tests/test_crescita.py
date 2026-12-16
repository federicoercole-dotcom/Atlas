"""Crescita: anamnesi e programma, progressione, nutrizione, salute, panoramica Oggi, corsi e inglese."""
from conftest import iso, ana


def ch(app, g, v):
    app.click(f'[data-g={g}][data-v="{v}"]', 120)


def nxt(app):
    app.click('[data-g=anext]', 250)


def test_anamnesi_completa_e_programma(app):
    pg = app.pg; app.go('coach')
    nxt(app); assert 'sesso' in app.toast().lower()                   # validazione
    ch(app, 'aset', 'sex|m'); pg.fill('#a_by', '1988'); pg.fill('#a_h', '178'); pg.fill('#a_w', '99,2'); nxt(app)
    ch(app, 'aset', 'goal|grasso'); nxt(app)
    ch(app, 'aset', 'exp|passato'); ch(app, 'aset', 'job|seduto'); nxt(app)
    ch(app, 'aset', 'freq|3'); ch(app, 'atog', 'days|1'); nxt(app); assert 'almeno 3' in app.toast()
    ch(app, 'atog', 'days|3'); ch(app, 'atog', 'days|5'); ch(app, 'aset', 'dur|60'); ch(app, 'aset', 'place|casa'); nxt(app)
    ch(app, 'atog', 'pains|ginocchia'); nxt(app)
    ch(app, 'aset', 'diet|onnivoro'); nxt(app)
    for i in range(7):
        ch(app, 'apq', f'{i}|0')
    nxt(app)
    pg.fill('#t_push', '6'); pg.fill('#t_plank', '35'); app.click('[data-g=adone]', 700)
    lv = app.js("(()=>{const p=__t.fitP();return ['squat','spinta','core'].map(k=>__t.curEx(p,k).e)})()")
    assert all('ginocchia' not in e['avoid'] for e in lv)                # esercizi a rischio esclusi
    assert lv[1]['id'] == 'pu_knee'                                      # 6 piegamenti → sulle ginocchia
    assert app.js("__t.fitCycle(__t.fitP()).n") == 1


def test_progressione_solo_con_serie_segnate(app):
    app.seed([ana()]); app.go('coach')
    before = app.js("__t.curEx(__t.fitP(),'spinta').e.id")
    app.click('[data-g=wkstart]', 400); ch(app, 'wkrpe', '7'); app.click('[data-g=wkdone]', 700)
    assert app.js("__t.curEx(__t.fitP(),'spinta').e.id") == before       # serie vuote: nessun cambio di livello
    app.click('[data-g=wkstart]', 400)
    ins = app.pg.locator('[data-gw=rep]')
    for k in range(ins.count()):
        ins.nth(k).fill('20')
    ch(app, 'wkrpe', '7'); app.click('[data-g=wkdone]', 700)
    assert app.js("__t.curEx(__t.fitP(),'spinta').e.id") != before       # tutte al massimo e fatica 7: si sale


def test_nutrizione_mai_sotto_il_metabolismo(app):
    app.seed([ana()])
    t = app.js("__t.nutTargets(__t.fitP())")
    assert t['kcal'][0] >= t['bmr'] and t['kcal'][0] < t['kcal'][1]
    assert 120 <= t['prot'][0] <= t['prot'][1] <= 200


def test_salute_import_e_prontezza(app):
    items = [ana()] + [{'_k': 'daylog', 'id': f'd{i}', 'date': iso(-i), 'steps': 7000, 'sleep': 7.2, 'rhr': 58, 'hrv': 46, 'src': 'watch'} for i in range(1, 15)]
    app.seed(items); app.go('salute')
    app.js("__t.S.hkManual=true;__t.draw()")
    app.pg.fill('#hktxt', 'ATLAS-SALUTE passi=8.123 riposo=67 hrv=31 sonno=19800 peso=98,4'); app.click('[data-g=hktext]', 600)
    d = app.js("__t.dayLog(__t.todayStr())")
    assert d['rhr'] == 67 and d['hrv'] == 31 and abs(d['sleep'] - 5.5) < 0.01
    assert app.js("__t.dayLog(__t.addDays(__t.todayStr(),-1)).steps") == 8123
    assert app.js("__t.readiness().lvl") == 'low'
    assert app.js("__t.parseHealth('steps=999999 rhr=10').n") == 0       # valori assurdi scartati


def test_panoramica_oggi(app):
    app.seed([ana(), {'_k': 'ev', 'id': 'ev1', 'title': 'Allenamento: seduta b', 'date': iso(0), 'time': '19:00', 'end': '20:00'}])
    app.go('crescita', 800)
    d = app.js("__t.creData().day.map(x=>[x.k,x.done])")
    assert d[0][0] == 'coach' and len(d) >= 3
    assert 'Ti mancan' in app.js("__t.creBrief()") or 'completata' in app.js("__t.creBrief()")
    app.click('.cday [data-act=growth][data-v="hab|1"]', 500)
    assert app.js("__t.nutState(__t.fitP()).today") is True


def test_corsi_si_aprono(app):
    for v in ['pianoforte', 'chitarra']:
        app.go(v); app.click('.cont', 500)
        assert app.pg.locator('[data-g=lesclose]').count() == 1, v
        app.click('[data-g=lesclose]', 300)
    app.go('inglese'); app.click('[data-g=engtab][data-v=les]', 300); app.click('.cont', 500)
    assert app.pg.locator('.qf').count() > 0


def test_inglese_sessione_duolingo(app):
    app.go('inglese', 600)
    app.pg.locator('[data-g=duosk][data-v="0"]').dispatch_event('click'); app.pg.wait_for_timeout(200); app.click('[data-g=duostart]', 300)
    assert app.js("!!__t.S.duo&&__t.S.duo.ex.length>=8")
