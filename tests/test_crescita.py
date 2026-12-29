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


def test_oggi_essenziale(app):
    app.go('crescita', 500)
    assert 'Anamnesi' in app.js("__t.creData().day[0].t")                # senza anamnesi il primo passo è lì
    app.seed([ana()]); app.go('crescita', 500)
    pg = app.pg
    assert pg.locator('.ccard').count() == 0 and pg.locator('#asay').count() == 0 and pg.locator('.cresay').count() == 0
    assert pg.locator('[data-hub=cre] .cnode').count() == 5
    app.click('.cday [data-v^="crego"], .cday [data-v="coach|prog|cocheck"]', 500)
    assert app.js("__t.S.view+'|'+__t.S.coachTab") == 'coach|prog' and pg.locator('#gw').is_visible()
    app.go('crescita', 500); app.click('.cnx[data-go=chitarra]', 500)     # apre il punto dove si mette in agenda
    assert pg.locator('details[data-fold=esched_chitarra][open]').count() == 1


def test_oggi_apre_subito_la_sessione(app):
    app.seed([ana()]); app.go('crescita', 500)
    app.click('.cday [data-v^="duostart"]', 600)
    assert app.js("__t.S.view==='inglese'&&__t.S.duo.ex.length>=8") and app.pg.locator('.duo-run').count() == 1


def test_apple_watch_importa_al_ritorno(app):
    """Il comando si apre fuori da Atlas: al ritorno la voce di Oggi diventa «Importa», anche se l'app è ripartita."""
    app.seed([ana()]); app.js("localStorage.setItem('hkWait',String(Date.now()))"); app.go('crescita', 500)
    assert 'Importa' in app.pg.locator('.cday', has_text='Apple Watch').inner_text()
    app.go('salute', 400); assert app.pg.locator('.hkbtns .pri').get_attribute('data-g') == 'hkpaste'
    app.js("localStorage.setItem('hkWait','0')"); app.go('crescita', 400); app.go('salute', 400)
    assert app.pg.locator('.hkbtns .pri').get_attribute('data-g') == 'hkrun'


def test_misura_sbagliata_si_toglie(app):
    app.seed([ana(), {'_k': 'bp', 'id': 'p1', 'date': iso(-1), 'time': '08:00', 'sys': 200, 'dia': 60, 'hr': None}, {'_k': 'body', 'id': 'k1', 'date': iso(-1), 'weight': 40, 'waist': None}])
    app.go('salute', 400); app.click('[data-fold=hkbpl]>summary', 200); app.click('[data-g=logdel][data-v=p1]', 500)
    assert app.js("__t.S.items.has('p1')") is False
    app.js("__t.S.coachTab='prog'"); app.go('coach', 400); app.click('[data-fold=cobody]>summary', 200); app.click('[data-g=logdel][data-v=k1]', 500)
    assert app.js("__t.S.items.has('k1')") is False


def test_segnali_una_volta_sola(app):
    """Sonno e passi stanno in Salute, non anche nei messaggi del coach."""
    app.seed([ana()] + [{'_k': 'daylog', 'id': f'd{i}', 'date': iso(-i), 'steps': 4100, 'sleep': 6.5, 'src': 'watch'} for i in range(0, 8)])
    app.go('salute', 400); txt = app.pg.locator('main').inner_text(); assert 'Dormi poco' in txt and 'Passi sotto' in txt
    app.js("__t.S.coachTab='train'"); app.go('coach', 400); txt = app.pg.locator('main').inner_text(); assert 'Dormi poco' not in txt and 'Passi sotto' not in txt


def test_numeri_nutrizione_nel_riquadro(browser):
    from conftest import open_app
    for w in (390, 320):
        a = open_app(browser, w); a.seed([ana()]); a.js("__t.S.coachTab='food'"); a.go('coach', 400)
        assert not a.overflow() and not a.overlap(), w
        a.ctx.close()
