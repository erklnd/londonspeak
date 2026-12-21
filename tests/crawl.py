import atexit,subprocess,time,os,shutil,tempfile,json,sys,secrets
from playwright.sync_api import sync_playwright
SRC='/home/claude/inglise';tmp=tempfile.mkdtemp();ROOT=tmp+'/web/app';shutil.copytree(SRC,ROOT,ignore=shutil.ignore_patterns('.git','*.sqlite*','config.php'))
priv=tmp+'/londonspeak-private';os.mkdir(priv)
open(priv+'/config.php','w').write("<?php return ['anthropic_key'=>'test-local','api_url'=>'http://127.0.0.1:8899/','owner_email'=>'t@example.test','ai_guests'=>true];\n")
mock=subprocess.Popen(['php','-S','127.0.0.1:8899','-t',ROOT+'/tests/mock'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
srv=subprocess.Popen(['php','-S','127.0.0.1:8866','-t',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(lambda:(srv.terminate(),mock.terminate()));time.sleep(1);base='http://127.0.0.1:8866/'
STUB="""Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(u){setTimeout(()=>u.onend&&u.onend(),20)},cancel(){},pause(){},resume(){},getVoices(){return[{name:'Test Voice',lang:'en-US'}]},onvoiceschanged:null}});
window.SpeechSynthesisUtterance=function(t){this.text=t};HTMLMediaElement.prototype.play=function(){setTimeout(()=>this.onended&&this.onended(),20);return Promise.resolve()};window.confirm=()=>true;window.alert=()=>{};
navigator.share=undefined;"""
IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/2.24'
AND='Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 [FBAN/EMA;FBLC/et_EE]'
PROF=[('iphone',{'width':390,'height':844},True,IOS),('android',{'width':412,'height':915},True,AND),('tablet',{'width':820,'height':1180},True,IOS.replace('iPhone','iPad')),('desktop',{'width':1280,'height':860},False,None)]
CRED=[];crawl=set(sys.argv[1:]) or {'iphone','desktop'}
out={'errors':[],'overflow':[],'dead':[],'small':[]}
JSBTN="""()=>[...document.querySelectorAll('button,[data-act],[data-t],a[href],[role=button],.choice,.wt,.chip')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!='hidden'&&s.display!='none'&&!e.disabled&&!e.closest('[aria-hidden=true]')}).map((e,i)=>{e.dataset.au=i;const r=e.getBoundingClientRect();return{i,t:(e.innerText||e.getAttribute('aria-label')||e.title||e.id||e.className).trim().slice(0,40),w:Math.round(r.width),h:Math.round(r.height),id:e.id,x:Math.round(r.left),y:Math.round(r.top)}})"""
SIG="()=>document.body.innerHTML.length+'|'+location.href+'|'+document.querySelectorAll('.ov,.sheet,.overlay,[open]').length+'|'+(document.activeElement&&document.activeElement.id)+'|'+document.body.className"
def ovf(pg):return pg.evaluate("()=>{const W=innerWidth;const bad=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>W+2||r.left<-2)&&getComputedStyle(e).position!='fixed'&&!e.closest('.hscroll,[style*=overflow],.chips,.tabsx,.st9-tps,.scroller')}).slice(0,4).map(e=>(e.id||e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().right));return [document.documentElement.scrollWidth>W+2,bad]}")
with sync_playwright() as p:
  b=p.chromium.launch(args=['--disable-gpu','--autoplay-policy=no-user-gesture-required'])
  for name,vp,mob,ua in PROF:
    kw=dict(viewport=vp,is_mobile=mob,has_touch=mob,bypass_csp=True,permissions=['microphone'])
    if ua:kw['user_agent']=ua
    ctx=b.new_context(**kw);pg=ctx.new_page();pg.add_init_script(STUB);where=['start']
    pg.on('pageerror',lambda e:out['errors'].append(f'{name}@{where[0]}: {e}'))
    pg.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and 'getUserMedia' not in m.text and out['errors'].append(f'{name}@{where[0]} console: {m.text[:160]}'))
    pg.goto(base);pg.wait_for_selector('#af');time.sleep(1)
    if not CRED:
      CRED.extend(['Audit'+secrets.token_hex(3),secrets.token_urlsafe(10)])
      pg.click('[data-am=register]');pg.wait_for_selector('#an:visible');pg.fill('#an',CRED[0]);pg.fill('#ap',CRED[1]);pg.click('#asub');pg.wait_for_selector('.ob h1')
      pg.click('#n');pg.click('#n');pg.wait_for_selector('#t');pg.click('#z');pg.wait_for_selector('#n');pg.click('#n');time.sleep(1.2)
    else:
      pg.fill('#ae',CRED[0]);pg.fill('#ap',CRED[1]);pg.click('#asub');pg.wait_for_selector('[data-t]:visible');time.sleep(1)
    pg.evaluate("document.querySelectorAll('.ov .x,#ovx').forEach(x=>x.click())")
    tabs=pg.evaluate("[...document.querySelectorAll('[data-t]')].filter(e=>e.offsetWidth).map(e=>e.dataset.t)")
    tabs=list(dict.fromkeys(tabs))
    for t in tabs:
      def go():
        pg.goto(base);pg.wait_for_selector(f'[data-t={t}]:visible',timeout=15000);time.sleep(.3)
        pg.evaluate("document.querySelectorAll('.ov').forEach(o=>o.remove())")
        pg.locator(f'[data-t={t}]:visible').first.click();time.sleep(.5)
      where[0]=t;go();pg.screenshot(path=f'/home/claude/audit/{name}-{t}.png',full_page=True)
      o=ovf(pg)
      if o[0] or o[1]:out['overflow'].append(f'{name}/{t}: {o}')
      btns=pg.evaluate(JSBTN)
      for bt in btns:
        if mob and (bt['h']<32 or bt['w']<32) and bt['t']:out['small'].append(f"{name}/{t}: '{bt['t']}' {bt['w']}x{bt['h']}")
      if name not in crawl:continue
      print(name,t,len(btns),flush=True)
      for bt in btns:
        if bt['t'] in tabs or any(w in bt['t'] for w in ('Logi välja','Kustuta','Lähtesta','Nulli','algusest')):continue
        try:go()
        except Exception:out['dead'].append(f"{name}/{where[0]}: pärast seda klikki ei pääse rakendusse tagasi");pg.screenshot(path=f'/home/claude/audit/stuck-{name}-{t}.png');break
        btns2=pg.evaluate(JSBTN);m=[x for x in btns2 if x['t']==bt['t'] and x['id']==bt['id']]
        if not m:continue
        where[0]=f"{t}>{bt['t']}"
        s0=pg.evaluate(SIG)
        try:pg.locator(f"[data-au='{m[0]['i']}']").first.click(timeout=2500)
        except Exception as e:out['dead'].append(f"{name}/{t}: '{bt['t']}' ei saa klikkida ({str(e).splitlines()[0][:90]})");continue
        time.sleep(.6)
        if pg.evaluate(SIG)==s0 and not bt['id'] in ('',) :
          out['dead'].append(f"{name}/{t}: '{bt['t']}' (#{bt['id']}) klikk ei muutnud midagi")
        o=ovf(pg)
        if o[0]:out['overflow'].append(f"{name}/{where[0]}: {o}")
    ctx.close();json.dump(out,open('/home/claude/audit/out.json','w'),ensure_ascii=False,indent=1)
  b.close()
srv.terminate();mock.terminate()
json.dump(out,open('/home/claude/audit/out.json','w'),ensure_ascii=False,indent=1)
for k,v in out.items():
  print('==',k,len(v))
  for x in list(dict.fromkeys(v))[:40]:print(' ',x)
