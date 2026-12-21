# LondonSpeak v2 e2e: python3 tests/e2e.py   (käivitab php -S, Chromium mobiil + arvuti)
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import tempfile, shutil, atexit
tmp=tempfile.TemporaryDirectory()
source=ROOT
ROOT=tmp.name+'/web/app'
shutil.copytree(source,ROOT,ignore=shutil.ignore_patterns('.git','node_modules','*.sqlite*','config.php'))
priv=tmp.name+'/londonspeak-private'
os.mkdir(priv)
mock=subprocess.Popen(['php','-S','127.0.0.1:8899','-t',ROOT+'/tests/mock'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
srv=subprocess.Popen(['php','-S','127.0.0.1:8865','-t',ROOT],env={**os.environ,'PHP_CLI_SERVER_WORKERS':'4'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1);base='http://127.0.0.1:8865/'
atexit.register(srv.terminate);atexit.register(mock.terminate)
STUB="""Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(u){setTimeout(()=>u.onend&&u.onend(),20)},cancel(){},getVoices(){return[{name:'Test Voice',lang:'en-US'}]},onvoiceschanged:null}});
window.SpeechSynthesisUtterance=function(t){this.text=t};HTMLMediaElement.prototype.play=function(){setTimeout(()=>this.onended&&this.onended(),20);return Promise.resolve()};
window.confirm=()=>true;"""
import secrets
TPW=secrets.token_urlsafe(12)
errs=[];ok=0;SH=os.getenv("LS_SHOTS",tmp.name+"/shots");os.makedirs(SH,exist_ok=True)
def chk(c,m):
    global ok
    if not c: raise AssertionError(m)
    ok+=1
def answer(pg,name,seen):
    """Lahendab ühe harjutuse õigesti. Tagastab False kui tund lõppes."""
    pg.wait_for_selector('#ses #nx, #ses #ck, #ses #nm, #ses #fin',timeout=8000)
    if pg.is_visible('#fin'): return False
    kind=pg.inner_text('.kind') if pg.locator('.kind').count() else ''
    it=pg.evaluate("(()=>{const s=Q[qi];return ITEM[s.id]})()")
    if kind and kind not in seen: seen.add(kind);pg.screenshot(path=f'{SH}/{name}-ex-{len(seen)}.png')
    if pg.is_visible('#nm'): pg.click('#nm');return True
    if pg.is_visible('#nx') and not pg.is_visible('#ck'): pg.click('#nx');return True
    if pg.locator('#cz').count():
        pg.evaluate('''en=>{const z=document.querySelector('#cz');z.value=en.split(/\\s+/)[+z.dataset.i].replace(/^[^A-Za-z']+|[^A-Za-z']+$/g,'');z.dispatchEvent(new Event('input'))}''',it['en'])
    elif pg.locator('#gp').count():
        pg.evaluate('''en=>{const ws=en.replace(/[.,!?]/g,'').split(/\\s+/);const b=[...document.querySelectorAll('.choice')].find(x=>ws.includes(x.textContent));b.click()}''',it['en'])
    elif pg.locator('.choice').count():
        pg.locator('.choice',has_text=it['et']).first.click()
    elif pg.locator('#bank').count():
        pg.evaluate('''en=>{for(const w of en.replace(/[.,!?]/g,'').split(/\\s+/).filter(Boolean)){const b=[...document.querySelectorAll('#bank .wt:not(.used)')].find(x=>x.textContent===w);b.click()}}''',it['en'])
    elif pg.locator('#ta').count():
        pg.fill('#ta',it['en'])
    pg.click('#ck');pg.wait_for_selector('.sheet');chk(pg.locator('.sheet.ok').count()==1,f'õige vastus aktsepteeritud: {kind} {it["en"]}')
    pg.click('#cont');return True
with sync_playwright() as p:
    for name,vp,mob in [('mobiil',{'width':390,'height':844},True),('arvuti',{'width':1280,'height':900},False)]:
        print(name,flush=True)
        b=p.chromium.launch(args=['--disable-gpu'],executable_path=os.getenv("CHROMIUM"));ctx=b.new_context(viewport=vp,is_mobile=mob,has_touch=mob,bypass_csp=True);pg=ctx.new_page();pg.add_init_script(STUB)
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
        # puhas algus serveris
        shutil.rmtree(priv);os.mkdir(priv)
        open(priv+'/config.php','w').write("<?php return ['anthropic_key'=>'test-local','api_url'=>'http://127.0.0.1:8899/','owner_email'=>'test@example.test','ai_guests'=>false];\n")
        pg.goto(base);pg.wait_for_selector('#guest');pg.screenshot(path=f'{SH}/{name}-auth.png')
        pg.click('#guest');pg.wait_for_selector('.ob h1');chk('Tere, sõber' in pg.content(),'külaline');chk(pg.evaluate('AI_ON')==False,'AI külalisele vaikimisi väljas');r=pg.evaluate("apiPost('chat',{history:[]}).then(r=>r.status)");chk(r==503,'külalise AI keelatud');pg.evaluate("S.onb=true;S.days[ymd()]={xp:7,rev:0,nw:0,ok:0,sec:0,talk:0};save();render()");pg.wait_for_selector('[data-act=mkacc]');pg.screenshot(path=f'{SH}/{name}-guest.png')
        chk('tänast tundi' in pg.inner_text('#go') and 'min' in pg.inner_text('#go small') and pg.locator('.view .btn:not(.sec):not(.ghost)').count()==1,'avalehel üks kuldne peanupp, mis ütleb, mida käivitab');chk(pg.locator('.view #xpnow').count()==0 and 'Uued laused täna' in pg.inner_text('.day5'),'XP ainult päiskaardil, päeva kvoot selgelt nimetatud')
        pg.click('[data-act=noguest]');chk(pg.locator('[data-act=mkacc]').count()==0 and pg.evaluate("localStorage.getItem('ls.noguest')")=='1','külalise riba saab sulgeda');pg.click('[data-t=me]');chk(pg.locator('[data-act=mkacc]').count()==1,'konto loomine jääb seadetesse');pg.click('[data-t=home]')
        pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_selector('#af')
        pg.fill('#ae','test@example.test');pg.fill('#ap','x');pg.click('#asub');pg.wait_for_function("document.querySelector('#amsg').textContent.length>3");chk('ei klapi' in pg.inner_text('#amsg'),'vale login')
        pg.click('[data-am=register]');pg.wait_for_selector('#an');pg.fill('#an','Testi Kasutaja');pg.fill('#ae','test@example.test');pg.fill('#ap',TPW);pg.click('#asub')
        pg.wait_for_selector('.ob h1');chk('Tere, Testi' in pg.content(),'nimi tervituses');pg.screenshot(path=f'{SH}/{name}-onb.png')
        pg.click('#n');pg.click('#n');pg.wait_for_selector('.pl-row');chk(pg.locator('.pl-row').count()==4,'tasemetesti tutvustus: 4 osa');pg.screenshot(path=f'{SH}/{name}-place-intro.png');pg.click('#t')  # tasemetest
        for i in range(30):
            if pg.locator('.pl-ring').count(): break
            pg.wait_for_selector('.pl .choice, #sk, .pl-ring')
            if pg.locator('#sk').count():
                pg.screenshot(path=f'{SH}/{name}-place-pron.png');pg.click('#sk')
            elif pg.locator('.pl .choice').count():
                if pg.evaluate('OB.pl.i') in (0,6,9): pg.screenshot(path=f'{SH}/{name}-place{i}.png')
                n0=pg.evaluate('OB.pl.i');pg.evaluate("document.querySelectorAll('.pl .choice')[OB.pl.q.ok].click()");pg.wait_for_function(f'OB.pl.i>{n0}',timeout=5000)
        pg.wait_for_selector('.pl-ring');chk(pg.evaluate("S.place&&S.place.L==='C1'&&S.place.voc===5&&S.place.lis===3&&S.place.tr===3&&S.level==='C1'"),'tasemetest: kõik õiged → C1, oskused salvestatud');pg.screenshot(path=f'{SH}/{name}-place-res.png')
        pg.click('#a1');pg.wait_for_selector('#n');chk(pg.evaluate("S.level")=='A1','tulemuse järel saab valida A1');pg.screenshot(path=f'{SH}/{name}-plan.png');pg.click('#n')
        seen=set();n=0
        while answer(pg,name,seen): n+=1;chk(n<120,'tund ei lõppe')
        pg.screenshot(path=f'{SH}/{name}-finish.png');chk(pg.locator('#fin5').count()==1 and 'test' in pg.inner_text('#fin'),'tunni lõpus pakutakse testi');pg.click('#fin5')
        r=pg.evaluate("(()=>{const u=C.units.find(u=>unitProgress(u)>=1);S.tests=S.tests||{};const a=vPath();S.tests[u.id]={s:90,d:ymd()};const b=vPath();delete S.tests[u.id];binds=[];return [a.includes('node lrn5')&&a.includes('test tegemata'),a.includes('node done'),b.includes('node done')&&b.includes('★ läbitud'),frontier()>u.idx]})()");chk(r==[True,False,True,True],'tund on läbitud (★) alles pärast tunni testi; järgmine tund avaneb ka ilma testita: '+str(r))
        st=pg.evaluate("S");chk(len(st['cards'])>=3,'kaardid salvestatud');chk(st['onb'],'onboarding tehtud')
        time.sleep(2.2);srvst=pg.evaluate("fetch('api.php?a=state').then(r=>r.json())");chk(isinstance(srvst['cards'],dict) and len(srvst['cards'])>=3,'server sync objektina')
        for t in ['home','path','talk','prog','me']:
            pg.click(f'[data-t={t}]');time.sleep(.3);pg.screenshot(path=f'{SH}/{name}-{t}.png',full_page=True)
        pg.click('[data-t=path]');pg.locator('.node.cur .nb').click();pg.wait_for_selector('#ust');pg.wait_for_timeout(450);pg.screenshot(path=f'{SH}/{name}-unit.png');pg.click('#ust');pg.wait_for_selector('.en .tw');pg.locator('.en .tw').first.click();pg.wait_for_selector('#pop');pg.screenshot(path=f'{SH}/{name}-pop.png');pg.click('#sx')
        pg.click('#gram');pg.wait_for_selector('.stage .card');pg.click('#sx')
        pg.click('[data-act=stories]');pg.locator('[data-st]').first.click();pg.wait_for_selector('.story .tw');pg.click('#stp');pg.locator('.story .tw').nth(3).click();pg.wait_for_selector('#pop');chk('pole põhisõnastikus' not in pg.inner_text('#pop'),'loo sõna tõlgitud');pg.screenshot(path=f'{SH}/{name}-story.png');pg.mouse.click(5,300)
        for i in range(3): pg.locator(f'[data-q="{i}"]').first.click()
        pg.click('#stf');chk(pg.evaluate("!!S.cards['st:s1']"),'lugu läbitud')
        miss=pg.evaluate("(()=>{const m=new Set();Object.values(ITEM).forEach(it=>(it.en.match(/[A-Za-z][A-Za-z']*/g)||[]).forEach(w=>{if(!gloss(w))m.add(w)}));return [...m]})()");chk(len(miss)==0,'kõik sõnad sõnastikus: '+' '.join(miss[:20]))
        chk(pg.evaluate("C.units.length")==120 and pg.evaluate("C.units.map(u=>u.level).join('')===[...C.units].sort((a,b)=>LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level)).map(u=>u.level).join('')"),'120 teemat õiges järjekorras')
        chk(pg.evaluate("STORIES.length")==18,'18 lugu');smiss=pg.evaluate("(()=>{const m=new Set();STORIES.forEach(s=>s.paras.forEach(p=>(p.match(/[A-Za-z][A-Za-z']*/g)||[]).forEach(w=>{if(!gloss(w))m.add(w)})));return [...m]})()");chk(len(smiss)==0,'lugude sõnad sõnastikus: '+' '.join(smiss[:20]))
        if os.path.isfile('dict/index.json'):
            chk(pg.evaluate("bdInit().then(()=>BD.idx.n)")>1500,'suur sõnastik laetud')
            chk(pg.evaluate("bdLook('universe')") is not None and pg.evaluate("bdLook('zzzqq')") is None,'suure sõnastiku otsing')
            chk(pg.evaluate("bdSearch('unive').then(r=>r.some(x=>x[0]==='universe'))") and pg.evaluate("bdSearch('kuninga').then(r=>r.some(x=>x[0].includes('queen')))"),'suure sõnastiku eesliiteotsing mõlemas suunas')
            pg.evaluate("showDict('univers')");pg.wait_for_selector('#dbig .lrow');pg.evaluate("closeOv()")
        r=pg.evaluate("""(async()=>{const I=[];class F{constructor(){I.push(this)}start(){}stop(){setTimeout(()=>this.onend(),10)}abort(){this.onend&&this.onend()}}
          const ev=(...t)=>({results:t.map(x=>[{transcript:x}])});let stopped=0;const sa=stopAudio;stopAudio=()=>{stopped++;sa()};
          const b=bargeIn('I like green apples very much',F);await new Promise(r=>setTimeout(r,450));const f=I[0];
          f.onresult(ev('i like green'));const echo=stopped;f.onresult(ev('i like green','wait what do you mean'));const cut=stopped;
          const txt=await b.done();const b2=bargeIn('Hello there',F);await new Promise(r=>setTimeout(r,450));const t2=await b2.done();stopAudio=sa;return [echo,cut,txt,t2,I.length]})()""")
        chk(r[0]==0 and r[1]==1 and r[2]=='wait what do you mean' and r[3]=='','vahelesegamine: kaja ei katkesta, kasutaja kõne katkestab: '+str(r))
        r=pg.evaluate("""(async()=>{const s0=AU.src;EN_READY=false;sayEn('Where is the bus stop?');const a=AU.src===s0;EN_READY=true;sayEn('Hello');const b=decodeURIComponent(AU.dataset.u||AU.src);EN_READY=false;stopAudio();return [a,b]})()""")
        chk(r[0] and 'a=tts&v=en&t=hello' in r[1],'inglise hääl: enne valmimist ainult seadme hääl, pärast kõik serverist: '+str(r))
        chk(pg.evaluate("Object.keys(GOALS).length")==120,'õpieesmärgid 120 tunnile')
        pg.evaluate("render()");pg.click('[data-t=path]');chk(pg.locator('[data-x5^=exam]').count()==5,'tasemeeksami nupp igal tasemel')
        pg.locator('[data-x5="exam:A1"]').click();pg.wait_for_selector('#e5go');pg.wait_for_timeout(450);pg.screenshot(path=f'{SH}/{name}-examintro.png')
        n0=pg.evaluate("Object.keys(S.cards).length");pg.click('#e5go');pg.wait_for_selector('#ctrl')
        chk(pg.evaluate("Q.length")==20 and pg.evaluate("Q.every(q=>q.again===1)") and pg.evaluate("ss.mode")=='exam','eksam: 20 küsimust, kordusteta')
        pg.evaluate("S.cards['zz:9']={due:0};closeSes()");chk(pg.evaluate("Object.keys(S.cards).length")==n0 and pg.evaluate("X5.snap===null"),'eksam ei muuda õpitud kaarte')
        pg.evaluate("startTest(C.units[0].id)");pg.wait_for_selector('#ctrl');chk(pg.evaluate("Q.length")==10 and pg.evaluate("ss.mode")=='test','tunni test: 10 küsimust')
        pg.evaluate("ss.log=Q.map((q,i)=>({id:q.id,ok:i<9}));ss.onDone&&(closeSes(),ss.onDone())");pg.wait_for_selector('#r5a')
        chk(pg.evaluate("S.tests[C.units[0].id].s")==90 and pg.locator('.res5').count()==1,'testi tulemus 90% salvestatud');pg.wait_for_timeout(450);pg.screenshot(path=f'{SH}/{name}-testres.png');pg.click('#r5x')
        pg.evaluate("S.exams={A1:{s:92,d:'2026-12-19'}};showCert('A1')");pg.wait_for_selector('.cert');chk('92%' in pg.inner_text('.cert'),'tunnistus');pg.wait_for_timeout(450);pg.screenshot(path=f'{SH}/{name}-cert.png')
        pg.evaluate("closeOv();showCourse()");pg.wait_for_selector('#ovb .plan');pg.wait_for_timeout(450);pg.screenshot(path=f'{SH}/{name}-course.png');pg.evaluate("closeOv();render()")
        pg.click('[data-t=path]');chk(pg.locator('.play.ok5').count()==1,'sooritatud eksam õpirajal');pg.click('[data-t=prog]');chk(pg.locator('.xb5.on').count()==1,'tunnistuse plaat arengu vaates')
        chk(pg.locator('[data-x5=course]').count()>=1 and pg.locator('.view .bars').count()==1 and 'FSRS' not in pg.inner_text('.view') and 'A1 eksam' in pg.inner_text('.xb5.on'),'õppekava link ja nädalagraafik arengu vaates, žargoonita');chk(pg.evaluate("pctTxt([0,3])===null&&pctTxt([4,5])===80"),'oskus alla 5 katse = –')
        pg.click('[data-t=home]');chk(pg.locator('[data-x5=course]').count()==0 and pg.locator('.view .bars').count()==0,'õppekava ja nädalagraafik pole enam avalehel')
        h=pg.evaluate("enHtml(String.fromCharCode(34)+'Don'+String.fromCharCode(39)+'t worry,'+String.fromCharCode(34)+' he said & left '+String.fromCharCode(39)+'now'+String.fromCharCode(39)+'.')");chk('data-w="Don&#39;t"' in h and 'data-w="now"' in h and '>quot<' not in h and '>amp<' not in h,'jutumärgid ja ülakomad tekstis ei lähe katki: '+h[:120])
        chk(pg.evaluate("score('He is a sales manager.',['she is a sales manager'],true).sc")>=0.97 and pg.evaluate("score('I like tea.',['i like coffee'],true).sc")<0.85,'he/she loetakse võrdseks, vale vastus jääb valeks')
        chk(pg.evaluate("dedupQ([{t:'build',id:'a1-01:0'},{t:'build',id:'a1-01:0'},{t:'gap',id:'a1-01:1'}]).map(x=>x.id+x.t).join()")=='a1-01:0build,a1-01:1gap,a1-01:0build','sama harjutus ei tule kaks korda järjest')
        pg.evaluate("startTest(C.units[0].id)");pg.wait_for_selector('#ctrl');pg.evaluate("qi=1;confirmClose()");pg.wait_for_selector('#cf5');pg.click('#cf5n');chk(pg.locator('#cf5').count()==0 and pg.evaluate("!$('#ses').classList.contains('hide')"),'sulgemise kinnitus: jätka');pg.evaluate("confirmClose()");pg.click('#cf5y');chk(pg.evaluate("$('#ses').classList.contains('hide')"),'sulgemise kinnitus: lõpeta')
        chk(pg.evaluate("score('I do not like coffee in the morning.',['I do like coffee in the morning'],true).sc")<0.85,'puuduv eitus teeb vastuse valeks')
        chk(pg.evaluate("score('Hi, my name is Jack.',['Hello, my name is Jack'],true).sc")>=0.85 and pg.evaluate("score('It is on the table.',['it is on table'],true).sc")>=0.85,'hello/hi ja artiklid ei tee õiget vastust valeks')
        chk(pg.evaluate("typeof leagueCard()")=='string' and pg.evaluate("leagueCard()")=='','väljamõeldud liiga eemaldatud')
        pg.evaluate("startGame(4)");pg.wait_for_selector('#gw')
        for i in range(3):
            pg.evaluate("(()=>{const w=document.querySelector('#gw').dataset.w;[...document.querySelectorAll('#ses .choice')].find(b=>b.textContent===G[w]).click()})()");time.sleep(.35)
        pg.wait_for_selector('#gfin',timeout=8000);chk(pg.evaluate("S.gbest")>=2,'sõnasprint');pg.screenshot(path=f'{SH}/{name}-game.png');pg.click('#gfin')
        pg.click('[data-act=dict]');pg.fill('#dq','coffee');pg.wait_for_selector('#dres [data-add]');pg.locator('#dres [data-add]').first.click();chk(pg.evaluate("S.myw.some(w=>w.en==='coffee')"),'sõnastikust lisatud')
        pg.fill('#dq','');pg.fill('#pk','mehaanikainsener');pg.click('#pkb')
        try: pg.wait_for_selector('#pka',timeout=8000)
        except Exception: t0=time.time();print('DIRECT:',pg.evaluate("Promise.race([apiPost('pack',{topic:'x',level:'A1'}).then(r=>r.status+' '+r.statusText).catch(e=>'ERR '+e),new Promise(r=>setTimeout(()=>r('timeout20'),20000))])"),round(time.time()-t0,1),pg.evaluate("performance.getEntriesByType('resource').filter(e=>!e.responseEnd).map(e=>e.name.slice(-60)).join(' ; ')"));print('PKR:',pg.inner_text('#pkr')[:200],'| slow9 parent:',pg.evaluate("(document.querySelector('#slow9')||{}).parentNode?.className"));pg.screenshot(path=f'{SH}/{name}-pkfail.png');raise
        pg.click('#pka');chk(pg.evaluate("S.myw.some(w=>w.en==='torque wrench')"),'erialasõnad lisatud')
        pg.fill('#dq','serendipity');pg.click('#dai');pg.wait_for_function("document.querySelector('#dres').textContent.includes('õnnelik juhus')");pg.screenshot(path=f'{SH}/{name}-dict.png');pg.click('#sx')
        k=pg.evaluate("fetch('api.php?a=push_key').then(r=>r.json())");chk(len(k['key'])==87,'vapid võti')
        r=pg.evaluate("apiPost('push_sub',{endpoint:'https://fcm.googleapis.com/fcm/send/test',hour:18,tz:120}).then(r=>r.json())");chk(r.get('ok'),'push sub')
        r=pg.evaluate("apiPost('push_sub',{endpoint:'https://evil.example/x',hour:18,tz:120}).then(r=>r.status)");chk(r==400,'push host kontroll')
        pg.click('[data-t=talk]');chk([x.strip() for x in pg.locator('.seg button').all_inner_texts()]==['Vestlus AI-ga','Dialoogid','Hääldus'],'Räägi: kolm jaotist');pg.click('[data-seg=dlg]');pg.locator('[data-dlg]').first.click();pg.wait_for_selector('#skip',timeout=8000);pg.click('#skip');pg.wait_for_selector('.bubble.you');pg.click('#sx')
        pg.click('[data-t=talk]');pg.click('[data-seg=snd]');pg.locator('[data-snd]').first.click();pg.wait_for_selector('.pairs');pg.click('#nx');pg.click('#sx')
        pg.click('[data-t=talk]');pg.click('[data-seg=ai]');pg.click('#fr');pg.wait_for_selector('.bubble.them .tw',timeout=8000)
        for m in ['I has a dog','He is big','I like him']:
            n=pg.locator('.bubble.them').count();pg.fill('#ctx',m);chk(pg.get_attribute('#micc','data-snd')=='true','saatmisnupp ilmub, kui tekst on kirjutatud');pg.click('#micc');pg.wait_for_function(f"document.querySelectorAll('.bubble.them .tw').length>0 && document.querySelectorAll('.bubble.them').length>{n} && !document.querySelector('.bubble.them .mut:only-child') && !document.querySelector('.bubble.them .typing')",timeout=8000)
        chk(pg.locator('.fix').count()>=1,'parandus nähtav');time.sleep(1);pg.screenshot(path=f'{SH}/{name}-chat.png')
        pg.click('#sx');pg.wait_for_selector('#fin',timeout=8000);pg.screenshot(path=f'{SH}/{name}-report.png');pg.click('#fin')
        # Vestlusstuudio: sissepääs, teema, tagasiside, harjutamine, kuidas öelda, tulemus
        pg.click('[data-t=talk]');pg.wait_for_selector('#stu9');pg.click('#stu9');pg.wait_for_selector('.st9-tp');chk(pg.locator('.st9-tp').count()>=25,'stuudio: teemade kogu');pg.screenshot(path=f'{SH}/{name}-studio.png')
        pg.locator('.st9-tp').first.click();pg.wait_for_selector('.bubble.them');pg.fill('#ctx','I has a dog');pg.press('#ctx','Enter');pg.wait_for_selector('.st9-fb.bad')
        pg.fill('#ctx','I like him');pg.press('#ctx','Enter');pg.wait_for_selector('.st9-fb.nat');pg.fill('#ctx','He is big');pg.press('#ctx','Enter');pg.wait_for_selector('.st9-fb.ok')
        chk(pg.locator('.st9-fb').count()==3,'stuudio: parandus, loomulikum ja kiitus');pg.locator('[data-tr]').last.click();pg.wait_for_selector('.bubble.them .t');pg.screenshot(path=f'{SH}/{name}-studio-chat.png')
        pg.click('.st9-fb.bad');pg.wait_for_selector('.st9-sheet');chk('I have a dog.' in pg.inner_text('.st9-sheet'),'stuudio: paranduse harjutusleht');pg.screenshot(path=f'{SH}/{name}-studio-fix.png');pg.click('#pkx')
        pg.click('#st9say');pg.fill('#hs9','juhuslik õnn');pg.click('#hs9b');pg.wait_for_selector('#hs9u');pg.click('#hs9u');chk(pg.input_value('#ctx')=='serendipity','stuudio: kuidas öelda')
        pg.fill('#ctx','');pg.click('#endb');pg.wait_for_selector('.st9-key');chk('Harjuta' in pg.inner_text('.st9-key') and pg.locator('.st9-kpis div').count()==4,'stuudio: põhiõppetund ja näitajad');pg.screenshot(path=f'{SH}/{name}-studio-res.png')
        pg.click('#st9done');pg.wait_for_selector('#stu9');chk(pg.evaluate("S.coach.n>=1&&S.coach.takes.length>=1"),'stuudio: õppetund salvestatud')
        chk(pg.evaluate("S.myw.some(w=>w.en==='I have a dog.')"),'fraas lisatud kordamisse')
        mem=pg.evaluate("fetch('api.php?a=memory').then(r=>r.json())");chk(len(mem['facts'])==1,'mälu salvestatud')
        pg.click('[data-t=talk]');pg.click('[data-seg=ai]');pg.click('#fr');pg.wait_for_selector('.bubble.you');chk(pg.locator('.bubble').count()>=6,'vestlus jätkub');pg.click('#sx')
        pg.click('[data-t=prog]');pg.click('[data-act=errs]');pg.wait_for_selector('#eq');pg.screenshot(path=f'{SH}/{name}-errs.png');pg.click('#eq');pg.fill('#eta','I have a dog.');pg.click('#eck');pg.wait_for_function("document.querySelector('#efb').textContent.includes('Õige!')");pg.click('#eck');pg.wait_for_selector('#eqf');pg.click('#eqf');pg.wait_for_selector('[data-eid]');pg.click('#sx')
        pg.click('[data-act=history]');pg.wait_for_selector('[data-cv]');pg.click('[data-cv]');pg.wait_for_selector('#ovb .bubble.you');pg.screenshot(path=f'{SH}/{name}-history.png');pg.click('#sx');pg.wait_for_selector('[data-cv]');pg.click('#sx')
        pg.click('[data-t=home]');pg.click('[data-act=hf]');pg.wait_for_selector('.hf');pg.click('#sx')
        pg.click('[data-t=me]');chk(pg.locator('#sv').count()==0 and pg.locator('#etv,#env').count()==0,'salvestusnuppu ja topelt häälevalikut pole');pg.select_option('#goal','130');chk(pg.evaluate("S.goal")==130 and 'Salvestatud' in pg.inner_text('#toast'),'seaded salvestuvad kohe')
        pg.fill('#frn','Emma');pg.locator('#frn').blur();chk(pg.evaluate("S.set.friend")=='Emma','õpetaja nimi salvestub kohe');pg.fill('#frn','Mia');pg.locator('#frn').blur()
        pg.click('[data-act=voices]');pg.wait_for_selector('[data-vs="albert"]');pg.click('[data-vp="albert"]');pg.click('[data-vs="albert"]');chk(pg.evaluate("S.set.etV")=='albert','eesti hääl valitud')
        pg.click('[data-vt=en]');pg.wait_for_selector('[data-vs="Test Voice"]');pg.click('[data-vp="Test Voice"]');pg.click('[data-vs="Test Voice"]');chk(pg.evaluate("S.set.enV")=='Test Voice','inglise hääl valitud')
        pg.click('[data-vt=fr]');pg.click('[data-vs="Test Voice"]');chk(pg.evaluate("S.set.frV")=='Test Voice','sõbra hääl valitud');pg.screenshot(path=f'{SH}/{name}-voices.png');pg.click('#sx')
        pg.select_option('#frs','teacher');chk(pg.evaluate("S.set.frStyle")=='teacher' and pg.evaluate("learnerCtx().style")=='teacher','iseloom')
        pg.select_option('#thm','light');chk(pg.evaluate("document.documentElement.dataset.theme")=='light','hele teema')
        for t in ['home','path','prog']:
            pg.click(f'[data-t={t}]');time.sleep(.3);pg.screenshot(path=f'{SH}/{name}-light-{t}.png')
        pg.click('[data-t=me]');pg.click('#mem');pg.wait_for_selector('[data-mid]');pg.click('[data-mid]');pg.wait_for_selector('#ovb .card.flat');pg.click('#sx')
        pg.click('#adm');pg.wait_for_selector('#ovb .kpis');chk('test@example.test' in pg.inner_text('#ovb'),'admin')
        pg.fill('#akey','vale');pg.click('#asave');pg.wait_for_function("document.querySelector('#amsg2').textContent.includes('sk-ant-')")
        pg.fill('#akey','sk-ant-'+'t'*30);pg.click('#asave');pg.wait_for_function("document.querySelector('#amsg2').textContent.includes('töötab')");pg.screenshot(path=f'{SH}/{name}-admin.png')
        cfg=open(priv+'/config.php').read();chk('sk-ant-tttt' in cfg and 'owner_email' in cfg and 'api_url' in cfg,'config salvestatud');chk('sk-ant-tt' not in pg.content() and pg.input_value('#akey')=='','võtit ei näidata');pg.click('#sx')
        pg.reload();pg.wait_for_selector('.top');chk(pg.evaluate("S.onb && S.goal===130"),'püsib pärast reload')
        time.sleep(2);pg.click('[data-t=me]');pg.click('#lo');pg.wait_for_selector('#af');chk(pg.evaluate("fetch('api.php?a=state').then(r=>r.status)")==401,'välja logitud')
        pg.fill('#ae','test@example.test');pg.fill('#ap',TPW);pg.click('#asub');pg.wait_for_selector('.top');chk(pg.evaluate("S.goal===130 && Object.keys(S.cards).length>=3 && S.myw.length>=1"),'edenemine pärast sisselogimist')
        r=pg.evaluate("fetch('api.php?a=state',{method:'POST',body:'{}'}).then(r=>r.status)");chk(r==403,'CSRF kaitse')
        chk(pg.evaluate("USER.verified")==True and pg.locator('#vf8').count()==0,'e-posti kinnitust ei nõuta')
        chk(pg.evaluate("(()=>{const c=fsrs({},3),d=c.due,r=c.reps;fsrs(c,3);return c.due===d&&c.reps===r})()") and pg.evaluate("(()=>{const c=fsrs({},3);fsrs(c,1);return c.lapses===1})()"),'sama päeva õige vastus ei nihuta kordamist, viga loeb')
        # v28: kirjaviga, variandid, kahe seadme liitmine, CSP
        chk(pg.evaluate("score('My favourite colour is grey.',['my favorite color is gray'],true).sc")==1,'Briti/Ameerika kirjapilt on võrdne')
        chk(pg.evaluate("score('I have 2 dogs.',['i have two dogs'],true).sc")==1 and pg.evaluate("score('I do not like it.',['I like it'],true).sc")<0.85,'number sõnana õige, puuduv eitus vale')
        pg.wait_for_function("S.srv===S.updatedAt",timeout=8000);chk(True,'seis on serveriga sünkroonis (srv)')
        r=pg.evaluate("(async()=>{const o=JSON.parse(JSON.stringify(S));o.cards['a1-01:9']={reps:7,last:Date.now(),s:5,d:5,due:Date.now()+9e9};o.updatedAt=S.updatedAt+5;o.srv=S.srv;return (await apiPost('state',o)).status})()");chk(r==200,'teine seade salvestas')
        pg.evaluate("S.cards['a1-01:8']={reps:4,last:Date.now(),s:5,d:5,due:Date.now()+9e9};save()");pg.wait_for_function("S.cards['a1-01:9']&&S.cards['a1-01:8']&&S.srv===S.updatedAt",timeout=10000)
        st=pg.evaluate("fetch('api.php?a=state').then(r=>r.json())");chk('a1-01:9' in st['cards'] and 'a1-01:8' in st['cards'] and st['goal']==130,'kahe seadme edenemine liideti, midagi ei läinud kaotsi')
        r=pg.evaluate("(async()=>{const o=JSON.parse(JSON.stringify(S));o.updatedAt=Date.now()+99999;o.srv=1;return (await apiPost('state',o)).status})()");chk(r==409,'vananenud seis ei kirjuta serverit üle')
        pg.click('[data-t=home]');pg.evaluate("openSes('Kirjaviga',[{t:'type',id:'a1-01:1'}])");pg.wait_for_selector('#ta');pg.fill('#ta','Nice to meat you');pg.click('#ck');pg.wait_for_selector('.sheet.ok h3')
        chk(pg.inner_text('.sheet h3')=='Peaaegu – kirjaviga' and pg.locator('.sheet .w.bad').count()==1,'kirjaviga: Peaaegu, vale sõna märgitud');pg.screenshot(path=f'{SH}/{name}-typo.png')
        chk(pg.evaluate("document.querySelector('#slow9').classList.contains('on')&&list9[0]==='Nice to meet you.'"),'Korda aeglaselt ilmub pärast inglise juttu');pg.click('#slow9');time.sleep(.3);chk(pg.evaluate("list9.length")==1,'aeglane kordus ei muuda korratavat juttu')
        pg.reload();pg.wait_for_selector('.top');pg.evaluate("openSes('Vale',[{t:'type',id:'a1-01:1'}])");pg.wait_for_selector('#ta');pg.fill('#ta','Good morning');pg.click('#ck');pg.wait_for_selector('.sheet.bad');chk(True,'vale vastus jääb valeks')
        # lihtne registreerimine: ainult kasutajanimi ja parool; sisselogimine kasutajanimega; e-posti saab hiljem lisada
        c5=b.new_context(viewport=vp,is_mobile=mob,has_touch=mob,bypass_csp=True);p5=c5.new_page();p5.add_init_script(STUB);p5.goto(pg.url.split('?')[0]);p5.wait_for_selector('[data-am=register]');p5.click('[data-am=register]')
        chk(p5.inner_text('label[for=an]')=='Kasutajanimi' and p5.evaluate("!document.querySelector('#ae').required"),'registreerimine: kasutajanimi, e-post valikuline');p5.screenshot(path=f'{SH}/{name}-reg.png')
        p5.fill('#an','Mari Õun');p5.fill('#ap','salajane1');p5.click('#asub');p5.wait_for_selector('.ob h1');chk(p5.evaluate("USER.name==='Mari Õun'&&USER.email===''&&!USER.guest"),'konto loodud ilma e-postita, kohe sees')
        p5.evaluate("S.onb=true;S.goal=130;save()");p5.wait_for_function("S.srv===S.updatedAt",timeout=8000);p5.reload();p5.wait_for_selector('.top');p5.click('[data-t=me]');p5.wait_for_selector('#em8')
        p5.fill('#em8','mari@example.test');p5.click('#es8');p5.wait_for_function("USER.email==='mari@example.test'");chk(p5.locator('#em8').count()==0,'taastamise e-post lisatud Seadetes')
        p5.click('#lo');p5.wait_for_selector('#af');chk(p5.inner_text('label[for=ae]')=='Kasutajanimi või e-post','sisselogimine kasutajanimega');p5.fill('#ae','mari õun');p5.fill('#ap','salajane1');p5.click('#asub');p5.wait_for_selector('.top');chk(p5.evaluate("S.goal===130&&USER.name==='Mari Õun'"),'kasutajanimega sisse, edenemine alles')
        r=p5.evaluate("apiPost('register',{name:'MARI ÕUN',email:'',password:'teineparool'}).then(r=>r.status)");chk(r==409,'sama kasutajanimi teist korda ei lähe');c5.close()
        # demo algab iga külastusega algusest; sama vahelehe värskendus jätkab
        c3=b.new_context(viewport=vp,is_mobile=mob,has_touch=mob,bypass_csp=True);p3=c3.new_page();p3.add_init_script(STUB);p3.goto(pg.url.split('?')[0]);p3.wait_for_selector('#guest');p3.click('#guest');p3.wait_for_function("typeof USER==='object'&&USER&&USER.guest")
        p3.evaluate("S.onb=true;S.goal=55;S.cards['a1-01:0']={reps:2,last:Date.now(),s:3,d:5,due:Date.now()+9e9};save()");p3.reload();p3.wait_for_function("typeof USER==='object'&&USER&&USER.guest");chk(p3.evaluate("!S.onb&&S.goal===80&&Object.keys(S.cards).length===0"),'demo: värskendus algab algusest')
        p4=c3.new_page();p4.add_init_script(STUB);p4.goto(pg.url.split('?')[0]);p4.wait_for_function("typeof USER==='object'&&USER&&USER.guest");chk(p4.evaluate("!S.onb&&Object.keys(S.cards).length===0&&S.goal===80"),'demo: uus külastus algab algusest')
        p4.click('#n');p4.click('#n');p4.wait_for_selector('#t');p4.click('#t');p4.wait_for_selector('.pl-dk');p4.click('.pl-dk');p4.wait_for_selector('#plgo')
        chk(p4.locator('.pl .choice.ok').count()==1 and p4.inner_text('.pl-fbt')==p4.evaluate("OB.pl.q.it.et") and p4.evaluate("OB.pl.i")==0,'tasemetest: vale vastuse järel näidatakse õiget enne järgmist küsimust');p4.screenshot(path=f'{SH}/{name}-place-wrong.png')
        p4.click('#plgo');p4.wait_for_function("OB.pl.i===1");chk(p4.locator('#plgo').count()==0,'Edasi viib järgmise küsimuseni');c3.close()
        # CSP päriselt sees (ilma möödaminekuta): külalisena avaleht, vaated, üks tund
        c2=b.new_context(viewport=vp,is_mobile=mob,has_touch=mob);p2=c2.new_page();csp=[];p2.on('console',lambda m: csp.append(m.text) if 'Content Security Policy' in m.text else None);p2.on('pageerror',lambda e: csp.append(str(e)))
        p2.goto(pg.url.split('?')[0]);p2.wait_for_selector('#app button, #app input',timeout=15000);time.sleep(1.5)
        for t in ['home','path','talk','prog','me']:
            if p2.locator(f'[data-t={t}]').count() and p2.locator(f'[data-t={t}]').is_visible(): p2.click(f'[data-t={t}]');time.sleep(.4)
        p2.screenshot(path=f'{SH}/{name}-csp.png');chk(not csp,'CSP rikkumisi pole: '+str(csp[:2]));c2.close()
        b.close()
srv.terminate();mock.terminate()
print('OK checks:',ok,'| errors:',errs or 'none')
sys.exit(1 if errs else 0)
