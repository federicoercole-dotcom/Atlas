"""Squadra di agenti: testi onesti sulla cadenza e sul feedback, gettone che si annulla. Proposta inventata."""
import pytest
from conftest import open_app

PROP = {'_k': 'prop', 'id': 'prop-1', 'kind': 'proposal', 'at': '2026-01-05T10:00:00Z', 'status': 'nuova', 'title': 'Idea inventata',
        'summary': 'Solo per il test.', 'type': 'altro', 'product': '', 'audience': '', 'price': '', 'revLow': None, 'revHigh': None,
        'hours': None, 'weeks': None, 'score': 60, 'validation': '', 'risks': [], 'compliance': [], 'steps': [], 'sources': [], 'agent': ''}


KEYS = {'_k': 'agentkeys', 'id': 'agentkeys', 'feedback': True}
RIGHE = "()=>(window.__db.agent_tokens||[]).length"
FEEDBACK = "()=>(window.__db.agent_feedback||[]).length"


def apri(app):
    if app.pg.locator('details[data-fold=sqset][open]').count() == 0:
        app.click('[data-fold=sqset] summary')


def attiva(app):
    app.go('opportunita'); apri(app); app.click('[data-act=sqsetup]', 900); app.click('#sheet [data-e=close]')


def test_dice_dove_arrivano_i_risultati(app):
    app.go('opportunita')
    assert 'in chat' in app.text('.squad') and 'settimana' not in app.text('.squad')
    app.seed([KEYS]); assert 'in chat' in app.text('.squad') and 'accesa' in app.text('.squad')


@pytest.mark.parametrize('chiavi,nota,toast,inviate', [
    ({}, 'Il motivo insegna agli agenti', 'gli agenti ne terranno conto', 1),
    ({'feedback': False}, 'Il motivo resta solo in Atlas', 'Scartata', 0),
    ({'tok': False}, 'Il motivo resta solo in Atlas', 'Scartata', 0)])
def test_il_motivo_va_dove_dice(app, chiavi, nota, toast, inviate):
    """Con feedback spento o gettone annullato nessuna decisione lascia il telefono in chiaro."""
    app.go('opportunita'); app.seed([{**KEYS, **chiavi}, PROP])
    app.click('.prop summary'); app.click('[data-act=propno]')
    assert nota in app.text('#sheet')
    app.click('[data-e=propnosave]', wait=900)
    assert toast in app.toast() and ('agenti' in app.toast()) == bool(inviate)
    assert app.js(FEEDBACK) == inviate


def test_scarto_non_salvato_non_viene_inviato(app):
    app.go('opportunita'); app.seed([KEYS, PROP])
    app.js("()=>{window.__rifiuta=t=>t==='vault'?{code:'42501',message:'rls'}:null}")
    app.click('.prop summary'); app.click('[data-act=propno]'); app.click('[data-e=propnosave]', wait=900)
    assert app.js(FEEDBACK) == 0 and 'Scartata' not in app.toast()


@pytest.mark.parametrize('w', [390, 320])
def test_grafica(browser, w):
    a = open_app(browser, width=w)
    a.go('opportunita'); apri(a); assert not a.overflow() and not a.overlap()
    for tok in (True, False):
        a.seed([{**KEYS, 'tok': tok}, PROP]); apri(a)
        assert not a.overflow() and not a.overlap()
    a.click('.prop summary'); a.click('[data-act=propno]')
    assert not a.overflow() and not a.overlap()
    a.ctx.close()


def test_gettone_si_annulla_e_si_ricrea(app):
    attiva(app); assert app.js(RIGHE) == 1
    apri(app); app.click('[data-act=sqrev]', 900)
    assert app.js(RIGHE) == 0 and 'annullato' in app.toast()
    assert 'spenta' in app.text('.squad') and app.pg.locator('[data-act=sqrev]').count() == 0
    apri(app); app.click('[data-act=sqtok]', 900); app.click('#sheet [data-e=close]')
    assert app.js(RIGHE) == 1 and 'accesa' in app.text('.squad')


@pytest.mark.parametrize('guasto,messaggio', [
    ("()=>{__t.S.offline=true}", 'connessione'),
    ("()=>{window.__rifiuta=t=>t==='agent_tokens'?{code:'500',message:'guasto'}:null}", 'Non riuscito')])
def test_se_non_riesce_il_gettone_resta(app, guasto, messaggio):
    attiva(app); apri(app); app.js(guasto); app.click('[data-act=sqrev]', 700)
    assert app.js(RIGHE) == 1 and messaggio in app.toast() and 'accesa' in app.text('.squad')
