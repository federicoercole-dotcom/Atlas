"""Agenda essenziale: ogni voce una volta sola e nessun passaggio lasciato a metà."""
import pytest
from conftest import iso, open_app

EV = {'_k': 'ev', 'id': 'e1', 'title': 'Corso', 'date': iso(-7), 'time': '23:50', 'end': '23:55', 'rep': 'weekly'}
MAN = {'_k': 'maint', 'id': 'm1', 'name': 'Filtri', 'every': 1, 'last': iso(-45)}
BOL = {'_k': 'bill', 'id': 'b1', 'uid': '', 'name': 'Internet', 'amount': 3000, 'due': iso(3), 'pay': 'man'}
DL = {'id': 'd1', 'name': 'Bollo auto', 'date': iso(4), 'amount': 18000, 'repeat': 'none', 'cat': 'trasporti'}


def test_ogni_voce_una_volta_sola(app):
    app.seed([EV, MAN, BOL, {'_k': 'task', 'id': 't1', 'title': 'Idraulico', 'due': iso(2), 'created': 1},
              {'_k': 'task', 'id': 't2', 'title': 'Riordinare', 'due': '', 'created': 1}], deadlines=[DL])
    app.go('agenda')
    righe = app.js("[...document.querySelectorAll('.pl-x b')].map(e=>e.textContent)")
    for nome in ['Filtri', 'Bolletta Internet', 'Bollo auto', 'Idraulico']:
        assert righe.count(nome) == 1, (nome, righe)
    assert 'Riordinare' not in righe and 'Riordinare' in app.text('.ag-free')
    app.go('agcal'); app.click(f"[data-act=agpick][data-v='{iso(3)}']") if iso(3)[:7] == iso()[:7] else app.js(f"()=>{{__t.S.agDay='{iso(3)}';__t.draw()}}")
    assert 'Bolletta Internet' in app.text('.ag-day')


def test_pagare_e_aprire_dalla_giornata(app):
    app.seed([BOL], deadlines=[DL]); app.go('agenda')
    app.click('.ag-next [data-act=billpay]', 700)
    assert app.js("__t.S.items.get('b1').paid") == iso()
    app.click('.ag-next [data-act=dlpay]', 400); app.click('[data-e=save]', 700)
    assert app.js("__t.S.settings.deadlines.length") == 0


def test_scadenza_e_bolletta_passate_restano_su_oggi(app):
    app.seed([{**BOL, 'due': iso(-3)}], deadlines=[{**DL, 'date': iso(-2)}]); app.go('agenda')
    assert app.pg.locator('.ag-day .pl-row.late').count() == 2
    app.go('home'); app.click('.hm-more') if app.pg.locator('.hm-more').count() else None
    elenchi = app.text('main').replace(app.text('.hm-main'), '', 1)        # il dato in cima annuncia la voce, gli elenchi la riportano una volta sola
    assert elenchi.count('Internet') == 1 and elenchi.count('Bollo auto') == 1


def test_attivita_nata_da_manutenzione_la_chiude(app):
    app.seed([MAN, {'_k': 'task', 'id': 't1', 'title': 'Filtri', 'due': iso(0), 'mref': 'm1', 'created': 1}])
    app.go('agenda')
    assert app.js("[...document.querySelectorAll('.ag-day .pl-x b')].map(e=>e.textContent)") == ['Filtri']
    app.click('[data-act=tdone][data-v=t1]', 900)
    assert app.js("[__t.S.items.get('t1').done,__t.S.items.get('m1').last]") == [True, iso()]
    app.click('#toast button', 700)                             # Annulla riporta indietro entrambe
    assert app.js("[__t.S.items.get('t1').done||false,__t.S.items.get('m1').last]") == [False, iso(-45)]


def test_salta_solo_il_giorno_mostrato(app):
    app.seed([EV]); app.go('agenda')
    app.click('.ag-day [data-k=ev]'); app.click('[data-act=evskip]', 700)
    assert app.js("__t.S.items.get('e1').skip") == [iso()]
    assert f"EXDATE:{iso().replace('-', '')}T235000" in app.js("__t.evToIcs(__t.S.items.get('e1')).lines")


def test_il_giorno_scelto_non_resta_appeso(app):
    app.go('agenda'); app.click('[data-act=agday][aria-label="Giorno successivo"]')
    app.click('.ag-day [data-act=agday]'); assert app.text('.top h1').endswith('Oggi')
    app.click('[data-act=agday][aria-label="Giorno successivo"]'); app.go('home'); app.go('agenda')
    assert app.text('.top h1').endswith('Oggi')
    app.go('agcal'); app.click('[data-act=agym][aria-label="Mese successivo"]')
    app.click('#fab'); primo = app.js("document.getElementById('f2').value")
    assert primo[8:] == '01' and primo > iso()                  # il «+» usa il giorno evidenziato


def test_attivita_con_orario_diventa_impegno(app):
    app.go('agtodo'); app.pg.fill('#tnew', 'dentista domani alle 15'); app.click('#fTask .go', 500)
    assert app.js("[document.getElementById('f1').value,document.getElementById('f2').value,document.getElementById('f3').value]") == ['Dentista', iso(1), '15:00']


def test_avviso_nessuno_e_fine_ripetizione_nel_file(app):
    e = {**EV, 'alert': 'no', 'until': iso(30)}
    r = app.js("e=>__t.evToIcs(e)", e)
    assert r['triggers'] == [] and any('UNTIL=' in x for x in r['lines'])
    assert app.js("e=>__t.evToIcs(e).triggers", {**EV, 'alert': '10'}) == ['-PT10M', 'PT0M']
    p = app.js("t=>__t.parseIcs(t)", "BEGIN:VEVENT\nSUMMARY:X\nDTSTART:20260105T100000\nRRULE:FREQ=WEEKLY;UNTIL=20260301T000000Z\nEXDATE:20260112T100000\nEND:VEVENT")
    assert p[0]['until'] == '2026-03-01' and p[0]['skip'] == ['2026-01-12']


@pytest.mark.parametrize('width', [320, 390])
def test_impaginazione(browser, width):
    app = open_app(browser, width=width, height=844)
    app.seed([EV, MAN, BOL, {'_k': 'task', 'id': 't1', 'title': "Chiamare l'idraulico per la caldaia", 'due': iso(-1), 'created': 1, 'area': 'casa'},
              {'_k': 'task', 'id': 't2', 'title': 'Riordinare il garage e la cantina', 'due': '', 'created': 1}], deadlines=[DL])
    bad = {}
    for v in ['agenda', 'agcal', 'agtodo']:
        app.go(v, 350); app.js("()=>document.querySelectorAll('main details').forEach(d=>d.open=true)"); app.pg.wait_for_timeout(200)
        o = app.overflow() + app.overlap()
        if v != 'agtodo':
            app.js(f"()=>{{__t.S.agDay='{iso(3)}';__t.draw()}}"); app.pg.wait_for_timeout(200); o += app.overflow() + app.overlap()
        if o: bad[v] = o
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()
