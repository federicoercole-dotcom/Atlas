"""Corsi con i maestri: contenuti validi in ogni modulo, spartiti, passaggio al modulo successivo, impaginazione di ogni lezione."""
import pytest
from conftest import open_app, iso

ULTIMO = "(k=>{const m=COURSES[k].modules;return m.filter(x=>x.lessons).length-1})"


def studio(k, m):
    """Corso k con i primi m moduli superati."""
    return f"""(()=>{{const C=COURSES.{k},done={{}},tests={{}};C.modules.slice(0,{m}).forEach((x,i)=>{{x.lessons.forEach(l=>done[l.id]='{iso(-3)}');tests['m'+i]={{pass:true,date:'{iso(-3)}',q:100}}}});
      __t.S.les=null;__t.S.items.set('edu-{k}',{{...__t.eduRec('{k}'),m:{m},done,tests}});__t.reindex();__t.draw()}})()"""


def test_contenuti_validi(app):
    """Risposte esistenti, identificativi unici, battute con il numero giusto di tempi, dita da 1 a 5."""
    bad = app.js(r"""()=>{const out=[],ids=new Set(),nota=/^[A-G]\d$/,cors=['piano','chitarra','inglese'];
      const quiz=(w,l)=>l.forEach((q,i)=>{if(q.o?!(q.a>=0&&q.a<q.o.length)||new Set(q.o).size<q.o.length:!q.fill)out.push(w+' domanda '+(i+1))});
      const note=(w,l)=>(l||[]).forEach(n=>{if(!nota.test(n))out.push(w+' nota '+n)});
      const battute=(w,ts,s)=>{const N=Number(ts.split('/')[0]),B=s.split('|');B.forEach((b,i)=>{let t=0;for(const x of b.trim().split(/\s+/)){const m=/^[A-G]\d(\+[A-G]\d)*(?:_([1-4]))?(?::([1-5]))?$/.exec(x);if(!m){out.push(w+' «'+x+'»');continue}t+=Number(m[2]||1)}if(t!==N)out.push(`${w} battuta ${i+1}: ${t} tempi`)});return B.length};
      for(const k of cors)for(const M of COURSES[k].modules.filter(x=>x.lessons)){
        for(const L of M.lessons){if(ids.has(L.id))out.push('doppio '+L.id);ids.add(L.id);quiz(L.id,L.check);
          for(const b of L.blocks){if(b.k==='score'){const n=[b.rh,b.lh].filter(Boolean).map(s=>battute(L.id+' '+b.t,b.ts,s));if(!n.length||n.some(x=>x!==n[0]))out.push(L.id+' mani di lunghezza diversa')}
            if(b.k==='staff'||b.k==='listen')note(L.id,b.notes);if(b.k==='drill')note(L.id,b.pool)}}
        quiz(k+' verifica',M.test.quiz)}
      return out}""")
    assert not bad, bad


def test_modulo_nuovo_e_ripasso(app):
    app.js(studio('piano', 1)); app.go('pianoforte')
    assert 'modulo 2' in app.text()
    app.click('.cont', 400); assert 'Modulo 2 · lezione 1/8'.lower() in app.text().lower()
    btn = '[data-g=scplay]'
    app.click(btn, 200); assert 'Stop' in app.text(btn)
    app.click(btn, 200); assert 'Ascolta' in app.text(btn)
    app.click('[data-g=lesclose]', 300)
    # le lezioni del modulo superato si rileggono; la sua verifica non apre quella del modulo in corso
    app.js("__t.S.les={k:'piano',id:'p3'};__t.draw()")
    assert 'modulo 1 · lezione 3/8' in app.text().lower()
    app.js("__t.S.les=null;__t.draw()")
    assert app.pg.locator('main [data-g=lesopen][data-v="piano|test"]').count() == 0


def test_ascolto_in_tre(app):
    """Minuetto in 3/4: conto di tre, note lunghe comprese, suonato a tempo da un finto microfono."""
    app.js(studio('piano', 1)); app.go('pianoforte')
    app.js("__t.S.les={k:'piano',id:'p13'};__t.draw()")
    key = app.js("""()=>{const key=document.querySelector('.lis[data-lk]').dataset.lk,b=__t.S.lisDef[key];b.bpm=240;let t0=performance.now(),iv;
      Object.defineProperty(Ear,'ctx',{get:()=>({get currentTime(){return performance.now()/1000}})});
      const dur=b.notes.map((n,i)=>i===9?3:1),on=[];let s=3;dur.forEach(d=>{on.push(s);s+=d});
      const midi=n=>12*(Number(n[1])+1)+[0,2,4,5,7,9,11]['CDEFGAB'.indexOf(n[0])];
      Ear.start=async f=>{t0=performance.now();iv=setInterval(()=>{const q=(performance.now()-t0-30)/250;let i=on.length-1;while(i>=0&&on[i]>q)i--;
        f({t:performance.now()/1000,rms:i<0?0:.1,midi:i<0?null:midi(b.notes[i]),onset:false,chroma:new Float32Array(12)})},16)};
      Ear.stop=()=>clearInterval(iv);return key}""")
    app.click('.lis .lgo', 100)
    app.pg.wait_for_function("k=>((__t.eduRec('piano').lis||{})[k]||[]).length>0", arg=key, timeout=15000)
    r = app.js("k=>__t.eduRec('piano').lis[k][0]", key)
    assert r['score'] >= 85, r


@pytest.mark.parametrize('width', [320, 390])
@pytest.mark.parametrize('k,view', [('piano', 'pianoforte'), ('chitarra', 'chitarra')])
def test_impaginazione_lezioni(browser, width, k, view):
    """Ogni lezione e ogni verifica, per intero: lo schermo finto è alto quanto la pagina."""
    app = open_app(browser, width=width, height=9000); bad = {}
    for m in range(app.js(ULTIMO + f"('{k}')") + 1):
        app.js(studio(k, m)); app.go(view, 300)
        for lid in app.js(f"COURSES.{k}.modules[{m}].lessons.map(l=>l.id)") + ['test']:
            app.js(f"__t.S.les={{k:'{k}',id:'{lid}'}};__t.draw()"); app.pg.wait_for_timeout(120)
            o = app.overflow() + app.overlap()
            if o: bad[f'{m + 1} {lid}'] = o
        app.js("__t.S.les=null;__t.draw()")
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()


FINTO = """()=>{window.__f=null;window.__n=0;const now=()=>performance.now()/1000;
  Object.defineProperty(Ear,'ctx',{configurable:true,get:()=>({get currentTime(){return now()}})});
  Ear.start=async f=>{window.__n++;window.__f=f};Ear.stop=()=>{window.__f=null};
  window.suona=(note,passo,dur)=>{const midi=n=>12*(Number(n[1])+1)+[0,2,4,5,7,9,11]['CDEFGAB'.indexOf(n[0])],t0=performance.now();clearInterval(window.__iv);
    window.__iv=setInterval(()=>{const e=performance.now()-t0,i=Math.floor(e/passo),q=e%passo;if(!window.__f)return;const on=i<note.length&&note[i]!=='-';
      window.__f({t:now(),rms:on?.12*Math.exp(-q/(dur||400)):0,midi:on?midi(note[i]):null,onset:false,chroma:new Float32Array(12)})},16)}}"""


def ascolto(app):
    """Prima frase dell'Inno alla gioia (note ribattute comprese), ascoltata da un finto microfono e senza metronomo."""
    app.go('pianoforte'); app.js("__t.S.les={k:'piano',id:'p5'};__t.draw()"); app.js(FINTO)
    return app.js("""()=>{const key=document.querySelector('.lis[data-lk]').dataset.lk;__t.S.lisDef[key].bpm=0;return key}""")


def esiti(app, key):
    return app.js("k=>(__t.eduRec('piano').lis||{})[k]||[]", key)


def test_ascolto_due_volte_e_silenzio(app):
    """Due ascolti di fila danno due giudizi; chi smette a metà lo riceve comunque; nel silenzio l'ascolto si chiude e lo dice."""
    key = ascolto(app); note = app.js("k=>__t.S.lisDef[k].notes", key)
    for n in (1, 2):
        app.js("k=>{__t.S.lisDef[k].bpm=0}", key)
        app.click('.lis .lgo', 50); app.js("n=>suona(n,320)", note)
        app.pg.wait_for_function("([k,n])=>((__t.eduRec('piano').lis||{})[k]||[]).length===n", arg=[key, n], timeout=12000)
        r = esiti(app, key)[-1]; assert r['score'] >= 95, r
        assert app.text('.lis .lgo').strip() == 'Ascoltami'
    # si ferma a metà e tace: il giudizio arriva da solo
    app.js("k=>{__t.S.lisDef[k].bpm=0}", key); app.click('.lis .lgo', 50); app.js("n=>suona(n.slice(0,5),320)", note)
    app.pg.wait_for_function("k=>__t.eduRec('piano').lis[k].length===3", arg=key, timeout=12000)
    assert 'fino alla nota 5' in esiti(app, key)[-1]['judge']
    # una nota saltata non rende sbagliate tutte le altre
    app.js("k=>{__t.S.lisDef[k].bpm=0}", key); app.click('.lis .lgo', 50); app.js("n=>suona(n.filter((x,i)=>i!==2),320)", note)
    app.pg.wait_for_function("k=>__t.eduRec('piano').lis[k].length===4", arg=key, timeout=12000)
    r = esiti(app, key)[-1]; assert 'Non ho sentito la nota 3 (Fa)' in r['judge'] and r['score'] >= 85, r
    # il tocco su Stop dopo aver suonato dà il giudizio
    app.js("k=>{__t.S.lisDef[k].bpm=0}", key); app.click('.lis .lgo', 50); app.js("n=>suona(n.slice(0,3),320)", note); app.pg.wait_for_timeout(1200)
    app.click('.lis .lgo', 300); assert len(esiti(app, key)) == 5


def test_microfono_che_tace(app):
    """Nessun fotogramma dal microfono (audio di iOS bloccato): l'ascolto si chiude da solo e non salva uno zero."""
    key = ascolto(app)
    app.click('.lis .lgo', 50)
    app.pg.wait_for_function("()=>/non ha risposto/.test(document.querySelector('.lis [data-lm]').textContent)", timeout=16000)
    assert esiti(app, key) == [] and app.text('.lis .lgo').strip() == 'Ascoltami'


def test_metronomo_dopo_il_microfono(app):
    """Ogni avvio apre un contesto audio nuovo e chiude il vecchio; il pulsante resta giusto anche se la lezione viene ridisegnata."""
    app.js("""()=>{window.__ac=[];const A=window.AudioContext;window.AudioContext=class extends A{constructor(){super();window.__ac.push(this)}}}""")
    app.go('pianoforte'); app.js("__t.S.les={k:'piano',id:'p2'};__t.draw()")
    b = '[data-g=met] >> nth=0'
    for n in (1, 2, 3):
        app.click(b, 200); assert 'Stop' in app.text(b)
        assert app.js("__ac.length") == n and app.js("__ac.filter(c=>c.state!=='closed').length") == 1
        app.click(b, 100); assert 'Metronomo' in app.text(b)
    app.click(b, 100); app.click('[data-g=exdone] >> nth=0', 1300)
    assert 'Stop' in app.text(b)
    app.click(b, 100); assert 'Metronomo' in app.text(b)


def test_vero_ascolto_ripetuto(browser):
    """Ear con il microfono finto di Chromium: tre avvii di fila, ogni volta arrivano fotogrammi e il contesto precedente è chiuso."""
    from conftest import ROOT
    b = browser.browser_type.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    pg = b.new_page(); pg.route('https://app.test/**', lambda r: r.fulfill(body='<html></html>', content_type='text/html')); pg.goto('https://app.test/')
    pg.add_script_tag(path=ROOT + '/listen.js')
    r = pg.evaluate("""async()=>{const out=[],ctx=[];for(let i=0;i<3;i++){let n=0,t=0;await Ear.start(f=>{n++;t=f.t});ctx.push(Ear.ctx);await new Promise(r=>setTimeout(r,400));Ear.stop();await new Promise(r=>setTimeout(r,60));out.push([n>3,t>0,ctx[i].state])}
      const p=Ear.start(()=>{});Ear.stop();return {out,fermato:await p}}""")
    assert r == {'out': [[True, True, 'closed']] * 3, 'fermato': None}
    b.close()


@pytest.mark.parametrize('width', [320, 390])
def test_segnare_fatto_non_risale(browser, width):
    """Una spunta non sposta la pagina. Safari non corregge da solo lo scorrimento come Chromium: qui la correzione è spenta."""
    app = open_app(browser, width=width, height=700); app.pg.add_style_tag(content='*{overflow-anchor:none!important}')
    app.go('pianoforte'); app.js("__t.S.les={k:'piano',id:'p2'};__t.draw()")
    for i in range(app.pg.locator('[data-g=exdone]').count()):
        r = app.js("""async i=>{const q=()=>document.querySelectorAll('[data-g=exdone]')[i],w=ms=>new Promise(r=>setTimeout(r,ms));q().scrollIntoView({block:'center'});await w(250);
          const t=q().getBoundingClientRect().top;q().click();const a=q().getBoundingClientRect().top-t;await w(700);return [a,q().getBoundingClientRect().top-t]}""", i)
        assert all(abs(x) <= 2 for x in r), (i, r)
    app.click('[data-g=lesclose]', 300); assert app.js('scrollY') == 0
    app.ctx.close()
