"""Avvisi ad app chiusa: cifratura, firma, ciò che arriva al server, messaggi d'errore, service worker."""
import json
import os
import pytest
from conftest import open_app, ROOT

# esempio ufficiale: RFC 8291, sezione 5 e appendice A
RFC = dict(
    testo='When I grow up, I want to be a watermelon', salt='DGv6ra1nlYgDCS1FRnbzlw', auth='BTBZMqHH6r4Tts7J_aSIgg',
    ua='BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    as_pub='BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
    as_priv='yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
    corpo='DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_'
          'yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN')

# finto iPhone: permesso, iscrizione vera (chiavi generate qui) e indirizzo di Apple inventato
FINTO = """async()=>{const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),pub=await crypto.subtle.exportKey('raw',kp.publicKey);
 const st=window.__p={perm:'default',sub:null};
 const mk=k=>({endpoint:'https://web.push.apple.com/finto',options:{applicationServerKey:k.buffer||k},toJSON:()=>({keys:{p256dh:__t.b64u(pub),auth:__t.b64u(new Uint8Array(16))}}),unsubscribe:async()=>{st.sub=null;return true}});
 const reg={pushManager:{getSubscription:async()=>st.sub,subscribe:async o=>st.sub=mk(o.applicationServerKey)}};
 Object.defineProperty(navigator.serviceWorker,'ready',{value:Promise.resolve(reg),configurable:true});navigator.serviceWorker.getRegistration=async()=>reg;
 window.PushManager=window.PushManager||function(){};
 window.Notification={get permission(){return st.perm},requestPermission:async()=>st.perm=st.esito||'granted'}}"""
URL = 'https://pbzjbelodocnmvsdokyr.supabase.co/functions/v1/avvisi'
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}


def pronta(app, stato=200, corpo=None):
    app.js(FINTO); inviati = []

    def rispondi(route):
        if route.request.method == 'POST':
            inviati.append(route.request.post_data)
        route.fulfill(status=stato, headers=CORS, content_type='application/json', body=json.dumps(corpo or {'stato': 201, 'motivo': ''}))
    app.pg.route(URL, rispondi)
    app.go('xprom')
    return inviati


def test_cifratura_come_nello_standard(app):
    esito = app.js("""async r=>{const u=__t.unb64u,p=u(r.as_pub),jwk={kty:'EC',crv:'P-256',x:__t.b64u(p.slice(1,33)),y:__t.b64u(p.slice(33)),d:r.as_priv},EC={name:'ECDH',namedCurve:'P-256'};
      const {d,...pub}=jwk,kp={privateKey:await crypto.subtle.importKey('jwk',jwk,EC,true,['deriveBits']),publicKey:await crypto.subtle.importKey('jwk',pub,EC,true,[])};
      return __t.b64u(await __t.pushSeal(r.testo,u(r.ua),u(r.auth),0,{kp,salt:u(r.salt)}))}""", RFC)
    assert esito == RFC['corpo']


def test_firma_valida_e_pronta_in_anticipo(app):
    r = app.js("""async()=>{const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),k={priv:await crypto.subtle.exportKey('jwk',kp.privateKey),pub:__t.b64u(await crypto.subtle.exportKey('raw',kp.publicKey))};
      const at=Date.now()+5*864e5,h=await __t.pushAuth('https://web.push.apple.com/abc',at,k),[,t,pub]=h.match(/^vapid t=(.+), k=(.+)$/),[a,b,c]=t.split('.');
      return {ok:await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},kp.publicKey,__t.unb64u(c),new TextEncoder().encode(a+'.'+b)),stessa:pub===k.pub,claims:JSON.parse(new TextDecoder().decode(__t.unb64u(b))),at:Math.floor(at/1000)}}""")
    assert r['ok'] and r['stessa'] and r['claims']['aud'] == 'https://web.push.apple.com'
    assert 0 < r['claims']['exp'] - r['at'] <= 86400            # al momento della spedizione scade entro un giorno
    assert r['claims']['sub'].startswith('https://')            # nessuna email


def test_attiva_e_manda_la_prova(app):
    inviati = pronta(app)
    app.click('[data-act=pushon]', 700)
    assert app.pg.locator('[data-act=pushtest]').count() == 1
    app.click('[data-act=pushtest]', 700)
    assert 'Chiudi Atlas adesso' in app.text('.pmsg')
    d = json.loads(inviati[0])
    assert sorted(d) == ['endpoint', 'items'] and [x['after'] for x in d['items']] == [0, 30]
    assert len({len(x['body']) for x in d['items']}) == 1       # la lunghezza non rivela il testo
    assert 'avviso' not in inviati[0].lower() and '"priv"' not in inviati[0]
    # la chiave della firma è salvata solo cifrata
    assert app.js("JSON.stringify(window.__db.vault).includes('pushkeys')") is False
    app.click('[data-act=pushoff]', 500)
    assert app.pg.locator('[data-act=pushon]').count() == 1


@pytest.mark.parametrize('stato,corpo,atteso', [
    (404, {}, 'manca ancora la funzione'),
    (401, {'errore': 'accesso non valido'}, '401: accesso non valido'),
    (200, {'stato': 403, 'motivo': 'BadJwtToken'}, '403 BadJwtToken')])
def test_errori_spiegati(app, stato, corpo, atteso):
    pronta(app, stato, corpo)
    app.click('[data-act=pushon]', 700); app.click('[data-act=pushtest]', 700)
    assert atteso in app.text('.pmsg.bad')


@pytest.mark.parametrize('width,height', [(390, 844), (320, 693)])
def test_impaginazione_e_permesso_negato(browser, width, height):
    app = open_app(browser, width=width, height=height); pronta(app, 200, {'stato': 403, 'motivo': 'VapidPkHashMismatch'})
    assert not app.overflow() + app.overlap()
    app.click('[data-act=pushon]', 700); app.click('[data-act=pushtest]', 700)
    assert not app.overflow() + app.overlap()
    app.js("__p.perm='denied';__t.draw()")
    assert 'Impostazioni, Notifiche, Atlas' in app.text() and not app.overflow() + app.overlap()
    assert not app.errors, app.errors
    app.ctx.close()


def test_service_worker_mostra_sempre_qualcosa(browser):
    pg = browser.new_page()
    r = pg.evaluate("""async src=>{const h={},visti=[],self={addEventListener:(k,f)=>h[k]=f,registration:{scope:'https://app.test/',showNotification:async(t,o)=>visti.push([t,o.body])},
        clients:{matchAll:async()=>[],openWindow:async u=>visti.push(u)}};new Function('self','caches','location','fetch',src)(self,{}, {origin:'https://app.test'},()=>{});
      const go=async(k,e)=>{let p;h[k]({...e,waitUntil:x=>p=x});await p};
      await go('push',{data:{json:()=>({notification:{title:'Prova',body:'Testo'}})}});await go('push',{data:null});await go('push',{data:null,notification:{title:'Già letto',body:'ok'}});await go('notificationclick',{notification:{close(){}}});return visti}""",
                    open(os.path.join(ROOT, 'sw.js')).read())
    assert r[0] == ['Prova', 'Testo'] and r[1][0] == 'Atlas' and r[2] == ['Già letto', 'ok'] and r[3] == 'https://app.test/#home'
    pg.close()
