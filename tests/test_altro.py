"""Altro: menu con lo stato, sicurezza e backup sempre raggiungibili, passaggi che arrivano in fondo. Dati inventati."""
from conftest import iso, open_app

OPP = """()=>{const S=__t.S;S.settings.opps=[
 {id:'o1',name:'Idea attiva',status:'attiva',why:'',tax:20,target:20000,review:'2026-01-05',steps:[],hours:[{d:__t.todayStr(),m:180}],incCat:'oi1',expCat:'oe1'},
 {id:'o2',name:'Idea nuova',status:'proposta',why:'',tax:0,target:0,steps:[],hours:[],incCat:'x1',expCat:'x2'},
 {id:'o3',name:'Idea vecchia',status:'archiviata',why:'',tax:0,target:0,steps:[],hours:[],incCat:'x3',expCat:'x4'}];
 S.tx.set('op1',{id:'op1',date:__t.todayStr(),amount:4500,type:'inc',cat:'oi1',acc:S.settings.accounts[0].id,note:'',avoid:false,rec:null,ts:1});
 S.settings.cats.push({id:'oi1',name:'Incassi',color:'#7a9',type:'inc',opp:'o1'});__t.reindex();__t.draw()}"""


def test_menu_dice_come_stanno_le_cose(app):
    app.js("localStorage.removeItem('lastBackup')"); app.go('altro')
    prima = app.pg.locator('.menu').first
    assert 'Nessun backup ancora' in prima.inner_text() and 'Face ID non attivo' in prima.inner_text()   # protezione in cima
    app.js("d=>localStorage.setItem('lastBackup',d)", iso(-10)); app.js('__t.draw()')
    assert 'Ultimo backup' in app.text('.menu') and app.pg.locator('.menu .t2.w').count() == 0
    app.js(OPP); assert '1 da valutare' in app.pg.locator('[data-go=opportunita]').text_content()


def test_sicurezza_ha_ancora_tutto(app):
    app.go('xsic'); pg = app.pg
    for s in ['[data-k=vpass]', '[data-k=vcode]', '[data-k=bio]', '[data-act=locknow]', '[data-act=factors]', '[data-act=logout]', '[data-act=logoutall]']:
        assert pg.locator('main ' + s).is_visible(), s                       # mai dentro un riquadro chiuso
    assert pg.locator('[data-act=lockmin]').count() == 4 and pg.locator('[data-act=lockset]').count() == 4
    assert pg.locator('[data-sec]').count() == 8
    app.click('[data-fold=secperso]>summary', 200); assert 'codice di recupero' in pg.locator('[data-fold=secperso]').inner_text()


def test_controllo_backup_cifrato(app):
    """Il controllo guarda il backup cifrato, non il CSV in chiaro."""
    app.js("()=>{localStorage.removeItem('lastBackup');localStorage.setItem('lastExport',__t.todayStr())}"); app.go('xsic')
    app.click('[data-fold=seccheck]>summary', 200)
    assert app.pg.locator('[data-fold=seccheck] [data-act=bkexp]').is_visible() and app.pg.locator('[data-fold=seccheck] input:disabled').is_checked() is False
    app.js("()=>localStorage.setItem('lastBackup',__t.todayStr())"); app.js('__t.draw()')
    assert app.pg.locator('[data-fold=seccheck] input:disabled').is_checked()


def test_apple_pay_si_prova_dalla_scheda(browser):
    a = open_app(browser); a.ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='https://app.test')
    a.go('xauto')
    for _ in range(2):                                                       # la prova si può ripetere
        a.click('[data-act=cliptest]', 300); a.click('main [data-act=clip]', 500)
        assert '12,50' in a.pg.inner_text('#amt')
        a.click('[data-e=close]', 200)
    a.ctx.close()


def test_promemoria_ricorda_orario_e_porta_al_punto(app):
    app.go('xprom'); app.pg.fill('#t-sera', '22:15')
    with app.pg.expect_download():
        app.pg.click('[data-act=icsday][data-v=sera]')
    app.go('altro', 300); app.go('xprom', 300); assert app.pg.input_value('#t-sera') == '22:15'
    app.click('[data-sec=pscad2]', 500); assert app.pg.locator('details[data-fold=pscad2][open]').count() == 1
    app.go('xprom', 300); app.click('[data-sec=agics]', 500); assert app.pg.locator('details[data-fold=agics][open]').count() == 1


def test_opportunita(browser):
    for w in (390, 320):
        a = open_app(browser, w); a.js(OPP); a.go('opportunita', 400)
        assert not a.overflow() and not a.overlap(), w
        assert a.pg.locator('.goal', has_text='Idea vecchia').is_visible() is False
        a.click('.goal [data-act=oppst][data-id=o1][data-v=pausa]', 400)     # scaduta la revisione si può mettere in pausa
        assert a.js("__t.S.settings.opps[0].status") == 'pausa'
        a.click('.top [data-go=altro]', 400); assert a.js('__t.S.view') == 'altro'
        a.ctx.close()


def test_verifica_apre_il_conto(app):
    app.go('xver', 400); app.click('main [data-act=form][data-k=acc]', 400)
    assert app.pg.locator('#sheet #f1').is_visible()
