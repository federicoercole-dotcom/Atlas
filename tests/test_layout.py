"""Impaginazione a 390 pt (iPhone 13 Pro) e, per margine, a 320 pt (iPhone piccoli o testo ingrandito).
Per ogni schermata e ogni foglio: niente fuori dallo schermo, niente testo tagliato, niente elementi sovrapposti,
nessuna etichetta che esce dal proprio pulsante. Le animazioni d'ingresso sono spente (si misura la posizione finale)."""
import pytest
from conftest import open_app, ana, iso
from test_movimenti import SEED

VIEWS = ['home', 'punto', 'oggi', 'movimenti', 'piano', 'consulente', 'agenda', 'agcal', 'agtodo', 'casa', 'cman', 'cute', 'cdom', 'cinv',
         'crescita', 'coach', 'salute', 'pianoforte', 'chitarra', 'inglese', 'altro', 'xauto', 'opportunita', 'xconti', 'xver', 'xric',
         'xcat', 'xdati', 'xsic', 'xprom', 'xvoce', 'teoria']
SHEETS = [('nuovo movimento', "__t.openEntry()"), ('modifica movimento', "__t.openEntry(__t.S.tx.get('piz'))"),
          ('movimento da Apple Pay', "__t.openEntry(null,{type:'exp',buf:'13,30',note:'Bar Centrale'})"),
          ('giroconto', "__t.openEntry(null,{type:'giro'})"), ('dettagli aperti', "__t.openEntry(__t.S.tx.get('piz'));__t.S&&document.querySelector('[data-e=more]').click()"),
          ('conto', "__t.openForm('acc',__t.S.settings.accounts[0].id)"), ('impegno', "__t.openForm('ev',null,{})"), ('attività', "__t.openForm('task',null,{})"),
          ('accantonamento', "__t.openForm('fund','f1')"), ('bolletta', "__t.openForm('bill',null,{})"), ('manutenzione', "__t.openForm('maint',null,{})"),
          ('utenza', "__t.openForm('util',null,{})"), ('scadenza', "__t.openForm('dl',null,{})")]


def setup(app):
    app.js(SEED); app.seed([ana(), {'_k': 'util', 'id': 'u1', 'kind': 'luce', 'name': 'Luce', 'provider': 'Fornitore Energia Elettrica SpA', 'unit': 'kWh', 'cat': 'casa'},
                            {'_k': 'task', 'id': 't1', 'title': "Chiamare l'idraulico per la perdita sotto il lavello della cucina", 'due': iso(-2), 'area': 'casa'}])
    app.js("(()=>{const S=__t.S;S.settings.funds=[{id:'f1',name:'Assicurazione auto',annual:50000,due:11,start:'2026-01',cat:'altro',initial:0}];__t.draw()})()")


@pytest.mark.parametrize('width', [320, 390])
def test_schermate(browser, width):
    app = open_app(browser, width=width, height=693 if width == 320 else 844); setup(app)
    bad = {}
    for v in VIEWS:
        app.go(v, 350)
        o = app.overflow() + app.overlap()
        if o:
            bad[v] = o
    app.go('movimenti', 300)
    for k in ['per', 'cat', 'acc', 'type', 'q']:
        app.click(f'[data-act=mpick][data-v={k}]', 250)
        o = app.overflow() + app.overlap()
        if o:
            bad['filtro ' + k] = o
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()


@pytest.mark.parametrize('width', [320, 390])
def test_fogli(browser, width):
    app = open_app(browser, width=width, height=693 if width == 320 else 844); setup(app)
    bad = {}
    for name, js in SHEETS:
        app.go('oggi', 200); app.pg.evaluate(js); app.pg.wait_for_timeout(350)
        o = app.overflow() + app.overlap()
        if o:
            bad[name] = o
        app.pg.evaluate("__t.closeSheet()"); app.pg.wait_for_timeout(250)
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()


@pytest.mark.parametrize('width', [320, 390])
def test_teoria_e_inglese(browser, width):
    """Ogni lezione di teoria, ogni tipo di domanda (con risposta e spiegazione) e una sessione d'inglese per livello."""
    app = open_app(browser, width=width, height=693 if width == 320 else 844); bad = {}
    app.go('teoria', 300)
    n = app.js("window.COURSES.teoria.units.length")
    for i in range(n):
        app.js(f"(()=>{{__t.S.teoU={i};__t.S.teo=null;__t.draw()}})()"); app.pg.wait_for_timeout(150)
        o = app.overflow() + app.overlap()
        if o: bad[f'lezione {i+1}'] = o
    for g in app.js("Object.keys(__t.TGEN)"):
        for k in range(3):
            app.js(f"(()=>{{const U=window.COURSES.teoria.units,u=U.find(x=>x.gen.includes('{g}'));const q={{...__t.TGEN['{g}'](u),u:u.id}};__t.S.teo={{ui:0,qs:[q],i:0,sel:null,ok:0,wrong:[],t0:Date.now()}};__t.draw()}})()"); app.pg.wait_for_timeout(120)
            o = app.overflow() + app.overlap()
            if o: bad[f'domanda {g}'] = o
            app.js("(()=>{const T=__t.S.teo;T.sel=0;__t.draw()})()"); app.pg.wait_for_timeout(100)
            o = app.overflow() + app.overlap()
            if o: bad[f'risposta {g}'] = o
    app.js("(()=>{__t.S.teo=null;__t.S.teoU=null})()")
    app.go('inglese', 300)
    for lv in range(3):
        app.js(f"(()=>{{__t.S.items.set('duo',{{_k:'duo',id:'duo',xp:0,days:{{}},srs:{{}},sk:{{s1:{lv}}},seen:{{}},goal:20}});__t.S.duo=__t.duoSession(0,false);__t.draw()}})()")
        assert app.js("__t.S.duo.lv") == lv
        for i in range(10):
            app.js(f"(()=>{{const D=__t.S.duo;if(D&&D.i<D.ex.length-1&&{i}>0)D.i++;__t.draw()}})()"); app.pg.wait_for_timeout(80)
            o = app.overflow() + app.overlap()
            if o: bad[f'inglese liv {lv+1} es {i}'] = o
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()
