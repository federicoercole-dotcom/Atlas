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
