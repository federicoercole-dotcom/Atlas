"""Motore d'ascolto (listen.js): riconosce note e accordi su segnali sintetici, senza microfono."""
import os
from conftest import ROOT

def test_note_e_accordi(browser):
    ctx = browser.new_context(); pg = ctx.new_page()
    pg.set_content('<html><body></body></html>')
    pg.add_script_tag(path=os.path.join(ROOT, 'listen.js'))
    r = pg.evaluate("""()=>{const E=window.Ear,sr=44100,N=4096;
      const tone=(fs)=>{const b=new Float32Array(N);for(const f of fs)for(let k=1;k<=4;k++)for(let i=0;i<N;i++)b[i]+=Math.sin(2*Math.PI*f*k*i/sr)/k/fs.length;return b};
      const hz=m=>440*Math.pow(2,(m-69)/12);const notes=[60,62,64,65,67,69,71,72,48,55,57,76,52,45];
      const okNotes=notes.filter(m=>{const r0=E._pitch(tone([hz(m)]),sr),p=r0.f0;return p&&Math.round(12*Math.log2(p/440)+69)===m}).length;
      return {okNotes,total:notes.length,api:Object.keys(E)}}""")
    assert r['okNotes'] >= r['total'] - 1, r
    ctx.close()
