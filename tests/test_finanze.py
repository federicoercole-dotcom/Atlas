"""Finanze essenziale: niente ripetizioni tra le schede e nessun passaggio lasciato a metà."""
import pytest
from conftest import iso, open_app
from test_movimenti import SEED

DL = {'id': 'dA', 'name': 'Bollo auto', 'date': iso(2), 'amount': 18000, 'repeat': 'none', 'cat': 'trasporti'}


def test_pagata_registra_la_spesa_e_chiude_la_scadenza(app):
    app.js(SEED); app.seed(deadlines=[DL]); app.go('oggi', 400)
    if not app.pg.locator('[data-act=dlpay][data-v=dA]').count():
        app.click('.hm-more')
    app.click('[data-act=dlpay][data-v=dA]', 400)
    assert app.js("__t.S.settings.deadlines.length") == 1       # aperto il foglio: non è ancora successo niente
    app.click('[data-e=save]', 700)
    assert app.js("[...__t.S.tx.values()].filter(t=>t.note==='Bollo auto'&&t.amount===18000&&t.cat==='trasporti').length") == 1
    assert app.js("__t.S.settings.deadlines.length") == 0
    assert 'scadenza chiusa' in app.toast()


def test_pagata_annullata_non_cambia_nulla_e_ricorrente_avanza(app):
    app.js(SEED); app.seed(deadlines=[{**DL, 'repeat': 'yearly'}])
    app.js("()=>{localStorage.setItem('fold.pscad2','1')}"); app.go('piano', 400)
    n = app.js("__t.S.tx.size")
    app.click('.fold [data-act=dlpay]', 400); app.js("__t.closeSheet()")
    assert app.js("__t.S.tx.size") == n and app.js("__t.S.settings.deadlines[0].date") == iso(2)
    app.click('.fold [data-act=dlpay]', 400); app.click('[data-e=save]', 700)
    assert app.js("__t.S.tx.size") == n + 1 and app.js("__t.S.settings.deadlines[0].date") > iso(300)


def test_i_consigli_aprono_la_parte_giusta_del_piano(app):
    app.js(SEED); app.go('oggi', 400)
    app.click('.cnode[data-sec=pemer]', 500)
    assert app.js('__t.S.view') == 'piano' and app.js("document.querySelector('[data-fold=pemer]').open") is True
    r = app.pg.locator('[data-fold=pemer]').bounding_box()
    assert 0 <= r['y'] < 700


def test_indietro_torna_da_dove_sei_venuto(app):
    app.js(SEED); app.go('piano', 400); app.click('.btns [data-go=xric]', 400)
    app.click('.top .ib[data-go]', 400)
    assert app.js('__t.S.view') == 'piano'
    app.go('altro', 300); app.click('[data-go=xric]', 400); app.click('.top .ib[data-go]', 400)
    assert app.js('__t.S.view') == 'altro'


def test_consigli_non_ripetuti_e_confronto_a_pari_giorni(app):
    app.js(SEED); app.go('consulente', 400)
    titoli = app.js("[...document.querySelectorAll('.ins .h span:last-child')].map(e=>e.textContent)")
    assert titoli and len(titoli) == len(set(titoli)), titoli
    # una spesa del mese scorso più avanti di oggi non entra nel confronto
    app.pg.clock.set_fixed_time(iso()[:8] + '10T12:00:00')
    app.js("""()=>{const S=__t.S,m=__t.todayStr().slice(0,7),d=new Date(m+'-01T12:00:00');d.setMonth(d.getMonth()-1);const p=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');S.tx.clear();
      const a=(id,date,amount)=>S.tx.set(id,{id,date,amount,type:'exp',cat:'svago',acc:S.settings.accounts[0].id,note:'',rec:null,ts:1});a('x1',p+'-05',4000);a('x2',p+'-20',90000);a('x3',m+'-06',5000);__t.reindex();__t.draw()}""")
    assert '+10' in app.js("document.querySelector('[data-fold=cons-cat] summary').textContent")


def test_scadenza_scaduta_non_pagata_resta_tolta_dal_disponibile(app):
    app.js(SEED)
    app.js("()=>{__t.S.settings.accounts.forEach(a=>{a.initial=500000;a.since='2026-01-01';a.sinceTs=0});__t.reindex()}")
    prima = app.js("__t.trueAvailable().value")
    app.seed(deadlines=[{**DL, 'date': iso(-3)}])
    assert app.js("__t.trueAvailable().value") == prima - 18000


@pytest.mark.parametrize('width', [320, 390])
def test_impaginazione_con_tutto_aperto(browser, width):
    app = open_app(browser, width=width, height=844); app.js(SEED); app.seed(deadlines=[DL]); bad = {}
    for v in ['oggi', 'movimenti', 'piano', 'consulente']:
        app.go(v, 350)
        app.js("()=>document.querySelectorAll('main details').forEach(d=>d.open=true)"); app.pg.wait_for_timeout(200)
        if app.pg.locator('.hm-more').count(): app.click('.hm-more')
        o = app.overflow() + app.overlap()
        if o: bad[v] = o
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()
