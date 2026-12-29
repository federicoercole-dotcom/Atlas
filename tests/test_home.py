"""Home essenziale: ogni cosa da decidere una volta sola, urgenze in vista, niente perso rispetto a proposte e segnali."""
import datetime
from zoneinfo import ZoneInfo
import pytest
from conftest import iso, open_app

CARTE = "()=>[...document.querySelectorAll('.hm-todo .bcard .btx b')].map(e=>e.textContent)"


def giornata(app, scadenza=2):
    app.go('home')
    app.seed([{'_k': 'task', 'id': 't1', 'title': "Chiamare l'idraulico", 'due': iso(-2), 'created': 1},
              {'_k': 'maint', 'id': 'm1', 'name': 'Filtri condizionatore', 'every': 1, 'last': iso(-45)},
              {'_k': 'bill', 'id': 'b1', 'uid': '', 'name': 'Internet', 'amount': 3000, 'due': iso(3), 'pay': 'manual'}],
             deadlines=[{'id': 'd1', 'name': 'TARI', 'date': iso(scadenza), 'amount': 12000, 'area': 'casa', 'repeat': 'none'}])


def test_nessun_doppione_e_nessuna_perdita(app):
    giornata(app)
    app.click('.hm-more')
    carte = app.js(CARTE)
    for nome in ['idraulico', 'Filtri condizionatore', 'TARI', 'Internet', 'calendario']:
        assert sum(nome in c for c in carte) == 1, (nome, carte)
    piano = app.text('.hm-plan')
    assert 'idraulico' not in piano and 'Filtri' not in piano   # sono già in «Da decidere»
    assert app.text('.hm-todo .bh span') == str(len(carte))
    # ogni segnale fuori dall'agenda è arrivato nella lista, con il suo pulsante
    for azione, chiave in app.js("()=>__t.homeBrief().filter(x=>x.area!=='ag'&&x.btn&&x.btn[1]).map(x=>[x.btn[0],x.btn[1]])"):
        if chiave not in ('m1', 'd1'):
            assert app.pg.locator(f'.hm-todo [data-act={azione}][data-v="{chiave}"]').count() == 1, (azione, chiave)


def test_scaduta_in_vista_e_pagabile(app):
    giornata(app, scadenza=-1)
    assert any('TARI' in c for c in app.js(CARTE))              # senza aprire «Altre»
    assert app.pg.locator('.hm-todo [data-act=dlpaid][data-v=d1]').count() == 1


def test_impegni_passati_richiusi(app):
    app.go('home')
    app.pg.clock.set_fixed_time(iso() + 'T14:00:00+01:00')
    app.seed([{'_k': 'ev', 'id': 'e1', 'date': iso(), 'time': '08:00', 'end': '09:00', 'title': 'Colazione di lavoro'},
              {'_k': 'ev', 'id': 'e2', 'date': iso(), 'time': '18:00', 'end': '19:00', 'title': 'Palestra'}])
    assert 'Palestra alle 18:00' in app.text('.hm-line')
    assert 'Colazione' not in app.text('.hm-plan')
    app.click('[data-act=planpast]')
    assert 'Colazione' in app.text('.hm-plan')


@pytest.mark.parametrize('width,height', [(390, 844), (320, 693)])
def test_microfono_nella_prima_schermata(browser, width, height):
    app = open_app(browser, width=width, height=height); giornata(app)
    b = app.pg.locator('[data-act=mic]').bounding_box(); nav = app.pg.locator('#nav').bounding_box()
    assert b['y'] >= 0 and b['y'] + b['height'] < nav['y']
    for _ in range(2):                                          # lista chiusa, poi aperta
        assert not app.overflow() + app.overlap()
        app.click('.hm-more')
    assert not app.errors, app.errors
    app.ctx.close()


def test_pulsanti_dentro_le_carte_agiscono(app):
    """La carta porta alla sezione, ma il suo pulsante deve fare quello che dice."""
    giornata(app); app.click('.hm-more')
    app.click('.hm-todo [data-act=dlpaid][data-v=d1]', 700)
    assert app.js('__t.S.view') == 'home' and app.js("__t.S.settings.deadlines.length") == 0
    assert app.js("[...__t.S.tx.values()].some(t=>t.note==='TARI')") is True


AREE = "()=>Object.fromEntries([...document.querySelectorAll('.hm-nums button')].map(b=>[b.dataset.v,[b.querySelector('b').textContent,b.querySelector('span').textContent,b.querySelector('i').textContent.trim()]]))"


def alle(app, ora):
    app.pg.clock.set_fixed_time(datetime.datetime.fromisoformat(f'{iso()}T{ora}').replace(tzinfo=ZoneInfo('Europe/Rome')))
    app.js('__t.draw()'); app.pg.wait_for_timeout(200)


def test_stato_delle_quattro_aree(app):
    """Il numero sul bordo di ogni area è quello delle cose da decidere di quell'area, né più né meno."""
    giornata(app); alle(app, '10:00')
    aree = app.js(AREE)
    assert list(aree) == ['fin', 'ag', 'casa', 'cre']
    app.click('.hm-more')
    nomi = app.js("()=>[...document.querySelectorAll('.hm-todo .bcard .ap')].map(e=>e.textContent)")
    for k, nome in [('fin', 'Finanze'), ('ag', 'Agenda'), ('casa', 'Casa'), ('cre', 'Crescita')]:
        assert aree[k][2] == (str(nomi.count(nome)) if nome in nomi else ''), (k, aree, nomi)
    assert aree['casa'][0] == str(app.js('__t.casaAgenda(14).length'))      # lo stesso numero della scheda Casa


def test_foglio_dei_controlli(app):
    giornata(app); alle(app, '10:00')
    app.click('.hm-nums [data-v=casa]')
    dec = app.js("()=>[...document.querySelectorAll('#sheet .ak .dec b')].map(e=>e.textContent)")
    assert any('Internet' in x for x in dec) and any('TARI' in x for x in dec) and any('Filtri' in x for x in dec)
    assert 'Niente da pagare' not in app.text('#sheet')                     # non dice «a posto» se c'è da decidere
    app.click('#sheet [data-act=areago]')
    assert app.js('__t.S.view') == 'casa' and not app.js("document.body.classList.contains('sheet-open')")
    app.go('home'); app.click('.hm-nums [data-v=ag]')
    assert 'Attività in ritardo' not in app.text('#sheet')                  # è già tra le cose da decidere, col suo nome
    assert app.pg.locator('#sheet .ak .ok').count() >= 2


def test_controllo_rimandato_o_senza_dati_non_risulta_a_posto(app):
    giornata(app); alle(app, '10:00')
    app.js("__t.brainDo(__t.brainRules().find(x=>x.key.startsWith('late:')).key,2)"); app.pg.wait_for_timeout(300)
    app.click('.hm-nums [data-v=ag]')
    assert 'Rimandato da te' in app.text('#sheet .ak .mute')
    assert app.pg.locator('.hm-nums [data-v=cre] i.na').count() == 1         # senza coach e senza inglese: trattino, non spunta
    app.js('__t.closeSheet()'); app.click('.hm-nums [data-v=cre]')
    assert app.pg.locator('#sheet .ak .na').count() >= 1 and app.pg.locator('#sheet .ak .ok').count() == 0


def test_sera_chiude_la_giornata_e_mostra_domani(app):
    app.go('home')
    app.seed([{'_k': 'task', 'id': 't2', 'title': 'Mandare il preventivo', 'due': iso(), 'created': 1},
              {'_k': 'ev', 'id': 'e1', 'date': iso(), 'time': '11:00', 'end': '12:00', 'title': 'Riunione progetto'},
              {'_k': 'ev', 'id': 'e2', 'date': iso(1), 'time': '09:30', 'end': '10:30', 'title': 'Sopralluogo'}])
    alle(app, '09:00')
    assert 'Intanto: «Mandare il preventivo»' in app.text('.hm-line')
    assert app.pg.locator('.hm-tom').count() == 0 and 'ancora aperta' not in app.text('main')
    alle(app, '10:30')
    assert 'Intanto' not in app.text('.hm-line')                            # manca meno di un'ora
    alle(app, '21:00')
    assert 'Per oggi è finita. Domani Sopralluogo alle 09:30.' in app.text('.hm-line')
    assert app.pg.locator('.hm-plan').count() == 1 and 'Sopralluogo' in app.text('.hm-tom')
    assert app.text('main').count('Mandare il preventivo') == 1
    app.click('.hm-todo .btn.pri', 700)
    assert app.js("__t.S.items.get('t2').due") == iso(1)
    assert 'Mandare il preventivo' in app.text('.hm-tom')
    app.click('.hm-tom .lnk', 700)
    assert app.js('__t.S.view') == 'agenda' and app.js('__t.S.agDay') == iso(1)


def test_sera_con_un_impegno_ancora_da_fare(app):
    app.go('home')
    app.seed([{'_k': 'ev', 'id': 'e1', 'date': iso(), 'time': '21:30', 'end': '22:30', 'title': 'Cinema'}])
    alle(app, '20:30')
    assert 'Cinema alle 21:30' in app.text('.hm-line')
    assert app.pg.locator('.hm-plan').count() == 2 and 'Cinema' in app.text('.hm-plan')


@pytest.mark.parametrize('width,height', [(390, 844), (320, 693)])
@pytest.mark.parametrize('ora', ['10:00', '21:00'])
def test_impaginazione_aree_e_controlli(browser, width, height, ora):
    app = open_app(browser, width=width, height=height); giornata(app)
    app.seed([{'_k': 'task', 'id': 't9', 'title': 'Preparare la documentazione completa per il sopralluogo', 'due': iso(), 'created': 1}])
    alle(app, ora)
    assert not app.overflow() + app.overlap()
    for k in ['fin', 'ag', 'casa', 'cre']:
        app.click(f'.hm-nums [data-v={k}]')
        assert not app.overflow() + app.overlap(), k
        app.js('__t.closeSheet()')
    assert not app.errors, app.errors
    app.ctx.close()
