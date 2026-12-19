"""Banco di prova di Atlas.

Serve i file del repository da un dominio finto (https://app.test), sostituisce Supabase con
tests/mock-supabase.js (un archivio in memoria che rispetta RLS e aal2) e apre l'app in Chromium.
Nessun dato reale: solo dati inventati. Avvio: `pip install pytest playwright && playwright install chromium && pytest tests`.
"""
import json, os, re, datetime, pytest
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOCK = open(os.path.join(ROOT, 'tests', 'mock-supabase.js')).read()
PASS = 'gatto lampada ottobre fiume'
# funzioni interne esposte ai test (solo nei test: in produzione non esistono)
HOOKS = ('openMov,mList,reviewMap,learnedCat,brainDo,cardAcc,verifyAcc,accById,balanceOf,S,draw,reindex,openForm,openEntry,closeSheet,V,answer,homeBrief,brainRules,parseWhen,todayStr,addDays,daysTo,'
         'trueAvailable,spendToday,spendParts,calEntries,billsOpen,casaPay,parseBill,utilCost,casaCosts,casaAgenda,AREA_SAY,'
         'fitP,curEx,fitCycle,nutTargets,nutState,dayLog,readiness,parseHealth,creBrief,creData,shortDate,eur0,eur,syncDelta,lockNow,runCards,balanceOf,ccInfo,briefing,'
         'duoRec,eduRec,stepsGoal,fitNextLetter,fitSession,coachNotes')
CT = {'js': 'application/javascript', 'css': 'text/css', 'svg': 'image/svg+xml', 'png': 'image/png',
      'woff2': 'font/woff2', 'json': 'application/json', 'webmanifest': 'application/manifest+json'}
# controllo di impaginazione: elementi che escono dallo schermo o testo tagliato
CHECK = """()=>{const W=innerWidth,out=[];for(const el of document.querySelectorAll('main *, #sheet *, nav *')){const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||cs.position==='fixed')continue;
 if(el.closest('.chips.scroll,.tabsx,.ubars,svg,.st-in,details:not([open])'))continue;const r=el.getBoundingClientRect();if(!r.width)continue;
 if(r.right>W+1||r.left<-1)out.push('OUT '+el.tagName+'.'+el.className+' '+(el.textContent||'').trim().slice(0,30));
 else if(!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(el.tagName)&&!el.closest('button')&&cs.overflowX!=='auto'&&cs.overflowX!=='scroll'&&el.scrollWidth>el.clientWidth+2&&el.children.length===0&&cs.textOverflow!=='ellipsis')out.push('CLIP '+el.tagName+'.'+el.className+' '+(el.textContent||'').trim().slice(0,30))}
 return [...new Set(out)].slice(0,12)}"""


def _handler(route):
    p = route.request.url.split('https://app.test/')[-1].split('#')[0].split('?')[0] or 'index.html'
    if p == 'vendor/supabase.js':
        return route.fulfill(body=MOCK, content_type=CT['js'])
    if p == 'app.js':
        js = open(os.path.join(ROOT, 'app.js')).read(); i = js.rindex('}')
        return route.fulfill(body=js[:i] + ';window.__t={' + HOOKS + '};' + js[i:], content_type=CT['js'])
    if p == 'index.html':  # i test modificano app.js: l'impronta SRI va tolta solo qui
        h = re.sub(r' integrity="[^"]*"', '', open(os.path.join(ROOT, 'index.html')).read())
        return route.fulfill(body=h, content_type='text/html')
    if p == 'sw.js':
        return route.abort()
    fp = os.path.join(ROOT, p)
    if os.path.isfile(fp):
        return route.fulfill(path=fp, content_type=CT.get(p.rsplit('.', 1)[-1], 'application/octet-stream'))
    route.abort()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        yield b
        b.close()


class App:
    """Una sessione dell'app già sbloccata, con utilità per i test."""
    def __init__(self, ctx, pg):
        self.ctx, self.pg, self.errors = ctx, pg, []
        pg.on('pageerror', lambda e: self.errors.append(str(e)[:300]))

    def js(self, code, arg=None):
        return self.pg.evaluate(code, arg) if arg is not None else self.pg.evaluate(code)

    def go(self, view, wait=450):
        self.pg.evaluate(f"location.hash='{view}'"); self.pg.wait_for_timeout(wait)

    def click(self, sel, wait=350):
        self.pg.click(sel); self.pg.wait_for_timeout(wait)

    def toast(self):
        return self.pg.inner_text('#tmsg')

    def text(self, sel='main'):
        return self.pg.inner_text(sel)

    def overflow(self):
        return self.pg.evaluate(CHECK)

    def seed(self, items=(), deadlines=(), recurring=()):
        """Inserisce record finti direttamente nello stato e ridisegna."""
        self.pg.evaluate("""([it,dl,rc])=>{const S=__t.S;it.forEach(x=>S.items.set(x.id,x));S.settings.deadlines=(S.settings.deadlines||[]).concat(dl);
          S.settings.recurring=(S.settings.recurring||[]).concat(rc);S.settings.home={setup:true};__t.reindex();__t.draw()}""", [list(items), list(deadlines), list(recurring)])
        self.pg.wait_for_timeout(300)


def open_app(browser, width=390, height=844, args=None):
    ctx = browser.new_context(ignore_https_errors=True, viewport={'width': width, 'height': height}, accept_downloads=True,
                              timezone_id='Europe/Rome', locale='it-IT')
    pg = ctx.new_page(); app = App(ctx, pg)
    pg.on('dialog', lambda d: d.accept())
    pg.route('https://app.test/**', _handler)
    pg.goto('https://app.test/index.html'); pg.wait_for_timeout(500)
    pg.fill('#em', 'test@example.com'); pg.fill('#pw', 'passwordlunga1'); pg.click('#fLogin button'); pg.wait_for_timeout(600)
    pg.fill('#code', '123456'); pg.wait_for_timeout(900)
    pg.fill('#vpass', PASS); pg.fill('#vpass2', PASS); pg.check('#vpaper'); pg.click('#fSetup button'); pg.wait_for_timeout(2500)
    pg.check('#fCode input'); pg.click('#fCode button'); pg.wait_for_timeout(2500)
    return app


@pytest.fixture
def app(browser):
    a = open_app(browser)
    yield a
    assert not a.errors, a.errors
    a.ctx.close()


def iso(days=0):
    return (datetime.date.today() + datetime.timedelta(days=days)).isoformat()


def ana(**kw):
    """Coach con anamnesi completa (dati inventati)."""
    a = dict(sex='m', by=1988, h=178, w=99, goal='grasso', exp='passato', job='seduto', freq=3, days=[], dur=60, place='casa',
             equip=[], pains=[], diet='onnivoro', meals=3, parq=[False] * 7); a.update(kw)
    return {'_k': 'fitp', 'id': 'fitp', 'start': iso(-9), 'ana': a, 'place': a['place'], 'target': a['freq'], 'dur': a['dur'],
            'tests': [{'date': iso(-9), 'push': 6, 'squat': 22, 'plank': 35}], 'cyc': {'n': 1, 'start': iso(-9)}, 'prog': {}, 'nut': {'h': 0, 'from': iso(-9)}}
