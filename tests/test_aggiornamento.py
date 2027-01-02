"""Aggiornamento vero: server, service worker e impronte dei file come in produzione, con la memoria di 10 minuti di GitHub Pages.
Una versione guasta già installata deve sparire, al più tardi, alla seconda apertura."""
import http.server, os, shutil, subprocess, sys, threading
from conftest import ROOT


def prepara(dest, versione, guasta=False):
    os.makedirs(dest)
    for x in ['index.html', 'style.css', 'sw.js', 'vault.js', 'config.js', 'growth.js', 'courses.js', 'listen.js', 'app.js', 'version.json', 'manifest.webmanifest',
              'icon.svg', 'icon-192.png', 'apple-touch-icon.png']:
        shutil.copy(os.path.join(ROOT, x), dest)
    for x in ['src', 'fonts', 'scena', 'vendor', 'tools']: shutil.copytree(os.path.join(ROOT, x), os.path.join(dest, x))
    shutil.copy(os.path.join(ROOT, 'tests', 'mock-supabase.js'), os.path.join(dest, 'vendor', 'supabase.js'))
    for m in os.listdir(os.path.join(dest, 'src')):                  # in prova si sta su http://127.0.0.1
        p = os.path.join(dest, 'src', m); s = open(p).read()
        if "location.protocol==='https:'" in s: open(p, 'w').write(s.replace("location.protocol==='https:'", 'isSecureContext'))
    if guasta: open(os.path.join(dest, 'style.css'), 'w').write('')
    subprocess.run([sys.executable, 'tools/release.py', versione], cwd=dest, check=True, capture_output=True)
    if guasta:                                                       # pubblicata un'ora prima, altrimenti il server di prova risponde «non è cambiato»
        for c, _, f in os.walk(dest):
            for x in f: p = os.path.join(c, x); os.utime(p, (os.stat(p).st_mtime - 3600,) * 2)


def test_la_versione_corretta_sostituisce_quella_guasta(browser, tmp_path):
    prepara(tmp_path / 'a', '2000.01.01-1', guasta=True); prepara(tmp_path / 'b', '2000.01.01-2')
    dove = {'d': 'a'}

    class Sito(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, p): self.directory = str(tmp_path / dove['d']); return super().translate_path(p)
        def end_headers(self): self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Sito); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_port}/'; ctx = browser.new_context(viewport={'width': 390, 'height': 797})

    def apri():
        pg = ctx.new_page(); pg.goto(url); pg.wait_for_selector('#em', state='attached'); return pg
    vers = "()=>document.querySelector('link[rel=stylesheet]').href.split('=')[1]"
    installata = "async v=>{for(let i=0;i<60;i++){const r=await navigator.serviceWorker.getRegistration();if(r&&r.active&&!r.installing&&!r.waiting&&await caches.has('atlas-'+v))return true;await new Promise(k=>setTimeout(k,200))}return false}"
    pg = apri(); assert pg.evaluate(installata, '2000.01.01-1'); pg.close()
    dove['d'] = 'b'
    pg = apri(); assert pg.evaluate(installata, '2000.01.01-2'); pg.close()       # può ancora mostrare la vecchia: intanto si scarica la nuova
    pg = apri()
    assert pg.evaluate(vers) == '2000.01.01-2' and pg.evaluate("()=>getComputedStyle(document.getElementById('jscena')).position") == 'fixed'
    pg.close(); ctx.set_offline(True); pg = apri()
    assert pg.evaluate(vers) == '2000.01.01-2'                       # e anche senza rete
    ctx.close(); srv.shutdown()
