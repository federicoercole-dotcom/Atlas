"""Home essenziale: ogni cosa da decidere una volta sola, urgenze in vista, niente perso rispetto a proposte e segnali."""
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
