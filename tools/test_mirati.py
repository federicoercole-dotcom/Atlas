#!/usr/bin/env python3
"""Lancia solo i test delle parti toccate rispetto a origin/main (commit del ramo, modifiche non salvate, file nuovi).

  python3 tools/test_mirati.py            sceglie i test e li lancia
  python3 tools/test_mirati.py --elenco   dice solo quali lancerebbe e perché

Serve mentre si lavora: non sostituisce la suite completa, che GitHub rifà su ogni PR.
Nel dubbio lancia tutto: un file che non è nelle regole qui sotto (fondamenta, dati, cifratura, eventi,
banco di prova, moduli nuovi) può rompere qualsiasi schermata.
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# sempre: app.js allineato a src/, accesso e cifratura, ogni schermata si apre
SEMPRE = {'build', 'core', 'avvio', 'aggiornamento'}
# solo i moduli "foglia", usati da poche altre parti (controllato con `npm run deps`). Tutto il resto → suite completa
REGOLE = {
    r'src/(170|180)-.*': 'agenda casa home panoramiche layout',
    r'src/(212|215|240)-.*': 'movimenti conti panoramiche layout intents',
    r'src/(310|320|330)-.*|growth\.js': 'crescita intents panoramiche layout',
    r'src/(350|365)-.*|courses\.js': 'corsi inglese teoria crescita intents layout',
    r'listen\.js': 'listen crescita',
    r'style\.css|fonts/.*': 'layout',
}
# non cambiano il comportamento dell'app: bastano i test di SEMPRE
NEUTRI = r'.*\.md|app\.js|version\.json|sw\.js|tools/(lint\.mjs|test_mirati\.py)|supabase/.*'


def git(*a):
    r = subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def senza_versione(t):
    """Un rilascio cambia versione e impronte in index.html e nel modulo 290: da sole non contano."""
    t = re.sub(r"const APP_V='[^']*'", '', t)
    return re.sub(r'\?v=[^"]*| integrity="[^"]*"', '', t)


def solo_versione(base, f):
    prima, fp = git('show', f'{base}:{f}'), os.path.join(ROOT, f)
    return prima is not None and os.path.isfile(fp) and senza_versione(prima) == senza_versione(open(fp, encoding='utf-8').read())


def scegli(base, files):
    """→ (nomi dei test, motivi); None al posto dei nomi = suite completa."""
    nomi, motivi, tutto = set(SEMPRE), [], False
    for f in files:
        test = re.fullmatch(r'tests/test_(\w+)\.py', f)
        regola = next((v for k, v in REGOLE.items() if re.fullmatch(k, f)), None)
        if re.fullmatch(NEUTRI, f) or solo_versione(base, f):
            continue
        if test:
            # test_layout usa i dati di test_movimenti; un test cancellato non si può lanciare
            agg = {test[1]} | ({'layout'} if test[1] == 'movimenti' else set())
            nomi |= {n for n in agg if os.path.isfile(os.path.join(ROOT, 'tests', f'test_{n}.py'))}
        elif regola:
            agg = set(regola.split()); nomi |= agg
        else:
            tutto = True; motivi.append(f'{f} → tutto'); continue
        motivi.append(f'{f} → {" ".join(sorted(agg))}')
    return (None if tutto else sorted(nomi)), motivi


def main():
    base = (git('merge-base', 'origin/main', 'HEAD') or '').strip()
    if base:
        # --no-renames: di un file rinominato contano sia il nome vecchio sia il nuovo
        files = sorted(set((git('diff', '--name-only', '--no-renames', base) or '').split('\n')
                           + (git('ls-files', '--others', '--exclude-standard') or '').split('\n')) - {''})
        nomi, motivi = scegli(base, files)
    else:
        nomi, motivi = None, ['origin/main non trovato → tutto']
    print('\n'.join(motivi) or 'nessuna modifica che cambi l\'app')
    print('Test:', 'suite completa' if nomi is None else ' '.join(nomi), flush=True)
    if '--elenco' in sys.argv:
        return 0
    return subprocess.run([sys.executable, '-m', 'pytest', *(f'test_{n}.py' for n in nomi or [])], cwd=os.path.join(ROOT, 'tests')).returncode


if __name__ == '__main__':
    sys.exit(main())
