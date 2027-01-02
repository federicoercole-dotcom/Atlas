"""Si entra davvero, con le animazioni accese come su un iPhone normale. Gli altri test usano «Riduci movimento»:
una regola finita per errore dentro quel caso lì non si vede, e il 2 gennaio 2027 ha chiuso fuori l'utente."""
import os, re
import pytest
from conftest import ROOT, PASS, open_app
from test_sfera import FASI

# il campo o il pulsante è nello schermo, e toccando quel punto si tocca proprio lui
TOCCABILE = """s=>{const e=document.querySelector(s);if(!e)return 'manca '+s;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  if(r.width<40||x<0||x>innerWidth||y<0||y>innerHeight)return s+' fuori dallo schermo: '+[r.left,r.top,r.width].map(Math.round);const q=document.elementFromPoint(x,y);return e===q||e.contains(q)?'':s+' coperto da '+(q&&(q.id||q.className||q.tagName))}"""
PAGINA = "()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1"


def tocca(app, sel):
    assert app.js(TOCCABILE, sel) == '', app.js(TOCCABILE, sel)
    r = app.pg.locator(sel).bounding_box(); app.pg.mouse.click(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)


@pytest.fixture(params=[(390, 797), (390, 844), (320, 568)], ids=str)
def vero(browser, request):
    """Nessun selettore cliccato di nascosto: si entra toccando i punti dello schermo."""
    a = open_app(browser, *request.param, moto='no-preference')
    yield a
    assert not a.errors, a.errors
    a.ctx.close()


def test_blocco_e_sblocco(vero):
    vero.js('__t.lockNow()'); vero.pg.wait_for_timeout(1200)          # la scena gira: la pagina non deve crescere
    assert vero.js(PAGINA)
    tocca(vero, '#vpass'); vero.pg.keyboard.type('frase sbagliata'); vero.pg.keyboard.press('Enter')
    vero.pg.wait_for_function("()=>document.querySelector('.err')?.textContent.includes('Frase non corretta')")
    tocca(vero, '#vpass'); vero.pg.keyboard.type(PASS); vero.pg.keyboard.press('Enter')
    vero.pg.wait_for_function("()=>__t.S.phase==='app'&&!!document.getElementById('hmline')")
    vero.pg.wait_for_timeout(600)
    assert vero.js(PAGINA) and vero.js(TOCCABILE, '.jsfera') == '' and vero.js(TOCCABILE, '#nav button') == ''


def test_face_id_annullato_si_entra_con_la_frase(vero):
    vero.js("""()=>{const o=CredentialsContainer.prototype;o.get=()=>{window.__chiesto=true;return Promise.reject(new DOMException('no','NotAllowedError'))};
      localStorage.setItem('atlas.bio.v1',JSON.stringify({uid:__t.S.uid,id:'AAAA',salt:'AAAA',w:{}}));localStorage.setItem('atlas.lastPass',__t.todayStr());__t.lockNow()}""")
    vero.pg.wait_for_timeout(500)
    tocca(vero, '#bioBtn')
    vero.pg.wait_for_function("()=>document.querySelector('.err')?.textContent.includes('Face ID annullato')")
    assert vero.js('__chiesto') is True
    tocca(vero, '#vpass'); vero.pg.keyboard.type(PASS); vero.pg.keyboard.press('Enter')
    vero.pg.wait_for_function("()=>__t.S.phase==='app'")


def test_avvio_a_freddo(vero):
    """Pagina ricaricata: email, password, codice e frase, ogni volta con i campi raggiungibili."""
    vero.pg.reload(); vero.pg.wait_for_selector('#em'); vero.pg.wait_for_timeout(600)
    assert vero.js(PAGINA)
    tocca(vero, '#em'); vero.pg.keyboard.type('test@example.com'); vero.pg.fill('#pw', 'passwordlunga1'); vero.pg.keyboard.press('Enter')
    vero.pg.click('#pw') if vero.pg.locator('#pw').count() and not vero.pg.locator('#code').count() else None
    if vero.pg.locator('#fLogin').count(): vero.pg.click('#fLogin button')
    vero.pg.wait_for_selector('#code'); vero.pg.fill('#code', '123456')
    vero.pg.wait_for_selector('#fUnlock'); vero.pg.wait_for_timeout(300)
    tocca(vero, '#vpass'); vero.pg.keyboard.type(PASS); vero.pg.keyboard.press('Enter')
    vero.pg.wait_for_function("()=>__t.S.phase==='app'")


@pytest.mark.parametrize('moto', ['reduce', 'no-preference'])
def test_stessa_grafica_con_e_senza_animazioni(browser, moto):
    """Ogni schermata d'accesso: sfera, campi e pulsante visibili, pagina alta quanto lo schermo."""
    app = open_app(browser, moto=moto); male = {}
    for nome, js in FASI.items():
        app.js("()=>{const S=__t.S;S.auth.err='';" + js + ";__t.draw()}"); app.pg.wait_for_timeout(400)
        e = [x for x in [app.js(TOCCABILE, '.jsfera')] if x]
        if not app.js(PAGINA): e.append('pagina più grande dello schermo')
        if app.js("getComputedStyle(document.getElementById('jscena')).position") != 'fixed': e.append('scena fuori posto')
        if e: male[nome] = e
    assert not male, male
    app.ctx.close()


def test_foglio_di_stile_integro():
    """Parentesi pari riga per riga (fuori da commenti e testi) e regole di «Riduci movimento» solo per spegnere animazioni."""
    s = re.sub(r'/\*.*?\*/', lambda m: '\n' * m[0].count('\n'), open(os.path.join(ROOT, 'style.css')).read(), flags=re.S)
    s = re.sub(r'"[^"\n]*"', '""', s); d = 0
    for n, riga in enumerate(s.split('\n'), 1):
        if riga.startswith('@media'): assert d == 0, f'riga {n}: la regola prima non è chiusa'
        for c in riga:
            d += (c == '{') - (c == '}'); assert d >= 0, f'riga {n}: parentesi in più'
    assert d == 0, 'manca una parentesi chiusa'
    for m in re.finditer(r'@media[^{]*prefers-reduced-motion[^{]*\{((?:[^{}]*\{[^{}]*\})*)', s):
        assert len(m[1]) < 400, 'troppe regole dentro «Riduci movimento»: ' + m[1][:120]
