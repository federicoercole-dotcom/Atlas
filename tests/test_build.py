"""app.js è generato da src/: se qualcuno lo modifica a mano, o dimentica di rigenerarlo, il test fallisce."""
import os, subprocess, sys
from conftest import ROOT


def test_app_js_allineato_ai_moduli():
    r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'build.py'), '--check'], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
