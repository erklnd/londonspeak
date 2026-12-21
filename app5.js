/* LondonSpeak app5.js – kursuse struktuur: õpieesmärgid, tunni ülesehitus (õpi → harjuta → test),
   tunni test, tasemeeksam, tunnistus, õppekava ja metoodika. Laetakse pärast app4.js. */
let GOALS={};const X5={snap:null};
const CEFR={A1:'Saad aru lihtsatest igapäevastest väljenditest ja oskad end tutvustada.',A2:'Saad hakkama tavalistes olukordades reisil, poes, tööl ja lihtsas vestluses.',B1:'Räägid tuttavatel teemadel vabalt ning saad tööl ja reisil iseseisvalt hakkama.',B2:'Suhtled soravalt ja täpselt ka erialastel teemadel.',C1:'Väljendad end paindlikult, nüansirikkalt ja professionaalselt.'};
const PASS=80,tst=()=>S.tests||(S.tests={}),exm=()=>S.exams||(S.exams={});
const TT=['type','build','gap','dict','build','type','gap','build','type','dict'];
const testQ=ids=>ids.map((id,i)=>({t:TT[i%TT.length],id,again:1}));
function firstScore(){const m=new Map();ss.log.forEach(x=>{if(!m.has(x.id))m.set(x.id,x.ok)});return Math.round([...m.values()].filter(Boolean).length/(m.size||1)*100)}
const dEt=d=>{const p=String(d||'').split('-');return p.length===3?`${+p[2]}.${p[1]}.${p[0]}`:''};

/* ---------- tunni leht ---------- */
function startUnit(uid,direct){const u=C.units.find(x=>x.id===uid),ids=unitIds(u),nw=ids.filter(id=>!S.cards[id]);
  const learn=()=>{X5.uid=uid;if(nw.length)return openSes(u.title,buildLearn(nw));openSes('Kordamine „'+u.title+'“',reviewQ(shuffle(ids)))};if(direct)return learn();
  const p=unitProgress(u),t=tst()[uid],passed=t&&t.s>=PASS,learned=!nw.length,due=ids.filter(id=>S.cards[id]&&S.cards[id].due<=Date.now()).length;
  const stp=(n,done,title,sub,cur)=>`<div class="plan${cur?' cur5':''}"><div class="chk ${done?'on':''}">${done?'✓':n}</div><div class="grow"><b>${title}</b><div class="sm mut">${sub}</div></div></div>`;
  $('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="grow"><b>${u.idx+1}. tund ${C.units.length}-st</b></div><span class="pill lvl">${u.level}</span></div>
  <div class="stage" style="justify-content:flex-start"><div class="u5h"><div class="uico">${u.ic}</div><div><h1>${esc(u.title)}</h1><div class="mut sm" style="margin-top:4px">${passed?'★ Läbitud, tunni test '+t.s+'%':learned?'Õpitud, tunni test on tegemata':(p>0?'Õpitud '+Math.round(p*100)+'%, jäänud ':'Kestab ')+'umbes '+Math.ceil(nw.length*0.9+2)+' minutit'}</div></div></div>
   <div class="card flat"><div class="cap">Pärast seda tundi oskad</div><div class="g5">${esc(GOALS[uid]||('rääkida teemal „'+u.title+'“'))}</div></div>
   <div class="card flat"><div class="cap" style="margin-bottom:2px">Tunni ülesehitus</div>
    ${stp(1,learned,'Õpi',learned?'Kõik 10 lauset on õpitud':'Kuulad 10 lauset, kordad järele, paned sõnadest kokku ja kirjutad',!learned)}
    ${stp(2,learned&&!due,'Korda',learned?(due?nEt(due,'lause ootab','lauset ootab')+' kordamist':'Praegu pole midagi korrata'):'Äpp toob laused õigel ajal tagasi, et need jääksid meelde',false)}
    ${stp(3,passed,'Tunni test',t?'Sinu parim tulemus on '+t.s+'%. Läbimiseks on vaja '+PASS+'%.':'10 küsimust ilma vihjeteta. Läbimiseks on vaja '+PASS+'%.',learned&&!passed)}</div>
   <div class="tipbox" style="margin:0 0 14px"><b>Reegel.</b> ${esc(u.tip)}</div>
   <details class="card flat fold"><summary><h3>Tunni laused</h3><span class="sm mut">${u.items.length} lauset</span></summary>${u.items.map(([et,en])=>`<div class="plan" style="padding:10px 0"><div class="grow"><div style="font-weight:650">${esc(en)}</div><div class="sm mut">${esc(et)}</div></div><button class="play" data-say="${esc(en)}" style="margin:0;padding:6px 10px">🔊</button></div>`).join('')}</details></div>
  <div class="ctrl">${learned?`<div class="grid2"><button class="btn sec" id="ust">Korda</button><button class="btn${passed?' sec':''}" id="utest">${passed?'Tee test uuesti':'Tee tunni test'}</button></div>`:`<button class="btn" id="ust">${p>0?'Jätka tundi':'Alusta tundi'}</button>`}</div>`;
  $('#sx').onclick=closeOv;$$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say));$('#ust').onclick=()=>{sfx.tap();learn()};const ub=$('#utest');if(ub)ub.onclick=()=>{sfx.tap();startTest(uid)}}

/* ---------- tunni test ja tasemeeksam ---------- */
function startTest(uid){const u=C.units.find(x=>x.id===uid);
  openSes('Tunni test „'+u.title+'“',testQ(shuffle(unitIds(u))),{mode:'test',perfectable:false,onDone:()=>{const sc=firstScore(),t=tst(),old=t[uid]?t[uid].s:0;t[uid]={s:Math.max(old,sc),d:ymd()};if(sc>=PASS&&old<PASS)addXP(20);save();
    testResult('Tunni test „'+u.title+'“',sc,()=>startTest(uid),sc>=PASS?null:()=>startUnit(uid,true))}})}
function testResult(title,sc,again,fix,cert){const ok=sc>=PASS;
  overlay(ok?'Läbitud':'Seekord jäi puudu',`<div class="res5"><div class="ring" style="--p:${sc};--c:var(${ok?'--ok':'--bad'});margin:0 auto"><i>${sc}%<small>vaja ${PASS}%</small></i></div><h2 style="margin:16px 0 6px">${esc(title)}</h2>
   <p class="mut">${ok?'Tubli töö! Tulemus läks sinu arengu alla kirja.':'Pole hullu. Vaata vead üle ja proovi uuesti.'}</p></div>
   ${[...new Set(ss.log.filter(x=>!x.ok).map(x=>x.id))].map(id=>ITEM[id]?`<div class="card flat"><div class="mut sm">${esc(ITEM[id].et)}</div><b>${esc(ITEM[id].en)}</b></div>`:'').join('')}
   ${cert?'<button class="btn" id="r5c">Vaata tunnistust</button>':''}${fix?'<button class="btn" id="r5f">Korda tundi</button>':''}<button class="btn sec" id="r5a" style="margin-top:10px">Tee uuesti</button><button class="btn ghost" id="r5x" style="margin-top:6px">Valmis</button>`);
  $('#r5a').onclick=again;$('#r5x').onclick=()=>{closeOv();render()};if(fix)$('#r5f').onclick=fix;if(cert)$('#r5c').onclick=cert;if(ok)sfx.win()}
function examIntro(L){const e=exm()[L],n=C.units.filter(u=>u.level===L).length;
  overlay('Tasemeeksam '+L,`<div class="u5h"><div class="uico">🎓</div><div><h1>${L} ${LVN[L]}</h1><div class="mut sm" style="margin-top:4px">${e?'Sinu parim tulemus on '+e.s+'%, tehtud '+dEt(e.d):'Eksam on veel tegemata'}</div></div></div>
   <div class="card flat"><div class="cap">Mida eksam kontrollib</div><div class="g5">${CEFR[L]}</div></div>
   <div class="card flat"><div class="plan"><div class="chk on">20</div><div class="grow"><b>20 küsimust</b><div class="sm mut">Küsimused tulevad selle taseme kõigist ${n} tunnist. Aega kulub umbes 10 minutit.</div></div></div>
    <div class="plan"><div class="chk on">✎</div><div class="grow"><b>Kirjutamine, lauseehitus, lüngad ja etteütlus</b><div class="sm mut">Vihjeid ei ole ja vastust teist korda proovida ei saa.</div></div></div>
    <div class="plan"><div class="chk on">%</div><div class="grow"><b>Läbimiseks on vaja ${PASS}%</b><div class="sm mut">Kui eksam läheb läbi, saad tunnistuse, mille võid printida või PDF-ina salvestada.</div></div></div></div>
   <div class="sm mut" style="margin-bottom:14px">Eksam ei muuda õpitud lausete seisu. Proovida võid ka siis, kui tase pole veel lõpuni õpitud.</div>
   <button class="btn" id="e5go">Alusta eksamit</button>${e&&e.s>=PASS?'<button class="btn sec" id="e5c" style="margin-top:10px">Vaata tunnistust</button>':''}`);
  $('#e5go').onclick=()=>startExam(L);const c=$('#e5c');if(c)c.onclick=()=>showCert(L)}
function startExam(L){let ids=[];C.units.filter(u=>u.level===L).forEach(u=>{ids=ids.concat(shuffle(unitIds(u)).slice(0,2))});ids=shuffle(ids).slice(0,20);
  const d=today();X5.snap={cards:new Set(Object.keys(S.cards)),mist:JSON.stringify(S.mist),sk:JSON.stringify(S.sk),day:[d.rev,d.ok,d.nw]};
  openSes('Tasemeeksam '+L,testQ(ids),{mode:'exam',perfectable:false,onDone:()=>{const sc=firstScore(),e=exm(),old=e[L]?e[L].s:0;if(!e[L]||sc>=old)e[L]={s:sc,d:ymd()};e[L].last=sc;e[L].attempt=ymd();
    const next=LEVELS[LEVELS.indexOf(L)+1];
    if(sc>=PASS&&next&&LEVELS.indexOf(S.level)<=LEVELS.indexOf(L)){S.level=next;S.startIdx=C.units.findIndex(u=>u.level===next)}
    if(sc>=PASS&&old<PASS)addXP(100);save();
    testResult('Tasemeeksam '+L+' '+LVN[L],sc,()=>startExam(L),null,sc>=PASS?()=>showCert(L):null)}})}
/* eksam ei tohi õpitud kaarte ega vigade loendit muuta: taasta seis, kui eksamisessioon sulgub */
const closeSes0=closeSes;closeSes=function(){if(X5.snap){for(const id of Object.keys(S.cards))if(!X5.snap.cards.has(id))delete S.cards[id];try{S.mist=JSON.parse(X5.snap.mist);S.sk=JSON.parse(X5.snap.sk);const d=today();[d.rev,d.ok,d.nw]=X5.snap.day}catch(e){}X5.snap=null;save()}closeSes0()};const clrU5=()=>{X5.uid=null};

/* ---------- tunnistus ---------- */
function showCert(L){const e=exm()[L];if(!e||e.s<PASS)return;const nm=USER&&!USER.guest&&USER.name?USER.name:'';
  overlay('Tunnistus',`<div class="cert"><div class="c-logo">London<b>Speak</b></div><div class="c-cap">Tunnistus</div>
   <div class="c-name">${nm?esc(nm):'<span class="mut">Nimi lisandub, kui lood konto</span>'}</div><div class="c-txt">on sooritanud inglise keele tasemeeksami</div><div class="c-lv">${L} ${LVN[L]}</div>
   <div class="c-txt">tulemusega <b>${e.s}%</b></div><div class="c-row"><span>${dEt(e.d)}</span><span>LS-${L}-${e.d.replace(/-/g,'')}-${String(USER&&USER.id||0).padStart(4,'0')}</span></div>
   <div class="c-note">See on LondonSpeaki kursuse sisemine tasemeeksam, mis põhineb Euroopa keeleõppe raamdokumendi tasemel ${L}. See ei ole ametlik riiklik ega rahvusvaheline keeleeksam.</div></div>
   <button class="btn" id="c5p">Prindi või salvesta PDF-ina</button>`);$('#c5p').onclick=()=>window.print()}

/* ---------- õppekava ja metoodika ---------- */
function showCourse(){const row=L=>{const us=C.units.filter(u=>u.level===L),done=us.filter(u=>unitProgress(u)>=1).length,ps=us.filter(u=>(tst()[u.id]||{}).s>=PASS).length,e=exm()[L];
    return `<div class="plan"><div class="chk ${e&&e.s>=PASS?'on':''}">${L}</div><div class="grow"><b>${LVN[L]}, ${us.length} tundi</b><div class="sm mut">${CEFR[L]}</div><div class="sm" style="margin-top:4px">Õpitud ${nEt(done,'tund','tundi')} ${us.length}-st. Tunni teste on tehtud ${ps}. Tasemeeksam ${e?e.s+'%':'on tegemata'}.</div></div></div>`};
  const m=(t,s)=>`<div class="plan"><div class="grow"><b>${t}</b><div class="sm mut">${s}</div></div></div>`;
  overlay('Õppekava ja metoodika',`<div class="card flat"><div class="cap">Kursus</div>${LEVELS.map(row).join('')}</div>
   <div class="card flat"><div class="cap">Kuidas iga tund on üles ehitatud</div>
    ${m('1. Õpi','Kuulad lauset eesti ja inglise keeles, kordad järele, paned sõnadest kokku ja kirjutad. Iga lausega teed mitu harjutust.')}
    ${m('2. Korda','Äpp toob lause tagasi just siis, kui see hakkab ununema. Algul päeva, siis nädala ja lõpuks kuu pärast.')}
    ${m('3. Tunni test','10 küsimust ilma vihjeteta. Läbimiseks on vaja '+PASS+'% ja alles siis saab tund tärni ★. Vead lähevad kordamisse.')}
    ${m('Tasemeeksam','Iga taseme lõpus on 20 küsimust kõigist tundidest. Kui eksam läheb läbi, saad tunnistuse.')}</div>
   <div class="card flat"><div class="cap">Põhimõtted</div>
    ${m('Terved laused, mitte üksiksõnad','Õpid lauseid, mida saad kohe kasutada. Grammatikareegel tuleb iga tunni juurde lühidalt ja koos näidetega.')}
    ${m('Rääkimine algusest peale','Harjutad hääldust, dialooge ja vestlust AI-ga, kes jätab sinu vead meelde ja kordab neid koos sinuga.')}
    ${m('Vähe ja iga päev','10 kuni 15 minutit päevas annab rohkem kui terve tund kord nädalas. Päeva plaan ütleb, mida täna teha.')}
    ${m('Mõõdetav areng','Tasemed A1 kuni C1 vastavad Euroopa keeleõppe raamdokumendi astmetele.')}</div>`)}

/* ---------- õpirada: taseme kirjeldus ja eksam; areng: testid ja tunnistused; avaleht: õppekava ---------- */
const I5=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC5={gram:I5('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/><path d="M9 8h6"/>'),dict:I5('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),story:I5('<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>'),exam:I5('<path d="m2.5 9 9.5-4.5L21.5 9 12 13.5z"/><path d="M6.5 11.5V16c1.5 1.5 3.5 2 5.5 2s4-.5 5.5-2v-4.5"/><path d="M21.5 9v5"/>')};
const vPath0=vPath;vPath=function(){const p=vPath0().replace('📖 Grammatika',IC5.gram+'Grammatika').replace('🔎 Sõnastik',IC5.dict+'Sõnastik').replace('📚 Lood',IC5.story+'Lood').split('<div class="path">');
  const jumps='<div class="jumps30">'+LEVELS.map(L=>`<button data-jump="${L}">${L}</button>`).join('')+'</div>';
  on('[data-jump]',el=>document.getElementById('lev'+el.dataset.jump)?.scrollIntoView({block:'start'}));
  return p.map((s,i)=>{if(!i)return s.replace('<div class="lvhead">',jumps+'<div class="lvhead">');const L=LEVELS[i-1],e=exm()[L],ok=e&&e.s>=PASS;
    return `<div class="lv5" id="lev${L}"><b>${L}</b><div class="grow sm mut">${CEFR[L]}</div><button class="play${ok?' ok5':''}" data-x5="exam:${L}">${IC5.exam}${e?'Tasemeeksam, '+e.s+'%':'Tasemeeksam'}</button></div><div class="path">`+s}).join('')};
const knowCard5=knowCard;knowCard=function(){const all=C.units.length,ps=C.units.filter(u=>(tst()[u.id]||{}).s>=PASS).length;
  return `<div class="sec-t"><h3>Testid ja tunnistused</h3><span class="sm mut">Läbimiseks on vaja ${PASS}%</span></div><div class="card">
   <div class="row" style="justify-content:space-between;margin-bottom:8px"><b>Tunni testid</b><span class="sm mut">${ps} läbitud ${all}-st</span></div><div class="bar"><i style="width:${ps/all*100}%"></i></div>
   <div class="ex5" style="margin-top:16px">${LEVELS.map(L=>{const e=exm()[L],ok=e&&e.s>=PASS;return `<button class="xb5${ok?' on':''}" data-x5="${ok?'cert':'exam'}:${L}"><b>${L} eksam</b><span>${e?e.s+'%'+(ok?', tunnistus olemas':''):'Tegemata'} ›</span></button>`}).join('')}</div></div>`+knowCard5()};
document.addEventListener('click',e=>{const el=e.target.closest('[data-x5]');if(!el)return;const [a,v]=el.dataset.x5.split(':');sfx.tap();
  if(a==='exam')examIntro(v);else if(a==='cert')showCert(v);else if(a==='course')showCourse()});
fetch('goals.json?v='+CV9+'').then(r=>r.json()).then(j=>{GOALS=j}).catch(()=>{});

/* vanast veast jäänud toore JSON-iga vestlusmullid: puhasta salvestatud vestlus enne avamist */
const startFriend5=window.startFriend;window.startFriend=function(sc){try{const k=LS+'.teacher30',h=JSON.parse(localStorage.getItem(k)||'[]');if(Array.isArray(h)){const c=h.filter(m=>!/^\s*\{?\s*(&quot;|")reply/.test(String(m&&m.text||'')));if(c.length!==h.length)localStorage.setItem(k,JSON.stringify(c))}}catch(e){}return startFriend5(sc)};

/* sama harjutus ei tule kaks korda järjest; testis ja eksamis on päises küsimuse number */
function dedupQ(q){q.forEach(x=>{const it=ITEM[x.id];if(it&&!/\s/.test(it.en.trim())&&(x.t==='build'||x.t==='gap'))x.t='type'});const ty=x=>x.t==='speak'&&!canSpeak()?(x.alt||'build'):x.t;for(let i=1;i<q.length;i++)if(q[i].id===q[i-1].id&&ty(q[i])===ty(q[i-1])){if(i+1<q.length){const x=q[i];q[i]=q[i+1];q[i+1]=x}else{q.splice(i,1);i--}}return q}
const openSes5=openSes;openSes=function(t,q,o){return openSes5(t,dedupQ(q),o)};
/* iga harjutuse juures selge tööjuhis: mida täpselt teha */
const HOW5={'Kuula ja vali':'Kuula ingliskeelset lauset ja vali selle õige tähendus.','Ehita lause':'Pane sõnad õigesse järjekorda.','Täida lünk':'Vali lünka sobiv sõna.','Kirjuta inglise keeles':'Tõlgi lause ja kirjuta see inglise keeles.','Ütle inglise keeles':'Vajuta mikrofoni ja ütle see lause inglise keeles.','Kuula ja kirjuta':'Kuula lauset ja kirjuta täpselt, mida kuulsid.'};
const shell5=shell;shell=function(a,b,k){shell5(a,b,k);const kd=$('#ses .kind'),hw=k==='Uus lause'?(canSpeak()?'Kuula lauset ja ütle see valjult järele.':'Kuula lauset ja loe see valjult kaasa.'):HOW5[k];if(kd&&hw)kd.insertAdjacentHTML('afterend','<div class="how5">'+hw+'</div>');
  const st=$('#ses .stage');if(st&&ss.title&&Q.length)st.insertAdjacentHTML('afterbegin','<div class="ctx5">'+esc(ss.title)+', '+Math.min(qi+1,Q.length)+'. '+(ss.mode==='test'||ss.mode==='exam'?'küsimus ':'harjutus ')+Q.length+'-st</div>');const cb=$('#ses .combo');if(cb&&ss.combo>=3&&ss.mode!=='test'&&ss.mode!=='exam')cb.textContent=ss.combo+' õiget järjest';
  const mc=$('#ses #mic');if(mc&&!$('#ml5'))mc.insertAdjacentHTML('afterend','<div class="sm mut" id="ml5" style="text-align:center;margin:-2px 0 10px">Vajuta ja räägi</div>');if(ss.mode==='test'||ss.mode==='exam'){const c=$('#ses .combo');if(c)c.textContent=''}};
/* eesti „ta“ on sootu: he/she, his/her loetakse võrdselt õigeks */
const SWG={he:'she',she:'he',"he's":"she's","she's":"he's",his:'her',himself:'herself',herself:'himself'};
const score5=score;score=function(t,alts,f){let r=score5(t,alts,f);const s=String(t).replace(/[A-Za-z']+/g,w=>{const v=SWG[w.toLowerCase()];return v?(w[0]===w[0].toUpperCase()?v[0].toUpperCase()+v.slice(1):v):w});if(s!==t){const r2=score5(s,alts,f);if(r2.sc>r.sc)r=r2}return r};

/* tunni sulgemise kinnitus äpi enda aknas (mitte brauseri confirm) */
confirmClose=function(){if(!(qi>0&&qi<Q.length))return closeSes();if($('#cf5'))return;const tx=ss.mode==='exam'||ss.mode==='test',d=document.createElement('div');d.id='cf5';
  d.style.cssText='position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:16px;padding-bottom:calc(16px + env(safe-area-inset-bottom))';
  d.innerHTML=`<div class="card" style="width:100%;max-width:520px;margin:0"><h3>Kas lõpetame ${ss.mode==='exam'?'eksami':ss.mode==='test'?'testi':'tunni'}?</h3><p class="mut" style="margin:6px 0 16px">${tx?'Pooleli jäänud katse tulemus ei lähe kirja.':'Senine edenemine jääb alles ja saad hiljem jätkata.'}</p><button class="btn" id="cf5n">${ss.mode==='exam'?'Jätka eksamit':ss.mode==='test'?'Jätka testi':'Jätka tundi'}</button><button class="btn ghost" id="cf5y" style="margin-top:8px">Lõpeta</button></div>`;
  document.body.appendChild(d);$('#cf5n').onclick=()=>d.remove();$('#cf5y').onclick=()=>{d.remove();closeSes()};d.onclick=e=>{if(e.target===d)d.remove()}};
/* seaded salvestuvad kohe muutmisel (salvestusnuppu pole) */
const SET5={lvl:v=>S.level=v,goal:v=>S.goal=+v,npd:v=>S.set.newPerDay=+v,ets:v=>S.set.etSpeed=+v,rate:v=>S.set.rate=+v,enl:v=>S.set.enLang=v,hfp:v=>S.set.hfPause=+v,thm:v=>{S.set.theme=v;applyTheme()},frs:v=>S.set.frStyle=v,
  frn:(v,el)=>{if(/^sam$/i.test(v.trim()))v='Mia';el.value=S.set.friend=(v.trim().replace(/[^\p{L} -]/gu,'')||'Mia').slice(0,20)},sfx:(v,el)=>S.set.sfx=el.checked,nom:(v,el)=>S.set.noMic=el.checked};
document.addEventListener('change',e=>{const el=e.target;if(!el||tab!=='me'||!el.closest||!el.closest('#app'))return;if(el.id==='rh')return pushSet(+el.value);const f=SET5[el.id];if(!f)return;f(el.value,el);save();toast('Salvestatud',1400)});

/* uue lause tutvustus: üks selge tegevus korraga – kuula, ütle järele, alles siis „Edasi“ */
IC5.snd=I5('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>');
function exIntro(s,it){const sp=canSpeak(),tip=s.tip?`<div class="tipbox" style="margin-top:16px"><b>Reegel.</b> ${esc(s.tip)}</div>`:'';
  shell(`<div class="in5"><div class="en">${enHtml(it.en)}</div><div class="et">${esc(it.et)}</div></div>
   <div class="ls5"><button class="play on5" id="pn">${IC5.snd}Kuula</button><button class="play" id="ps">Aeglaselt</button><button class="play" id="pe">Eesti keeles</button></div>
   <div class="xs dim" style="margin-top:12px">Puuduta sõna, et näha selle tähendust.</div>${tip}`,
   (sp?`<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic" aria-label="Ütle lause järele">${MIC}</button><div class="sm mut" id="ml5" style="text-align:center;margin:-2px 0 10px">Vajuta ja ütle lause järele</div>`:'')+`<button class="btn${sp?' ghost':''}" id="nx">${sp?'Ei saa praegu rääkida':'Edasi'}</button>`,'Uus lause');
  const seq=async()=>{if(await sayEt(it.et)){await sleep(200);await sayEn(it.en)}};
  $('#pe').onclick=()=>{stopAudio();sayEt(it.et)};$('#pn').onclick=()=>{stopAudio();sayEn(it.en)};$('#ps').onclick=()=>{stopAudio();sayEn(it.en,0.6)};
  let said=!sp;if(sp)$('#mic').onclick=async()=>{const r=await doMic(it.en);if(!r)return;said=true;sk('pron',r.sc);if(r.sc>=0.9){sfx.ok();addXP(1)}else sfx.tap();
    const n=$('#nx'),l=$('#ml5');if(n){n.className='btn';n.textContent='Edasi'}if(l)l.textContent=r.sc>=0.9?'Väga hea!':r.sc>=0.7?'Hästi öeldud.':'Proovi uuesti või liigu edasi.';
    if(r.sc>=0.7){const my=qi;if(n)n.textContent='Edasi…';setTimeout(()=>{if(my===qi&&$('#nx')&&!sesClosed()){addXP(1);next()}},1200)}};
  $('#nx').onclick=()=>{if(!said){sesNoMic=true;toast('Jätkame selles tunnis ilma mikrofonita.')}addXP(1);next()};if(S.set.autoplay)seq()}

/* test ja eksam: kohe tulemus (mitte „Tubli töö“ enne läbikukkumise teadet); tunni lõpus pakutakse testi */
const finish5=finish;finish=function(){if(ss.mode==='test'||ss.mode==='exam'){trackTime();const f=ss.onDone;closeSes();return f&&f()}
  const uid=X5.uid;finish5();const u=uid&&C.units.find(x=>x.id===uid),b=$('#fin');
  if(u&&b&&unitProgress(u)>=1&&!((tst()[uid]||{}).s>=PASS)){b.textContent='Tee tunni test';b.onclick=()=>{closeSes();startTest(uid)};
    b.insertAdjacentHTML('afterend','<button class="btn ghost" id="fin5" style="margin-top:8px">Teen hiljem</button>');$('#fin5').onclick=()=>{closeSes();ss.onDone&&ss.onDone()}}X5.uid=null};
/* väljamõeldud rivaalidega „liiga“ on eemaldatud */
leagueCard=function(){return ''};
/* vastuse kontroll: hi/hello ja artiklid ei tee õiget vastust valeks; puuduv eitus teeb vastuse alati valeks */
const NEG5=/\b(not|never|no|nobody|nothing|none)\b/g,ART5=/\b(a|an|the)\b/g;
const score6=score;score=function(t,alts,f){let r=score6(t,alts,f);if(!f)return r;const lo=x=>norm(x).join(' '),said=lo((alts&&alts[0])||''),tg=lo(t);
  if(r.sc<0.97){const eq=x=>x.replace(/\bhello\b/g,'hi').replace(ART5,'').replace(/\s+/g,' ').trim();if(eq(said)&&eq(said)===eq(tg))r=Object.assign({},r,{sc:0.97})}
  if(r.sc>=0.85&&(tg.match(NEG5)||[]).length!==(said.match(NEG5)||[]).length)r=Object.assign({},r,{sc:0.6});return r};

/* ===== v28: kirjaviga, õigekirja variandid, klaviatuur, mikrofoni varuvariant, kahe seadme liitmine ===== */
/* Briti ja Ameerika kirjapilt ning tavalised sünonüümid loetakse samaks sõnaks */
const EQ7={colour:'color',colours:'colors',favourite:'favorite',neighbour:'neighbor',neighbours:'neighbors',behaviour:'behavior',organise:'organize',organised:'organized',realise:'realize',realised:'realized',apologise:'apologize',recognise:'recognize',mum:'mom',mummy:'mom',yeah:'yes',yep:'yes',tv:'television',grey:'gray',cheque:'check',programme:'program',metre:'meter',litre:'liter',centre:'center',theatre:'theater',kilometre:'kilometer',travelling:'traveling',travelled:'traveled',cancelled:'canceled',jewellery:'jewelry',pyjamas:'pajamas',tyre:'tire',licence:'license',practise:'practice',defence:'defense',alright:'okay',till:'until'};
const can7=x=>norm(x).map(w=>EQ7[w]||w).join(' ');
const score8=score;score=function(t,alts,f){let r=score8(t,alts,f);if(r.sc>=0.999||!alts||!alts.length)return r;const ct=can7(t),ca=alts.map(can7);if(ct===norm(t).join(' ')&&ca.every((c,i)=>c===norm(alts[i]).join(' ')))return r;
  const r2=score8(ct,ca,f);if(r2.sc>r.sc){const k=Math.max(0,ca.indexOf(r2.said)),orig=norm(alts[k]);let n=0;r=Object.assign({},r2,{said:alts[k],ops:r2.ops.map(o=>o.t==='miss'?o:{t:o.t,w:orig[n++]||o.w})})}return r};
/* kirjutamisharjutused: üks vale täht = „Peaaegu – kirjaviga“, mitte viga; näitame, kus täht valesti läks */
function typed7(it,sKey,pre){const ta=$('#ta'),ck=$('#ck');if(!ta||!ck)return;ck.onclick=()=>{ta.blur();const v=ta.value,expected=sKey==='type'?translation30(it.en,v):it.en,r=score(expected,[v],true),r0=score(expected,[v],false),ok=r.sc>=0.85,typo=ok&&r0.sc<r.sc-1e-9&&r0.ops.some(o=>o.t!=='ok');
  sk(sKey,ok?1:0);result(ok,it,ok&&!typo&&r.sc>=0.97?3:ok?2:1,pre+`<div class="sm" style="margin-bottom:12px">Sinu vastus: ${opsHtml(typo?r0.ops:r.ops)}</div>`+(typo?'<div class="xs mut" style="margin:-6px 0 12px">Punasega märgitud sõnas on kirjaviga. Õige kirjapilt on üleval.</div>':''));
  if(typo){const h=$('#ses .sheet h3');if(h)h.textContent='Peaaegu – kirjaviga'}}}
const exType7=exType;exType=function(s,it){exType7(s,it);typed7(it,'type','')};
const exDict7=exDict;exDict=function(s,it){exDict7(s,it);typed7(it,'pick',`<div class="sm" style="margin-bottom:4px">${esc(it.et)}</div>`)};
/* mikrofon: kui kaks korda järjest midagi ei kuuldud, pakume kohe jätkamist ilma mikrofonita */
let nf7=0;const doMic7=doMic;doMic=async function(t){const l0=$('#ml5'),t0=l0&&l0.textContent;if(l0&&!rec)l0.textContent='Räägi nüüd. Lõpetan ise, kui vaikseks jääd.';const r=await doMic7(t);const l1=$('#ml5');if(l1&&l1===l0&&l1.textContent.startsWith('Räägi nüüd'))l1.textContent=t0;const h=$('#hd');if(r)nf7=0;else if(h&&/Ei kuulnud/.test(h.textContent)&&++nf7>=2&&!$('#nm7')){
  h.insertAdjacentHTML('afterend','<button class="btn ghost" id="nm7" style="margin:6px 0 10px">Jätka ilma mikrofonita</button>');$('#nm7').onclick=()=>{nf7=0;sesNoMic=true;toast('Jätkame selles tunnis ilma mikrofonita.');step()}}return r};
/* iPhone’i klaviatuur: hoiame sisestusvälja ja nupu klaviatuuri kohal */
if(window.visualViewport){const vv=visualViewport,de=document.documentElement,f=()=>{const kb=Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)),on=kb>80;de.style.setProperty('--kb',(on?kb:0)+'px');de.style.setProperty('--kt',(on?Math.max(0,Math.round(vv.offsetTop)):0)+'px');de.style.setProperty('--chat-height',vv.height+'px');de.classList.toggle('kb',on);if(on&&$('#cst')){requestAnimationFrame(()=>{const c=$('#cst');if(c)c.scrollTop=c.scrollHeight});return}
  if(on){const a=document.activeElement;if(a&&/INPUT|TEXTAREA/.test(a.tagName))setTimeout(()=>{try{a.scrollIntoView({block:'center'})}catch(e){}},60)}};vv.addEventListener('resize',f);vv.addEventListener('scroll',f)}
/* kaks seadet: serveri ja seadme seis liidetakse kaardi kaupa, keegi ei kirjuta teise edenemist üle */
function merge7(L,R){const cl=x=>JSON.parse(JSON.stringify(x||{})),lb=(L.updatedAt||0)>=(R.updatedAt||0),B=cl(lb?L:R),O=lb?R:L;
  for(const k of ['cards','days','badges','mist','tests','exams'])if(!B[k]||typeof B[k]!=='object'||Array.isArray(B[k]))B[k]={};
  for(const[id,c]of Object.entries(O.cards||{})){const b=B.cards[id];if(!b||(c.reps||0)>(b.reps||0)||((c.reps||0)===(b.reps||0)&&(c.last||0)>(b.last||0))){B.cards[id]=cl(c);if((O.mist||{})[id])B.mist[id]=O.mist[id];else delete B.mist[id]}}
  for(const[d,v]of Object.entries(O.days||{})){const b=B.days[d];if(!b)B.days[d]=cl(v);else for(const k in v)if(typeof v[k]==='number')b[k]=Math.max(b[k]||0,v[k])}
  for(const k in O.badges||{})if(!B.badges[k])B.badges[k]=O.badges[k];
  for(const k of ['tests','exams'])for(const[u,v]of Object.entries(O[k]||{}))if(!B[k][u]||((v&&v.s)||0)>((B[k][u]&&B[k][u].s)||0))B[k][u]=cl(v);
  const seen=new Set((B.myw=Array.isArray(B.myw)?B.myw:[]).map(w=>w.en+'|'+w.et));for(const w of O.myw||[])if(!seen.has(w.en+'|'+w.et))B.myw.push(cl(w));
  for(const k in O.sk||{})if(Array.isArray(O.sk[k])&&(!B.sk||!B.sk[k]||(O.sk[k][1]||0)>(B.sk[k][1]||0))){B.sk=B.sk||{};B.sk[k]=O.sk[k].slice()}
  B.onb=!!(L.onb||R.onb);return B}
const key7=o=>JSON.stringify([o.cards,o.days,o.badges,o.mist,o.tests,o.exams,o.myw,o.sk,o.set,o.onb,o.level]);
function adopt7(R,reboot){const before=key7(S),m=merge7(S,R);m.srv=R.updatedAt;m.updatedAt=R.updatedAt;S=hydrate(m);regMy();const need=key7(S)!==key7(hydrate(R));
  if(need)S.updatedAt=Math.max(Date.now(),(R.updatedAt||0)+1);localStorage.setItem(LS,JSON.stringify(S));if(need){clearTimeout(syncT);syncT=setTimeout(push,400)}
  if(key7(S)!==before&&sesClosed())reboot?boot2():render()}
push=async function(){if(!USER||USER.guest||!S.updatedAt)return;try{const sent=S.updatedAt,r=await apiPost('state',Object.assign({},S,{srv:S.srv||0}));
  if(r.status===409){const j=await r.json();if(j.newer)adopt7(j.newer,false)}else if(r.ok){S.srv=sent;localStorage.setItem(LS,JSON.stringify(S))}}catch(e){}};
pull=async function(){try{const r=await fetch('api.php?a=state',{cache:'no-store'});if(!r.ok)return;const j=await r.json();
  if(!j||!j.updatedAt){if(S.updatedAt)push();return}if(j.updatedAt===S.srv){if((S.updatedAt||0)>j.updatedAt)push();return}adopt7(j,true)}catch(e){}};
document.addEventListener('click',e=>{if(e.target.closest('[data-reload]'))location.reload()});
/* konto: e-post on valikuline; kui seda pole, saab selle Seadetes lisada parooli taastamiseks */
const accountCard8=accountCard;accountCard=function(){const h=accountCard8();return USER&&!USER.guest&&!USER.email?h.replace('<div class="grid2"','<div class="card flat sm" style="margin-top:14px"><b>Parooli taastamine</b><div class="mut" style="margin:4px 0 10px">Sul pole e-posti lisatud. Kui parool peaks ununema, ei saa me kontot taastada. Soovi korral lisa e-post siia.</div><div class="row"><input id="em8" type="email" inputmode="email" autocapitalize="none" placeholder="sinu@epost.ee" autocomplete="email"><button class="btn sec" id="es8" style="width:auto;flex:none">Lisa</button></div><div class="xs" id="vm8" style="margin-top:6px;min-height:16px"></div></div><div class="grid2"'):h};
document.addEventListener('click',async e=>{if(!e.target.closest('#es8'))return;const m=$('#vm8'),v=($('#em8').value||'').trim();if(!v)return;try{const j=await (await apiPost('email',{email:v})).json();if(j.ok){USER=Object.assign(USER,j.user);localStorage.setItem('ls.lastuser',JSON.stringify(USER));toast('E-post on lisatud.');render()}else{m.style.color='var(--bad)';m.textContent=j.msg||'E-posti lisamine ei õnnestunud. Proovi palun uuesti.'}}catch(x){m.textContent='Ühendus katkes. Proovi palun uuesti.'}});
/* sisselogimine ja registreerimine: ainult kasutajanimi ja parool; e-post valikuline */
const authScreen9=authScreen;authScreen=function(note){authScreen9(note);const ae=$('#ae'),ap=$('#ap');if(!ae||!ap)return;const reg=authMode==='register',le=$('label[for=ae]'),lp=$('label[for=ap]'),an=$('#an');
  if(reg){const ln=$('label[for=an]');if(ln)ln.textContent='Kasutajanimi';if(an){an.maxLength=30;an.autocomplete='username';an.setAttribute('autocapitalize','none');an.placeholder='näiteks mari'}
    lp.textContent='Parool, vähemalt 6 märki';ap.minLength=6;ae.required=false;le.textContent='E-post, kui soovid';ae.placeholder='vajalik ainult parooli taastamiseks';ap.after(le);le.after(ae);
    $('#amsg').insertAdjacentHTML('beforebegin','<div class="xs mut" style="margin-top:8px">Konto on kohe valmis ja kinnitada pole midagi vaja.</div>')}
  else{le.textContent='Kasutajanimi või e-post';ae.type='text';ae.inputMode='text';ae.autocomplete='username';const ml=$('#aml');if(ml)ml.textContent='Unustasin parooli'}};
if($('#af'))authScreen(($('#amsg')||{}).textContent||'');   // kui sisselogimisvaade jõudis enne selle faili laadimist ette, joonista uuesti
/* sama lause mitu korda päevas: õige vastus ei lükka kordamist iga korraga kaugemale (hindame kord päevas) */
const fsrs8=fsrs;fsrs=function(c,g,now=Date.now()){if(g>1&&c.reps&&c.last&&c.due>now&&ymd(new Date(c.last))===ymd(new Date(now)))return c;return fsrs8(c,g,now)};

// Tähenduselt samad tõlked. Etteütluses tuleb kuuldu täpselt kirja panna.
const translations30 = {
  'Hi, my name is Jack.':['Hello, I am Jack.','Hi, I am Jack.'],
  'Nice to meet you.':['Pleased to meet you.','It is nice to meet you.'],
  "I'm from Estonia.":['I come from Estonia.'],
  'Where are you from?':['Where do you come from?'],
  'What do you do?':['What do you do for a living?'],
  'I have my own company.':['I own a company.','I have my own business.'],
  'How are you doing?':['How are you?','How is it going?'],
  'Fine, thanks. And you?':['I am fine, thank you. How about you?','Good, thanks. And you?'],
  'What time is it?':['What is the time?'],
  "It's half past nine.":['It is nine thirty.'],
  "The meeting is at three o'clock.":['The meeting is at three.'],
  'Do you have a moment?':['Have you got a moment?','Do you have a minute?'],
  'I relax on the weekend.':['I relax at the weekend.'],
  "I'd like a coffee, please.":['Could I have a coffee, please?','Can I get a coffee, please?'],
  'Can I have the menu?':['Could I see the menu?','May I have the menu?'],
  'A table for two, please.':['Could we have a table for two, please?'],
  'What do you recommend?':['What would you recommend?'],
  "I'll have the chicken.":['I would like the chicken.'],
  'Is there Wi-Fi here?':['Do you have Wi-Fi here?'],
  'Can I have the bill, please?':['Could I get the check, please?','The bill, please.'],
  'Can I pay by card?':['Do you accept cards?','Can I pay with a card?'],
  'That was delicious.':['That was really tasty.'],
  'Could I get another water?':['Could I have another glass of water?'],
  'Is it far?':['Is it a long way?'],
  'Go straight and then turn left.':['Go straight ahead, then turn left.'],
  "It's opposite the bank.":['It is across from the bank.'],
  'Can I walk there?':['Can I get there on foot?'],
  'Could you show me on the map?':['Can you show me on the map?'],
  'How much is this?':['How much does this cost?'],
  'Do you have anything cheaper?':['Do you have something cheaper?'],
  "I'm just looking.":['I am just browsing.'],
  'Do you have this in a bigger size?':['Do you have this in a larger size?'],
  'Can I return it?':['Can I bring it back?'],
  'Do you give a discount?':['Do you offer a discount?'],
  'Where is the checkout?':['Where is the cash register?']
};
function translation30(target,value){
  const entered=can7(value);
  return (translations30[target]||[]).some(a=>can7(a)===entered)?value:target;
}
/* igal pool: viimati kõlanud ingliskeelset juttu saab ühe puudutusega aeglaselt korrata (tunnid, testid, vestlus, lood, dialoogid) */
let list9=[],end9=0,re9=false,slowT9=0;const sayEn9=sayEn;
function slow9(){if($('#sts')||$('.pl-ring')){const o=$('#slow9');o&&o.classList.remove('on');return}let b=$('#slow9');const dock=$('.lang30');if(b&&dock&&b.parentNode!==dock){dock.appendChild(b)}else if(b&&!dock&&b.parentNode!==document.body)document.body.appendChild(b);if(!b){b=document.createElement('button');b.id='slow9';b.className='slow9';b.type='button';b.textContent='Korda aeglaselt';(dock||document.body).appendChild(b);
    b.onclick=async e=>{e.stopPropagation();const l=list9.slice();if(!l.length)return;clearTimeout(slowT9);re9=true;b.classList.add('act');stopAudio();try{for(const x of l){if(!(await sayEn9(x,.6)))break}}finally{re9=false;b.classList.remove('act');slow9()}}}
  b.classList.add('on');clearTimeout(slowT9);slowT9=setTimeout(()=>b.classList.remove('on'),25000)}
sayEn=function(t,rate){const s=String(t||'').trim();if(s&&!re9){if($('#hdc')&&Date.now()-end9<1500&&list9.length<8)list9.push(s);else list9=[s];end9=Date.now()+6e4;slow9()}
  const p=sayEn9(t,rate);if(s&&!re9)p.then(()=>{end9=Date.now()});return p};
/* vaate vahetumisel (vestlus avaneb, tund sulgub, teine vaheleht) vana nupp ei jää ette */
let ctx9='';setInterval(()=>{const b=$('#slow9');if(!b)return;const c=($('.lang30')?'chat':$('#sts')||$('.pl-ring')?'story':$('#ovb')?'ov':$('#ses')&&!$('#ses').classList.contains('hide')?'ses':'app');
  if(c!==ctx9){if(ctx9)b.classList.remove('on');ctx9=c}b.classList.toggle('ov',c==='ov');const d=$('.lang30');if(d&&b.parentNode!==d)d.appendChild(b);else if(!d&&b.parentNode!==document.body)document.body.appendChild(b)},400);
/* rääkimisharjutus: õige vastuse järel liigub tund ise edasi (vale vastuse juures jääb õige vastus ette, kuni vajutad Edasi) */
const result9=result;result=function(ok,it,grade,extra){const s=Q[qi],my=qi;result9(ok,it,grade,extra);if(ok&&s&&s.t==='speak'&&canSpeak()){const c=$('#cont');if(c)c.textContent='Edasi…';setTimeout(()=>{const b=$('#cont');if(my===qi&&b&&!sesClosed())b.click()},1500)}};
/* valitud tunnihääl (mitte Heart): järgmiste lausete heli tehakse serveris ette valmis, et kuulamisel ei tekiks ooteaega */
const step9=step;step=function(){step9();const v=typeof lessonVoice==='function'?lessonVoice():'';if(!EN_READY||!v||v==='af_heart')return;
  for(let k=qi;k<Math.min(Q.length,qi+3);k++){const it=Q[k]&&ITEM[Q[k].id];if(!it||it.pf9===v)continue;it.pf9=v;const t=it.en.trim();fetch('api.php?a=tts&v=en&t='+encodeURIComponent(t.includes(' ')?t:t.toLowerCase())+'&voice='+v).catch(()=>{})}};
/* jagamine: link sõbrale (telefonis süsteemi jagamisleht, mujal kopeerib lingi) */
const accountCard10=accountCard;accountCard=function(){return accountCard10()+'<div class="card"><h3>Jaga LondonSpeaki</h3><div class="sm mut" style="margin:6px 0 14px">Saada link sõbrale. Ta saab kohe ilma kontota proovida.</div><button class="btn sec" id="shr9" type="button">Jaga linki</button></div>'};
document.addEventListener('click',async e=>{if(!e.target.closest('#shr9'))return;const url=location.origin+location.pathname,d={title:'LondonSpeak',text:'Õpi inglise keelt rääkides. Proovi LondonSpeaki.',url};
  try{if(navigator.share){await navigator.share(d);return}await navigator.clipboard.writeText(url);toast('Link on kopeeritud.')}catch(x){if(x&&x.name==='AbortError')return;prompt9(url)}});
function prompt9(url){toast('Link: '+url,6000)}
