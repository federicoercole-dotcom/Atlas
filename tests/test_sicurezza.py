"""Sicurezza: niente segreti nella pagina bloccata, coda offline che non perde dati, frasi deboli rifiutate."""
from conftest import PASS

NUOVA = 'nuova frase molto segreta'


def test_blocco_toglie_i_segreti_dalla_pagina(app):
    app.js("__t.openForm('vpass',null)")
    app.pg.fill('#f1', PASS); app.pg.fill('#f2', NUOVA); app.pg.fill('#f3', NUOVA)
    app.pg.click('#sheet [data-e=fsave]')
    app.pg.wait_for_selector('#ov:not(.open)', state='attached')
    assert app.js("document.getElementById('sheet').innerHTML") == ''
    app.js("__t.openForm('vcode',null)"); app.pg.fill('#f1', NUOVA); app.pg.click('#sheet [data-e=fsave]')
    app.pg.wait_for_selector('#vcodeout .secret')
    app.js('__t.lockNow()')
    assert app.js("document.getElementById('sheet').innerHTML") == ''
    assert app.js('[__t.S.items.size,__t.S.tx.size,__t.S.settings]') == [0, 0, None]
    app.pg.fill('#vpass', NUOVA); app.pg.click('#fUnlock button')   # e si rientra con la frase nuova
    app.pg.wait_for_selector('#nav:not([hidden])')


def test_blocco_toglie_un_movimento_aperto(app):
    app.js("__t.openEntry({id:'zz',date:__t.todayStr(),amount:1234,type:'exp',cat:'spesa',acc:'conto',note:'NOTA RISERVATA',ts:1})")
    app.js('__t.lockNow()')
    assert app.js("document.getElementById('sheet').innerHTML") == ''


def test_coda_offline_resta_se_il_server_rifiuta(app):
    q = "JSON.parse(localStorage.getItem('atlas.queue.v2')||'[]').length"
    app.js("window.__offline=true;__t.S.offline=true;__t.openForm('task',null,{title:'Scritta offline'})")
    app.click('#sheet [data-e=fsave]', 500)
    assert app.js(q) == 1
    n = app.js('__db.vault.length')
    app.js("window.__offline=false;window.__noVault=true;window.dispatchEvent(new Event('online'))"); app.pg.wait_for_timeout(500)
    assert app.js(q) == 1 and 'resta sul telefono' in app.toast()
    app.js("window.__noVault=false;window.dispatchEvent(new Event('online'))"); app.pg.wait_for_timeout(700)
    assert app.js(q) == 0 and app.js('__db.vault.length') == n + 1


CODA = "JSON.parse(localStorage.getItem('atlas.queue.v2')||'[]')"


def scrivi_offline(app, id_, titolo):
    app.js("()=>{window.__offline=true;__t.S.offline=true}")
    app.js("([i,t])=>__t.saveItems([{_k:'task',id:i,title:t}])", [id_, titolo])
    app.pg.wait_for_timeout(120)    # «Salvato sul telefono» arriva 50 ms dopo: non deve coprire l'avviso successivo


def titolo_sul_server(app, id_):
    return app.js("async i=>{const k=await Vault.rid(i),r=__db.vault.find(x=>x.id===k);return r?(await Vault.open(k,r.iv,r.ct)).title:null}", id_)


def test_accesso_scaduto_non_perde_le_modifiche(app):
    scrivi_offline(app, 't1', 'Prima'); scrivi_offline(app, 't2', 'Seconda')
    app.js("()=>{window.__offline=false;window.__rifiuta=()=>({code:'PGRST303',message:'JWT expired'});dispatchEvent(new Event('online'))}")
    app.pg.wait_for_function("()=>document.getElementById('tmsg').textContent.includes('2 modifiche non inviate')")
    assert len(app.js(CODA)) == 2 and titolo_sul_server(app, 't1') is None
    app.go('oggi'); assert '2 modifiche non sono ancora sul server' in app.text()
    app.js("()=>{window.__rifiuta=null;dispatchEvent(new Event('online'))}")
    app.pg.wait_for_function("()=>localStorage.getItem('atlas.queue.v2')==='[]'")
    assert titolo_sul_server(app, 't1') == 'Prima' and titolo_sul_server(app, 't2') == 'Seconda'
    app.pg.wait_for_function("()=>!document.querySelector('main').textContent.includes('non sono ancora sul server')")


def test_un_dato_rifiutato_non_blocca_gli_altri(app):
    scrivi_offline(app, 't1', 'Rifiutata'); scrivi_offline(app, 't2', 'Buona')
    app.js('''async()=>{const k=await Vault.rid('t1');window.__offline=false;
      window.__rifiuta=(t,op,p)=>t==='vault'&&op==='upsert'&&[].concat(p).some(r=>r.id===k)?{code:'23514',message:'check'}:null;dispatchEvent(new Event('online'))}''')
    app.pg.wait_for_function("()=>document.getElementById('tmsg').textContent.includes('1 modifica non inviata')")
    assert len(app.js(CODA)) == 1 and titolo_sul_server(app, 't2') == 'Buona'
    assert app.js("__t.S.items.get('t1').title") == 'Rifiutata'   # resta visibile anche dopo aver riletto il server


def test_una_modifica_vecchia_in_coda_non_copre_la_nuova(app):
    scrivi_offline(app, 't1', 'Vecchia')
    app.js("()=>{window.__offline=false;__t.S.offline=false;return __t.saveItems([{_k:'task',id:'t1',title:'Nuova'}])}")
    assert app.js(CODA) == []
    app.js("()=>dispatchEvent(new Event('online'))"); app.pg.wait_for_timeout(300)
    assert titolo_sul_server(app, 't1') == 'Nuova'


def test_memoria_piena_non_dice_salvato(app):
    app.js('''()=>{const f=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='atlas.queue.v2')throw new DOMException('piena','QuotaExceededError');return f.call(this,k,v)}}''')
    app.js("()=>{window.__offline=true;__t.S.offline=true}")
    assert app.js("__t.saveItems([{_k:'task',id:'t9',title:'Persa'}])") is False
    assert not app.js("__t.S.items.has('t9')") and 'Non salvato' in app.toast()


def test_uscita_svuota_memoria_e_pagina(app):
    app.seed([{'_k': 'ev', 'id': 'e1', 'title': 'Visita riservata', 'date': app.js('__t.todayStr()'), 'time': '23:50', 'cat': 'personale'}])
    app.js("()=>{__t.S.payQ=[{merchant:'NEGOZIO'}];__t.S.push={on:false,list:[{t:'Visita riservata'}]}}")
    app.go('xsic'); app.pg.click('[data-act=logout]'); app.pg.wait_for_selector('#fLogin')
    assert app.js("[__t.S.items.size,__t.S.tx.size,__t.S.settings,__t.S.rowMap,__t.S.payQ,__t.S.push,__t.S.pushSig]") == [0, 0, None, None, None, None, '']
    assert 'riservata' not in app.js('document.body.innerHTML')


def test_blocco_tiene_i_pagamenti_da_registrare(app):
    app.js("()=>{__t.S.payQ=[{merchant:'Negozio',amount:500}];__t.lockNow()}")
    assert app.js('__t.S.payQ.length') == 1


def test_frasi_deboli_rifiutate(app):
    deboli = ['aaaaaaaaaaaaaa', '12345678901234', 'passwordpassword', 'corta', 'gatto gatto gatto gatto', 'abcdefghijklmnop', 'qwertyuiopasdfgh', 'poiuytrewq12345']
    assert app.js('l=>l.map(p=>Vault.passOk(p))', deboli) == [False] * len(deboli)
    assert app.js('p=>Vault.passOk(p)', PASS)


def test_indirizzi_strani_non_aprono_schede(app):
    app.go('toString'); app.go('constructor')
    assert '[object' not in app.text()
