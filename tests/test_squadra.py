"""Squadra di agenti: testi onesti sulla cadenza e sul feedback, gettone che si annulla. Proposta inventata."""
import pytest
from conftest import open_app

PROP = {'_k': 'prop', 'id': 'prop-1', 'kind': 'proposal', 'at': '2026-01-05T10:00:00Z', 'status': 'nuova', 'title': 'Idea inventata',
        'summary': 'Solo per il test.', 'type': 'altro', 'product': '', 'audience': '', 'price': '', 'revLow': None, 'revHigh': None,
        'hours': None, 'weeks': None, 'score': 60, 'validation': '', 'risks': [], 'compliance': [], 'steps': [], 'sources': [], 'agent': ''}


def test_nessuna_cadenza_promessa(app):
    app.go('opportunita')
    assert 'Quando lo chiedi' in app.text() and 'settimana' not in app.text('.squad')
    app.seed([{'_k': 'agentkeys', 'id': 'agentkeys', 'feedback': True}])
    assert 'Una ricerca parte solo quando la chiedi' in app.text('.squad')


@pytest.mark.parametrize('feedback,nota,esito', [
    (True, 'Il motivo insegna agli agenti', 'gli agenti ne terranno conto'),
    (False, 'Il motivo resta solo in Atlas', 'Scartata')])
def test_scarto_dice_dove_va_il_motivo(app, feedback, nota, esito):
    app.go('opportunita')
    app.seed([{'_k': 'agentkeys', 'id': 'agentkeys', 'feedback': feedback}, PROP])
    app.click('.prop summary'); app.click('[data-act=propno]')
    assert nota in app.text('#sheet')
    app.click('[data-e=propnosave]', wait=900)
    assert esito in app.toast() and ('agenti' in app.toast()) == feedback


@pytest.mark.parametrize('w', [390, 320])
def test_grafica_foglio_scarto(browser, w):
    a = open_app(browser, width=w)
    a.go('opportunita'); a.seed([{'_k': 'agentkeys', 'id': 'agentkeys', 'feedback': False}, PROP])
    a.click('.prop summary'); a.click('[data-act=propno]')
    assert not a.overflow() and not a.overlap()
    a.ctx.close()


def test_gettone_si_annulla_e_si_ricrea(app):
    righe = "()=>(window.__db.agent_tokens||[]).length"
    app.go('opportunita'); app.click('[data-act=sqsetup]', 900)
    assert app.js(righe) == 1
    app.click('#sheet [data-e=close]'); app.click('[data-fold=sqset] summary'); app.click('[data-act=sqrev]', 900)
    assert app.js(righe) == 0 and 'annullato' in app.toast()
    assert 'ferma' in app.text('.squad h2').lower() and app.pg.locator('[data-act=sqrev]').count() == 0
    if not app.pg.locator('[data-act=sqtok]').is_visible():
        app.click('[data-fold=sqset] summary')
    app.click('[data-act=sqtok]', 900); app.click('#sheet [data-e=close]')
    assert app.js(righe) == 1 and 'attiva' in app.text('.squad h2').lower()


def test_senza_rete_il_gettone_resta(app):
    app.go('opportunita'); app.click('[data-act=sqsetup]', 900); app.click('#sheet [data-e=close]')
    app.js('()=>{__t.S.offline=true}'); app.click('[data-fold=sqset] summary'); app.click('[data-act=sqrev]')
    assert app.js('()=>window.__db.agent_tokens.length') == 1 and 'connessione' in app.toast()
