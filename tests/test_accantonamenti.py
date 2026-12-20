"""Accantonamenti: dopo il pagamento la quota maturata riparte da zero dal mese successivo (date relative a oggi)."""
import datetime
from conftest import today

SET = """(d)=>{const S=__t.S,acc=S.settings.accounts[0].id;S.settings.funds=[{id:'f1',name:'Assicurazione auto',annual:50000,due:d.due,start:d.start,cat:'altro',initial:d.initial}];
  for(const [id,date,amount] of d.tx)S.tx.set(id,{id,date,amount,type:'exp',cat:'altro',acc,note:id,avoid:false,rec:null,ts:1});__t.reindex();return __t.fundStatus(S.settings.funds[0])}"""
T = today()


def ym(n):  # mese a n mesi da oggi
    m = T.month - 1 + n
    return f'{T.year + m // 12}-{m % 12 + 1:02d}'


def mon(n):
    return int(ym(n)[5:])


def st(app, **d):
    return app.js(SET, {'due': mon(-1), 'start': ym(-2), 'initial': 50000, 'tx': [], **d})


def test_pagata_in_ritardo_riparte_da_zero(app):
    # scadenza il mese scorso, pagata questo mese: niente «quota messa da parte», si riparte dal mese prossimo
    x = st(app, tx=[['ass', ym(0) + '-01', 50000]])
    assert x['bal'] == 0 and x['lp']['d'] == ym(0) + '-01'
    assert x['n'] == 11 and x['short'] == 50000 - 4167 * 11


def test_prima_del_pagamento_conta_il_saldo_iniziale(app):
    x = st(app)
    assert x['bal'] == 50000 + 4167 * 3 and x['lp'] is None


def test_pagata_in_anticipo_guarda_alla_scadenza_dopo(app):
    x = st(app, due=mon(1), start=ym(-6), initial=0, tx=[['ass', ym(0) + '-01', 50000]])
    assert x['n'] == 13 and x['bal'] == 0
