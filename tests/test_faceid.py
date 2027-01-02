"""Sblocco con Face ID (WebAuthn con estensione PRF) e appunti di Apple Pay / Siri."""
from conftest import open_app


def test_faceid_e_appunti(browser):
    app = open_app(browser); pg, ctx = app.pg, app.ctx
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='https://app.test')
    cdp = ctx.new_cdp_session(pg); cdp.send('WebAuthn.enable')
    cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True,
              'hasUserVerification': True, 'isUserVerified': True, 'hasPrf': True, 'automaticPresenceSimulation': True}})
    pg.evaluate("navigator.clipboard.writeText('ATLAS|€12,50|BAR CENTRALE|Carta')")
    app.click('[data-act=scrivi]'); app.click('[data-act=clip]', 500)
    assert '12,50' in pg.inner_text('#amt')
    app.click('[data-e=close]', 200)
    app.go('xsic'); app.click('[data-act=form][data-k=bio]', 300)
    pg.fill('#f1', 'gatto lampada ottobre fiume'); app.click('[data-e=fsave]', 3000)
    assert pg.evaluate("!!localStorage.getItem('atlas.bio.v1')")
    pg.evaluate("__t.lockNow()"); pg.wait_for_timeout(300)
    pg.click('#bioBtn')
    for _ in range(100):
        if pg.evaluate('__t.S.phase') == 'app':
            break
        pg.wait_for_timeout(100)
    assert pg.evaluate('__t.S.phase') == 'app'
    assert not app.errors, app.errors
    ctx.close()
