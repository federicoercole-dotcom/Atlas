"""«Tengo d'occhio»: ciò che si aspetta dagli altri, dalla frase nella barra alla chiusura."""
import datetime
from zoneinfo import ZoneInfo
import pytest
from conftest import iso, open_app


def att(i, titolo, entro, da=-3, **k):
    return {'_k': 'wait', 'id': i, 'title': titolo, 'who': '', 'since': iso(da), 'due': iso(entro), 'done': False, 'created': 1, **k}


def semina(app):
    app.go('punto')
    app.seed([att('w1', 'Rimborso del biglietto', -1, da=-9, who='Compagnia aerea'), att('w2', 'Consegna del corriere', 2), att('w3', 'Risposta del geometra', 5)])


def test_frasi_riconosciute(app):
    r = lambda q: app.js('q=>__t.parseWait(q)', q)
    assert r('aspetto il rimborso di 45 € entro domani') == {'title': 'Rimborso di 45 €', 'due': iso(1)}
    assert r("tieni d'occhio la consegna del corriere") == {'title': 'Consegna del corriere', 'due': ''}
    assert r("Tieni d’occhio l'arrivo del pacco dopodomani") == {'title': 'Arrivo del pacco', 'due': iso(2)}
    assert r('sto aspettando che arrivi il pacco') == {'title': 'Pacco', 'due': ''}
    assert r('sono in attesa della risposta del geometra')['title'] == 'Risposta del geometra'
    for no in ['aspetto Anna alle 18', 'dentista domani', 'speso 12 euro', 'cosa aspetto?', 'aspetto']:
        assert r(no) is None, no


@pytest.mark.parametrize('dove', ['barra', 'attivita'])
def test_scritta_e_salvata(app, dove):
    if dove == 'barra':
        app.go('home'); app.js("__t.handleSay('aspetto il rimborso di 45 € entro domani')")
    else:
        app.go('agenda'); app.js("__t.S.agTab='agtodo';__t.draw()")
        app.go('agtodo') if app.pg.locator('#tnew').count() == 0 else None
        app.pg.fill('#tnew', 'aspetto il rimborso di 45 € entro domani'); app.pg.press('#tnew', 'Enter')
    app.pg.wait_for_timeout(300)
    assert app.pg.input_value('#f1') == 'Rimborso di 45 €' and app.pg.input_value('#f3') == iso(1)
    app.click('#sheet [data-e=fsave]', 700)
    w = app.js("[...__t.S.items.values()].filter(x=>x._k==='wait')")
    assert len(w) == 1 and w[0]['due'] == iso(1) and w[0]['since'] == iso() and w[0]['done'] is False
    assert app.js("__t.S.tx.size") == app.js("[...__t.S.tx.values()].filter(t=>!/imborso/.test(t.note||'')).length")   # non è una spesa


def test_una_volta_sola_e_silenzio_fino_alla_data(app):
    semina(app)
    todo = app.text('.hm-todo')
    assert 'Aspetti ancora «Rimborso del biglietto»' in todo and 'corriere' not in todo and 'geometra' not in todo
    assert app.text('.hm-wait .bh span') == '2'
    assert 'Rimborso' not in app.text('.hm-wait')
    app.click('[data-act=waitall]')
    assert app.pg.locator('.hm-wait .pl-row').count() == 2 and 'aspetti da 3 giorni' in app.text('.hm-wait')
    app.click('.hm-wait [data-act=wdone][data-v=w2]', 600)
    assert app.js("__t.S.items.get('w2').done") is True and 'corriere' not in app.text('.hm-wait')


def test_senza_attese_nessun_riquadro(app):
    app.go('punto')
    assert app.pg.locator('.hm-wait').count() == 0


def test_sollecito_e_arrivo_chiudono_tutto(app):
    semina(app)
    chiave = "__t.brainRules().find(x=>x.key.startsWith('wait:'))"
    assert app.js(f'{chiave}.acts.map(a=>a[0])') == ['Arrivato', 'Sollecita oggi', 'Altri 7 giorni']
    app.js(f'()=>__t.brainDo({chiave}.key,1)'); app.pg.wait_for_timeout(500)
    assert app.js("__t.S.items.get('w1').due") == iso(3)
    k = app.js("[...__t.S.items.values()].filter(x=>x._k==='task')")
    assert len(k) == 1 and k[0]['title'] == 'Sollecitare: Rimborso del biglietto' and k[0]['due'] == iso()
    app.click('[data-act=waitall]'); app.click('.hm-wait [data-act=wdone][data-v=w1]', 600)
    assert app.js("[...__t.S.items.values()].filter(x=>x._k==='task'&&!x.done).length") == 0
    app.pg.locator('#toast button').click(); app.pg.wait_for_timeout(500)      # Annulla rimette tutto com'era
    assert app.js("[__t.S.items.get('w1').done,[...__t.S.items.values()].find(x=>x._k==='task').done]") == [False, False]


def test_domande_e_controllo(app):
    assert 'Non aspetti nulla' in app.js("__t.answer('cosa aspetto?').text")
    semina(app)
    r = app.js("__t.answer('cosa sto aspettando?').text")
    assert 'Aspetti 3 cose' in r and 'Compagnia aerea' in r
    app.click('.hm-nums [data-v=ag]')
    assert 'Rimborso del biglietto' in app.text('#sheet .ak .dec')


def test_avviso_la_mattina_dopo_la_data(app):
    app.go('home')
    app.pg.clock.set_fixed_time(datetime.datetime.fromisoformat(iso() + 'T07:00').replace(tzinfo=ZoneInfo('Europe/Rome')))
    app.seed([att('w2', 'Consegna del corriere', 1)])
    l = [x for x in app.js('__t.pushList()') if 'aspetti' in str(x)]
    assert len(l) == 1 and 'corriere' not in str(l)
    assert app.js('a=>new Date(a).toLocaleDateString("sv")', l[0]['at']) == iso(2)


@pytest.mark.parametrize('width,height', [(390, 844), (320, 693)])
def test_impaginazione(browser, width, height):
    app = open_app(browser, width=width, height=height); semina(app)
    app.seed([att('w4', 'Documentazione completa per la pratica del condominio', 9, who='Amministratore del condominio')])
    assert not app.overflow() + app.overlap()
    app.click('[data-act=waitall]'); assert not app.overflow() + app.overlap()
    app.click('.hm-wait .pl-x'); assert not app.overflow() + app.overlap()
    app.js('__t.closeSheet()'); app.go('agtodo'); assert not app.overflow() + app.overlap()
    assert app.pg.locator('.ag-wait .pl-row').count() == 4
    assert not app.errors, app.errors
    app.ctx.close()
