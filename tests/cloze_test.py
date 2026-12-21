# Lünga kirjutamise harjutus: õige, kirjaviga (Peaaegu), vale, vihje
import subprocess,time,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv=subprocess.Popen(['php','-S','127.0.0.1:8872','-t',R],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
STUB="HTMLMediaElement.prototype.play=function(){setTimeout(()=>this.onended&&this.onended(),20);return Promise.resolve()};Object.defineProperty(window,'speechSynthesis',{value:{speak(u){setTimeout(()=>u.onend&&u.onend(),20)},cancel(){},getVoices(){return[]}}});window.SpeechSynthesisUtterance=function(t){this.text=t};"
errs=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);pg.add_init_script(STUB);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.route('**/api.php?a=me*',lambda r:r.fulfill(json={"user":None,"csrf":"x","ai":False,"en":False}))
  pg.goto('http://127.0.0.1:8872/');pg.click('#guest');pg.click('#n');pg.click('#n');pg.click('#z');pg.click('#n');time.sleep(.8)
  id_=pg.evaluate("Object.values(ITEM).find(x=>x.en.split(' ').some(w=>w.replace(/[^A-Za-z]/g,'').length>=6)&&x.en.split(' ').length>3).id")
  def word():return pg.evaluate("(()=>{const z=document.querySelector('#cz');return ITEM[Q[qi].id].en.split(/\\s+/)[+z.dataset.i].replace(/^[^A-Za-z']+|[^A-Za-z']+$/g,'')})()")
  def go(): pg.evaluate(f"openSes('Test',[{{t:'cloze',id:'{id_}'}}])");pg.wait_for_selector('#cz')
  # õige
  go();w=word();pg.fill('#cz',w);pg.click('#ck');pg.wait_for_selector('.sheet');assert pg.locator('.sheet.ok').count()==1,'õige'
  pg.screenshot(path='/tmp/cz-ok.png')
  # kirjaviga
  go();w=word()
  if len(w)>=5:
    pg.fill('#cz',w[:-2]+w[-1]+w[-2] if w[-1]!=w[-2] else w[:-1]+'x');pg.click('#ck');pg.wait_for_selector('.sheet')
    t=pg.inner_text('.sheet');assert pg.locator('.sheet.ok').count()==1 and 'Peaaegu' in t,('kirjaviga',t)
  # vale
  go();pg.fill('#cz','qqqq');pg.click('#ck');pg.wait_for_selector('.sheet.bad');assert pg.locator('.lt-bad').count()>0,'tähed'
  pg.screenshot(path='/tmp/cz-bad.png')
  # vihje
  go();w=word();pg.click('#czh');assert pg.input_value('#cz')==w[:1],'vihje';assert not pg.is_disabled('#ck')
  pg.screenshot(path='/tmp/cz-hint.png')
  # kordamisel tekib lünk
  n=pg.evaluate("(()=>{let k=0;for(let i=0;i<400;i++)if(pickType({reps:3,s:5,d:5})==='cloze')k++;return k})()");assert 30<n<260,('cloze osakaal',n)
  b.close()
finally: srv.terminate()
assert not errs,errs
print('OK cloze: õige, kirjaviga, vale, vihje, kordamine',n)
