"""Offline-only UI regression. Playwright intercepts every API call."""
import os, threading, functools, pathlib, http.server
def waitjs(pg,expr,timeout=5000):
    import time as _t
    end=_t.time()+timeout/1000*3
    while _t.time()<end:
        if pg.evaluate(expr):return True
        _t.sleep(.1)
    raise AssertionError('timeout '+expr)
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root))
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
 pg=b.new_page(viewport={'width':390,'height':844},service_workers='block',reduced_motion='reduce')
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.route('**/api.php*',lambda route:route.fulfill(json={'user':None,'ai':True,'en':True,'stt':True,'csrf':'mock','reply':'Good morning. How are you?','reply_et':'Tere hommikust. Kuidas sul läheb?'}))
 pg.add_init_script("""localStorage.setItem('ls.guest','1');HTMLMediaElement.prototype.play=function(){queueMicrotask(()=>this.onended?.());return Promise.resolve()};""")
 pg.goto('http://127.0.0.1:%s/'%srv.server_port)
 pg.wait_for_selector('.ob h1',timeout=8000)
 pg.evaluate("S.onb=true;S.set.sfx=false;S.set.autoplay=false;S.set.theme='dark';applyTheme();render()")
 def shot(n):
  if os.getenv('LS_SHOTS'):pg.screenshot(path=os.getenv('LS_SHOTS')+'/course-'+n+'.png')
 pg.click('[data-t=path]')
 shot('path')
 assert pg.locator('.nb').count()==120
 assert pg.evaluate("Object.keys(translations30).every(a=>Object.values(ITEM).some(x=>x.en===a))")
 pg.evaluate("""()=>{for(const u of C.units){document.querySelector('[data-u="'+u.id+'"]').click();if(!document.querySelector('#ust')||!document.querySelector('#ses').textContent.includes(u.title))throw Error(u.id);document.querySelector('#sx').click()}}""")
 for l in ['A1','A2','B1','B2','C1']:
  pg.evaluate("""L=>{document.querySelector('[data-x5="exam:'+L+'"]').click();document.querySelector('#e5go').click();
    for(let i=0;i<20;i++){
      const it=ITEM[Q[qi].id],tap=q=>document.querySelector(q).click();
      if(document.querySelector('#ta')){const a=document.querySelector('#ta');a.value=it.en;a.dispatchEvent(new Event('input'))}
      else if(document.querySelector('#gp')){
        const gp=document.querySelector('#gp'),pos=gp.previousSibling?.textContent.trim().split(/\\s+/).filter(Boolean).length||0;
        const word=it.en.split(/\\s+/)[pos].replace(/[.,!?]/g,'');
        const el=[...document.querySelectorAll('.choice')].find(x=>x.textContent===word);if(!el)throw Error('gap '+it.en+' '+word);el.click()
      }else if(document.querySelector('#bank')){
        for(const word of tokens(it.en)){const x=[...document.querySelectorAll('#bank .wt:not(.used)')].find(b=>b.textContent===word);if(!x)throw Error('word '+word);x.click()}
      }else throw Error('missing '+Q[qi].t);
      tap('#ck');if(!document.querySelector('.sheet.ok'))throw Error('mark '+it.en);tap('#cont')
    }
    if(S.exams[L]?.s!==100||!document.querySelector('#r5c'))throw Error('exam '+L);
  }""",l)
  pg.click('#r5c');pg.wait_for_selector('.cert');pg.evaluate('closeOv();render()');print(l,'20/20')
 pg.click('[data-t=talk]');pg.click('[data-seg=ai]');shot('talk')
 pg.click('#chooseVoice');shot('voices')
 pg.click('[data-vs="bf_emma"]')
 assert pg.evaluate('S.set.frV')=='bf_emma'
 pg.click('#sx')
 pg.evaluate("""()=>{window.AudioContext=class{constructor(){this.sampleRate=48000}async resume(){}async close(){}createMediaStreamSource(){return {connect(){},disconnect(){}}}createScriptProcessor(){return window.node30={connect(){},disconnect(){}}}};
 navigator.mediaDevices.getUserMedia=async()=>({getAudioTracks:()=>[{}],getTracks:()=>[{stop(){window.stopped=true}}]})}""")
 pg.evaluate("S.set.chatLang='en'")
 pg.click('#fr');waitjs(pg,"document.querySelector('#hdc').textContent==='Kuulan'",timeout=5000)
 shot('chat')
 pg.evaluate("""()=>{const f=window.fetch;window.fetch=async (u,o)=>{if(u.includes('a=stt')){window.wav30=[u,o.body.byteLength,new DataView(o.body).getUint32(24,true)];return new Response(JSON.stringify({text:'Tere hommikust'}))}return f(u,o)};
 for(let i=0;i<46;i++)node30.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(2048).fill(i<15?.15:0)}})}""")
 pg.wait_for_selector('.bubble.you',timeout=5000)
 assert pg.evaluate("wav30[0].endsWith('lang=en')&&wav30[2]===16000&&wav30[1]>30000")
 pg.click('#sx');assert pg.evaluate('window.stopped')
 # tunni rääkimisharjutus serveripoolse kõnetuvastusega (brauseri SpeechRecognition puudub)
 pg.wait_for_selector('#ses.hide',state='attached',timeout=5000)
 assert pg.evaluate("canSpeak()&&srvMic()")
 pg.evaluate("""()=>{const f=window.fetch;window.fetch=async (u,o)=>{if(String(u).includes('a=stt')){window.wav31=[u,o.body.byteLength];return new Response(JSON.stringify({text:'Nice to meet you'}))}return f(u,o)};openSes('Kõne',[{t:'speak',id:'a1-01:1'}])}""")
 pg.wait_for_selector('#mic');pg.click('#mic');waitjs(pg,"window.node30&&typeof node30.onaudioprocess==='function'",timeout=5000)
 pg.evaluate("for(let i=0;i<46;i++)node30.onaudioprocess&&node30.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(2048).fill(i<15?.15:0)}})")
 pg.wait_for_selector('.sheet.ok',timeout=5000)
 assert pg.evaluate("wav31[0].endsWith('lang=en')&&wav31[1]>30000")
 shot('lesson-stt')
 assert not errors,errors
 print('OK 120 lessons, 100 exam answers, voice selection, PCM, ET, microphone stopped')
 b.close()
