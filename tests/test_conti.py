"""Saldo dei conti: allineamento con movimenti «in attesa», storico degli scarti, verifica del conto, carta di Apple Pay."""
from conftest import iso

SETUP = """(d)=>{const S=__t.S;S.settings.accounts=[
  {id:'int',name:'Intesa',kind:'conto',initial:100000,since:d.since,sinceTs:d.sts,incl:true},
  {id:'cc',name:'Carta Intesa',kind:'credito',initial:0,since:d.since,sinceTs:d.sts,incl:true,payFrom:'int',payDay:15,closeDay:0},
  {id:'cash',name:'Contanti',kind:'contanti',initial:5000,since:d.since,sinceTs:d.sts,incl:true}];
  const add=(id,date,amount,ts,o)=>S.tx.set(id,Object.assign({id,date,amount,type:'exp',cat:'spesa',acc:'int',note:id,avoid:false,rec:null,ts},o||{}));
  for(const [id,date,amount,ts,o] of d.tx)add(id,date,amount,ts,o);__t.reindex();__t.draw()}"""


def setup(app, tx, since=None, sts=1):
    app.js(SETUP, {'since': since or iso(-10), 'sts': sts, 'tx': tx})


def test_saldo_conta_solo_dopo_allineamento(app):
    now = app.js('Date.now()')
    setup(app, [['a', iso(-12), 1000, now], ['b', iso(-2), 2500, now], ['c', iso(-1), 400, now, {'type': 'inc'}]])
    assert app.js("__t.balanceOf(__t.accById('int'))") == 100000 - 2500 + 400


def test_allineamento_con_movimento_in_attesa(app):
    """La spesa con carta di oggi non è ancora nel saldo contabile della banca: togliendo la spunta resta contata."""
    now = app.js('Date.now()')
    setup(app, [['bar', iso(0), 3000, now - 60000], ['sup', iso(-1), 4550, now - 90000000]])
    app.pg.evaluate("__t.openForm('acc','int')"); app.pg.wait_for_timeout(300)
    app.pg.locator('.pendbox summary').click()
    app.pg.fill('#f3', '1.200,00')
    app.pg.locator('[data-pend=bar]').uncheck()
    app.click('[data-e=fsave]', 700)
    a = app.js("__t.accById('int')")
    assert a['initial'] == 120000 and a['pend'] == ['bar']
    assert app.js("__t.balanceOf(__t.accById('int'))") == 120000 - 3000   # la spesa in attesa scende dopo
    assert a['log'][-1]['to'] == 120000 and a['log'][-1]['from'] == 100000 - 3000 - 4550


def test_allineamento_senza_attese_come_prima(app):
    now = app.js('Date.now()')
    setup(app, [['bar', iso(0), 3000, now - 60000]])
    app.pg.evaluate("__t.openForm('acc','int')"); app.pg.wait_for_timeout(300)
    app.pg.fill('#f3', '1.200,00'); app.click('[data-e=fsave]', 700)
    assert app.js("__t.balanceOf(__t.accById('int'))") == 120000
    assert app.js("__t.accById('int').pend") == []


def test_verifica_trova_le_cause(app):
    now = app.js('Date.now()')
    setup(app, [['late', iso(-12), 1990, now],                                   # inserita dopo, data prima: non conta
                ['d1', iso(-3), 4200, now], ['d2', iso(-2), 4200, now],             # doppione
                ['r-luce-x', iso(-5), 9000, now, {'rec': 'luce', 'cat': 'casa'}],  # ricorrente…
                ['bol', iso(-4), 9840, now, {'cat': 'casa'}],                      # …e bolletta pagata a mano
                ['g-x1-o', iso(-6), 20000, now, {'cat': '__giro'}]])                 # giroconto senza l'altro lato
    R = app.js("(()=>{const R=__t.verifyAcc(__t.accById('int'));return {late:R.late.map(x=>x.id),dup:R.dup.map(p=>p.map(x=>x.id).sort()),rec:R.recDup.map(p=>p.map(x=>x.id)),giro:R.giro.map(x=>x.id)}})()")
    assert R['late'] == ['late']
    assert ['d1', 'd2'] in R['dup']
    assert ['r-luce-x', 'bol'] in R['rec']
    assert R['giro'] == ['g-x1-o']
    app.js("__t.S.verAcc='int'"); app.go('xver', 500)
    t = app.text()
    for s in ['Registrati in ritardo', 'Possibili doppioni', 'Ricorrente più movimento simile']:
        assert s in t, s


def test_carta_apple_pay_va_sul_conto_giusto(app):
    setup(app, [])
    assert app.js("__t.cardAcc('Carta Intesa')") == 'cc'
    assert app.js("__t.cardAcc('Intesa Sanpaolo XME Card')") == 'int'
    assert app.js("__t.cardAcc('carta intesa ')") == 'cc'
