"""Banco di prova di Atlas.

Serve i file del repository da un dominio finto (https://app.test), sostituisce Supabase con
tests/mock-supabase.js (un archivio in memoria che rispetta RLS e aal2) e apre l'app in Chromium.
Nessun dato reale: solo dati inventati. Avvio e test mirati: tests/README.md.
"""
import json, os, re, datetime, pytest
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOCK = open(os.path.join(ROOT, 'tests', 'mock-supabase.js')).read()
PASS = 'gatto lampada ottobre fiume'
# funzioni interne esposte ai test (solo nei test: in produzione non esistono)
HOOKS = ('parseIcs,evToIcs,duoCheck,duoItems,TGEN,tScale,tTriad,tSev,tN,tD,tList,teoQuestions,teoRec,duoSession,duoFinish,fundStatus,openMov,mList,reviewMap,learnedCat,brainDo,cardAcc,verifyAcc,accById,balanceOf,S,draw,reindex,openForm,openEntry,closeSheet,V,answer,homeBrief,brainRules,parseWhen,todayStr,addDays,daysTo,'
         'trueAvailable,spendToday,spendParts,calEntries,billsOpen,casaPay,parseBill,utilCost,casaCosts,casaAgenda,AREA_SAY,'
         'fitP,curEx,fitCycle,nutTargets,nutState,dayLog,readiness,parseHealth,creBrief,creData,shortDate,eur0,eur,syncDelta,lockNow,runCards,balanceOf,ccInfo,briefing,'
         'saveItems,pushSeal,pushAuth,pushMsg,unb64u,b64u,pushList,pushKeys,pushPlan,pushSet,parseWait,handleSay,parseCmd,cmdFind,homeLine,jarMomento,nextEvents,Jar,'
         'duoRec,eduRec,stepsGoal,fitNextLetter,fitSession,coachNotes')
CT = {'js': 'application/javascript', 'css': 'text/css', 'svg': 'image/svg+xml', 'png': 'image/png', 'webp': 'image/webp',
      'woff2': 'font/woff2', 'json': 'application/json', 'webmanifest': 'application/manifest+json'}
# controllo di impaginazione: elementi che escono dallo schermo o testo tagliato
CHECK = """()=>{const W=innerWidth,out=[];for(const el of document.querySelectorAll('main *, #sheet *, nav *')){const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||cs.position==='fixed')continue;
 if(el.closest('.chips.scroll,.tabsx,.ubars,svg,.st-in,details:not([open]),.crecore,.hx-glow'))continue;const r=el.getBoundingClientRect();if(!r.width)continue;
 if(r.right>W+1||r.left<-1)out.push('OUT '+el.tagName+'.'+el.className+' '+(el.textContent||'').trim().slice(0,30));
 else if(!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(el.tagName)&&!el.closest('button')&&cs.overflowX!=='auto'&&cs.overflowX!=='scroll'&&el.scrollWidth>el.clientWidth+2&&el.children.length===0&&cs.textOverflow!=='ellipsis')out.push('CLIP '+el.tagName+'.'+el.className+' '+(el.textContent||'').trim().slice(0,30))}
 return [...new Set(out)].slice(0,12)}"""


# elementi che si sovrappongono (bottoni, campi, testi) nella parte visibile: dentro il foglio aperto, altrimenti nella pagina
OVERLAP = """()=>{scrollTo(0,0);const sh=document.getElementById('sheet'),root=sh&&document.getElementById('ov')?.classList.contains('open')?sh:document.querySelector('main');
 const vis=el=>{let r=el.getBoundingClientRect(),x1=r.left,y1=r.top,x2=r.right,y2=r.bottom;for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){const cs=getComputedStyle(p);
   if(cs.overflowX!=='visible'||cs.overflowY!=='visible'){const q=p.getBoundingClientRect();x1=Math.max(x1,q.left);y1=Math.max(y1,q.top);x2=Math.min(x2,q.right);y2=Math.min(y2,q.bottom)}}
   x1=Math.max(x1,0);y1=Math.max(y1,0);x2=Math.min(x2,innerWidth);y2=Math.min(y2,innerHeight);return x2-x1>1&&y2-y1>1?[x1,y1,x2,y2]:null};
 const skip=el=>el.closest('svg,[aria-hidden=true],.crecore,.hx-arcs,nav,.ticks')||(el.closest('details:not([open])')&&!el.closest('summary'))||getComputedStyle(el).visibility==='hidden';
 const atoms=[...root.querySelectorAll('button,input,select,textarea,a,label.check,h1,h2,h3,p,b,em,small,.t1,.t2,.am,.num,.chip,.kick')].filter(el=>!skip(el)&&!el.parentElement.closest('button,label.check,.chip')&&el.getClientRects().length<=1); /* testo che va a capo dentro un paragrafo: più riquadri, non è una sovrapposizione */
 const R=atoms.map(el=>[el,vis(el)]).filter(x=>x[1]),out=[];
 for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const [a,ra]=R[i],[b,rb]=R[j];if(a.contains(b)||b.contains(a))continue;
   const w=Math.min(ra[2],rb[2])-Math.max(ra[0],rb[0]),h=Math.min(ra[3],rb[3])-Math.max(ra[1],rb[1]);
   if(w>3&&h>3)out.push((a.className||a.tagName)+' «'+(a.textContent||'').trim().slice(0,18)+'» ⟂ '+(b.className||b.tagName)+' «'+(b.textContent||'').trim().slice(0,18)+'»')}
 /* testo che esce dal proprio riquadro (es. etichette dei pulsanti troppo strette) */
 for(const [el] of R){const b=el.getBoundingClientRect(),w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(!n.textContent.trim()||n.parentElement.closest('svg'))continue;{let c=false;for(let q=n.parentElement;q&&q!==el.parentElement;q=q.parentElement)if(getComputedStyle(q).overflowX!=='visible'){c=true;break}if(c)continue}
   const g=document.createRange();g.selectNodeContents(n);const r=g.getBoundingClientRect();if(r.width&&(r.right>b.right+.5||r.left<b.left-.5)){out.push('SPILL '+(el.className||el.tagName)+' «'+(el.textContent||'').trim().slice(0,24)+'»');break}}}
 return [...new Set(out)].slice(0,10)}"""


# app pronta: sbloccata, registro d'accesso già cifrato sul server finto, copia offline salvata sul telefono
READY = """()=>window.__t&&__t.S.phase==='app'&&!__t.S.syncing&&window.__db.vault.some(r=>(__t.S.rowMap?.get(r.id)||{}).k==='log')
 &&!!localStorage.getItem('atlas.snap.v2')"""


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
        # i riquadri hanno content-visibility: subito dopo draw() il testo visibile è vuoto finché la pagina non disegna un fotogramma
        self.pg.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
        return self.pg.inner_text(sel)

    def overflow(self):
        return self.pg.evaluate(CHECK)

    def overlap(self):
        return self.pg.evaluate(OVERLAP)

    def seed(self, items=(), deadlines=(), recurring=()):
        """Inserisce record finti direttamente nello stato e ridisegna."""
        self.pg.evaluate("""([it,dl,rc])=>{const S=__t.S;it.forEach(x=>S.items.set(x.id,x));S.settings.deadlines=(S.settings.deadlines||[]).concat(dl);
          S.settings.recurring=(S.settings.recurring||[]).concat(rc);S.settings.home={setup:true};__t.reindex();__t.draw()}""", [list(items), list(deadlines), list(recurring)])
        self.pg.wait_for_timeout(300)


def open_app(browser, width=390, height=844, args=None, init=None, moto='reduce'):
    ctx = browser.new_context(ignore_https_errors=True, viewport={'width': width, 'height': height}, accept_downloads=True,
                              timezone_id='Europe/Rome', locale='it-IT', reduced_motion=moto)   # moto='no-preference' = iPhone normale, animazioni accese
    pg = ctx.new_page(); app = App(ctx, pg)
    if init: pg.add_init_script(init)   # da eseguire prima dell'app
    pg.on('dialog', lambda d: d.accept())
    pg.route('https://app.test/**', _handler)
    # accesso vero, dall'inizio alla fine; si aspetta la schermata successiva, non un tempo fisso
    # (fill, check e click aspettano già da soli che il campo compaia)
    pg.goto('https://app.test/index.html')
    pg.fill('#em', 'test@example.com'); pg.fill('#pw', 'passwordlunga1'); pg.click('#fLogin button')
    pg.fill('#code', '123456')
    # l'app porta il cursore su #vpass 60 ms dopo averlo mostrato: scrivendo prima, il testo di #vpass2 può finire lì
    pg.wait_for_selector('#vpass:focus')
    pg.fill('#vpass', PASS); pg.fill('#vpass2', PASS); pg.check('#vpaper'); pg.click('#fSetup button')
    pg.check('#fCode input'); pg.click('#fCode button')
    pg.wait_for_function(READY)
    return app


@pytest.fixture
def app(browser):
    a = open_app(browser)
    yield a
    assert not a.errors, a.errors
    a.ctx.close()


def today():
    # la data di Atlas è quella italiana (il browser dei test usa Europe/Rome), non quella del server dei test (UTC):
    # tra mezzanotte e l'una in Italia le due date sono diverse
    return datetime.datetime.now(ZoneInfo('Europe/Rome')).date()


def iso(days=0):
    return (today() + datetime.timedelta(days=days)).isoformat()


def ana(**kw):
    """Coach con anamnesi completa (dati inventati)."""
    a = dict(sex='m', by=1988, h=178, w=99, goal='grasso', exp='passato', job='seduto', freq=3, days=[], dur=60, place='casa',
             equip=[], pains=[], diet='onnivoro', meals=3, parq=[False] * 7); a.update(kw)
    return {'_k': 'fitp', 'id': 'fitp', 'start': iso(-9), 'ana': a, 'place': a['place'], 'target': a['freq'], 'dur': a['dur'],
            'tests': [{'date': iso(-9), 'push': 6, 'squat': 22, 'plank': 35}], 'cyc': {'n': 1, 'start': iso(-9)}, 'prog': {}, 'nut': {'h': 0, 'from': iso(-9)}}
