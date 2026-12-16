"""Impaginazione: a 320 e 390 px nessun elemento esce dallo schermo e nessun testo viene tagliato."""
import pytest
from conftest import open_app, ana, iso

VIEWS = ['home', 'oggi', 'movimenti', 'piano', 'consulente', 'agenda', 'agtodo', 'casa', 'cman', 'cute', 'crescita', 'coach', 'salute',
         'pianoforte', 'chitarra', 'inglese', 'altro', 'xsic', 'xvoce']


@pytest.mark.parametrize('width', [320, 390])
def test_niente_fuori_schermo(browser, width):
    app = open_app(browser, width=width, height=760)
    app.seed([ana(), {'_k': 'util', 'id': 'u1', 'kind': 'luce', 'name': 'Luce', 'provider': 'Fornitore Energia Elettrica SpA', 'unit': 'kWh', 'cat': 'casa'},
              {'_k': 'task', 'id': 't1', 'title': "Chiamare l'idraulico per la perdita sotto il lavello della cucina", 'due': iso(-2), 'area': 'casa'}])
    bad = {}
    for v in VIEWS:
        app.go(v, 350)
        o = app.overflow()
        if o:
            bad[v] = o
    assert not bad, bad
    assert not app.errors, app.errors
    app.ctx.close()
