'use strict';
/* LondonSpeak v2 */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ymd=(d=new Date())=>d.toLocaleDateString('sv-SE');
const DAY=864e5,rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function toast(m,ms=2400){const t=$('#toast');t.innerHTML=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),ms)}
const MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

/* ============ state ============ */
let LS='londonspeak.v1',USER=null,CSRF='',AI_ON=false;const uname=()=>USER?USER.name.trim().split(/\s+/)[0]:'';
const apiPost=(a,b)=>fetch('api.php?a='+a,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':CSRF},body:JSON.stringify(b)});
const DEF={v:2,updatedAt:0,onb:false,level:'A1',startIdx:0,goal:80,cards:{},days:{},badges:{},
  sk:{speak:[0,0],build:[0,0],pick:[0,0],type:[0,0],pron:[0,0]},mist:{},myw:[],frz:{n:0,used:{}},
  set:{etV:'mari',enV:'',enLang:'en-US',rate:0.95,etSpeed:1,autoplay:true,newPerDay:10,hfPause:1,sfx:true,noMic:false,theme:'auto',friend:'Mia',remind:-1,frV:'',frStyle:'teacher'}};
function hydrate(o){const cl=x=>JSON.parse(JSON.stringify(x)),s=Object.assign(cl(DEF),o||{});s.set=Object.assign(cl(DEF.set),(o&&o.set)||{});
  if(!s.set.friend||/^sam$/i.test(s.set.friend.trim()))s.set.friend='Mia';
  s.sk=Object.assign(cl(DEF.sk),(o&&o.sk)||{});
  for(const k of ['cards','days','badges','mist'])if(!s[k]||Array.isArray(s[k]))s[k]=Object.assign({},s[k]||{});
  if(!Array.isArray(s.myw))s.myw=[];if(o&&!('onb' in o)&&Object.keys(s.days).length)s.onb=true;return s}
let S=hydrate(null);
let syncT;
function save(){S.updatedAt=Date.now();localStorage.setItem(LS,JSON.stringify(S));clearTimeout(syncT);syncT=setTimeout(push,1500)}
async function push(){try{const r=await apiPost('state',S);
  if(r.status===409){const j=await r.json();if(j.newer){S=hydrate(j.newer);localStorage.setItem(LS,JSON.stringify(S));if(sesClosed())render()}}}catch(e){}}
async function pull(){try{const r=await fetch('api.php?a=state',{cache:'no-store'});if(!r.ok)return;const j=await r.json();
  if(j&&j.updatedAt>(S.updatedAt||0)){S=hydrate(j);regMy();localStorage.setItem(LS,JSON.stringify(S));if(sesClosed())boot2()}
  else if((S.updatedAt||0)>((j&&j.updatedAt)||0))push()}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(syncT);if(S.updatedAt)push()}else pull()});
const today=()=>S.days[ymd()]||(S.days[ymd()]={xp:0,rev:0,nw:0,ok:0,sec:0,talk:0});
function addXP(n){const d=today();d.xp+=n;save();const h=$('#xpnow');if(h)h.textContent=d.xp}
function streak(){let n=0,d=new Date();if(!(S.days[ymd(d)]?.xp>0))d=new Date(d-DAY);while(S.days[ymd(d)]?.xp>0){n++;d=new Date(d-DAY)}return n}
const sk=(k,v,n=1)=>{S.sk[k][0]+=v;S.sk[k][1]+=n};

/* ============ FSRS-4.5 ============ */
const W=[0.4072,1.1829,3.1262,15.4722,7.2102,0.5316,1.0651,0.0234,1.616,0.1544,1.0824,1.9813,0.0953,0.2975,2.2042,0.2407,2.9466,0.5034,0.6567];
const F=19/81,DEC=-0.5,cD=d=>Math.min(10,Math.max(1,d)),D0=g=>cD(W[4]-W[5]*(g-3));
const Rnow=(c,now=Date.now())=>c&&c.s?Math.pow(1+F*Math.max(0,(now-c.last)/DAY)/c.s,DEC):0;
function fsrs(c,g,now=Date.now()){
  if(!c.s){c.s=W[g-1];c.d=D0(g);c.reps=1;c.lapses=g===1?1:0}
  else{const R=Rnow(c,now);
    if(g===1){c.s=Math.max(0.1,W[11]*Math.pow(c.d,-W[12])*(Math.pow(c.s+1,W[13])-1)*Math.exp(W[14]*(1-R)));c.lapses=(c.lapses||0)+1}
    else c.s=c.s*(Math.exp(W[8])*(11-c.d)*Math.pow(c.s,-W[9])*(Math.exp(W[10]*(1-R))-1)*(g===2?W[15]:1)*(g===4?W[16]:1)+1);
    c.d=cD(W[7]*D0(4)+(1-W[7])*(c.d-W[6]*(g-3)));c.reps=(c.reps||0)+1}
  c.last=now;c.due=g===1?now+10*60e3:now+Math.max(1,Math.round(c.s*(g===2?0.8:1)))*DAY;return c}

/* ============ content ============ */
let C={units:[],dialogs:[],sounds:[]},ITEM={};
const LEVELS=['A1','A2','B1','B2','C1'],LVN={A1:'Algaja',A2:'Põhitase',B1:'Iseseisev',B2:'Edasijõudnu',C1:'Vilunud'};const sIdx=()=>Math.max(0,C.units.findIndex(u=>u.level===S.level));
const UICON=['👋','🕐','☀️','☕','🗺️','🛍️','🏠','🌦️','⏪','⏩','✈️','🏨','📞','📅','💬','🩺','💼','👥','✉️','⚖️','✅','🔀','⚠️','🤝','⚡','📈','🎤','🧩','🎩','🕊️'];
const CV9=((document.querySelector('script[src*="app.js"]')||{}).src||'').split('v=')[1]||'1';
let G={};async function loadContent(){const [c,g]=await Promise.all([fetch('content.json?v='+CV9).then(r=>r.json()),fetch('glossary.json?v='+CV9).then(r=>r.json()).catch(()=>({}))]);C=c;G=g;for(const f of ['content2','content3'])try{const c2=await fetch(f+'.json?v='+CV9).then(r=>r.json());C.units=C.units.concat(c2.units)}catch(e){}C.units.sort((x,y)=>x.id<y.id?-1:1);
  C.units.forEach((u,ui)=>{u.idx=ui;u.items.forEach((it,i)=>{ITEM[u.id+':'+i]={id:u.id+':'+i,et:it[0],en:it[1],unit:u,ui}})})}
const MYU={id:'my',level:'A2',title:'Minu sõnad',tip:'',idx:0,items:[]};
function regMy(){(S.myw||[]).forEach((w,i)=>{ITEM['my:'+i]={id:'my:'+i,et:w.et,en:w.en,unit:MYU,ui:0}})}
const unitIds=u=>u.items.map((_,i)=>u.id+':'+i);
const unitProgress=u=>unitIds(u).filter(id=>S.cards[id]).length/u.items.length;
function unitStars(u){if(unitProgress(u)<1)return 0;const ss=unitIds(u).map(id=>S.cards[id].s||0);const m=ss.reduce((a,b)=>a+b,0)/ss.length;return m>=30?3:m>=7?2:1}
const dueIds=()=>{const now=Date.now();return Object.entries(S.cards).filter(([id,c])=>c.due<=now&&ITEM[id]).sort((a,b)=>a[1].due-b[1].due).map(x=>x[0])};
function frontier(){let f=sIdx();C.units.forEach((u,i)=>{const p=unitProgress(u);if(p>=1)f=Math.max(f,i+1);else if(p>0)f=Math.max(f,i)});return Math.min(f,C.units.length-1)}
function curUnit(){for(let i=sIdx();i<C.units.length;i++)if(unitProgress(C.units[i])<1)return C.units[i];return C.units.find(u=>unitProgress(u)<1)}
function nextNewIds(n){const out=[];const st=curUnit()?curUnit().idx:0;for(let k=0;k<C.units.length&&out.length<n;k++){const u=C.units[(st+k)%C.units.length];
  for(const id of unitIds(u)){if(!S.cards[id]&&out.length<n)out.push(id)}}return out}
const WORDRE=/[a-z']+/g;
function knownWords(){const set=new Set();Object.keys(S.cards).forEach(id=>{const it=ITEM[id];if(it&&S.cards[id].s>=1)(it.en.toLowerCase().match(WORDRE)||[]).forEach(w=>set.add(w))});return set.size}
function levelInfo(){const m={};for(const L of LEVELS){const ids=C.units.filter(u=>u.level===L).flatMap(unitIds);m[L]=ids.filter(id=>S.cards[id]&&S.cards[id].s>=3).length/ids.length}
  let cur=LEVELS.find(L=>m[L]<0.8)||'C1';const ci=LEVELS.indexOf(cur);
  const base=Math.max(ci,LEVELS.indexOf(S.level));const L=LEVELS[base];return {level:L,next:LEVELS[base+1]||'C2',pct:Math.round(m[L]*100),m}}

/* ============ audio / sfx / haptics ============ */
const AU=$('#au');let voices=[],AC=null;
function loadVoices(){try{voices=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang))}catch(e){}}
if('speechSynthesis' in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices}
function bestVoice(){if(S.set.enV){const v=voices.find(v=>v.name===S.set.enV);if(v)return v}
  const want=S.set.enLang.toLowerCase(),pool=voices.filter(v=>v.lang.toLowerCase().replace('_','-')===want),all=pool.length?pool:voices;
  for(const re of [/premium/i,/enhanced/i,/natural/i,/neural/i,/siri/i,/google/i,/samantha|daniel|ava|zoe|serena|evan|aria|jenny|sonia|ryan|libby/i]){const v=all.find(v=>re.test(v.name));if(v)return v}return all[0]}
function silent9(){const n=400,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,t)=>{for(let i=0;i<4;i++)v.setUint8(o+i,t.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
let unlocked=false,ulN=0;function unlock(){if(ulN++<3)try{if(!speechSynthesis.speaking){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}}catch(e){}
  if(unlocked)return;unlocked=true;try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}
  try{const a=$('#au');if(a&&!a.src){a.src=silent9();const p=a.play();p&&p.catch&&p.catch(()=>{})}}catch(e){}}
['touchend','click'].forEach(ev=>document.addEventListener(ev,()=>{if(ulN<3)unlock()},{passive:true}));
function tone(seq){if(!S.set.sfx||!AC)return;try{AC.resume();let t=AC.currentTime;for(const [f,d,v=.12] of seq){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);t+=d*.6}}catch(e){}}
const sfx={ok:()=>{tone([[880,.12],[1320,.22]]);buzz(12)},bad:()=>{tone([[220,.18,.1],[185,.26,.1]]);buzz([30,40,30])},win:()=>{tone([[523,.14],[659,.14],[784,.14],[1047,.4]]);buzz([20,30,20,30,60])},tap:()=>buzz(6)};
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
const etUrl=t=>'api.php?a=tts&f=16&v='+encodeURIComponent(S.set.etV)+'&s='+S.set.etSpeed+'&t='+encodeURIComponent(t);
const pref=new Set();function prefetch(t){const u=etUrl(t);if(pref.has(u))return;pref.add(u);fetch(u).catch(()=>pref.delete(u))}
let playTok=0;
function stopAudio(){playTok++;try{AU.pause()}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
function sayEt(t){return new Promise(res=>{const tok=playTok;AU.onended=AU.onerror=()=>res(tok===playTok);AU.src=etUrl(t);AU.play().catch(()=>res(false));setTimeout(()=>res(false),20000)})}
function sayEn(t,rate){return new Promise(res=>{if(!('speechSynthesis' in window))return res(false);const tok=playTok;try{speechSynthesis.cancel()}catch(e){}
  const u=new SpeechSynthesisUtterance(t);const v=bestVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang=S.set.enLang;u.rate=rate||S.set.rate;
  let done=false;const fin=()=>{if(!done){done=true;res(tok===playTok)}};u.onend=fin;u.onerror=fin;speechSynthesis.speak(u);setTimeout(fin,4000+t.length*150)})}

/* ============ speech recognition + scoring ============ */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
let micDead=false;const canSpeak=()=>(!!SR||srvMic())&&!S.set.noMic&&!sesNoMic&&!micDead;
function listen(onI){return new Promise(res=>{if(!SR)return res(null);stopAudio();const r0=rec=new SR();r0.lang=S.set.enLang;r0.interimResults=true;r0.maxAlternatives=4;r0.continuous=false;
  let fin=[],last='',wd=0,cap=0,dn=false;const end=()=>{if(dn)return;dn=true;clearTimeout(wd);clearTimeout(cap);if(rec===r0)rec=null;if(recEnd===end)recEnd=null;res(fin.length?fin:(last?[last]:[]))};recEnd=end;
  r0.onresult=e=>{const r=e.results[e.results.length-1];last=r[0].transcript;onI&&onI(last);if(r.isFinal)fin=Array.from(r).map(a=>a.transcript);clearTimeout(wd);wd=setTimeout(()=>{try{r0.stop()}catch(e){}},1300)};
  r0.onerror=e=>{const m={'not-allowed':'Mikrofon on keelatud. Luba see brauseri seadetes või jätka ilma rääkimata.','service-not-allowed':'See brauser ei luba sind kuulata. Jätkame ilma rääkimata.','audio-capture':'Mikrofoni ei leitud. Jätkame ilma rääkimata.'}[e.error];if(m){micDead=true;toast(m)}else if(e.error==='network')toast('Sinu kuulamiseks on vaja internetiühendust.')};
  r0.onend=end;cap=setTimeout(()=>{try{r0.abort()}catch(e){}end()},12000);try{r0.start()}catch(e){end()}})}
let recEnd=null;function stopListen(){try{rec&&rec.abort()}catch(e){}const f=recEnd;recEnd=null;f&&f()}
const ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),TENS='_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function n2w(n){n=+n;if(n<20)return ONES[n];if(n<100)return TENS[Math.floor(n/10)]+(n%10?' '+ONES[n%10]:'');if(n<1000)return ONES[Math.floor(n/100)]+' hundred'+(n%100?' '+n2w(n%100):'');if(n<1e6)return n2w(Math.floor(n/1000))+' thousand'+(n%1000?' '+n2w(n%1000):'');return String(n)}
const CONTR={"i'm":"i am","you're":"you are","we're":"we are","they're":"they are","he's":"he is","she's":"she is","it's":"it is","that's":"that is","what's":"what is","there's":"there is","here's":"here is","let's":"let us","i'll":"i will","you'll":"you will","we'll":"we will","he'll":"he will","she'll":"she will","they'll":"they will","it'll":"it will","i'd":"i would","you'd":"you would","we'd":"we would","he'd":"he would","i've":"i have","you've":"you have","we've":"we have","they've":"they have","don't":"do not","doesn't":"does not","didn't":"did not","can't":"can not","cannot":"can not","won't":"will not","isn't":"is not","aren't":"are not","wasn't":"was not","haven't":"have not","hasn't":"has not","wouldn't":"would not","shouldn't":"should not","couldn't":"could not","how's":"how is","where's":"where is","who's":"who is","ok":"okay"};
function norm(s){s=String(s).toLowerCase().replace(/[’`´]/g,"'").replace(/(\d+)%/g,'$1 percent').replace(/€/g,' euros ').replace(/wi-?fi/g,'wifi').replace(/-/g,' ');
  s=s.replace(/\d+(\.\d+)?/g,m=>m.includes('.')?m.split('.').map(n2w).join(' point '):n2w(m));
  return s.replace(/[^a-z' ]/g,' ').split(/\s+/).filter(Boolean).flatMap(w=>(CONTR[w]||w.replace(/^'+|'+$/g,'')).split(' ')).filter(Boolean)}
function lev(a,b){const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]}
function align(a,b,fuzzy){const eq=(x,y)=>x===y||(fuzzy&&x.length>3&&lev(x,y)<=1);const n=a.length,m=b.length,d=Array.from({length:n+1},(_,i)=>Array(m+1).fill(0));
  for(let i=0;i<=n;i++)d[i][0]=i;for(let j=0;j<=m;j++)d[0][j]=j;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(eq(a[i-1],b[j-1])?0:1));
  const ops=[];let i=n,j=m;while(i>0||j>0){if(i>0&&j>0&&d[i][j]===d[i-1][j-1]+(eq(a[i-1],b[j-1])?0:1)){ops.unshift(eq(a[i-1],b[j-1])?{t:'ok',w:b[j-1]}:{t:'bad',w:b[j-1]});i--;j--}
    else if(i>0&&d[i][j]===d[i-1][j]+1){ops.unshift({t:'miss',w:a[i-1]});i--}else{ops.unshift({t:'bad',w:b[j-1]});j--}}return {dist:d[n][m],ops}}
function score(target,alts,fuzzy){const T=norm(target);let best={sc:0,ops:[],said:''};
  for(const s of alts||[]){const al=align(T,norm(s),fuzzy);const sc=Math.max(0,1-al.dist/Math.max(T.length,1));if(sc>best.sc||!best.said)best={sc,ops:al.ops,said:s}}return best}
const opsHtml=ops=>ops.map(o=>`<span class="w ${o.t}">${esc(o.w)}</span>`).join(' ');
/* tap-a-word sõnastik */
function enHtml(t){return String(t??'').split(/([A-Za-z]+(?:['’][A-Za-z]+)*(?:-[A-Za-z]+)*)/).map((p,i)=>i%2?`<span class="tw" data-w="${esc(p.replace(/’/g,"'"))}">${esc(p)}</span>`:esc(p)).join('')}
function gloss(w){const l=w.toLowerCase();return G[l]||G[l.replace(/'s$/,'')]||G[l.split('-')[0]]||(l.endsWith('s')&&G[l.slice(0,-1)])||null}
document.addEventListener('click',e=>{const t=e.target.closest('.tw');const old=$('#pop');
  if(!t){if(old&&!e.target.closest('#pop'))old.remove();return}e.stopPropagation();if(old)old.remove();
  const w=t.dataset.w,g=gloss(w),r=t.getBoundingClientRect();const p=document.createElement('div');p.id='pop';p.className='pop';
  p.innerHTML=`<div class="row"><b style="font-size:18px">${esc(w)}</b><button class="play" id="popp" style="margin:0 0 0 auto;padding:5px 10px">🔊</button></div><div style="margin-top:4px" class="bdx">${esc(g||'Seda sõna pole põhisõnastikus.')}</div>${g?'':'<button class="play" id="popd" style="margin:8px 0 0">Otsi sõnastikust</button>'}`;
  document.body.appendChild(p);if(!g&&window.bdLook)bdLook(w).then(x=>{const e=p.querySelector('.bdx');if(x&&e)e.textContent=x});const pw=Math.min(280,innerWidth-24);p.style.width=pw+'px';p.style.left=Math.max(12,Math.min(innerWidth-pw-12,r.left+r.width/2-pw/2))+'px';
  const below=r.bottom+10,ph=p.offsetHeight;p.style.top=(below+ph>innerHeight-20?r.top-ph-10:below)+'px';
  const pd=$('#popd');if(pd)pd.onclick=ev=>{ev.stopPropagation();p.remove();stopAudio();showDict(w.toLowerCase())};$('#popp').onclick=ev=>{ev.stopPropagation();sayEn(w,0.85)};sayEn(w,0.85);buzz(5)},true);

/* ============ achievements ============ */
const BADGES=[
 ['first','🌱','Esimene tund',s=>Object.keys(s.cards).length>0],['s3','📅','3 päeva järjest',()=>streak()>=3],['s7','📅','7 päeva järjest',()=>streak()>=7],['s30','🏆','30 päeva järjest',()=>streak()>=30],
 ['c50','📘','50 lauset',s=>Object.keys(s.cards).length>=50],['c150','📚','150 lauset',s=>Object.keys(s.cards).length>=150],['c300','🎓','Kõik laused õpitud',s=>C.units.length>0&&Object.keys(s.cards).filter(k=>ITEM[k]&&!k.startsWith('my:')).length>=C.units.length*10],
 ['xp1k','⚡','1000 punkti',s=>Object.values(s.days).reduce((a,d)=>a+d.xp,0)>=1000],['talk','💬','Esimene vestlus',s=>Object.keys(s.cards).some(k=>k.startsWith('dlg:'))||s.sk.chat>0],
 ['perfect','💎','Veatu tund',s=>!!s.badges._perfect],['pron','👄','Häälduse meister',s=>C.sounds.every(x=>s.cards['snd:'+x.id])],['b1','🚀','Tase B1',()=>levelInfo().level>='B1']];
function checkBadges(){const got=[];for(const [id,ic,name,fn] of BADGES){if(!S.badges[id]&&fn(S)){S.badges[id]=Date.now();got.push(name)}}if(got.length){save();setTimeout(()=>{sfx.win();toast('Said uue saavutuse „'+got.join('“ ja „')+'“.',3500)},600)}}

/* ============ router ============ */
let tab='home';
$$('#tabs button').forEach(b=>b.onclick=()=>{sfx.tap();tab=b.dataset.t;$$('#tabs button').forEach(x=>x.classList.toggle('on',x===b));render();scrollTo(0,0)});
let binds=[];const on=(sel,fn)=>binds.push([sel,fn]);
function render(){if(!S.onb)return onboarding();$('#tabs').classList.remove('hide');
  $('#app').innerHTML='<div class="view">'+({home:vHome,path:vPath,talk:vTalk,prog:vProg,me:vMe}[tab])()+'</div>';
  binds.forEach(([s,f])=>$$(s).forEach(el=>el.onclick=e=>{sfx.tap();f(el,e)}));binds=[]}
const sesClosed=()=>$('#ses').classList.contains('hide');
function header(home){const li=levelInfo();return `<div class="top"><div class="logo">London<b>Speak</b></div><div class="pills">${home?'':`<span class="pill pfire" title="Päeva järjest" aria-label="${streak()} päeva järjest"><svg class="pi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3-1-6 1-9z" fill="currentColor"/></svg>${streak()}</span><span class="pill pxp" title="Punkti täna" aria-label="${today().xp} punkti täna"><svg class="pi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z" fill="currentColor"/></svg><span id="xpnow">${today().xp}</span></span>`}<span class="pill lvl">${li.level}</span></div></div>`}

/* ============ onboarding ============ */
let OB={step:0,goal:80,ans:[],qs:[]};
function onboarding(){$('#tabs').classList.add('hide');const a=$('#app');const st=OB.step;
  const shell=(inner,foot)=>{scrollTo(0,0);a.innerHTML=`<div class="ob view"><div>${inner}</div><div style="margin-top:24px">${foot}</div></div>`};
  if(st===0){shell(`<div class="big">🇬🇧</div><h1>Tere, ${esc(uname())}!</h1><p class="mut" style="font-size:18px;margin-top:12px">LondonSpeak on sinu isiklik inglise keele treener. Õpid nii, nagu keelt päriselt kasutatakse, ehk kuulates ja rääkides.</p>
    <div class="optl">${[['🎧','Kuulad ja räägid päris lauseid'],['🧠','Kordad lauseid just siis, kui need hakkavad ununema'],['💬','Harjutad vestlust ja hääldust']].map(([e,t])=>`<div class="opt"><span class="e">${e}</span>${t}</div>`).join('')}</div>`,
    `<button class="btn" id="n">Alustame</button>`);$('#n').onclick=()=>{unlock();OB.step=1;onboarding()};return}
  if(st===1){const opts=[[50,'☕','10 minutit päevas','Rahulik tempo'],[80,'🚶','15 minutit päevas','Paras tempo'],[130,'🏃','25 minutit päevas','Kiire areng'],[200,'🚀','40 minutit päevas','Kiirkursus']];
    shell(`<div class="cap">1. samm 3-st</div><h1 style="margin-top:8px">Kui palju aega sul päevas on?</h1><div class="optl">${opts.map(([v,e,t,s])=>`<button class="opt ${OB.goal===v?'sel':''}" data-v="${v}"><span class="e">${e}</span><div class="grow">${t}<div class="sm mut">${s}</div></div></button>`).join('')}</div>`,
    `<button class="btn" id="n">Edasi</button>`);$$('[data-v]').forEach(b=>b.onclick=()=>{sfx.tap();OB.goal=+b.dataset.v;onboarding()});$('#n').onclick=()=>{OB.step=2;onboarding()};return}
  if(st===2){shell(`<div class="cap">2. samm 3-st</div><h1 style="margin-top:8px">Kui hästi sa inglise keelt oskad?</h1><div class="optl">
    <button class="opt" id="z"><span class="e">🌱</span><div class="grow">Alustan algusest<div class="sm mut">Alustame A1-st</div></div></button>
    <button class="opt" id="t"><span class="e">🎯</span><div class="grow">Määra mu tase testiga<div class="sm mut">12 küsimust, mis kohanduvad sinu vastustega</div></div></button></div>`,'');
    $('#z').onclick=()=>finishOB('A1');$('#t').onclick=()=>{OB.qs=[];OB.li=1;OB.tr=[];OB.ans=[];OB.step=3;onboarding()};return}
  if(st===3){const qi=OB.ans.length;if(qi>=12)return finishOB(catLevel(),{ok:OB.ans.filter(Boolean).length});
    const q=OB.qs[qi]||(OB.qs[qi]=catNext());
    shell(`<div class="row"><div class="prog"><i style="width:${qi/12*100}%"></i></div></div><div class="cap" style="margin-top:22px">Taseme määramine, ${qi+1}. küsimus 12-st</div>
     <h2 style="font-size:clamp(24px,6.5vw,30px);margin:10px 0 6px">${esc(q.en)}</h2><button class="play" id="pl">Kuula</button>
     <div class="choices" style="margin-top:18px">${q.opts.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o)}</button>`).join('')}<button class="choice" data-i="-1" style="color:var(--mut)">Ei tea</button></div>`,'');
    $('#pl').onclick=()=>sayEn(q.en);sayEn(q.en);
    $$('[data-i]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===q.ok;b.classList.add(ok?'ok':'sel');ok?sfx.ok():sfx.tap();OB.ans.push(ok);catStep(ok);setTimeout(onboarding,350)});return}}
function buildPlacement(){const qs=[];for(const L of LEVELS){const items=C.units.filter(u=>u.level===L).flatMap(u=>unitIds(u).map(id=>ITEM[id]));
  shuffle(items).slice(0,3).forEach(it=>{const dis=shuffle(items.filter(x=>x!==it)).slice(0,3).map(x=>x.et);const opts=shuffle([it.et,...dis]);qs.push({L,en:it.en,opts,ok:opts.indexOf(it.et)})})}return qs}
function finishOB(L,pts){S.level=L;S.goal=OB.goal;S.startIdx=Math.max(0,C.units.findIndex(u=>u.level===L));S.set.newPerDay=OB.goal>=130?15:10;
  const a=$('#app');scrollTo(0,0);a.innerHTML=`<div class="ob view"><div><div class="big">🎯</div><div class="cap">3. samm 3-st</div><h1 style="margin-top:8px">Alustad tasemelt ${L}</h1>
   <p class="mut" style="font-size:17px">Sinu plaan on valmis. Liigume rahulikult ja ehitame kindla põhja.${pts?` Testis vastasid õigesti ${Object.values(pts).reduce((a,b)=>a+b,0)} küsimusele 12-st.`:''}</p>
   <div class="card" style="margin-top:20px"><div class="plan"><div class="chk on">1</div><div class="grow"><b>Kordamine</b><div class="sm mut">Iga päev kordad varem õpitud lauseid, et need meelde jääksid</div></div></div>
   <div class="plan"><div class="chk on">2</div><div class="grow"><b>${S.set.newPerDay} uut lauset päevas</b><div class="sm mut">Kuulad, ütled järele, paned sõnadest kokku ja kirjutad</div></div></div>
   <div class="plan"><div class="chk on">3</div><div class="grow"><b>Rääkimine</b><div class="sm mut">Vestlus AI-ga, dialoogid ja hääldus</div></div></div></div>
   <div class="sm mut">Kui õpid iga päev, jõuad tasemele A2 umbes ${S.goal>=130?4:8} nädalaga ja tasemele B1 umbes ${S.goal>=130?3:5} kuuga.</div></div>
   <div style="margin-top:24px"><button class="btn" id="n">Alusta esimest tundi</button></div></div>`;
  $('#n').onclick=()=>{S.onb=true;save();render();const u=curUnit()||C.units[0];if(u)startUnit(u.id,true)}}

/* ============ views ============ */
let deferredPrompt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if(tab==='home'&&sesClosed())render()});
function installCard(){if(standalone||localStorage.getItem('ls.noinst'))return '';
  if(isIOS)return `<div class="card install"><div style="font-size:28px">📲</div><div class="grow"><b>Lisa avakuvale</b><div class="sm mut">Vajuta Safaris nuppu <b>Jaga</b> ja vali <b>Lisa avakuvale</b>. Siis avaneb LondonSpeak nagu päris äpp.</div></div><button class="x" id="ni">✕</button></div>`;
  if(deferredPrompt)return `<div class="card install"><div style="font-size:28px">📲</div><div class="grow"><b>Paigalda äpp</b><div class="sm mut">LondonSpeak tuleb sinu avakuvale ja töötab ka nõrga leviga.</div></div><button class="play" id="inst">Paigalda</button></div>`;return ''}
function weekBars(){const out=[];for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*DAY);out.push({x:S.days[ymd(d)]?.xp||0,t:i===0})}
  const L=['P','E','T','K','N','R','L'];const mx=Math.max(S.goal,...out.map(o=>o.x));
  return `<div class="bars">${out.map((o,i)=>{const d=new Date(Date.now()-(6-i)*DAY);return `<div><i class="${o.x>=S.goal?'on':''}" style="height:${Math.max(3,o.x/mx*100)}%"></i><span style="${o.t?'color:var(--acc)':''}">${L[d.getDay()]}</span></div>`}).join('')}</div>`}
const AIN=()=>esc(S.set.friend||'Mia'),AIT=()=>'Õpetaja '+AIN(),nEt=(n,a,b)=>n+' '+(n===1?a:b),utest=u=>((S.tests||{})[u.id]||{}).s>=80;
function vHome(){const t=today(),due=dueIds().length,p=Math.min(100,Math.round(t.xp/S.goal*100)),h=new Date().getHours(),greet=h<5?'Tere':h<11?'Tere hommikust':h<17?'Tere päevast':'Tere õhtust';
  const cu=curUnit(),nq=newQuota(),newDone=t.nw>=nq,mis=Object.keys(S.mist).filter(id=>ITEM[id]).length,sn=streak();
  const rv=Math.min(due,30),nn=newDone?0:nextNewIds(nq-t.nw).length,rest=rv+nn,done=p>=100||!rest,nx=nn||(rest?0:nextNewIds(6).length);
  const cnt=[rv?nEt(rv,'kordamine','kordamist'):'',nx?nEt(nx,'uus lause','uut lauset'):''].filter(Boolean).join(' ja ');
  const row=(id,ok,n,title,sub,act,bad)=>`<button class="plan" id="${id}"><div class="chk ${ok?'on':''}"${bad?' style="border-color:var(--bad);color:var(--bad)"':''}>${ok?'✓':n}</div><div class="grow"><b>${title}</b><div class="sm mut">${sub}</div></div>${act?'<span class="ch5">›</span>':''}</button>`;
  on('#go',()=>startDaily());on('#p1',()=>startReview());on('#mst',()=>startMistakes());on('#p2',()=>cu&&startUnit(cu.id));on('#p3',()=>$('[data-t=talk]').click());
  on('#ni',()=>{localStorage.setItem('ls.noinst',1);render()});on('#inst',async()=>{deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;render()});
  return header(1)+`
  <div class="card hero"><div class="row" style="position:relative;z-index:1"><div class="grow"><div class="mut sm">${greet}, ${esc(uname())}</div><h2 style="font-size:27px;margin:4px 0 8px">${p>=100?'Päeva eesmärk on täidetud':rest?'Tänane tund':'Tänane tund on tehtud'}</h2>
   <div class="mut sm">${nEt(t.xp,'punkt','punkti')} ${S.goal}-st${sn?', '+nEt(sn,'päev','päeva')+' järjest':''}</div></div><div class="ring" style="--p:${p}"><i>${p}%<small>eesmärgist</small></i></div></div>
   <div style="margin-top:18px;position:relative;z-index:1"><button class="btn cta5${done?' sec':''}" id="go"><span>${done?'Harjuta veel':t.rev?'Jätka tänast tundi':'Alusta tänast tundi'}</span>${cnt?`<small>${cnt}, umbes ${nEt(Math.max(1,Math.ceil(rv*.3+nx*.9)),'minut','minutit')}</small>`:''}</button></div></div>
  <div class="card day5"><div class="cap">Tänane plaan</div>
   ${row('p1',!due&&Object.keys(S.cards).length>0,1,'Kordamine',due?nEt(due,'lause ootab','lauset ootab')+' kordamist':Object.keys(S.cards).length?'Kõik on korratud':'Algab pärast esimest tundi',due)}
   ${mis?row('mst',0,'!','Vigade kordamine',nEt(mis,'lause','lauset')+', milles oled eksinud',1,1):''}
   ${row('p2',newDone,2,'Uued laused täna',cu?'Õpitud '+nEt(Math.min(t.nw,nq),'lause','lauset')+' '+nq+'-st, käsil on tund „'+esc(cu.title)+'“':'Kõik tunnid on õpitud',cu)}
   ${row('p3',t.talk>0,3,'Rääkimine',t.talk>0?'Täna tehtud':'Vestlus AI-ga, dialoog või hääldus',1)}</div>
  ${installCard()}${homeExtras()}${practiceGrid()}`}
function vPath(){let h=header()+'<div class="row"><div class="grow"><h1>Õpirada</h1><div class="mut" style="margin-top:6px">'+C.units.length+' tundi ja '+C.units.length*10+' lauset tasemest A1 kuni C1</div></div><div style="text-align:right"><button class="play" id="gram">📖 Grammatika</button><br><button class="play" data-act="dict">🔎 Sõnastik</button><br><button class="play" data-act="stories">📚 Lood</button></div></div>';on('#gram',()=>showGrammar());const cu=curUnit();
  for(const L of LEVELS){const us=C.units.filter(u=>u.level===L);const lp=us.reduce((a,u)=>a+unitProgress(u),0)/us.length;
    h+=`<div class="lvhead"><span class="b">${L}</span><div class="grow"><b>${LVN[L]}</b><div class="bar" style="margin-top:7px"><i style="width:${lp*100}%"></i></div></div><span class="sm mut">${Math.round(lp*100)}%</span></div><div class="path">`;
    us.forEach((u,k)=>{const i=u.idx,p=unitProgress(u),ok=p>=1&&utest(u),lock=false,isCur=cu&&u.id===cu.id,off=Math.round(Math.sin(k*1.05)*70);
      h+=`<div class="node ${isCur?'cur':ok?'done':p>=1?'lrn5':''}"><button class="nb" data-u="${u.id}"><span class="num30">${ok?'✓':String(k+1).padStart(2,'0')}</span><span class="grow"><b>${esc(u.title)}</b><small>${ok?'★ läbitud, test '+tst()[u.id].s+'%':p>=1?'Õpitud, test tegemata':p>0?'Pooleli, õpitud '+Math.round(p*100)+'%':isCur?'Alusta siit':'Ava tund'}</small></span><span aria-hidden="true">›</span></button></div>`});h+='</div>'}
  on('[data-u]',el=>startUnit(el.dataset.u));
  return h+'<div class="sm mut" style="text-align:center;margin-top:24px">Tärn ★ tähendab, et tund on õpitud ja tunni test tehtud vähemalt 80% peale.</div>'}
let talkSeg='ai';
function vTalk(){on('[data-seg]',el=>{talkSeg=el.dataset.seg;render()});on('[data-dlg]',el=>startDialog(el.dataset.dlg));on('[data-scn]',el=>startFriend(el.dataset.scn));on('#fr',()=>startFriend());on('#chooseVoice',()=>{vTab='fr';showVoices()});on('[data-snd]',el=>startSound(el.dataset.snd));
  const SC=window.SCL=[['☕','Small talk at a business conference','Tutvumine konverentsil'],['💼','Job interview for a manager position','Tööintervjuu'],['☀️','Selling solar panels to a hotel owner','Päikesepaneelide müük'],['🤝','Negotiating a price with a supplier','Hinnaläbirääkimine'],['🏨','Checking into a hotel in London','Hotell Londonis'],['🍽️','Ordering at a restaurant','Restoranis'],['📈','Explaining my company to an investor','Investorikohtumine'],['🗣️','Free conversation about my day','Räägi oma päevast'],['🎓','You are my teacher: explain my recent mistakes simply, with short Estonian help, and give me three short exercises one at a time','Õpetaja selgitab mu vigu'],['⚙️','Technical discussion between two engineers about a design problem, drawings and deadlines','Tehniline arutelu inseneriga'],['🎭','Friendly debate: you politely disagree with my opinion on a topic I choose','Väitlus'],['📖','Tell me a very short story at my level, then ask me questions about it one by one','Jutuvestmine']];
  const how=t=>`<div class="mut" style="margin-bottom:14px">${t}</div>`;let body='';
  if(talkSeg==='ai')body=`<div class="card hero voicehero"><div class="cap">Vestlus AI-ga</div><h2>${AIN()}</h2><p class="mut">Alusta eesti või inglise keeles. ${AIN()} kuulab, parandab vigu ja teeb lõpus kokkuvõtte.</p><button class="btn" id="fr">${practiceIcon30('snd')} Alusta vestlust</button><div class="xs mut">Rääkimiseks on vaja mikrofoni. Soovi korral võid ka kirjutada.</div><button class="play" id="chooseVoice">Kuula ja vali õpetaja hääl</button></div><div class="sec-t"><h3>Olukorrad</h3><span class="sm mut">Vestlus kindlas rollis</span></div>`+
    SC.map(([e,en,et])=>`<button class="lrow" data-scn="${esc(en)}"><div class="ico">${e}</div><div class="grow"><b>${et}</b></div><span class="mut">›</span></button>`).join('');
  else if(talkSeg==='snd')body=how('Siin on häälikud, millega eestlased kõige sagedamini eksivad. Kuula, ütle järele ja saad kohe hinnangu.')+
    C.sounds.map(s=>`<button class="lrow" data-snd="${s.id}"><div class="ico">${S.cards['snd:'+s.id]?'✓':'👄'}</div><div class="grow"><b>${esc(s.title)}</b><div class="sm mut">${nEt(s.pairs.length,'sõnapaar','sõnapaari')} ja ${nEt(s.sentences.length,'lause','lauset')}</div></div><span class="mut">›</span></button>`).join('');
  else body=how('Dialoog on ette kirjutatud. Näed eesti keeles, mida öelda, ja ütled selle inglise keeles.')+
    C.dialogs.map(d=>`<button class="lrow" data-dlg="${d.id}"><div class="ico">${S.cards['dlg:'+d.id]?'✓':d.level}</div><div class="grow"><b>${esc(d.title)}</b><div class="sm mut">Tase ${d.level}, sul on öelda ${nEt(d.turns.filter(t=>t.who==='you').length,'lause','lauset')}</div></div><span class="mut">›</span></button>`).join('');
  return header()+`<h1>Räägi</h1><div class="seg">${[['ai','Vestlus AI-ga'],['dlg','Dialoogid'],['snd','Hääldus']].map(([k,l])=>`<button data-seg="${k}" class="${talkSeg===k?'on':''}">${l}</button>`).join('')}</div>`+body}
function pctTxt(a){return a&&a[1]>=5?Math.round(a[0]/a[1]*100):null}
function vProg(){const li=levelInfo(),L=li.level,tot=Object.values(S.days).reduce((a,d)=>a+d.xp,0),mins=Math.round(Object.values(S.days).reduce((a,d)=>a+(d.sec||0),0)/60);
  const n=Object.keys(S.cards).filter(k=>ITEM[k]).length,ids=C.units.filter(u=>u.level===L).flatMap(unitIds),ln=ids.filter(id=>S.cards[id]).length,lp=Math.round(ln/ids.length*100),a=acc7();
  const skills=[['🗣️','Rääkimine',pctTxt(S.sk.speak),'var(--acc)'],['👂','Kuulamine',pctTxt(S.sk.pick),'var(--blue)'],['🧩','Lauseehitus',pctTxt(S.sk.build),'var(--vio)'],['✍️','Kirjutamine',pctTxt(S.sk.type),'var(--ok)'],['👄','Hääldus',pctTxt(S.sk.pron),'var(--bad)']];
  return header()+`<h1>Areng</h1>
  <div class="card hero" style="margin-top:16px"><div class="row" style="position:relative;z-index:1"><div class="ring" style="--p:${lp};width:96px;height:96px"><i style="width:78px;height:78px;font-size:24px">${L}<small>${lp}%</small></i></div>
   <div class="grow"><div class="cap">Sinu tase</div><h2 style="font-size:24px;margin:4px 0">${L} ${LVN[L]}</h2><div class="sm mut">Selle taseme ${ids.length} lausest on õpitud ${ln}. Järgmine tase on <b style="color:var(--tx)">${li.next}</b>.</div></div></div></div>
  <div class="kpis"><div class="kpi"><b>${streak()}</b><span>päeva järjest</span></div><div class="kpi"><b>${n}</b><span>lauset õpitud</span></div><div class="kpi"><b>${knownWords()}</b><span>sõna tead</span></div>
   <div class="kpi"><b>${mins}</b><span>minutit õpitud</span></div><div class="kpi"><b>${tot}</b><span>punkti kokku</span></div><div class="kpi"><b>${a==null?'–':Math.round(a*100)+'%'}</b><span>nädala täpsus</span></div></div>
  <div class="sec-t"><h3>Oskused</h3><span class="sm mut">Õigete vastuste osakaal</span></div>
  <div class="card">${skills.map(([e,nm,v,c])=>`<div class="skill"><div class="row"><span>${nm}</span><span class="${v==null?'mut':''}">${v==null?'–':v+'%'}</span></div><div class="bar"><i style="width:${v||0}%;background:${c}"></i></div></div>`).join('')}<div class="xs dim" style="margin-top:12px">Kriips tähendab, et seda oskust oled harjutanud vähem kui viis korda.</div></div>
  ${knowCard()}
  <div class="sec-t"><h3>See nädal</h3><span class="sm mut">Õppisid ${Object.keys(S.days).filter(d=>Date.now()-new Date(d)<7*DAY&&S.days[d].xp>0).length} päeval 7-st</span></div><div class="card">${weekBars()}</div>
  ${progLinks()}
  <details class="card fold"><summary><h3>Saavutused</h3><span class="sm mut">${Object.keys(S.badges).filter(k=>k[0]!=='_').length} kogutud ${BADGES.length}-st</span></summary><div class="badges" style="margin-top:14px">${BADGES.map(([id,ic,nm])=>`<div class="badge ${S.badges[id]?'':'off'}"><div class="bi">${ic}</div><span>${nm}</span></div>`).join('')}</div></details>`}
function vMe(){const sel=(id,opts,cur)=>`<select id="${id}">${opts.map(([v,l])=>`<option value="${v}" ${String(v)===String(cur)?'selected':''}>${l}</option>`).join('')}</select>`;
  const tg=(id,v)=>`<input type="checkbox" class="sw" id="${id}" ${v?'checked':''}>`;
  on('#exp',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='londonspeak-'+ymd()+'.json';a.click()});
  on('#imp',()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{S=hydrate(JSON.parse(await i.files[0].text()));save();toast('Andmed on imporditud.');render()}catch(e){toast('Seda faili ei õnnestunud lugeda. Vali LondonSpeakist eksporditud fail.',4000)}};i.click()});
  accountBinds();on('#rst',()=>{if(confirm('Kas kustutan kogu sinu edenemise? Seda ei saa tagasi võtta.')){S=hydrate({});save();render()}});on('#ob',()=>{S.onb=false;OB={step:1,goal:S.goal,ans:[],qs:[]};render()});
  return header()+`<h1>Seaded</h1><div class="mut" style="margin-top:6px">Muudatused salvestuvad kohe.</div>
  <div class="card" style="margin-top:16px"><h3>Õppimine</h3>
   <label class="f">Tase</label>${sel('lvl',LEVELS.map(l=>[l,l+' '+LVN[l]]),S.level)}
   <label class="f">Päeva eesmärk</label>${sel('goal',[[50,'Umbes 10 minutit, 50 punkti'],[80,'Umbes 15 minutit, 80 punkti'],[130,'Umbes 25 minutit, 130 punkti'],[200,'Umbes 40 minutit, 200 punkti']],S.goal)}
   <label class="f">Uusi lauseid päevas</label>${sel('npd',[[5,5],[10,10],[15,15],[20,20],[30,30]],S.set.newPerDay)}
   <label class="f swl"><span>Ilma mikrofonita, näiteks avalikus kohas</span>${tg('nom',S.set.noMic)}</label>
   <div style="margin-top:12px"><button class="play" id="ob">Määra tase uuesti</button></div></div>
  <div class="card"><h3>Välimus</h3>
   <label class="f">Teema</label>${sel('thm',[['auto','Seadme järgi'],['dark','Tume'],['light','Hele']],S.set.theme)}
   <label class="f swl"><span>Heliefektid ja värin</span>${tg('sfx',S.set.sfx)}</label></div>
  ${voicesCard()}
  <div class="card"><h3>AI-õpetaja</h3>
   <label class="f">Nimi</label><input id="frn" maxlength="20" value="${AIN()}">
   <label class="f">Iseloom</label>${sel('frs',STYLES,S.set.frStyle||'')}</div>
  ${pushCard()}
  ${accountCard()}
  <div class="card"><h3>Andmed</h3><div class="sm mut" style="margin:6px 0 14px">${USER&&USER.guest?'Demos edenemine ei säili ja iga külastus algab algusest. Loo konto, siis jääb kõik alles.':'Edenemine salvestub sinu kontole. Telefonis ja arvutis näed sama seisu.'}</div>
   <div class="grid3"><button class="btn sec" id="exp">Ekspordi</button><button class="btn sec" id="imp">Impordi</button><button class="btn sec" id="rst" style="color:var(--bad)">Nulli</button></div></div>
  <div class="sm dim" style="text-align:center;margin:20px 0">LondonSpeak</div>`}

/* ============ session engine ============ */
let Q=[],qi=0,ss={},sesNoMic=false;
function openSes(title,queue,opts={}){Q=queue;qi=0;sesNoMic=false;ss={title,log:[],mode:opts.mode||'',ok:0,tot:0,xp0:today().xp,start:Date.now(),t0:Date.now(),combo:0,best:0,mistakes:0,onDone:opts.onDone,perfectable:opts.perfectable!==false};
  $('#ses').classList.remove('hide');document.body.style.overflow='hidden';step()}
function trackTime(){if(ss.start){today().sec=(today().sec||0)+Math.min(3600,Math.round((Date.now()-ss.start)/1000));ss.start=0;save()}}
function closeSes(){stopAudio();stopListen();trackTime();$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow='';render();checkBadges()}
function confirmClose(){if(qi>0&&qi<Q.length&&!confirm('Kas lõpetame tunni? Senine edenemine jääb alles.'))return;closeSes()}
function shell(inner,ctrl,kind){const p=Q.length?Math.round(qi/Q.length*100):0;
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="prog"><i style="width:${p}%"></i></div><div class="combo">${ss.combo>=3?ss.combo+' õiget järjest':''}</div></div>
  <div class="stage">${kind?`<div class="kind"><span class="k">${kind}</span></div>`:''}${inner}</div><div class="ctrl" id="ctrl">${ctrl||''}</div>`;$('#sx').onclick=confirmClose}
const next=()=>{qi++;step()};
function step(){stopAudio();stopListen();if(qi>=Q.length)return finish();const s=Q[qi];for(let k=qi+1;k<Math.min(Q.length,qi+4);k++){const it=ITEM[Q[k].id];if(it)prefetch(it.et)}
  let t=s.t;if(t==='speak'&&!canSpeak())t=s.alt||'build';({intro:exIntro,speak:exSpeak,build:exBuild,pick:exPick,type:exType,gap:exGap,dict:exDict,cloze:window.exCloze||exGap}[t])(s,ITEM[s.id])}
function finish(){trackTime();const xp=today().xp-ss.xp0,acc=ss.tot?Math.round(ss.ok/ss.tot*100):100,min=Math.max(1,Math.round((Date.now()-(ss.t0||Date.now()))/60000));
  if(ss.perfectable&&ss.tot>=5&&ss.mistakes===0){S.badges._perfect=1;save()}sfx.win();
  $('#ses').innerHTML=`<div class="hd"></div><div class="stage done"><div class="big">${acc>=90?'🏆':acc>=70?'🎉':'💪'}</div><h1 style="margin:14px 0 6px">${acc>=90?'Suurepärane töö!':acc>=70?'Tubli töö!':'Hea pingutus!'}</h1>
   <div class="mut">${esc(ss.title)}</div><div class="kpis"><div class="kpi"><b style="color:var(--acc)">+${xp}</b><span>${xp===1?'punkt':'punkti'}</span></div><div class="kpi"><b style="color:var(--ok)">${acc}%</b><span>täpsus</span></div><div class="kpi"><b style="color:var(--blue)">${ss.best}</b><span>järjest õigesti</span></div></div>
   <div class="mut sm">Täna kokku ${nEt(today().xp,'punkt','punkti')} ${S.goal}-st, ${nEt(streak(),'päev','päeva')} järjest</div>${sumList()}</div><div class="ctrl"><button class="btn" id="fin">Valmis</button></div>`;
  $$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say));
  $('#fin').onclick=()=>{closeSes();ss.onDone&&ss.onDone()}}
function sumList(){const m=new Map();ss.log.forEach(x=>m.set(x.id,(m.get(x.id)??true)&&x.ok));if(!m.size)return '';
  return `<div class="card" style="text-align:left;margin-top:18px;max-height:34vh;overflow:auto"><div class="cap" style="margin-bottom:8px">Selles tunnis oli ${nEt(m.size,'lause','lauset')}</div>${[...m].map(([id,ok])=>{const it=ITEM[id];return `<div class="plan" style="padding:9px 0"><div class="chk ${ok?'on':''}" style="${ok?'':'border-color:var(--bad);color:var(--bad)'}">${ok?'✓':'!'}</div><div class="grow"><div style="font-weight:650">${esc(it.en)}</div><div class="sm mut">${esc(it.et)}</div></div><button class="play" data-say="${esc(it.en)}" style="margin:0;padding:6px 10px">🔊</button></div>`}).join('')}</div>`}
function result(ok,it,grade,extra=''){ // feedback sheet + FSRS
  ss.tot++;if(ok){ss.ok++;ss.combo++;ss.best=Math.max(ss.best,ss.combo);sfx.ok()}else{ss.combo=0;ss.mistakes++;sfx.bad()}
  const s=Q[qi];if(ss.mode==='exam'){if(it)ss.log.push({id:it.id,ok})}else if(s.t!=='intro'&&it){const c=S.cards[it.id]||{};const isNew=!c.reps;fsrs(c,grade);S.cards[it.id]=c;const d=today();d.rev++;if(ok)d.ok++;if(isNew)d.nw++;
    if(!ok){S.mist[it.id]=(S.mist[it.id]||0)+1}else if(S.mist[it.id]){if(--S.mist[it.id]<=0)delete S.mist[it.id]}
    ss.log.push({id:it.id,ok});
    if(!ok&&!s.again)Q.splice(Math.min(Q.length,qi+4),0,{t:s.t==='pick'?'build':s.t,id:it.id,again:1})}
  if(ss.mode!=='exam')addXP(ok?(ss.combo>=5?4:3):0);
  const praise=rnd(['Täpselt nii!','Õige!','Väga hea!','Tubli!','Just nii.','Täiesti õige.','See tuli hästi välja.','Suurepärane!','Nii see käibki.','Ilus töö.','Õigesti läks.','Hästi tehtud!']);
  const sh=document.createElement('div');sh.className='sheet '+(ok?'ok':'bad');
  sh.innerHTML=`<div class="in"><h3>${ok?(grade===2?'Peaaegu õige':praise):'Õige vastus on:'}</h3>${it?`<div class="ansl">${enHtml(it.en)} <button class="play" id="sp" style="margin:0 0 0 6px;padding:5px 10px">🔊</button></div>`:''}${extra}<button class="btn ${ok?'ok':'bad'}" id="cont">Edasi</button></div>`;
  $('#ses').appendChild(sh);const c=$('#ctrl');if(c)c.style.visibility='hidden';
  if(it){$('#sp').onclick=()=>sayEn(it.en);if(!ok||s.t==='pick'||s.t==='type')sayEn(it.en)}
  $('#cont').onclick=()=>{stopAudio();next()}}

function exIntro(s,it){const tip=s.tip?`<div class="tipbox"><b>Reegel.</b> ${esc(s.tip)}</div>`:'';
  shell(`<div class="en">${enHtml(it.en)}</div><div class="et">${esc(it.et)}</div><div class="xs dim" style="margin-top:8px">Puuduta sõna, et näha selle tähendust.</div>
   <div style="margin-top:14px"><button class="play" id="pe">Eesti keeles</button><button class="play" id="pn">Inglise keeles</button><button class="play" id="ps">Aeglaselt</button></div>${tip}`,
   (canSpeak()?`<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic">${MIC}</button><div class="sm mut" style="text-align:center;margin:-4px 0 12px">Ütle lause järele</div>`:'')+`<button class="btn" id="nx">Edasi</button>`,'Uus lause');
  const seq=async()=>{if(await sayEt(it.et)){await sleep(200);await sayEn(it.en)}};
  $('#pe').onclick=()=>{stopAudio();sayEt(it.et)};$('#pn').onclick=()=>{stopAudio();sayEn(it.en)};$('#ps').onclick=()=>{stopAudio();sayEn(it.en,0.6)};
  if(canSpeak())$('#mic').onclick=async()=>{const r=await doMic(it.en);if(r){sk('pron',r.sc);if(r.sc>=0.9){sfx.ok();addXP(1)}else sfx.tap()}};
  $('#nx').onclick=()=>{addXP(1);next()};if(S.set.autoplay)seq()}
async function doMic(target){const b=$('#mic');if(rec){stopListen();return null}b.classList.add('rec');$('#hd').innerHTML='<span class="mut">Kuulan…</span>';$('#sc').innerHTML='';
  const my=qi,alts=await listen(t=>{const h=$('#hd');if(h&&my===qi)h.textContent=t});if(my!==qi||!$('#mic'))return null;b.classList.remove('rec');if(micDead){step();return null}
  if(!alts||!alts.length){$('#hd').innerHTML='<span class="mut">Ei kuulnud sind. Vajuta ja räägi uuesti.</span>';return null}
  const r=score(target,alts);$('#hd').innerHTML=opsHtml(r.ops);$('#sc').innerHTML=r.sc>=0.9?`<span style="color:var(--ok)">${Math.round(r.sc*100)}%, suurepärane</span>`:r.sc>=0.7?`<span style="color:var(--mid)">${Math.round(r.sc*100)}%, peaaegu</span>`:`<span style="color:var(--bad)">${Math.round(r.sc*100)}%, proovi uuesti</span>`;return r}
function exSpeak(s,it){let tries=0;
  shell(`<div class="et big">${esc(it.et)}</div><div><button class="play" id="pe">Kuula</button></div>`,
   `<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic">${MIC}</button>
    <div class="two"><button class="btn ghost" id="nm">Ei saa praegu rääkida</button><button class="btn ghost" id="sh">Näita vastust, loeb veaks</button></div>`,'Ütle inglise keeles');
  $('#pe').onclick=()=>{stopAudio();sayEt(it.et)};
  $('#nm').onclick=()=>{sesNoMic=true;toast('Jätkame selles tunnis ilma mikrofonita.');step()};
  $('#sh').onclick=()=>{sk('speak',0);result(false,it,1)};
  $('#mic').onclick=async()=>{const r=await doMic(it.en);if(!r)return;tries++;
    if(r.sc>=0.7){sk('speak',r.sc);sk('pron',r.sc);result(true,it,r.sc>=0.9?3:2,`<div class="sm" style="margin-bottom:12px">Sinu vastus: ${opsHtml(r.ops)}</div>`)}
    else if(tries>=3){sk('speak',r.sc);result(false,it,1,whyBtn(it,r.said))}else{sfx.tap();const l=$('#ml5');if(l)l.textContent=tries===1?'Ei saanud päris täpselt aru. Ütle sama lause veel kord, rahulikult.':'Proovi veel üks kord. Enne võid lause uuesti kuulata.';const c=$('#sc');if(c)c.innerHTML='<span class="mut">Katse '+tries+' kolmest</span>'}};
  setTimeout(()=>sayEt(it.et),150)}
function whyBtn(it,said){setTimeout(()=>{const b=$('#why');if(b)b.onclick=()=>{b.disabled=true;b.textContent='Mõtlen…';
  apiPost('check',{target:it.en,said}).then(r=>r.json()).then(j=>{b.outerHTML=`<div class="tipbox" style="margin:0 0 12px">${esc(j.et||(j.error==='no_key'?'Selgitust ei saa praegu küsida.':'Selgitus jäi seekord tulemata. Proovi hiljem uuesti.'))}</div>`}).catch(()=>{b.textContent='Selgitus jäi tulemata'})}},50);
  return said?`<button class="play" id="why" style="margin:0 0 12px">Miks see vale oli?</button>`:''}
function tokens(en){return en.replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean)}
function exBuild(s,it){const tk=tokens(it.en);const pool=Object.values(ITEM).filter(x=>x.unit.level===it.unit.level&&x.id!==it.id);
  const lower=new Set(tk.map(w=>w.toLowerCase()));const extra=[];for(const x of shuffle(pool)){for(const w of tokens(x.en)){if(extra.length<Math.min(4,Math.ceil(tk.length/2))&&!lower.has(w.toLowerCase())){extra.push(w);lower.add(w.toLowerCase())}}if(extra.length>=3)break}
  const bank=shuffle([...tk,...extra].map((w,i)=>({w,i})));let picked=[];
  shell(`<div class="et big">${esc(it.et)}</div><div><button class="play" id="pe">Kuula</button></div><div class="slots" id="slots"></div><div class="bank" id="bank">${bank.map(b=>`<button class="wt" data-i="${b.i}">${esc(b.w)}</button>`).join('')}</div>`,
   `<button class="btn" id="ck" disabled>Kontrolli</button>`,'Ehita lause');
  $('#pe').onclick=()=>sayEt(it.et);
  const draw=()=>{$('#slots').innerHTML=picked.map(i=>`<button class="wt" data-p="${i}">${esc(bank.find(b=>b.i===i).w)}</button>`).join('');
    $$('#bank .wt').forEach(b=>b.classList.toggle('used',picked.includes(+b.dataset.i)));$('#ck').disabled=!picked.length;
    $$('#slots .wt').forEach(b=>b.onclick=()=>{sfx.tap();picked=picked.filter(x=>x!==+b.dataset.p);draw()})};
  $$('#bank .wt').forEach(b=>b.onclick=()=>{if(b.classList.contains('used'))return;sfx.tap();picked.push(+b.dataset.i);sayEn(b.textContent,1.05);draw()});
  $('#ck').onclick=()=>{const said=picked.map(i=>bank.find(b=>b.i===i).w).join(' ');const ok=norm(said).join(' ')===norm(it.en).join(' ');sk('build',ok?1:0);result(ok,it,ok?3:1)};
  setTimeout(()=>sayEt(it.et),150)}
function exPick(s,it){const pool=shuffle(Object.values(ITEM).filter(x=>x.unit.level===it.unit.level&&x.id!==it.id)).slice(0,3);const opts=shuffle([it,...pool]);let sel=null;
  shell(`<div style="text-align:center"><button class="bigplay" id="bp">🔊</button><button class="play" id="sl">Aeglaselt</button><button class="play" id="tx">Näita teksti</button><div class="en hide" id="ent" style="margin-top:14px;font-size:24px">${enHtml(it.en)}</div></div>
   <div class="choices" style="margin-top:18px">${opts.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o.et)}</button>`).join('')}</div>`,`<button class="btn" id="ck" disabled>Kontrolli</button>`,'Kuula ja vali');
  $('#bp').onclick=()=>sayEn(it.en);$('#sl').onclick=()=>sayEn(it.en,0.6);$('#tx').onclick=()=>{$('#ent').classList.remove('hide');$('#tx').remove()};
  $$('.choice').forEach(b=>b.onclick=()=>{sfx.tap();$$('.choice').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=+b.dataset.i;$('#ck').disabled=false});
  $('#ck').onclick=()=>{const ok=opts[sel]===it;$$('.choice').forEach((b,i)=>{if(opts[i]===it)b.classList.add('ok');else if(i===sel)b.classList.add('bad')});sk('pick',ok?1:0);result(ok,it,ok?3:1,`<div class="sm" style="margin-bottom:12px">Tähendus: <b>${esc(it.et)}</b></div>`)};
  setTimeout(()=>sayEn(it.en),250)}
function exType(s,it){shell(`<div class="et big">${esc(it.et)}</div><div><button class="play" id="pe">Kuula</button></div><textarea class="ans" id="ta" placeholder="Kirjuta siia inglise keeles" autocapitalize="sentences" autocomplete="off" spellcheck="false" style="margin-top:18px"></textarea>`,
  `<button class="btn" id="ck" disabled>Kontrolli</button>`,'Kirjuta inglise keeles');
  $('#pe').onclick=()=>sayEt(it.et);const ta=$('#ta');ta.oninput=()=>{$('#ck').disabled=!ta.value.trim()};
  ta.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(ta.value.trim())$('#ck').click()}};
  $('#ck').onclick=()=>{ta.blur();const r=score(it.en,[ta.value],true);const ok=r.sc>=0.85;sk('type',ok?1:0);result(ok,it,r.sc>=0.97?3:ok?2:1,`<div class="sm" style="margin-bottom:12px">Sinu vastus: ${opsHtml(r.ops)}</div>`)};
  setTimeout(()=>{sayEt(it.et);if(!isIOS)ta.focus()},150)}

/* ---- builders ---- */
const pickType0=(c)=>{const sp=canSpeak();if(!c||!c.reps)return rnd(['build','gap']);const r=Math.random();
  return sp?(r<.38?'speak':r<.52?'type':r<.66?'build':r<.78?'dict':r<.9?'gap':'pick'):(r<.25?'type':r<.45?'build':r<.62?'dict':r<.82?'gap':'pick')};
function buildLearn(ids){const q=[];for(let i=0;i<ids.length;i+=3){const g=ids.slice(i,i+3);
  g.forEach(id=>{const it=ITEM[id];q.push({t:'intro',id,tip:id.endsWith(':0')?it.unit.tip:''})});
  shuffle(g).forEach((id,k)=>q.push({t:k%2?'gap':'pick',id}));shuffle(g).forEach(id=>q.push({t:'build',id}))}
  shuffle(ids).forEach(id=>q.push({t:'speak',id,alt:'type'}));return q}
function reviewQ(ids){return ids.map(id=>({t:pickType(S.cards[id]),id}))}
function startDaily(){const due=dueIds().slice(0,30),nw=nextNewIds(Math.max(0,newQuota()-today().nw));
  const rv=reviewQ(due),ln=nw.length?buildLearn(nw):[];const out=[];let li=0;
  rv.forEach((x,i)=>{out.push(x);if((i+1)%8===0)for(let k=0;k<6&&li<ln.length;k++)out.push(ln[li++])});while(li<ln.length)out.push(ln[li++]);
  if(!out.length){const ex=nextNewIds(6);if(!ex.length){toast('Kõik laused on õpitud. Proovi vestlust AI-ga.');return}return openSes('Lisaharjutus',buildLearn(ex))}
  openSes(today().xp>=S.goal?'Lisaharjutus':'Tänane tund',out)}
function startReview(){const d=dueIds().slice(0,40);if(!d.length)return toast('Praegu pole midagi korrata.');openSes('Kordamine',reviewQ(d))}
function startUnit(uid,direct){const u=C.units.find(x=>x.id===uid),ids=unitIds(u),nw=ids.filter(id=>!S.cards[id]);
  const go=()=>{if(nw.length)return openSes(u.title,buildLearn(nw));openSes('Kordamine „'+u.title+'“',reviewQ(shuffle(ids)))};if(direct)return go();
  const p=unitProgress(u),st=unitStars(u);$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="grow"></div><span class="pill lvl">${u.level}</span></div>
  <div class="stage" style="justify-content:flex-start"><div style="text-align:center;margin:8px 0 18px"><div class="uico">${u.ic}</div><div class="cap" style="margin-top:14px">${u.idx+1}. tund ${C.units.length}-st</div><h1 style="margin-top:6px">${esc(u.title)}</h1>
   <div class="mut" style="margin-top:6px">${p>=1?'★'.repeat(st)+'☆'.repeat(3-st)+' läbitud':nw.length+' uut lauset, umbes '+Math.ceil(nw.length*0.9+2)+' minutit'}</div></div>
   <div class="tipbox" style="margin:0 0 16px"><b>Reegel.</b> ${esc(u.tip)}</div>
   <div class="card flat"><div class="cap" style="margin-bottom:6px">Õpid ütlema</div>${u.items.slice(0,5).map(([et,en])=>`<div class="plan" style="padding:10px 0"><div class="grow"><div style="font-weight:650">${esc(en)}</div><div class="sm mut">${esc(et)}</div></div><button class="play" data-say="${esc(en)}" style="margin:0;padding:6px 10px">🔊</button></div>`).join('')}
   ${u.items.length>5?`<div class="sm mut" style="padding-top:8px">Ja veel ${u.items.length-5} lauset</div>`:''}</div></div>
  <div class="ctrl"><button class="btn" id="ust">${nw.length?(p>0?'Jätka tundi':'Alusta tundi'):'Korda tundi'}</button></div>`;
  $('#sx').onclick=()=>{$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow=''};$$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say));$('#ust').onclick=()=>{sfx.tap();go()}}
function startMistakes(){const ids=Object.keys(S.mist).filter(id=>ITEM[id]).sort((a,b)=>S.mist[b]-S.mist[a]).slice(0,20);if(!ids.length)return toast('Vigu pole. Tubli töö!');
  openSes('Vigade kordamine',shuffle(ids).flatMap(id=>[{t:'build',id},{t:canSpeak()?'speak':'type',id,alt:'type'}]),{mode:'mist'})}
function showGrammar(){$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="grow"><b>Grammatika</b></div></div><div class="stage" style="justify-content:flex-start">${LEVELS.map(L=>`<div class="lv cap" style="margin:18px 0 8px;color:var(--acc)">${L} ${LVN[L]}</div>`+C.units.filter(u=>u.level===L).map(u=>`<div class="card flat" style="margin-bottom:10px"><div class="row" style="margin-bottom:6px"><span>${u.ic}</span><b>${esc(u.title)}</b></div><div class="sm" style="color:var(--tipc);line-height:1.55">${esc(u.tip)}</div></div>`).join('')).join('')}</div>`;
  $('#sx').onclick=()=>{$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow=''}}

