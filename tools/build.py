#!/usr/bin/env python3
"""Unisce i moduli di src/ in app.js, nell'ordine del numero iniziale del nome.

Il telefono scarica un solo file (un controllo d'integrità, nessuna versione mista dopo un aggiornamento);
chi scrive il codice lavora sui moduli. app.js non va mai modificato a mano.

  python3 tools/build.py          scrive app.js
  python3 tools/build.py --check  verifica che app.js corrisponda a src/ (usato dai test e da GitHub)
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'app.js')
# tutto il codice gira solo se Atlas non è dentro un riquadro di un altro sito (difesa dal clickjacking)
HEAD = "'use strict';\nif(window.top===window.self){\n"
FOOT = "}\n"


def modules():
    names = sorted(n for n in os.listdir(SRC) if re.fullmatch(r'\d{3}-[a-z0-9-]+\.js', n))
    nums = [n[:3] for n in names]
    if len(set(nums)) != len(nums):
        sys.exit('due moduli con lo stesso numero: ' + ', '.join(n for n in names if nums.count(n[:3]) > 1))
    return names


def build():
    parts = []
    for n in modules():
        t = open(os.path.join(SRC, n), encoding='utf-8').read()
        if not t.endswith('\n'):
            t += '\n'
        parts.append(t)
    return HEAD + ''.join(parts) + FOOT


if __name__ == '__main__':
    out = build()
    if '--check' in sys.argv:
        cur = open(OUT, encoding='utf-8').read()
        if cur != out:
            sys.exit('app.js non corrisponde a src/: lancia python3 tools/build.py (e non modificare app.js a mano)')
        print('app.js allineato a src/ (%d moduli)' % len(modules()))
    else:
        open(OUT, 'w', encoding='utf-8').write(out)
        print('app.js scritto da %d moduli' % len(modules()))
