"""Casa: bollette, pagamenti collegati a Finanze, costi, agenda della casa, promemoria."""
import pytest
from conftest import iso, open_app

def seed_casa(app):
    app.js("(()=>{const S=__t.S;S.settings.accounts.forEach(a=>{a.initial=1234567;a.since='2026-11-01';a.sinceTs=0});S.settings.home={setup:true}})()")
    app.seed([
        {'_k': 'util', 'id': 'uL', 'kind': 'luce', 'name': 'Luce', 'unit': 'kWh', 'cat': 'casa', 'cycle': 2, 'pay': 'man',
         'readings': [{'d': iso(-100), 'v': 12000}, {'d': iso(-70), 'v': 12210}, {'d': iso(-40), 'v': 12450}]},
        {'_k': 'util', 'id': 'uG', 'kind': 'gas', 'name': 'Gas', 'unit': 'Smc', 'cat': 'casa', 'cycle': 2, 'pay': 'rid', 'readings': []},
        *[{'_k': 'bill', 'id': f'b{i}', 'uid': 'uL', 'amount': a, 'due': iso(-60 * (6 - i)), 'from': iso(-60 * (7 - i)), 'to': iso(-60 * (6 - i) - 1),
           'qty': q, 'pay': 'man', 'paid': iso(-60 * (6 - i) - 1)} for i, (a, q) in enumerate([(11200, 420), (9800, 380), (8600, 330), (9100, 350), (10400, 400)], 1)],
        {'_k': 'bill', 'id': 'b6', 'uid': 'uL', 'amount': 12300, 'due': iso(3), 'from': iso(-60), 'to': iso(-1), 'qty': 470, 'pay': 'man'},
        {'_k': 'bill', 'id': 'g1', 'uid': 'uG', 'amount': 15500, 'due': iso(0), 'pay': 'rid'},
        {'_k': 'maint', 'id': 'm1', 'name': 'Caldaia: controllo', 'every': 12, 'last': iso(-370), 'hist': [{'d': iso(-370)}]}],
        deadlines=[{'id': 'dT', 'name': 'TARI rata 2', 'date': iso(4), 'amount': 14000, 'area': 'casa', 'repeat': 'none', 'cat': 'casa'}],
        recurring=[{'id': 'rc1', 'desc': 'Bolletta luce', 'amount': 9000, 'type': 'exp', 'day': 28, 'cat': 'casa', 'acc': 'conto'}])


def test_costi_e_stime(app):
    seed_casa(app)
    c = app.js("__t.utilCost(__t.S.items.get('uL'))")
    assert c['n'] == 6
    exp = round((11200 + 9800 + 8600 + 9100 + 10400 + 12300) / 360 * 30.44)
    assert abs(c['monthly'] - exp) <= 150, (c['monthly'], exp)          # costo al mese sui giorni coperti
    assert 0.2 < c['unit'] / 100 < 0.35                                 # €/kWh plausibile
    assert app.js("__t.casaCosts().tot") > 0


def test_pagare_non_cambia_il_disponibile(app):
    seed_casa(app)
    # scadenze a oggi: negli ultimi giorni del mese «fra 3 giorni» cade nel mese dopo, che il disponibile non conta ancora
    app.js("d=>{__t.S.items.get('b6').due=d;__t.S.settings.deadlines.find(x=>x.id==='dT').date=d}", iso(0))
    ta0 = app.js("__t.trueAvailable().value")
    app.go('cute'); app.click('[data-act=billpay][data-v=b6]', 700)
    b = app.js("(()=>{const b=__t.S.items.get('b6');const t=__t.S.tx.get(b.txId);return {paid:b.paid,tx:t&&[t.amount,t.cat]}})()")
    assert b['paid'] == iso(0) and b['tx'] == [12300, 'casa']
    assert app.js("__t.trueAvailable().value") == ta0
    app.click('[data-act=dlpaid][data-v=dT]', 700)
    assert app.js("__t.trueAvailable().value") == ta0
    assert app.js("(__t.S.settings.deadlines||[]).some(x=>x.id==='dT')") is False


def test_promemoria_brief_e_calendario(app):
    seed_casa(app)
    brief = app.js("__t.homeBrief().filter(x=>x.area==='casa').map(x=>x.t)")
    assert any('Luce' in t for t in brief) and any('Gas' in t for t in brief) and any('TARI' in t for t in brief)
    cal = app.js("__t.calEntries().filter(e=>e.kind==='bill')")
    assert cal and all('-P2DT15H' in e['triggers'] for e in cal)


def test_bolletta_incollata(app):
    txt = ("Bolletta relativa al periodo dal 01/11/2026 al 31/12/2026. Consumo fatturato 412 kWh (letture stimate). "
           "Totale da pagare € 98,45 entro il 15/01/2027. Addebito diretto su conto (SDD).")
    p = app.js("t=>__t.parseBill(t)", txt)
    assert p == {'amount': 9845, 'due': '2027-01-15', 'from': '2026-11-01', 'to': '2026-12-31', 'qty': 412, 'pay': 'rid', 'est': True}


def test_manutenzione_con_costo(app):
    seed_casa(app)
    n = app.js("__t.S.tx.size")
    app.go('cman'); app.click('[data-act=mfatto][data-v=m1]', 300); app.pg.fill('#f2', '95'); app.click('[data-e=fsave]', 700)
    assert app.js("__t.S.tx.size") == n + 1
    assert app.js("__t.S.items.get('m1').last") == iso(0)


def test_avviso_doppio_conteggio(app):
    seed_casa(app); app.go('casa')
    assert 'contata due volte' in app.text()


def test_ogni_pagamento_una_volta_e_piu_apre_la_bolletta(app):
    seed_casa(app); app.go('cute')
    app.js("()=>document.querySelectorAll('main details').forEach(d=>d.open=true)")
    assert app.pg.locator('[data-act=billpay][data-v=b6]').count() == 1
    app.click('#fab'); assert app.text('#sheet h2') == 'Nuova bolletta'
    app.js("__t.closeSheet()"); app.js("()=>{for(const [k,x] of __t.S.items)if(x._k==='util')__t.S.items.delete(k);__t.draw()}")
    app.click('#fab'); assert app.text('#sheet h2') == 'Nuova utenza'


def test_attivita_senza_data_non_e_urgente(app):
    app.js("__t.S.settings.home={setup:true}")
    app.seed([{'_k': 'task', 'id': 't1', 'title': 'Montare la mensola', 'due': '', 'area': 'casa', 'created': 1},
              {'_k': 'maint', 'id': 'm9', 'name': 'Filtri', 'every': 1, 'last': iso(-45)},
              {'_k': 'task', 'id': 't2', 'title': 'Filtri', 'due': iso(1), 'area': 'casa', 'mref': 'm9', 'created': 1}])
    app.go('casa')
    assert app.text('[data-hub=casa] .crec b') == '1'                   # solo «Filtri»: la mensola non ha fretta
    assert app.js("[...document.querySelectorAll('.crw .crt b')].map(e=>e.textContent)") == ['Filtri', 'Montare la mensola']
    app.click('.crw .crt'); assert app.text('#sheet h2') == 'Modifica attività'


def test_ricorrenti_doppie_e_ritorno_in_casa(app):
    seed_casa(app); app.go('casa'); app.click('[data-go=xric]', 400)
    assert app.js('__t.S.view') == 'xric' and 'CASA' in app.text('.top h1').upper()
    app.click('.top .ib[data-go]', 400); assert app.js('__t.S.view') == 'casa'


@pytest.mark.parametrize('width', [320, 390])
def test_impaginazione_casa(browser, width):
    app = open_app(browser, width=width, height=844); seed_casa(app); bad = {}
    app.seed([{'_k': 'maint', 'id': 'm2', 'name': 'Cappa: lavaggio filtri antigrasso', 'every': 3, 'last': ''},
              {'_k': 'inv', 'id': 'i1', 'name': 'Lavastoviglie', 'room': 'Cucina', 'bought': iso(-400), 'warrantyM': 24}])
    for v in ['casa', 'cman', 'cute', 'cinv']:
        app.go(v, 350); app.js("()=>document.querySelectorAll('main details').forEach(d=>d.open=true)"); app.pg.wait_for_timeout(200)
        o = app.overflow() + app.overlap()
        if o: bad[v] = o
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()
