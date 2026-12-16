"""Barra domande e cervello a regole: ogni domanda ha una risposta, le proposte hanno azioni valide."""
from conftest import iso

QUESTIONS = ['quanto ho speso oggi?', 'quanto posso spendere?', 'cosa ho domani?', 'come va la casa?', 'quali bollette devo pagare?',
             'come va l allenamento?', 'quante calorie devo mangiare?', 'come sta il mio recupero?', 'come va la crescita?', 'a che punto è il piano?']


def test_ogni_domanda_ha_una_risposta(app):
    for q in QUESTIONS:
        r = app.js("q=>__t.answer(q)", q)
        assert r and len(r['text']) > 10, q


def test_cervello_proposte_coerenti(app):
    app.seed([{'_k': 'task', 'id': 't1', 'title': 'Pagare la rata', 'due': iso(-3)},
              {'_k': 'ev', 'id': 'e1', 'title': 'Riunione', 'date': iso(1), 'time': '10:00', 'end': '11:00'},
              {'_k': 'ev', 'id': 'e2', 'title': 'Call', 'date': iso(1), 'time': '10:30', 'end': '11:30'}])
    props = app.js("__t.brainRules()")
    assert props, 'nessuna proposta'
    for p in props:
        assert p['t'] and p['acts'], p
    titles = [p['t'] for p in props]
    assert len(titles) == len(set(titles)), titles  # niente proposte con lo stesso titolo
