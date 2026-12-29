"""Avvisi ad app chiusa: cifratura, firma, ciò che arriva al server, messaggi d'errore, service worker."""
import datetime
import json
import os
from zoneinfo import ZoneInfo
import pytest
from conftest import open_app, today, iso, ROOT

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
    assert app.pg.locator('[data-act=pushtest]').count() == 1 and 'attivi' in app.text('.panel h2')
    app.click('[data-act=pushtest]', 700)
    assert 'Chiudi Atlas adesso' in app.text('.pout')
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
    assert atteso in app.text('.pout.bad')


@pytest.mark.parametrize('width,height', [(390, 844), (320, 693)])
def test_impaginazione_e_permesso_negato(browser, width, height):
    app = open_app(browser, width=width, height=height); pronta(app, 200, {'stato': 403, 'motivo': 'VapidPkHashMismatch'})
    assert not app.overflow() + app.overlap()
    app.click('[data-act=pushon]', 1500); app.click('[data-act=pushtest]', 700)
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


# ---------- avvisi veri: quali, quando, e come arrivano sul server ----------
def quando(giorni, ora):
    d = today() + datetime.timedelta(days=giorni)
    return int(datetime.datetime.combine(d, datetime.time.fromisoformat(ora), ZoneInfo('Europe/Rome')).timestamp() * 1000)


def ev(i, giorni, ora='', **k):
    return {'_k': 'ev', 'id': i, 'title': 'Visita inventata', 'date': iso(giorni), 'time': ora, 'rep': 'none', 'alert': '', 'cat': 'personale', **k}


def lista(app, pref=None):
    if pref is not None:
        app.js("p=>{__t.S.items.set('pushkeys',{_k:'pushkeys',id:'pushkeys',pref:p})}", pref)
    return [x for x in app.js('__t.pushList()') if not x.get('end')]


def test_avvisi_prima_degli_impegni(app):
    app.seed([ev('a', 2, '15:00'), ev('b', 3, '10:00', alert='60'), ev('c', 4, '09:00', alert='no'), ev('d', 5, '18:00', alert='1440'), ev('e', 6)])
    vista = lista(app, {'am': '', 'pm': ''})
    assert [(x['at'], x['t']) for x in vista] == [(quando(2, '14:30'), 'Tra 30 minuti hai un impegno'), (quando(3, '09:00'), "Tra un'ora hai un impegno"),
                                                  (quando(4, '18:00'), 'Domani hai un impegno')]
    assert 'inventata' not in json.dumps(vista)                  # di serie nessun nome sullo schermo bloccato
    assert lista(app, {'am': '', 'pm': '', 'names': True})[0]['t'] == 'Visita inventata'
    # già nel calendario dell'iPhone: suona da lì, a meno che poi sia cambiato
    app.js("()=>{const e=__t.calEntries().find(x=>x.uid==='ev-a');__t.S.items.set('calsync',{_k:'calsync',id:'calsync',m:{'ev-a':e.sig}})}")
    assert len(lista(app)) == 2
    app.js("()=>{__t.S.items.get('a').time='16:00'}")
    assert lista(app)[0]['at'] == quando(2, '15:30')


def test_mattina_e_sera_solo_se_serve(app):
    app.seed([ev('a', 2, '15:00'), ev('b', 2, '09:30'), {'_k': 'task', 'id': 't', 'title': 'Pacco inventato', 'due': iso(2), 'done': False, 'created': 1},
              {'_k': 'bill', 'id': 'bl', 'name': 'Bolletta inventata', 'amount': 987654, 'due': iso(5), 'paid': ''}])
    nomi = ' '.join(x['t'] + ' ' + x['b'] for x in lista(app, {'ev': False, 'names': True}))
    assert 'Bolletta inventata' in nomi and '987' not in nomi and '€' not in nomi   # mai importi, nemmeno con i nomi
    assert {(x['at'], x['t']): x['b'] for x in lista(app, {'ev': False})} == {
        (quando(1, '20:30'), 'Prepara domani'): 'Domani 2 impegni, il primo alle 09:30.',
        (quando(2, '08:00'), 'La tua giornata'): '2 impegni, 1 attività, 1 scadenza tra 3 giorni.',
        (quando(2, '20:30'), 'Prepara domani'): '1 attività di oggi è ancora aperta.',
        (quando(3, '08:00'), 'La tua giornata'): '1 attività in ritardo.',
        (quando(4, '20:30'), 'Prepara domani'): '1 scadenza domani.',
        (quando(5, '08:00'), 'La tua giornata'): '1 scadenza oggi, 1 attività in ritardo.'}


def test_tanti_impegni_restano_nel_limite(app):
    app.seed([ev(f'x{i}', 1, f'{8 + i // 6:02d}:{i % 6}0', rep='daily') for i in range(12)])
    vista = app.js('__t.pushList()')
    assert len(vista) == 61 and vista[-1]['end'] and vista == sorted(vista, key=lambda x: x['at'])


def test_programma_cifrato_e_rifatto_a_ogni_modifica(app):
    pronta(app)
    app.seed([ev('a', 2, '15:00')])
    app.click('[data-act=pushon]', 1500)
    q = app.js('window.__db.avvisi_coda')
    assert len(q) == len(app.js('__t.pushList()')) and 'Prossimo:' in app.text('.pnext')
    assert len({len(x['body']) for x in q}) == 1 and len(q[0]['body']) < 5500
    assert 'impegno' not in json.dumps(q) and 'inventata' not in json.dumps(q)
    n = app.js('window.__piani')
    app.js('__t.reindex()'); app.pg.wait_for_timeout(1900)
    assert app.js('window.__piani') == n                         # niente di nuovo, nessun invio
    app.pg.uncheck('input[data-push=am]'); app.pg.wait_for_timeout(2300)
    assert app.js('window.__piani') == n + 1 and app.pg.locator('.ptime').count() == 1
    app.pg.fill('.ptime', '21:15'); app.js('document.activeElement.blur()'); app.pg.wait_for_timeout(2300)
    assert app.js('__t.pushKeys().pref.pm') == '21:15' and app.js('window.__piani') == n + 2
    app.js('__t.lockNow()')                                      # blocco: nessun nome resta in memoria
    assert app.js("__t.S.push.list===undefined&&__t.S.pushSig===''")


def test_disattiva_svuota_la_coda(app):
    pronta(app); app.seed([ev('a', 2, '15:00')])
    app.click('[data-act=pushon]', 1500)
    assert app.js('window.__db.avvisi_coda.length') > 0
    app.click('[data-act=pushoff]', 700)
    assert app.js('window.__db.avvisi_coda.length') == 0 and app.js('__t.pushKeys().sub') is None
    app.js('__t.reindex()'); app.pg.wait_for_timeout(1900)
    assert app.js('window.__db.avvisi_coda.length') == 0


def test_altro_dispositivo_prepara_per_il_telefono(app):
    pronta(app); app.click('[data-act=pushon]', 1500)
    # stesso archivio visto da un computer: nessuna iscrizione sua, altra sigla
    app.js("()=>{localStorage.setItem('pushdev','altro');__p.sub=null;__t.S.push=undefined;__t.draw()}"); app.pg.wait_for_timeout(500)
    assert 'attivi su' in app.text('.panel h2')
    n = app.js('window.__piani'); app.seed([ev('z', 3, '11:00')]); app.js('__t.pushPlan()'); app.pg.wait_for_timeout(700)
    assert app.js('window.__piani') == n + 1


def test_iscrizione_della_prova_adottata_allo_sblocco(app):
    # chi aveva attivato la prova (nessun `sub` salvato) riceve gli avvisi veri senza toccare nulla
    pronta(app); app.click('[data-act=pushon]', 1500)
    app.js("()=>{const k=__t.pushKeys();delete k.sub;__t.S.pushSig='';window.__db.avvisi_coda=[];__t.S.push=undefined;__t.draw()}"); app.pg.wait_for_timeout(2500)
    assert app.js('!!__t.pushKeys().sub') and app.js('window.__db.avvisi_coda.length') > 0


def test_script_mancante_e_avviso_non_partito(app):
    pronta(app); app.js('()=>{window.__noAvvisi=1}'); app.click('[data-act=pushon]', 1500)
    assert '04-avvisi.sql' in app.text('.pnext.bad')
    app.js("()=>{window.__noAvvisi=0;window.__db.avvisi_coda=[{at:new Date(Date.now()-36e5).toISOString(),stato:null}];__t.S.push={on:true};__t.draw()}"); app.pg.wait_for_timeout(500)
    assert 'non è partito' in app.text('.pnext.bad')


def test_impegno_scritto_a_ridosso_non_resta_muto(app):
    # alle 13:06 per le 13:26 (avviso 30 min), per le 13:12 (10 min) e per le 13:21 (10 min, ancora in tempo)
    r = app.js("""()=>{const t=__t.todayStr(),h=x=>new Date(t+'T'+x+':00').getTime(),born=h('13:06'),S=__t.S;S.items.set('pushkeys',{_k:'pushkeys',id:'pushkeys',pref:{am:'',pm:''}});
      const mk=(id,time,alert)=>S.items.set(id,{_k:'ev',id,title:'Prova',date:t,time,alert,rep:'none',upd:born});mk('a','13:26','');mk('b','13:12','10');mk('c','13:21','10');mk('d','13:40','');
      const l=n=>__t.pushList(h(n)).filter(x=>!x.end).map(x=>[new Date(x.at).toTimeString().slice(0,5),x.t]);return [l('13:06'),l('13:18')]}""")
    assert r[0] == [['13:10', 'Tra 30 minuti hai un impegno'], ['13:11', 'Tra 10 minuti hai un impegno'], ['13:12', 'Adesso hai un impegno'], ['13:16', 'Tra 10 minuti hai un impegno']]
    assert r[1] == []                                            # già avvisati: rifare la coda non li ripete


def test_avviso_imminente_non_si_perde_rifacendo_la_coda(app):
    r = app.js("""()=>{const t=__t.todayStr(),h=new Date(t+'T13:10:00').getTime(),S=__t.S;S.items.set('pushkeys',{_k:'pushkeys',id:'pushkeys',pref:{am:'',pm:''}});
      S.items.set('a',{_k:'ev',id:'a',title:'Prova',date:t,time:'13:40',alert:'',rep:'none',upd:1});return __t.pushList(h-1e4).filter(x=>!x.end).length}""")
    assert r == 1
