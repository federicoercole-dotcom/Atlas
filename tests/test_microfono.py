"""Microfono della barra in Home: un riconoscimento vocale che non risponde non deve lasciare Atlas in ascolto per sempre."""
import pytest

# riconoscimento finto: non chiama mai nessuno da solo (come capita su iPhone); i test decidono quando «sente» qualcosa
FINTO = """()=>{window.__r=[];window.SpeechRecognition=window.webkitSpeechRecognition=function(){__r.push(this);this.start=()=>{this.on=true;window.__muto||this.onstart&&this.onstart()};this.stop=()=>{this.stopped=true};this.abort=()=>{this.on=false}};
  window.__di=(r,t,fin)=>{const x=[{transcript:t}];x.isFinal=fin;r.onresult&&r.onresult({results:[x]})}}"""
ASCOLTA = "document.body.classList.contains('listening')"
MIC = '[data-act=mic]'


@pytest.fixture
def casa(app):
    app.go('home')
    app.js(FINTO)
    app.pg.clock.install()  # da qui il tempo lo comanda il test: nessuna attesa vera
    return app


def tocca(a):
    a.pg.click(MIC)


def test_si_ferma_da_solo(casa):
    tocca(casa)
    assert casa.js(ASCOLTA) is True
    casa.pg.clock.run_for(7000)
    casa.js("__di(__r[0],'',false)")                      # un rumore: il tempo riparte
    casa.pg.clock.run_for(7000)
    assert casa.js(ASCOLTA) is True
    casa.pg.clock.run_for(1500)
    assert casa.js(ASCOLTA) is False and casa.js("__r[0].on") is False
    assert 'Non ti ho sentito' in casa.text('.jar') and not casa.js('__t.S.ans')
    tocca(casa)                                             # e si può riprovare
    assert casa.js(ASCOLTA) is True and casa.js("__r.length") == 2


def test_secondo_tocco_smette_di_ascoltare(casa):
    tocca(casa); tocca(casa)
    assert casa.js("__r[0].stopped") is True
    casa.pg.clock.run_for(1600)                             # l'iPhone non conferma: Atlas chiude lo stesso
    assert casa.js(ASCOLTA) is False and casa.js("__r[0].on") is False


@pytest.mark.parametrize('esce', ["location.hash='agenda'", '__t.lockNow()',
                                  "Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true}),document.dispatchEvent(new Event('visibilitychange'))"])
def test_si_spegne_uscendo_dalla_home(casa, esce):
    tocca(casa)
    casa.js(f"()=>{{{esce}}}")
    casa.pg.wait_for_function("()=>!document.body.classList.contains('listening')", timeout=5000)
    assert casa.js("__r[0].on") is False
    casa.js("__di(__r[0],'cosa ho domani?',true)")          # una risposta in ritardo non fa nulla
    assert not casa.js("__t.S.ans")


def test_domanda_a_voce_funziona_ancora(casa):
    tocca(casa)
    casa.js("__di(__r[0],'cosa ho domani?',true)")
    assert casa.js("__t.S.ans.text") and casa.js(ASCOLTA) is False


def test_app_sulla_home_iphone_ascolta_e_si_libera(casa):
    casa.js("()=>{Object.defineProperty(navigator,'standalone',{value:true,configurable:true})}")
    tocca(casa)
    casa.js("__di(__r[0],'cosa ho domani?',true)")          # nell'app installata il microfono resta
    assert casa.js("__t.S.ans.text")
    casa.js("()=>{window.__muto=true}")                     # l'iPhone non dà nemmeno l'avvio
    tocca(casa)
    casa.pg.clock.run_for(12000)                            # potrebbe esserci la richiesta di permesso: ancora in attesa
    assert casa.js(ASCOLTA) is True
    casa.pg.clock.run_for(3500)
    assert casa.js(ASCOLTA) is False and casa.js("__r[1].on") is False
    assert 'microfono della tastiera' in casa.toast()


def test_senza_riconoscimento_usa_la_tastiera(casa):
    casa.js("()=>{window.SpeechRecognition=window.webkitSpeechRecognition=undefined}")
    tocca(casa)
    assert casa.js(ASCOLTA) is False and casa.js("document.activeElement.id") == 'say2'


def test_seconda_domanda_dopo_la_risposta(casa):
    """Su iPhone la prima domanda andava, la seconda restava senza risposta."""
    casa.js("""()=>{let p=false;Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{get speaking(){return p},speak(){p=true},cancel(){p=false},getVoices:()=>[]}})}""")
    tocca(casa); casa.js("__di(__r[0],'cosa ho domani?',true)")
    assert casa.js("document.body.classList.contains('speaking')") and 'Tocca per fermarmi' in casa.text('.jsfera')
    tocca(casa)                                             # sta parlando: il tocco lo fa tacere, non accende il microfono
    assert casa.js(ASCOLTA) is False and casa.js("speechSynthesis.speaking") is False and casa.js("__r.length") == 1
    tocca(casa)
    assert casa.js(ASCOLTA) is True and casa.js("__r.length") == 2
    casa.js("__di(__r[1],'quanto posso spendere domani',false)")
    casa.pg.clock.run_for(2600)                             # l'iPhone non dice mai che la frase è finita
    assert casa.js(ASCOLTA) is False and 'saldi dei conti' in casa.js("__t.S.ans.text")
    assert casa.pg.is_visible('#hxans') and casa.pg.input_value('#say2') == ''


@pytest.mark.parametrize('fine', ["__r[0].onend()", "document.querySelector('[data-act=mic]').click()"])
def test_frase_mai_confermata_vale_lo_stesso(casa, fine):
    tocca(casa); casa.js("__di(__r[0],'cosa ho domani',false)")
    casa.js('()=>{' + fine + '}'); casa.pg.clock.run_for(800)
    assert 'Domani' in casa.js("__t.S.ans.text") and casa.js(ASCOLTA) is False


def test_microfono_occupato_riprova_una_volta(casa):
    tocca(casa); casa.js("__r[0].onerror({error:'aborted'})")
    assert casa.js(ASCOLTA) is True                         # per chi guarda non è successo niente
    casa.pg.clock.run_for(500)
    assert casa.js("__r.length") == 2
    casa.js("__r[1].onerror({error:'aborted'})"); casa.pg.clock.run_for(500)
    assert casa.js("__r.length") == 2 and casa.js(ASCOLTA) is False and 'Non ti ho sentito' in casa.toast()
