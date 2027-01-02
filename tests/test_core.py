"""Nucleo: accesso, cifratura, salvataggio, backup, sincronizzazione, barra domande, tutte le schermate."""
import json, datetime
from conftest import open_app, iso, PASS

VIEWS = ['home', 'punto', 'oggi', 'movimenti', 'piano', 'consulente', 'agenda', 'agcal', 'agtodo', 'casa', 'cman', 'cute', 'cdom', 'cinv',
         'crescita', 'coach', 'salute', 'pianoforte', 'chitarra', 'inglese', 'altro', 'xauto', 'opportunita', 'xconti', 'xric',
         'xcat', 'xdati', 'xsic', 'xprom', 'xvoce']


def test_ogni_schermata_si_apre_senza_errori(app):
    for v in VIEWS:
        app.go(v, 300)
        assert app.js('__t.S.view') == v, v
        assert len(app.text('main').strip()) > 20, v


def test_parse_when(app):
    tomorrow = iso(1)
    r = app.js("t=>__t.parseWhen(t)", 'dentista domani alle 15')
    assert r['date'] == tomorrow and r['time'] == '15:00'
    r = app.js("t=>__t.parseWhen(t)", 'riunione 9:30')
    assert r['time'] == '09:30'


def test_barra_crea_impegno_e_spesa(app):
    pg = app.pg
    app.click('[data-act=scrivi]')
    pg.fill('#say2', 'dentista domani alle 15'); pg.press('#say2', 'Enter'); pg.wait_for_timeout(300)
    assert pg.input_value('#f2') == iso(1) and pg.input_value('#f3') == '15:00'
    app.click('[data-e=fsave]', 500)
    assert any(x['_k'] == 'ev' and 'entista' in x['title'] for x in app.js("[...__t.S.items.values()]"))
    pg.fill('#say2', 'pizza 18'); pg.press('#say2', 'Enter'); pg.wait_for_timeout(300)
    assert '18' in pg.inner_text('#amt')


def test_dati_cifrati_salvati_e_ripristinati(app):
    pg = app.pg
    app.seed([{'_k': 'ev', 'id': 'e1', 'title': 'Dentista segreto', 'date': iso(2), 'time': '10:00', 'cat': 'personale'}])
    pg.evaluate("__t.openForm('ev','e1')"); pg.wait_for_timeout(200); app.click('[data-e=fsave]', 600)
    q = "[...__t.S.items.values()].filter(x=>x._k!=='log').length"
    n = app.js(q)
    # il server vede solo testo cifrato
    assert 'Dentista' not in json.dumps(app.js('window.__db.vault'))
    # blocco e sblocco: i dati tornano identici
    pg.reload(); pg.wait_for_timeout(600)
    pg.fill('#em', 'test@example.com'); pg.fill('#pw', 'passwordlunga1'); pg.click('#fLogin button'); pg.wait_for_timeout(600)
    pg.fill('#code', '123456'); pg.wait_for_timeout(900); pg.fill('#vpass', PASS); pg.click('#fUnlock button'); pg.wait_for_timeout(2500)
    assert app.js(q) == n  # il registro accessi aggiunge solo voci 'log'
    assert app.js("__t.S.items.get('e1').title") == 'Dentista segreto'
    # backup: il file è cifrato e ripristina le righe perse sul server
    app.go('xdati')
    with pg.expect_download() as d:
        pg.click('[data-act=bkexp]')
    path = d.value.path(); raw = open(path).read()
    assert 'Dentista' not in raw and len(json.loads(raw)['rows']) > 0
    n0 = app.js('window.__db.vault.length')
    pg.evaluate("window.__db.vault.splice(0,1);sessionStorage.setItem('mockdb',JSON.stringify(window.__db))")
    pg.set_input_files('#bkimp', path); pg.wait_for_timeout(2500)
    assert app.js('window.__db.vault.length') == n0


def test_sync_incrementale(app):
    app.seed([{'_k': 'task', 'id': 't1', 'title': 'Prova', 'due': iso(1)}])
    app.pg.evaluate("__t.openForm('task','t1')"); app.pg.wait_for_timeout(200); app.click('[data-e=fsave]', 600)
    app.js("window.__db.vault.pop()")
    assert app.js("__t.syncDelta()") is not None


def test_carta_di_credito_idempotente(app):
    r = app.js('''async()=>{const S=__t.S;
      S.settings.accounts=[{id:'conto',name:'Conto',kind:'conto',initial:200000,since:'2026-10-01',sinceTs:0,incl:true},{id:'visa',name:'Visa',kind:'credito',initial:0,since:'2026-10-01',sinceTs:0,incl:true,payFrom:'conto',payDay:15,closeDay:0,limit:150000}];
      const add=(id,date,amt,type)=>S.tx.set(id,{id,date,amount:amt,type:type||'exp',cat:'spesa',acc:'visa',note:id,avoid:false,rec:null,ts:1});
      add('o1','2026-10-10',8000);add('n1','2026-11-05',10000);__t.reindex();await __t.runCards();__t.reindex();
      const a=[...S.tx.values()].filter(x=>x.id.startsWith('g-cc')).length;await __t.runCards();return [a,[...S.tx.values()].filter(x=>x.id.startsWith('g-cc')).length]}''')
    assert r[0] == r[1]
