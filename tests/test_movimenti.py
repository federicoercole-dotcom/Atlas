"""Movimenti V13: collegamenti diretti da ogni segnalazione, filtri, «Da controllare», categoria e verifica al volo."""
import datetime
from zoneinfo import ZoneInfo
import pytest
from conftest import today

# i dati sono «N giorni fa» e l'app mostra il mese corrente: a inizio mese finirebbero nel mese prima. Il giorno 20 ci stanno sempre
OGGI = today().replace(day=20)


def iso(days=0):
    return (OGGI + datetime.timedelta(days=days)).isoformat()


@pytest.fixture
def app(app):
    app.pg.clock.set_fixed_time(datetime.datetime(OGGI.year, OGGI.month, OGGI.day, 12, tzinfo=ZoneInfo('Europe/Rome')))
    app.js('__t.draw()')
    return app


SEED = """()=>{const S=__t.S;S.settings.home={setup:true};const acc=S.settings.accounts[0].id;S.settings.accounts[0].since='2026-01-01';
  const set=(id,b)=>{const c=S.settings.cats.find(x=>x.id===id);if(c)c.budget=b};set('altro',2000);set('ristoranti',10000);
  const now=Date.now(),D=k=>__t.addDays(__t.todayStr(),-k),add=(id,d,a,c,note,o)=>S.tx.set(id,Object.assign({id,date:D(d),amount:a,type:'exp',cat:c,acc,note,avoid:false,rec:null,ts:now},o||{}));
  add('pos',1,1200,'altro','Pagamento POS');add('amz',2,2500,'altro','Amazon');add('bz1',3,4200,'trasporti','Benzina');add('bz2',4,4200,'trasporti','Benzina');
  add('piz',5,6800,'ristoranti','Pizzeria');add('old',40,3000,'altro','Vecchia');add('sal',3,165000,'stipendio','Stipendio',{type:'inc'});
  __t.reindex();__t.draw()}"""


def ids(app):
    return sorted(app.js("__t.mList().map(t=>t.id)"))


def test_link_specifico_dal_cervello(app):
    app.js(SEED)
    app.js("__t.openMov({cat:'altro',per:'d7',type:'exp',label:'Altro · ultimi 7 giorni'})")
    app.pg.wait_for_timeout(300)
    assert app.js('__t.S.view') == 'movimenti'
    assert ids(app) == ['amz', 'pos']                       # solo «Altro» degli ultimi 7 giorni, non quella di 40 giorni fa
    assert 'Altro · ultimi 7 giorni' in app.text('.mfon')
    app.click('[data-act=mclear]', 300)
    assert 'old' not in ids(app) and 'piz' in ids(app)      # tolti i filtri: mese corrente intero (o quasi)


def test_proposta_spesa_insolita_porta_alla_categoria(app):
    app.js(SEED)
    for x in app.js("__t.brainRules().filter(r=>r.key.startsWith('spend:'))"):
        act = x['acts'][0][1]
        assert act['do'] == 'mov' and act['cat'] and act['per'] == 'd7'


def test_briefing_e_consulente_hanno_collegamenti(app):
    app.js(SEED); app.go('oggi', 500)
    card = app.pg.locator('.bcard', has_text='oltre il tetto').first
    assert '"cat":"altro"' in (card.get_attribute('data-v') or '')
    app.go('consulente', 500)
    assert app.pg.locator('.advgo').count() >= 1


def test_piano_speso_apre_la_categoria(app):
    app.js(SEED); app.go('piano', 400)
    app.click('[data-act=dcat][data-v=altro]', 400)
    assert app.js('__t.S.view') == 'movimenti' and app.js('__t.S.mf.cat') == 'altro'


def test_da_controllare(app):
    app.js(SEED)
    R = app.js("Object.fromEntries(__t.reviewMap())")
    assert 'pos' in R and 'amz' in R and 'altro' in R['pos'].lower()
    assert 'doppione' in R['bz1'] and 'doppione' in R['bz2']
    app.go('movimenti', 400)
    assert 'Da controllare' in app.text()


def test_categoria_al_volo_e_impara_il_negozio(app):
    app.js(SEED); app.go('movimenti', 400)
    app.click('.daylist [data-act=mvcat][data-v="l:amz"]', 300)
    app.click('.daylist [data-act=mvsetcat][data-v="amz|shopping"]', 600)
    assert app.js("__t.S.tx.get('amz').cat") == 'shopping'
    assert app.js("__t.learnedCat('AMAZON')") == 'shopping'
    assert 'amz' not in app.js("Object.fromEntries(__t.reviewMap())")


def test_verificato_e_resta_se_non_cambia(app):
    app.js(SEED); app.go('movimenti', 400)
    app.click('.daylist [data-act=mvchk][data-v=bz1]', 600)
    assert app.js("__t.S.tx.get('bz1').chk") == iso(0)
    assert 'bz1' not in app.js("Object.fromEntries(__t.reviewMap())")
    app.click('.daylist [data-act=edit][data-id=bz1]', 400); app.click('[data-e=save]', 700)
    assert app.js("__t.S.tx.get('bz1').chk") == iso(0)      # modificato senza cambiare importo, data, conto: resta verificato
    app.click('.daylist [data-act=mvchk][data-v=bz1]', 600)
    assert app.js("__t.S.tx.get('bz1').chk") is None


def test_periodo_a_scelta(app):
    app.js(SEED); app.go('movimenti', 300)
    app.click('[data-act=mpick][data-v=per]', 300)
    for sel, d in [('#mfrom', iso(-4)), ('#mto', iso(-3))]:   # come il selettore di data dell'iPhone: valore e un solo evento
        app.pg.eval_on_selector(sel, "(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}", d); app.pg.wait_for_timeout(300)
    assert ids(app) == ['bz1', 'bz2', 'sal']


def test_link_mentre_sei_gia_in_movimenti(app):
    app.js(SEED); app.go('movimenti', 300)
    app.js("__t.openMov({cat:'altro',per:'d7',label:'Altro · ultimi 7 giorni'})"); app.pg.wait_for_timeout(300)
    assert 'Altro · ultimi 7 giorni' in app.text('.mfon')
