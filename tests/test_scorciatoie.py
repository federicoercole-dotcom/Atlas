"""«Un tocco e registri»: ogni scorciatoia dice su quale conto registra e il conto si può cambiare prima del tocco."""
import os
import pytest
from conftest import open_app, iso

SEED = """(d)=>{const S=__t.S;S.tx.clear();S.settings.accounts=[{id:'a1',name:'Conto Alfa',kind:'conto'},{id:'a2',name:'Contanti',kind:'contanti'},
  {id:'a3',name:'Carta prepagata famiglia',kind:'conto'},{id:'a4',name:'Conto Beta',kind:'conto'}];
  d.forEach(([cat,acc,amount,note,day],i)=>S.tx.set('q'+i,{id:'q'+i,date:day,amount,type:'exp',cat,acc,note,avoid:false,rec:null,ts:i+1}));__t.reindex();__t.draw()}"""
TWO = [['spesa', 'a1', 700, '', iso(-20)], ['spesa', 'a1', 700, '', iso(-10)],
       ['spesa', 'a2', 700, '', iso(-21)], ['spesa', 'a2', 700, '', iso(-11)], ['spesa', 'a2', 700, '', iso(-5)]]


def apri(app, tx):
    app.js(SEED, tx); app.pg.evaluate("__t.openEntry()"); app.pg.wait_for_timeout(300)


def righe(app):
    return app.js("[...document.querySelectorAll('.qk')].map(b=>b.querySelector('small').textContent)")


def nuovi(app):
    return app.js("[...__t.S.tx.values()].filter(t=>!/^q\\d/.test(t.id)).map(t=>[t.acc,t.amount,t.date])")


def test_un_tocco_registra_sul_conto_mostrato(app):
    apri(app, TWO)
    assert righe(app) == ['Contanti', 'Conto Alfa']      # stessa spesa, conti diversi: ora si distinguono
    app.click('.qk >> nth=1', 500)
    assert nuovi(app) == [['a1', 700, iso(0)]]
    assert 'Conto Alfa' in app.toast()


def test_scelgo_il_conto_prima_del_tocco(app):
    apri(app, TWO)
    app.click('[data-e=qacc][data-v=a4]')
    assert righe(app) == ['Conto Beta']                  # le due scorciatoie diventano uguali: ne resta una
    app.js("__t.draw()")                                 # un aggiornamento della pagina sotto non cambia la scelta
    app.click('.qk', 500)
    assert nuovi(app) == [['a4', 700, iso(0)]]
    app.pg.evaluate("__t.openEntry()"); app.pg.wait_for_timeout(300)
    app.click('[data-e=qacc][data-v=a4]'); app.click('[data-e=qacc][data-v=""]')
    assert righe(app) == ['Contanti', 'Conto Alfa']      # «Abituale» torna ai conti di sempre


def test_conto_cancellato_e_nota_uguale_alla_categoria(app):
    name = app.js("__t.S.settings.cats.find(c=>c.id==='spesa').name")
    apri(app, [['spesa', 'vecchio', 900, '', iso(-9)], ['spesa', 'vecchio', 900, name, iso(-8)]])
    assert righe(app) == ['Conto Alfa']
    app.click('.qk', 500)
    assert nuovi(app) == [['a1', 900, iso(0)]]


@pytest.mark.parametrize('width', [320, 390])
def test_impaginazione(browser, width):
    app = open_app(browser, width=width, height=693 if width == 320 else 844)
    apri(app, TWO + [['spesa', 'a3', 123456, 'Supermercato del quartiere vecchio', iso(-9)]] * 2)
    shots = os.environ.get('SHOTS')
    for acc in ['', 'a3']:
        app.click(f'[data-e=qacc][data-v="{acc}"]')
        assert app.overflow() + app.overlap() == []
        if shots: app.pg.screenshot(path=f'{shots}/{width}-{acc or "abituale"}.png')
    assert not app.errors, app.errors
    app.ctx.close()
