"""Comandi nella barra: spostano, chiudono e tolgono voci esistenti, sempre dopo una conferma."""
import pytest
from conftest import iso, open_app


def semina(app):
    app.go('home')
    app.seed([{'_k': 'ev', 'id': 'e1', 'title': 'Dentista', 'date': iso(1), 'time': '10:00', 'end': '11:30', 'rep': 'none'},
              {'_k': 'ev', 'id': 'e2', 'title': 'Cena con Anna', 'date': iso(2), 'time': '20:00', 'end': '22:00', 'rep': 'none'},
              {'_k': 'ev', 'id': 'e3', 'title': 'Palestra', 'date': iso(-7), 'time': '18:00', 'end': '19:00', 'rep': 'daily'},
              {'_k': 'task', 'id': 't1', 'title': 'Fare la spesa', 'due': iso(), 'created': 1},
              {'_k': 'task', 'id': 't2', 'title': "Chiamare l'idraulico", 'due': iso(-2), 'created': 1},
              {'_k': 'wait', 'id': 'w1', 'title': 'Rimborso del biglietto', 'who': '', 'since': iso(-3), 'due': iso(4), 'done': False}],
             deadlines=[{'id': 'd1', 'name': 'TARI', 'date': iso(3), 'amount': 12000, 'area': 'casa', 'repeat': 'none'}])


def di(app, frase):
    app.js('q=>__t.handleSay(q)', frase); app.pg.wait_for_timeout(150)
    return app.text('#hxans')


def foto(app):
    return app.js("JSON.stringify([[...__t.S.items.values()],__t.S.settings.deadlines,__t.S.tx.size])")


def voce(app, i):
    return app.js('i=>__t.S.items.get(i)', i)


def test_frasi(app):
    app.go('home'); p = lambda q: app.js('q=>__t.parseCmd(q)', q)
    a = p('sposta il dentista a dopodomani alle 15')
    assert a['verb'] == 'mov' and a['what'] == 'il dentista' and a['to'] == {'date': iso(2), 'time': '15:00'}
    assert p('sposta la cena di domani a dopodomani')['what'] == 'la cena di domani'
    assert p('sposta la riunione dalle 10 alle 11')['to']['time'] == '11:00'
    assert p('rimanda la riunione alle 8 di sera')['to']['time'] == '20:00'
    assert p('puoi spostare il dentista a domani?')['to']['date'] == iso(1)
    assert p('sposta il dentista al 15 gennaio')['to']['date'][5:] == '01-15'
    assert p("anticipa il dentista di un'ora")['to']['rel']['mins'] == -60
    assert p('posticipa la cena di due giorni')['to']['rel']['days'] == 2
    assert p('rimanda il dentista tra una settimana')['to']['date'] == iso(7)
    assert p('rimanda il dentista')['to'] is None
    for q in ['segna fatta la spesa', 'segna la spesa come fatta', 'ho fatto la spesa', 'spesa fatta', 'spunta la spesa']:
        assert p(q)['verb'] == 'done' and 'spesa' in p(q)['what'], q
    assert p('è arrivato il rimborso')['only'] == ['wait']
    assert p('annulla la cena di domani')['verb'] == 'del'
    for q in ['sposta 100 euro sul conto', 'ho pagato 20 euro di benzina', 'dentista domani alle 10', 'cosa ho domani?', 'ho fatto la spesa?', 'spostare i mobili', 'aspetto il pacco']:
        assert p(q) is None, q


def test_sposta_solo_dopo_il_si(app):
    semina(app); prima = foto(app)
    r = di(app, 'sposta il dentista a dopodomani')
    assert 'Sposto «Dentista» da domani alle 10:00 a dopodomani alle 10:00?' in r
    assert foto(app) == prima                                       # chiedere non cambia nulla
    app.click('[data-act=cmdno]'); assert foto(app) == prima and not app.pg.locator('#hxans').is_visible()
    di(app, 'sposta il dentista a dopodomani alle 15'); app.click('[data-act=cmdgo]', 500)
    e = voce(app, 'e1')
    assert (e['date'], e['time'], e['end']) == (iso(2), '15:00', '16:30')
    assert app.js("[...__t.S.items.values()].filter(x=>x.title==='Dentista').length") == 1
    app.pg.locator('#toast button').click(); app.pg.wait_for_timeout(400)
    assert voce(app, 'e1')['date'] == iso(1)


def test_a_voce_si_e_data_mancante(app):
    semina(app)
    assert 'Per quando?' in di(app, 'rimanda il dentista')
    assert 'a dopodomani alle 09:00?' in di(app, 'dopodomani alle 9')
    app.js("__t.handleSay('sì')"); app.pg.wait_for_timeout(400)
    assert voce(app, 'e1')['date'] == iso(2) and voce(app, 'e1')['time'] == '09:00'
    di(app, 'annulla la cena'); app.js("__t.handleSay('no')"); app.pg.wait_for_timeout(200)
    assert voce(app, 'e2')
    prima = foto(app); app.js("__t.handleSay('sì')"); app.pg.wait_for_timeout(200)
    assert foto(app) == prima                                       # un sì senza domanda aperta non fa nulla


def test_ripetuto_cambia_solo_quella_volta(app):
    semina(app)
    assert 'solo questa volta' in di(app, 'sposta la palestra di domani alle 19')
    app.click('[data-act=cmdgo]', 500)
    assert voce(app, 'e3')['skip'] == [iso(1)] and voce(app, 'e3')['date'] == iso(-7)
    k = app.js("[...__t.S.items.values()].filter(x=>x.title==='Palestra'&&x.id!=='e3')")
    assert len(k) == 1 and (k[0]['date'], k[0]['time'], k[0]['end'], k[0]['rep']) == (iso(1), '19:00', '20:00', 'none')
    di(app, 'annulla la palestra di dopodomani'); app.click('[data-act=cmdgo]', 500)
    assert voce(app, 'e3')['skip'] == [iso(1), iso(2)]


def test_sovrapposizione_e_stesso_posto(app):
    semina(app)
    assert 'hai già «Cena con Anna»' in di(app, 'sposta il dentista a dopodomani alle 21')
    assert 'è già domani alle 10:00' in di(app, 'sposta il dentista a domani')
    assert app.pg.locator('[data-act=cmdgo]').count() == 0


def test_piu_voci_simili_si_sceglie(app):
    semina(app); app.seed([{'_k': 'ev', 'id': 'e9', 'title': 'Dentista dei bambini', 'date': iso(5), 'time': '16:00', 'end': '17:00', 'rep': 'none'}])
    assert 'Ne ho trovate 2' in di(app, 'annulla il dentista')
    app.click('[data-act=cmdpick][data-v="1"]'); assert 'Dentista dei bambini' in app.text('#hxans')
    app.click('[data-act=cmdgo]', 500)
    assert voce(app, 'e9') is None and voce(app, 'e1')
    app.pg.locator('#toast button').click(); app.pg.wait_for_timeout(400); assert voce(app, 'e9')


def test_segna_fatto_arrivato_pagato(app):
    semina(app)
    di(app, 'ho fatto la spesa'); app.click('[data-act=cmdgo]', 700); assert voce(app, 't1')['done'] is True
    di(app, 'è arrivato il rimborso'); app.click('[data-act=cmdgo]', 500); assert voce(app, 'w1')['done'] is True
    n = app.js('__t.S.tx.size'); assert 'La spesa finisce anche in Finanze' in di(app, 'ho pagato la tari')
    assert app.js('__t.S.tx.size') == n
    app.click('[data-act=cmdgo]', 700); assert app.js('__t.S.tx.size') == n + 1 and app.js('__t.S.settings.deadlines.length') == 0


def test_scadenze_si_spostano_dalla_scheda(app):
    semina(app)
    assert 'si cambia dalla sua scheda' in di(app, 'sposta la tari a domani')
    app.click('[data-act=cmdopen]'); assert app.pg.input_value('#f1') == 'TARI'


def test_non_trovata_non_cambia_nulla(app):
    semina(app); prima = foto(app)
    assert 'Non trovo «parrucchiere»' in di(app, 'sposta il parrucchiere a domani')
    assert app.pg.locator('[data-act=addtask]').count() == 1 and foto(app) == prima


def test_cambiata_nel_frattempo_non_si_tocca(app):
    semina(app); di(app, 'annulla il dentista')
    app.js("()=>{const e=__t.S.items.get('e1');__t.S.items.set('e1',{...e,time:'12:00'})}")
    app.click('[data-act=cmdgo]', 400); assert voce(app, 'e1')['time'] == '12:00' and 'riprova' in app.text('#toast')


def test_dalla_barra_delle_attivita_e_blocco(app):
    semina(app); app.go('agtodo'); n = app.js('__t.S.items.size')
    app.pg.fill('#tnew', "rimanda l'idraulico a domani"); app.pg.press('#tnew', 'Enter'); app.pg.wait_for_timeout(300)
    assert app.js('__t.S.items.size') == n and 'idraulico' in app.text('#hxans')
    app.click('[data-act=cmdgo]', 500); assert voce(app, 't2')['due'] == iso(1)
    app.pg.fill('#tnew', 'annulla abbonamento rivista'); app.pg.press('#tnew', 'Enter'); app.pg.wait_for_timeout(400)
    assert app.js('__t.S.items.size') == n + 1                      # non riguarda voci esistenti: è un'attività nuova
    app.js("__t.handleSay('annulla la cena')"); app.js('__t.lockNow()')
    assert app.js('[__t.S.cmd,__t.S.ans]') == [None, None]


@pytest.mark.parametrize('width,height', [(390, 844), (320, 693)])
def test_impaginazione(browser, width, height):
    app = open_app(browser, width=width, height=height); semina(app)
    app.seed([{'_k': 'ev', 'id': f'x{i}', 'title': 'Riunione di avanzamento con lo studio', 'date': iso(i), 'time': '09:00', 'end': '10:00', 'rep': 'none'} for i in range(1, 7)])
    for q in ['sposta il dentista a dopodomani alle 21', 'annulla la riunione', 'rimanda il dentista', 'sposta il parrucchiere a domani', 'ho pagato la tari']:
        di(app, q); assert not app.overflow() + app.overlap(), q
        assert app.js("[...document.querySelectorAll('#hxans button')].every(b=>b.getBoundingClientRect().height<=44)"), q
    assert not app.errors, app.errors
    app.ctx.close()
