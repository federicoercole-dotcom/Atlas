"""Panoramiche stile Atlas di Finanze, Agenda e Casa: nucleo, nodi che portano alle schede, brief dentro la panoramica."""
from conftest import iso


def test_ogni_area_ha_la_panoramica(app):
    app.seed([{'_k': 'ev', 'id': 'e1', 'title': 'Riunione', 'date': iso(0), 'time': '23:58'},
              {'_k': 'maint', 'id': 'm1', 'name': 'Caldaia', 'every': 12, 'last': iso(-400)}])
    app.js("__t.S.settings.home={setup:true}")
    for view, area, dest in [('oggi', 'fin', 'piano'), ('agenda', 'ag', 'agtodo'), ('casa', 'casa', 'cman')]:
        app.go(view, 500)
        assert app.pg.locator(f'[data-hub={area}] .crecore').count() == 1, view
        assert app.pg.locator(f'[data-hub={area}] .cnode').count() >= 3, view
        assert app.pg.locator('#asay').count() == 0, view          # il brief non è ripetuto sotto l'intestazione
        if area in ('fin', 'ag'):                                  # Finanze e Agenda: il brief si ascolta, non ripete i numeri a parole
            assert app.pg.locator('.cresay').count() == 0 and app.pg.locator('[data-act=hubspeak]').count() == 1
        else:
            assert len(app.text(f'[data-hub={area}] .cresay')) > 10, view
        app.click(f'[data-hub={area}] .cnode[data-go={dest}]', 400)
        assert app.js('__t.S.view') == dest, view


def test_agenda_di_altri_giorni_senza_panoramica(app):
    app.go('agenda', 300); app.click('[data-act=agday]:last-of-type', 400)
    assert app.pg.locator('[data-hub]').count() == 0


def test_casa_manutenzione_in_ritardo_nel_nucleo(app):
    app.seed([{'_k': 'maint', 'id': 'm1', 'name': 'Caldaia', 'every': 12, 'last': iso(-400)}])
    app.js("__t.S.settings.home={setup:true}"); app.go('casa', 500)
    assert '0/1' in app.text('[data-hub=casa] .cnode[data-go=cman]')
