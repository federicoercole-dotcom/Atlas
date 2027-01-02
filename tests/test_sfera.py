"""La Home con la sfera: ordine e contenuti, scena dell'ora vera, domande con risposta, testi lunghi, versione senza WebGL."""
import datetime
from zoneinfo import ZoneInfo
import pytest
from conftest import iso, open_app


def dati(app, lungo=False):
    t = (lambda a, b: b) if lungo else (lambda a, b: a)
    app.seed([{'_k': 'ev', 'id': 'e1', 'date': iso(), 'time': '09:30', 'end': '10:30', 'title': t('Sopralluogo', "Sopralluogo con il geometra e l'impresa per il rifacimento della facciata")},
              {'_k': 'ev', 'id': 'e2', 'date': iso(), 'time': '14:00', 'end': '15:00', 'title': t('Chiamata', 'Presentazione della documentazione definitiva al consiglio')},
              {'_k': 'ev', 'id': 'e3', 'date': iso(1), 'time': '09:30', 'end': '10:30', 'title': t('Dentista', 'Visitadicontrollosenzaspazipercapiresesiinterrompe')},
              {'_k': 'ev', 'id': 'e4', 'date': iso(2), 'time': '18:00', 'end': '19:00', 'title': 'Quarto impegno'},
              {'_k': 'bill', 'id': 'b1', 'uid': '', 'name': t('Internet', 'Assicurazione auto con copertura estesa'), 'amount': t(3000, 1234567), 'due': iso(3), 'pay': 'manual'}],
             deadlines=[{'id': 'd1', 'name': t('TARI', 'Saldo della ristrutturazione straordinaria'), 'date': iso(-1), 'amount': t(12000, 11890000), 'area': 'casa', 'repeat': 'none'}])
    app.js(f"()=>{{const a=__t.S.settings.accounts[0];a.initial={t(421860, -112845075)};a.since=__t.addDays(__t.todayStr(),-1);a.sinceTs=0;__t.reindex();__t.draw()}}")


def alle(app, ora):
    app.pg.clock.set_fixed_time(datetime.datetime.fromisoformat(f'{iso()}T{ora}').replace(tzinfo=ZoneInfo('Europe/Rome')))
    app.js('__t.draw()'); app.pg.wait_for_timeout(200)


def test_ordine_e_contenuti(app):
    app.go('home'); dati(app); alle(app, '08:00')
    assert 'oggi ti aspettano 2 impegni. Il primo è fra un\'ora e 30 minuti.' in app.text('#hmline')
    assert '09:30' in app.text('#jcuore') and 'Sopralluogo' in app.text('#jcuore')
    y = [app.pg.locator(s).bounding_box()['y'] for s in ['.jsfera', '#hmline', '.jl[data-k=s]', '.jl[data-k=i]', '.jl[data-k=c]']]
    assert y == sorted(y)
    assert '4.218,60' in app.text('.jl[data-k=s]')
    conti = app.js('__t.S.settings.accounts.length')                        # un saldo parziale si dichiara
    assert f'1 conto su {conti}' in app.text('.jl[data-k=s]')
    assert app.pg.locator('.jl[data-k=i] .jr').count() == 3 and 'Quarto' not in app.text('.jar')
    assert app.text('.jl[data-k=c]').index('TARI') < app.text('.jl[data-k=c]').index('Internet')    # la scaduta per prima
    assert 'Scaduta' in app.text('.jl[data-k=c]')
    app.click('.jl[data-k=i] .jr')
    assert app.pg.input_value('#f1') == 'Sopralluogo'
    app.js('__t.closeSheet()'); app.click('.jpil')
    assert app.js('__t.S.view') == 'punto'


def test_frasi(app):
    app.go('home'); dati(app)
    for ora, frase in [('09:00', 'Mancano 30 minuti: è ora di prepararti.'), ('10:00', 'Adesso Sopralluogo, fino alle 10:30. Poi Chiamata alle 14:00.'),
                       ('11:00', 'oggi ti resta un solo impegno, fra 3 ore.'), ('16:00', 'per oggi hai finito. Domani si comincia alle 09:30.')]:
        alle(app, ora)
        assert frase in app.js('__t.homeLine()'), ora


def test_domanda_scritta_mostra_la_risposta_al_posto_della_frase(app):
    app.go('home'); dati(app)
    app.click('[data-act=scrivi]')
    assert app.js('document.activeElement.id') == 'say2' and not app.pg.is_visible('.jlastre')
    app.pg.fill('#say2', 'quali scadenze ho?'); app.pg.press('#say2', 'Enter'); app.pg.wait_for_timeout(300)
    assert app.pg.is_visible('#hxans') and not app.pg.is_visible('#hmline') and not app.pg.is_visible('#say2')
    primo = app.js("()=>[...document.querySelectorAll('.jl')].sort((a,b)=>a.getBoundingClientRect().y-b.getBoundingClientRect().y).map(x=>[x.dataset.k,x.classList.contains('ind')])")
    assert primo[0] == ['c', False] and all(x[1] for x in primo[1:])
    app.click('[data-act=scrivi]'); app.click('[data-act=scrivi]')
    assert app.pg.is_visible('#hmline') and app.pg.locator('.jl.ind').count() == 0


def test_ogni_suggerimento_ha_una_risposta(app):
    app.go('home'); dati(app)
    for i in range(3):
        app.click('[data-act=scrivi]'); app.click(f'[data-act=askq] >> nth={i}')
        assert app.pg.is_visible('#hxans') and 'Non ho capito' not in app.text('#hxans') and len(app.text('#hxans')) > 15


def test_scena_dell_ora_vera(app):
    """A gennaio e a luglio alba e tramonto cambiano: la scena segue il sole di Roma, non fasce fisse."""
    s = lambda q: app.js("q=>{const c=__t.jarMomento(new Date(q));return c.M<.5?c.a:c.b}", q)
    assert [s(f'2027-01-10T{h}:00') for h in ['02:00', '08:00', '12:10', '17:00', '23:00']] == ['notte', 'alba', 'mezzogiorno', 'tramonto', 'notte']
    assert s('2027-07-10T17:00:00') in ('mezzogiorno', 'pomeriggio') and s('2027-07-10T20:50:00') == 'tramonto'


@pytest.mark.parametrize('vetro', ['webgl', 'riserva'])
@pytest.mark.parametrize('width,height', [(390, 844), (320, 568)])
def test_impaginazione(browser, width, height, vetro):
    # senza WebGL restano immagine fissa e vetro CSS: la Home deve reggere lo stesso
    args = None if vetro == 'webgl' else "(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:g.call(this,t,...a)}})()"
    app = open_app(browser, width=width, height=height, init=args)
    app.go('home')
    for lungo in [False, True]:
        dati(app, lungo)
        for ora in ['08:00', '10:00', '22:00']:
            alle(app, ora)
            assert not app.overflow() + app.overlap(), (lungo, ora)
            fuori = app.js("""()=>[...document.querySelectorAll('.jl *,.jpil,.jdom')].filter(e=>{const r=e.getBoundingClientRect(),l=(e.closest('.jl')||e).getBoundingClientRect();return r.width&&(r.right>l.right+1||r.bottom>l.bottom+1||e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')}).map(e=>e.textContent)""")
            assert not fuori, (lungo, ora, fuori)
            app.js("document.getElementById('jar').scrollTop=9999")
            ult = app.js("()=>{const l=[...document.querySelectorAll('.jl')].pop().getBoundingClientRect();return l.bottom<=document.getElementById('nav').getBoundingClientRect().top}")
            assert ult, 'l\'ultima lastra resta sotto la barra'
    app.click('[data-act=scrivi]'); assert not app.overflow() + app.overlap()
    assert not app.errors, app.errors
    app.ctx.close()


FASI = {'accesso': "S.phase='login';S.auth.mode='login'", 'registrazione': "S.phase='login';S.auth.mode='signup'", 'codice': "S.phase='mfa';S.auth.err='Codice non valido o scaduto: riprova con quello nuovo.'",
        'sblocco': "S.phase='unlock';S.auth.err='Frase non corretta.'", 'frase': "S.phase='vaultsetup'", 'recupero': "S.phase='vaultcode';S.newCode='ABCD-EFGH-JKLM-NPQR-STUV-WXYZ'", 'usa': "S.phase='vaultrec'",
        'secondo': "S.phase='enroll';S.enroll={id:'x',qr:'icon.svg',secret:'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',uri:'#'}", 'errore': "S.phase='error';S.auth.err='Serve la connessione.';S.auth.retry=true"}


@pytest.mark.parametrize('width,height', [(390, 844), (320, 568)])
def test_schermate_di_accesso(browser, width, height):
    app = open_app(browser, width=width, height=height); bad = {}
    for nome, js in FASI.items():
        app.js("()=>{const S=__t.S;S.auth.err='';" + js + ";__t.draw()}"); app.pg.wait_for_timeout(150)
        o = app.overflow() + app.overlap()
        if app.js("document.querySelector('#jar').scrollWidth>innerWidth"): o.append('più larga dello schermo')
        if o: bad[nome] = o
        assert app.pg.is_visible('.jsfera') and not app.pg.is_visible('#nav')
    app.js("()=>{__t.S.phase='mfa';__t.draw()}"); app.pg.fill('#code', '1234')
    assert app.pg.locator('#jpunti .on').count() == 4
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()


def test_vetro_allineato_anche_se_la_tastiera_sposta_la_pagina(browser):
    """Con la tastiera l'iPhone sposta anche gli elementi fissi: le lastre devono restare sotto i loro testi."""
    app = open_app(browser); app.go('home'); dati(app)
    app.click('[data-act=scrivi]')
    assert not app.pg.is_visible('.jsfera') and app.pg.locator('#say2').bounding_box()['y'] < 120
    misura = "()=>{const c=document.querySelector('.jvetri'),x=c.getContext('2d'),e=document.querySelector('.jdom').getBoundingClientRect(),o=c.getBoundingClientRect(),k=c.width/o.width,a=(px,py)=>x.getImageData(Math.round((px-o.left)*k),Math.round((py-o.top)*k),1,1).data[3];return [a(e.left+e.width/2,e.top+4),a(e.left+e.width/2,e.bottom-4)]}"
    if app.js("document.body.classList.contains('jfisso')"):
        pytest.skip('WebGL assente')
    dritto = app.js(misura)
    app.js("()=>{for(const e of [document.querySelector('.jar'),document.getElementById('jscena'),document.getElementById('jnav'),document.getElementById('nav')])e.style.translate='0 -180px';__t.Jar.sveglia()}")
    app.pg.wait_for_timeout(500)
    assert min(dritto) > 200 and min(app.js(misura)) > 200, (dritto, app.js(misura))
    app.ctx.close()
