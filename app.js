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
  set:{etV:'mari',enV:'',enLang:'en-US',rate:0.95,etSpeed:1,autoplay:true,newPerDay:10,hfPause:1,sfx:true,noMic:false,theme:'auto',friend:'Sam',remind:-1,frV:'',frStyle:''}};
function hydrate(o){const cl=x=>JSON.parse(JSON.stringify(x)),s=Object.assign(cl(DEF),o||{});s.set=Object.assign(cl(DEF.set),(o&&o.set)||{});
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
let G={};async function loadContent(){const [c,g]=await Promise.all([fetch('content.json?v=26').then(r=>r.json()),fetch('glossary.json?v=26').then(r=>r.json()).catch(()=>({}))]);C=c;G=g;for(const f of ['content2','content3'])try{const c2=await fetch(f+'.json?v=26').then(r=>r.json());C.units=C.units.concat(c2.units)}catch(e){}C.units.sort((x,y)=>x.id<y.id?-1:1);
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
let unlocked=false,ulN=0;function unlock(){if(ulN++<3)try{if(!speechSynthesis.speaking){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}}catch(e){}
  if(unlocked)return;unlocked=true;try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}
  try{const a=$('#au');if(a&&!a.src){a.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';const p=a.play();p&&p.catch&&p.catch(()=>{})}}catch(e){}}
['touchend','click'].forEach(ev=>document.addEventListener(ev,()=>{if(ulN<3)unlock()},{passive:true}));
function tone(seq){if(!S.set.sfx||!AC)return;try{AC.resume();let t=AC.currentTime;for(const [f,d,v=.12] of seq){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);t+=d*.6}}catch(e){}}
const sfx={ok:()=>{tone([[880,.12],[1320,.22]]);buzz(12)},bad:()=>{tone([[220,.18,.1],[185,.26,.1]]);buzz([30,40,30])},win:()=>{tone([[523,.14],[659,.14],[784,.14],[1047,.4]]);buzz([20,30,20,30,60])},tap:()=>buzz(6)};
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
const etUrl=t=>'api.php?a=tts&v='+encodeURIComponent(S.set.etV)+'&s='+S.set.etSpeed+'&t='+encodeURIComponent(t);
const pref=new Set();function prefetch(t){const u=etUrl(t);if(pref.has(u))return;pref.add(u);fetch(u).catch(()=>pref.delete(u))}
let playTok=0;
function stopAudio(){playTok++;try{AU.pause()}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
function sayEt(t){return new Promise(res=>{const tok=playTok;AU.onended=AU.onerror=()=>res(tok===playTok);AU.src=etUrl(t);AU.play().catch(()=>res(false));setTimeout(()=>res(false),20000)})}
function sayEn(t,rate){return new Promise(res=>{if(!('speechSynthesis' in window))return res(false);const tok=playTok;try{speechSynthesis.cancel()}catch(e){}
  const u=new SpeechSynthesisUtterance(t);const v=bestVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang=S.set.enLang;u.rate=rate||S.set.rate;
  let done=false;const fin=()=>{if(!done){done=true;res(tok===playTok)}};u.onend=fin;u.onerror=fin;speechSynthesis.speak(u);setTimeout(fin,4000+t.length*150)})}

/* ============ speech recognition + scoring ============ */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
let micDead=false;const canSpeak=()=>!!SR&&!S.set.noMic&&!sesNoMic&&!micDead;
function listen(onI){return new Promise(res=>{if(!SR)return res(null);stopAudio();const r0=rec=new SR();r0.lang=S.set.enLang;r0.interimResults=true;r0.maxAlternatives=4;r0.continuous=false;
  let fin=[],last='',wd=0,cap=0,dn=false;const end=()=>{if(dn)return;dn=true;clearTimeout(wd);clearTimeout(cap);if(rec===r0)rec=null;if(recEnd===end)recEnd=null;res(fin.length?fin:(last?[last]:[]))};recEnd=end;
  r0.onresult=e=>{const r=e.results[e.results.length-1];last=r[0].transcript;onI&&onI(last);if(r.isFinal)fin=Array.from(r).map(a=>a.transcript);clearTimeout(wd);wd=setTimeout(()=>{try{r0.stop()}catch(e){}},2500)};
  r0.onerror=e=>{const m={'not-allowed':'Mikrofon on keelatud – luba see brauseri seadetes või jätka ilma rääkimata','service-not-allowed':'Kõnetuvastus pole selles brauseris lubatud – jätkame ilma rääkimata','audio-capture':'Mikrofoni ei leitud – jätkame ilma rääkimata'}[e.error];if(m){micDead=true;toast(m)}else if(e.error==='network')toast('Kõnetuvastus vajab internetti')};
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
  p.innerHTML=`<div class="row"><b style="font-size:18px">${esc(w)}</b><button class="play" id="popp" style="margin:0 0 0 auto;padding:5px 10px">🔊</button></div><div style="margin-top:4px" class="bdx">${esc(g||'— pole põhisõnastikus')}</div>${g?'':'<button class="play" id="popd" style="margin:8px 0 0">🔎 Otsi sõnastikust</button>'}`;
  document.body.appendChild(p);if(!g&&window.bdLook)bdLook(w).then(x=>{const e=p.querySelector('.bdx');if(x&&e)e.textContent=x});const pw=Math.min(280,innerWidth-24);p.style.width=pw+'px';p.style.left=Math.max(12,Math.min(innerWidth-pw-12,r.left+r.width/2-pw/2))+'px';
  const below=r.bottom+10,ph=p.offsetHeight;p.style.top=(below+ph>innerHeight-20?r.top-ph-10:below)+'px';
  const pd=$('#popd');if(pd)pd.onclick=ev=>{ev.stopPropagation();p.remove();stopAudio();showDict(w.toLowerCase())};$('#popp').onclick=ev=>{ev.stopPropagation();sayEn(w,0.85)};sayEn(w,0.85);buzz(5)},true);

/* ============ achievements ============ */
const BADGES=[
 ['first','🌱','Esimene tund',s=>Object.keys(s.cards).length>0],['s3','🔥','3 päeva järjest',()=>streak()>=3],['s7','🔥','7 päeva järjest',()=>streak()>=7],['s30','🏆','30 päeva järjest',()=>streak()>=30],
 ['c50','📘','50 lauset',s=>Object.keys(s.cards).length>=50],['c150','📚','150 lauset',s=>Object.keys(s.cards).length>=150],['c300','🎓','Kõik laused õpitud',s=>C.units.length>0&&Object.keys(s.cards).filter(k=>ITEM[k]&&!k.startsWith('my:')).length>=C.units.length*10],
 ['xp1k','⚡','1000 XP',s=>Object.values(s.days).reduce((a,d)=>a+d.xp,0)>=1000],['talk','💬','Esimene vestlus',s=>Object.keys(s.cards).some(k=>k.startsWith('dlg:'))||s.sk.chat>0],
 ['perfect','💎','Veatu tund',s=>!!s.badges._perfect],['pron','👄','Häälduse meister',s=>C.sounds.every(x=>s.cards['snd:'+x.id])],['b1','🚀','Tase B1',()=>levelInfo().level>='B1']];
function checkBadges(){const got=[];for(const [id,ic,name,fn] of BADGES){if(!S.badges[id]&&fn(S)){S.badges[id]=Date.now();got.push(ic+' '+name)}}if(got.length){save();setTimeout(()=>{sfx.win();toast('Uus saavutus: '+got.join(', '),3500)},600)}}

/* ============ router ============ */
let tab='home';
$$('#tabs button').forEach(b=>b.onclick=()=>{sfx.tap();tab=b.dataset.t;$$('#tabs button').forEach(x=>x.classList.toggle('on',x===b));render();scrollTo(0,0)});
let binds=[];const on=(sel,fn)=>binds.push([sel,fn]);
function render(){if(!S.onb)return onboarding();$('#tabs').classList.remove('hide');
  $('#app').innerHTML='<div class="view">'+({home:vHome,path:vPath,talk:vTalk,prog:vProg,me:vMe}[tab])()+'</div>';
  binds.forEach(([s,f])=>$$(s).forEach(el=>el.onclick=e=>{sfx.tap();f(el,e)}));binds=[]}
const sesClosed=()=>$('#ses').classList.contains('hide');
function header(){const li=levelInfo();return `<div class="top"><div class="logo">London<b>Speak</b></div><div class="pills"><span class="pill">🔥 ${streak()}</span><span class="pill">⚡ <span id="xpnow">${today().xp}</span></span><span class="pill lvl">${li.level}</span></div></div>`}

/* ============ onboarding ============ */
let OB={step:0,goal:80,ans:[],qs:[]};
function onboarding(){$('#tabs').classList.add('hide');const a=$('#app');const st=OB.step;
  const shell=(inner,foot)=>{a.innerHTML=`<div class="ob view"><div>${inner}</div><div style="margin-top:24px">${foot}</div></div>`};
  if(st===0){shell(`<div class="big">🇬🇧</div><h1>Tere, ${esc(uname())}.</h1><p class="mut" style="font-size:18px;margin-top:12px">LondonSpeak on sinu isiklik inglise keele treener: eesti ja inglise hääl, kõnetuvastus, mälualgoritm ja AI-vestluspartner.</p>
    <div class="optl">${[['🎧','Kuulad ja räägid – mitte ei klõpsa'],['🧠','Kordamine täpselt enne unustamist (FSRS)'],['💬','Päris vestlused ja hääldus']].map(([e,t])=>`<div class="opt"><span class="e">${e}</span>${t}</div>`).join('')}</div>`,
    `<button class="btn" id="n">Alustame</button>`);$('#n').onclick=()=>{unlock();OB.step=1;onboarding()};return}
  if(st===1){const opts=[[50,'☕','10 min päevas','Rahulik tempo'],[80,'🚶','15 min päevas','Tavaline'],[130,'🏃','25 min päevas','Kiire areng'],[200,'🚀','40 min päevas','Kiirkursus']];
    shell(`<div class="cap">Samm 1/3</div><h1 style="margin-top:8px">Kui palju aega päevas?</h1><div class="optl">${opts.map(([v,e,t,s])=>`<button class="opt ${OB.goal===v?'sel':''}" data-v="${v}"><span class="e">${e}</span><div class="grow">${t}<div class="sm mut">${s}</div></div></button>`).join('')}</div>`,
    `<button class="btn" id="n">Edasi</button>`);$$('[data-v]').forEach(b=>b.onclick=()=>{sfx.tap();OB.goal=+b.dataset.v;onboarding()});$('#n').onclick=()=>{OB.step=2;onboarding()};return}
  if(st===2){shell(`<div class="cap">Samm 2/3</div><h1 style="margin-top:8px">Kui hästi sa inglise keelt oskad?</h1><div class="optl">
    <button class="opt" id="z"><span class="e">🌱</span><div class="grow">Alustan algusest<div class="sm mut">Alustame A1-st</div></div></button>
    <button class="opt" id="t"><span class="e">🎯</span><div class="grow">Tee mulle tasemetest<div class="sm mut">12 küsimust, kohandub sinu vastustele</div></div></button></div>`,'');
    $('#z').onclick=()=>finishOB('A1');$('#t').onclick=()=>{OB.qs=[];OB.li=1;OB.tr=[];OB.ans=[];OB.step=3;onboarding()};return}
  if(st===3){const qi=OB.ans.length;if(qi>=12)return finishOB(catLevel(),{ok:OB.ans.filter(Boolean).length});
    const q=OB.qs[qi]||(OB.qs[qi]=catNext());
    shell(`<div class="row"><div class="prog"><i style="width:${qi/12*100}%"></i></div></div><div class="cap" style="margin-top:22px">Tasemetest · ${qi+1}/12</div>
     <h2 style="font-size:clamp(24px,6.5vw,30px);margin:10px 0 6px">${esc(q.en)}</h2><button class="play" id="pl">🔊 Kuula</button>
     <div class="choices" style="margin-top:18px">${q.opts.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o)}</button>`).join('')}<button class="choice" data-i="-1" style="color:var(--mut)">Ei tea</button></div>`,'');
    $('#pl').onclick=()=>sayEn(q.en);sayEn(q.en);
    $$('[data-i]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===q.ok;b.classList.add(ok?'ok':'sel');ok?sfx.ok():sfx.tap();OB.ans.push(ok);catStep(ok);setTimeout(onboarding,350)});return}}
function buildPlacement(){const qs=[];for(const L of LEVELS){const items=C.units.filter(u=>u.level===L).flatMap(u=>unitIds(u).map(id=>ITEM[id]));
  shuffle(items).slice(0,3).forEach(it=>{const dis=shuffle(items.filter(x=>x!==it)).slice(0,3).map(x=>x.et);const opts=shuffle([it.et,...dis]);qs.push({L,en:it.en,opts,ok:opts.indexOf(it.et)})})}return qs}
function finishOB(L,pts){S.level=L;S.goal=OB.goal;S.startIdx=Math.max(0,C.units.findIndex(u=>u.level===L));S.set.newPerDay=OB.goal>=130?15:10;
  const a=$('#app');a.innerHTML=`<div class="ob view"><div><div class="big">🎯</div><div class="cap">Samm 3/3 · Sinu plaan</div><h1 style="margin-top:8px">Alustad tasemelt ${L}</h1>
   <p class="mut" style="font-size:17px">${LVN[L]}. ${pts?`Testis õigeid: ${Object.values(pts).reduce((a,b)=>a+b,0)}/12.`:''}</p>
   <div class="card" style="margin-top:20px"><div class="plan"><div class="chk on">1</div><div class="grow"><b>Kordamine</b><div class="sm mut">Iga päev vanad laused, et need jääksid püsimällu</div></div></div>
   <div class="plan"><div class="chk on">2</div><div class="grow"><b>${S.set.newPerDay} uut lauset päevas</b><div class="sm mut">Kuulad, ütled järele, ehitad, kirjutad</div></div></div>
   <div class="plan"><div class="chk on">3</div><div class="grow"><b>Räägi</b><div class="sm mut">Rollimängud, AI-vestlus, hääldus</div></div></div></div>
   <div class="sm mut">Ennustus: ${S.goal>=130?'A2':'A1→A2'} ~${S.goal>=130?4:8} nädalaga, B1 ~${S.goal>=130?3:5} kuuga järjepideva õppimisega.</div></div>
   <div style="margin-top:24px"><button class="btn" id="n">Alusta esimest tundi</button></div></div>`;
  $('#n').onclick=()=>{S.onb=true;save();render();startUnit(curUnit().id,true)}}

/* ============ views ============ */
let deferredPrompt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if(tab==='home'&&sesClosed())render()});
function installCard(){if(standalone||localStorage.getItem('ls.noinst'))return '';
  if(isIOS)return `<div class="card install"><div style="font-size:28px">📲</div><div class="grow"><b>Lisa avakuvale</b><div class="sm mut">Safari: vajuta <b>Jaga</b> ⬆︎ → <b>Lisa avakuvale</b>. Avaneb täisekraanil nagu päris äpp.</div></div><button class="x" id="ni">✕</button></div>`;
  if(deferredPrompt)return `<div class="card install"><div style="font-size:28px">📲</div><div class="grow"><b>Paigalda äpp</b><div class="sm mut">Telefoni avakuvale, täisekraan, töötab ka nõrga leviga.</div></div><button class="play" id="inst">Paigalda</button></div>`;return ''}
function weekBars(){const out=[];for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*DAY);out.push({x:S.days[ymd(d)]?.xp||0,t:i===0})}
  const L=['P','E','T','K','N','R','L'];const mx=Math.max(S.goal,...out.map(o=>o.x));
  return `<div class="bars">${out.map((o,i)=>{const d=new Date(Date.now()-(6-i)*DAY);return `<div><i class="${o.x>=S.goal?'on':''}" style="height:${Math.max(3,o.x/mx*100)}%"></i><span style="${o.t?'color:var(--acc)':''}">${L[d.getDay()]}</span></div>`}).join('')}</div>`}
function vHome(){const t=today(),due=dueIds().length,p=Math.min(100,Math.round(t.xp/S.goal*100)),h=new Date().getHours(),greet=h<5?'Head ööd':h<11?'Tere hommikust':h<17?'Tere päevast':'Tere õhtust';
  const cu=curUnit(),revDone=due===0,newDone=t.nw>=newQuota(),talkDone=t.talk>0;
  on('#go',()=>startDaily());on('#p1',()=>startReview());on('#p2',()=>cu&&startUnit(cu.id));on('#p3',()=>{tab='talk';$('[data-t=talk]').click()});
  on('#hf',()=>startHandsfree());on('#mst',()=>startMistakes());on('#tl',()=>startFriend());on('#sn',()=>{talkSeg='snd';$('[data-t=talk]').click()});on('#pt',()=>$('[data-t=path]').click());
  on('#ni',()=>{localStorage.setItem('ls.noinst',1);render()});on('#inst',async()=>{deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;render()});
  return header()+`
  <div class="card hero"><div class="row" style="position:relative;z-index:1"><div class="grow"><div class="mut sm">${greet}, ${esc(uname())}</div><h2 style="font-size:27px;margin:4px 0 8px">${p>=100?'Päeva eesmärk täidetud 🎉':'Tänane eesmärk'}</h2>
   <div class="mut sm">${t.xp} / ${S.goal} XP · ${streak()?'🔥 '+streak()+' päeva seeria':'Alusta seeriat täna'}</div></div><div class="ring" style="--p:${p}"><i>${p}%<small>${t.xp} XP</small></i></div></div>
   <div style="margin-top:18px;position:relative;z-index:1"><button class="btn" id="go">${due||!newDone?'Jätka õppimist':'Lisatund'} →</button></div></div>
  ${installCard()}
  <div class="card"><div class="cap" style="margin-bottom:6px">Tänane plaan</div>
   <div class="plan"><div class="chk ${revDone?'on':''}">${revDone?'✓':'1'}</div><div class="grow"><b>Kordamine</b><div class="sm mut">${due?(due===1?'1 lause ootab':due+' lauset ootab'):Object.keys(S.cards).length?'Kõik korratud':'Algab pärast esimest tundi'}</div></div>${due?'<button class="go" id="p1">Alusta</button>':''}</div>
   <div class="plan"><div class="chk ${newDone?'on':''}">${newDone?'✓':'2'}</div><div class="grow"><b>Uued laused</b><div class="sm mut">${Math.min(t.nw,newQuota())}/${newQuota()} · ${cu?esc(cu.title):'Kõik tunnid läbitud'}</div></div>${!newDone&&cu?'<button class="go" id="p2">Alusta</button>':''}</div>
   <div class="plan"><div class="chk ${talkDone?'on':''}">${talkDone?'✓':'3'}</div><div class="grow"><b>Räägi</b><div class="sm mut">Rollimäng, AI-vestlus või hääldus</div></div>${!talkDone?'<button class="go" id="p3">Alusta</button>':''}</div></div>
  ${homeExtras()}
  ${Object.keys(S.mist).length?`<button class="lrow" id="mst"><div class="ico" style="color:var(--bad)">⚠︎</div><div class="grow"><b>Paranda oma vead</b><div class="sm mut">${Object.keys(S.mist).length===1?'1 lause, mis on raskeks osutunud':Object.keys(S.mist).length+' lauset, mis on raskeks osutunud'}</div></div><span class="mut">›</span></button>`:''}
  ${practiceGrid()}
  <div class="sec-t"><h3>See nädal</h3><span class="sm mut">${Object.keys(S.days).filter(d=>Date.now()-new Date(d)<7*DAY&&S.days[d].xp>0).length}/7 päeva</span></div>
  <div class="card">${weekBars()}</div>`}
function vPath(){let h=header()+'<div class="row"><div class="grow"><h1>Õpirada</h1><div class="mut" style="margin-top:6px">'+C.units.length+' teemat · '+C.units.length*10+' lauset · A1 → C1</div></div><div style="text-align:right"><button class="play" id="gram">📖 Grammatika</button><br><button class="play" data-act="dict">🔎 Sõnastik</button><br><button class="play" data-act="stories">📚 Lood</button></div></div>';on('#gram',()=>showGrammar());const fr=frontier(),cu=curUnit();
  for(const L of LEVELS){const us=C.units.filter(u=>u.level===L);const lp=us.reduce((a,u)=>a+unitProgress(u),0)/us.length;
    h+=`<div class="lvhead"><span class="b">${L}</span><div class="grow"><b>${LVN[L]}</b><div class="bar" style="margin-top:7px"><i style="width:${lp*100}%"></i></div></div><span class="sm mut">${Math.round(lp*100)}%</span></div><div class="path">`;
    us.forEach((u,k)=>{const i=u.idx,p=unitProgress(u),st=unitStars(u),lock=i>fr&&p===0,isCur=cu&&u.id===cu.id,off=Math.round(Math.sin(k*1.05)*70);
      h+=`<div class="node ${isCur?'cur':p>=1?'done':''} ${lock?'lock':''}" style="transform:translateX(${off}px)">${isCur?`<div class="cta">${p>0?'Jätka':'Alusta'}</div>`:''}
       <button class="nb" data-u="${u.id}" data-lock="${lock?1:0}">${lock?'🔒':u.ic}</button><div class="st">${p>=1?[1,2,3].map(n=>n<=st?'★':'<span class="off">★</span>').join(''):p>0?Math.round(p*100)+'%':''}</div><div class="nt">${esc(u.title)}</div></div>`});h+='</div>'}
  on('[data-u]',el=>{if(el.dataset.lock==='1'){sfx.bad();toast('🔒 Lõpeta enne eelmised teemad');return}startUnit(el.dataset.u)});
  return h+'<div class="sm mut" style="text-align:center;margin-top:24px">★ läbitud · ★★ nädalane mälu · ★★★ püsimälu</div>'}
let talkSeg='ai';
function vTalk(){on('[data-seg]',el=>{talkSeg=el.dataset.seg;render()});on('[data-dlg]',el=>startDialog(el.dataset.dlg));on('[data-scn]',el=>startFriend(el.dataset.scn));on('#fr',()=>startFriend());on('[data-snd]',el=>startSound(el.dataset.snd));
  const SC=window.SCL=[['☕','Small talk at a business conference','Small talk konverentsil'],['💼','Job interview for a manager position','Tööintervjuu'],['☀️','Selling solar panels to a hotel owner','Päikesepaneelide müük'],['🤝','Negotiating a price with a supplier','Hinnaläbirääkimine'],['🏨','Checking into a hotel in London','Hotell Londonis'],['🍽️','Ordering at a restaurant','Restoranis'],['📈','Explaining my company to an investor','Investorikohtumine'],['🗣️','Free conversation about my day','Vaba vestlus'],['🎓','You are my teacher: explain my recent mistakes simply, with short Estonian help, and give me three short exercises one at a time','Õpetaja: selgita mu vigu'],['⚙️','Technical discussion between two engineers about a design problem, drawings and deadlines','Tehniline arutelu inseneriga'],['🎭','Friendly debate: you politely disagree with my opinion on a topic I choose','Väitlus'],['📖','Tell me a very short story at my level, then ask me questions about it one by one','Jutuvestmine']];
  let body='';
  if(talkSeg==='ai')body=`<div class="card hero"><div style="position:relative;z-index:1"><h3>🤖 ${esc(S.set.friend)} – sinu AI-keelesõber</h3><div class="mut sm" style="margin:6px 0 14px">Mäletab, millest olete rääkinud ja mida sa õppinud oled. Harjutab sinuga just seda, mida vaja, ja teeb vestluse lõpus raporti.</div><button class="btn" id="fr">Räägi ${esc(S.set.friend)}-ga</button></div></div><div class="cap" style="margin:18px 0 10px">Või vali olukord</div>`+
    SC.map(([e,en,et])=>`<button class="lrow" data-scn="${esc(en)}"><div class="ico">${e}</div><div class="grow"><b>${et}</b></div><span class="mut">›</span></button>`).join('');
  else if(talkSeg==='snd')body=`<div class="mut" style="margin-bottom:12px">Eestlase 6 tüüpilisemat hääldusviga. Kuula, ütle järele, äpp hindab.</div>`+
    C.sounds.map(s=>`<button class="lrow" data-snd="${s.id}"><div class="ico">${S.cards['snd:'+s.id]?'✓':'👄'}</div><div class="grow"><b>${esc(s.title)}</b><div class="sm mut">${s.pairs.length} paari · ${s.sentences.length} lauset</div></div><span class="mut">›</span></button>`).join('');
  else body=`<div class="mut" style="margin-bottom:12px">Päris olukorrad: sina räägid oma rolli, äpp kuulab ja hindab.</div>`+
    C.dialogs.map(d=>`<button class="lrow" data-dlg="${d.id}"><div class="ico">${S.cards['dlg:'+d.id]?'✓':d.level}</div><div class="grow"><b>${esc(d.title)}</b><div class="sm mut">${d.level} · ${d.turns.filter(t=>t.who==='you').length} repliiki</div></div><span class="mut">›</span></button>`).join('');
  return header()+`<h1>Räägi</h1><div class="seg">${[['ai','AI-sõber'],['dlg','Rollimängud'],['snd','Hääldus']].map(([k,l])=>`<button data-seg="${k}" class="${talkSeg===k?'on':''}">${l}</button>`).join('')}</div>`+body}
function pctTxt(a){return a[1]?Math.round(a[0]/a[1]*100):null}
function vProg(){const li=levelInfo(),tot=Object.values(S.days).reduce((a,d)=>a+d.xp,0),mins=Math.round(Object.values(S.days).reduce((a,d)=>a+(d.sec||0),0)/60);
  const cards=Object.entries(S.cards).filter(([k])=>ITEM[k]).map(x=>x[1]);const total=Object.keys(ITEM).length;
  const lrn=cards.filter(c=>c.s<1).length,yng=cards.filter(c=>c.s>=1&&c.s<21).length,mat=cards.filter(c=>c.s>=21).length,nw=total-cards.length;
  const ret=cards.length?Math.round(cards.reduce((a,c)=>a+Rnow(c),0)/cards.length*100):0;
  const skills=[['🗣️','Rääkimine',pctTxt(S.sk.speak),'var(--acc)'],['👂','Kuulamine',pctTxt(S.sk.pick),'var(--blue)'],['🧩','Lauseehitus',pctTxt(S.sk.build),'var(--vio)'],['✍️','Kirjutamine',pctTxt(S.sk.type),'var(--ok)'],['👄','Hääldus',pctTxt(S.sk.pron),'var(--bad)']];
  const fc=[];for(let i=0;i<7;i++){const st=new Date();st.setHours(0,0,0,0);const a=+st+i*DAY,b=a+DAY;fc.push(cards.filter(c=>i===0?c.due<b:c.due>=a&&c.due<b).length)}const fm=Math.max(1,...fc);
  let heat='';for(let i=83;i>=0;i--){const d=ymd(new Date(Date.now()-i*DAY)),x=S.days[d]?.xp||0;heat+=`<i title="${d}: ${x} XP" style="${x?`background:rgba(233,180,76,${Math.min(1,.2+x/S.goal*.8)})`:''}"></i>`}
  return header()+`<h1>Areng</h1>
  <div class="card hero" style="margin-top:16px"><div class="row" style="position:relative;z-index:1"><div class="ring" style="--p:${li.pct};width:96px;height:96px"><i style="width:78px;height:78px;font-size:24px">${li.level}<small>${li.pct}%</small></i></div>
   <div class="grow"><div class="cap">Sinu tase</div><h2 style="font-size:24px;margin:4px 0">${LVN[li.level]}</h2><div class="sm mut">${li.pct}% taseme ${li.level} lausetest on püsimälus. Järgmine: <b style="color:var(--tx)">${li.next}</b></div></div></div>
   <div class="grid3" style="margin-top:16px;position:relative;z-index:1">${LEVELS.slice(0,3).map(L=>`<div><div class="row xs mut" style="justify-content:space-between;margin-bottom:5px"><b>${L}</b>${Math.round(li.m[L]*100)}%</div><div class="bar"><i style="width:${li.m[L]*100}%"></i></div></div>`).join('')}</div></div>
  <div class="kpis"><div class="kpi"><b>${streak()}🔥</b><span>päeva seeria</span></div><div class="kpi"><b>${knownWords()}</b><span>sõna tead</span></div><div class="kpi"><b>${mins}</b><span>minutit</span></div>
   <div class="kpi"><b>${cards.length}</b><span>lauset õpitud</span></div><div class="kpi"><b>${tot}</b><span>XP kokku</span></div><div class="kpi"><b>${ret||'–'}${ret?'%':''}</b><span>mäletad praegu</span></div></div>
  ${knowCard()}
  <div class="sec-t"><h3>Oskused</h3><span class="sm mut">täpsus harjutustes</span></div>
  <div class="card">${skills.map(([e,n,v,c])=>`<div class="skill"><div class="row"><span>${e} ${n}</span><span class="${v==null?'mut':''}">${v==null?'pole veel':v+'%'}</span></div><div class="bar"><i style="width:${v||0}%;background:${c}"></i></div></div>`).join('')}</div>
  <div class="sec-t"><h3>Mälu</h3><span class="sm mut">FSRS</span></div>
  <div class="card"><div class="mem"><i style="width:${mat/total*100}%;background:var(--ok)"></i><i style="width:${yng/total*100}%;background:var(--acc)"></i><i style="width:${lrn/total*100}%;background:var(--bad)"></i></div>
   <div class="leg"><span><b style="background:var(--ok)"></b>Püsimälu ${mat}</span><span><b style="background:var(--acc)"></b>Kinnistub ${yng}</span><span><b style="background:var(--bad)"></b>Õpin ${lrn}</span><span><b style="background:var(--track)"></b>Uued ${nw}</span></div></div>
  <div class="sec-t"><h3>Kordamised ees</h3><span class="sm mut">7 päeva</span></div>
  <div class="card"><div class="bars">${fc.map((n,i)=>`<div><i class="${i===0?'on':''}" style="height:${Math.max(3,n/fm*100)}%"></i><span>${i===0?'täna':'+'+i}</span></div>`).join('')}</div><div class="sm mut" style="margin-top:8px">${fc.join(' · ')} lauset</div></div>
  ${leagueCard()}
  <div class="sec-t"><h3>See nädal</h3></div><div class="card">${weekBars()}</div>
  <div class="sec-t"><h3>Aktiivsus</h3><span class="sm mut">12 nädalat</span></div><div class="card"><div class="heat">${heat}</div></div>
  <div class="sec-t"><h3>Saavutused</h3><span class="sm mut">${Object.keys(S.badges).filter(k=>k[0]!=='_').length}/${BADGES.length}</span></div>
  <div class="badges">${BADGES.map(([id,ic,n])=>`<div class="badge ${S.badges[id]?'':'off'}"><div class="bi">${ic}</div><span>${n}</span></div>`).join('')}</div>`}
function vMe(){const vs=voices.map(v=>`<option value="${esc(v.name)}" ${v.name===S.set.enV?'selected':''}>${esc(v.name)} (${v.lang})</option>`).join('');
  const sel=(id,opts,cur)=>`<select id="${id}">${opts.map(([v,l])=>`<option value="${v}" ${String(v)===String(cur)?'selected':''}>${l}</option>`).join('')}</select>`;
  const tg=(id,v)=>`<input type="checkbox" class="sw" id="${id}" ${v?'checked':''}>`;
  on('#sv',()=>{const g=id=>$('#'+id).value;S.level=g('lvl');S.goal=+g('goal');S.set.newPerDay=+g('npd');S.set.etV=g('etv');S.set.enV=g('env');S.set.enLang=g('enl');S.set.rate=+g('rate');S.set.etSpeed=+g('ets');S.set.hfPause=+g('hfp');S.set.sfx=$('#sfx').checked;S.set.theme=g('thm');S.set.friend=(g('frn').trim().replace(/[^\p{L} -]/gu,'')||'Sam').slice(0,20);applyTheme();S.set.noMic=$('#nom').checked;save();sfx.ok();toast('✓ Salvestatud');render()});
  on('#tet',()=>{sayEt('Tere! Mina olen sinu eesti keele hääl.')});on('#ten',()=>{S.set.enV=$('#env').value;S.set.enLang=$('#enl').value;S.set.rate=+$('#rate').value;sayEn('Hi '+uname()+'! This is your English voice. How does it sound?')});
  on('#exp',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='londonspeak-'+ymd()+'.json';a.click()});
  on('#imp',()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{S=hydrate(JSON.parse(await i.files[0].text()));save();toast('✓ Imporditud');render()}catch(e){toast('Vigane fail')}};i.click()});
  accountBinds();on('#rst',()=>{if(confirm('Kustutada KOGU edenemine? Seda ei saa tagasi võtta.')){S=hydrate({});save();render()}});on('#ob',()=>{S.onb=false;OB={step:1,goal:S.goal,ans:[],qs:[]};render()});
  return header()+`<h1>Seaded</h1>
  <div class="card" style="margin-top:16px"><h3>Õppimine</h3>
   <label class="f">Tase</label>${sel('lvl',LEVELS.map(l=>[l,l+' · '+LVN[l]]),S.level)}
   <label class="f">Päeva eesmärk</label>${sel('goal',[[50,'50 XP · 10 min'],[80,'80 XP · 15 min'],[130,'130 XP · 25 min'],[200,'200 XP · 40 min']],S.goal)}
   <label class="f">Uusi lauseid päevas</label>${sel('npd',[[5,5],[10,10],[15,15],[20,20],[30,30]],S.set.newPerDay)}
   <div style="margin-top:12px"><button class="play" id="ob">🎯 Tee tasemetest uuesti</button></div></div>
  <div class="card"><h3>Välimus ja mugavus</h3>
   <label class="f swl"><span>Ilma mikrofonita (avalikus kohas)</span>${tg('nom',S.set.noMic)}</label>
   <label class="f">Välimus</label>${sel('thm',[['auto','Automaatne (seadme järgi)'],['dark','Tume'],['light','Hele']],S.set.theme)}
   <label class="f">AI-sõbra nimi</label><input id="frn" maxlength="20" value="${esc(S.set.friend)}">
   <label class="f swl"><span>Heliefektid ja värin</span>${tg('sfx',S.set.sfx)}</label></div>
  <details class="card fold"><summary><h3>Hääle peenhäälestus</h3><span class="sm mut">kiirus, aktsent, seadme hääl</span></summary>
   <label class="f">Eesti hääl (Neurokõne)</label>${sel('etv',[['mari','Mari'],['albert','Albert'],['kalev','Kalev'],['külli','Külli'],['meelis','Meelis'],['tambet','Tambet'],['vesta','Vesta'],['liivika','Liivika'],['peeter','Peeter'],['indrek','Indrek']],S.set.etV)}
   <label class="f">Eesti hääle kiirus</label>${sel('ets',[[0.8,'Aeglane'],[1,'Tavaline'],[1.2,'Kiire']],S.set.etSpeed)}
   <div><button class="play" id="tet">▶ Proovi</button></div>
   <label class="f">Inglise aktsent</label>${sel('enl',[['en-US','🇺🇸 Ameerika'],['en-GB','🇬🇧 Briti']],S.set.enLang)}
   <label class="f">Inglise hääl</label><select id="env"><option value="">Automaatne (parim saadaolev)</option>${vs}</select>
   <label class="f">Inglise kõne kiirus</label>${sel('rate',[[0.75,'Aeglane'],[0.85,'Rahulik'],[0.95,'Tavaline'],[1.05,'Loomulik']],S.set.rate)}
   <div><button class="play" id="ten">▶ Proovi</button></div>
   <div class="tipbox">${isIOS?'<b>iPhone premium-hääl:</b> Seaded → Hõlbustus → Kõnesisu → Hääled → English → laadi alla <b>Ava (Premium)</b> või <b>Zoe (Premium)</b>, siis vali see siin.':'<b>Android:</b> Seaded → Süsteem → Keeled → Kõnesüntees → Google → laadi alla inglise kvaliteetne hääl. Chrome arvutis: „Google UK/US English“. Edge: „Natural“ hääled on parimad.'}</div>
   <label class="f">Kuulamisrežiimi paus</label>${sel('hfp',[[0.7,'Lühike'],[1,'Tavaline'],[1.5,'Pikk']],S.set.hfPause)}</details>
  <button class="btn" id="sv" style="margin-bottom:14px">Salvesta seaded</button>
  ${pushCard()}
  ${accountCard()}
  <div class="card"><h3>Andmed</h3><div class="sm mut" style="margin:6px 0 14px">${USER&&USER.guest?'Külalisena on edenemine ainult selles seadmes. Loo konto, et telefon ja arvuti näeksid sama seisu.':'Edenemine sünkroonitakse serverisse – telefon ja arvuti näevad sama seisu.'}</div>
   <div class="grid3"><button class="btn sec" id="exp">Ekspordi</button><button class="btn sec" id="imp">Impordi</button><button class="btn sec" id="rst" style="color:var(--bad)">Nulli</button></div></div>
  <div class="sm dim" style="text-align:center;margin:20px 0">LondonSpeak v26 · Neurokõne (TartuNLP) · FSRS-4.5</div>`}

/* ============ session engine ============ */
let Q=[],qi=0,ss={},sesNoMic=false;
function openSes(title,queue,opts={}){Q=queue;qi=0;sesNoMic=false;ss={title,log:[],mode:opts.mode||'',ok:0,tot:0,xp0:today().xp,start:Date.now(),t0:Date.now(),combo:0,best:0,mistakes:0,onDone:opts.onDone,perfectable:opts.perfectable!==false};
  $('#ses').classList.remove('hide');document.body.style.overflow='hidden';step()}
function trackTime(){if(ss.start){today().sec=(today().sec||0)+Math.min(3600,Math.round((Date.now()-ss.start)/1000));ss.start=0;save()}}
function closeSes(){stopAudio();stopListen();trackTime();$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow='';render();checkBadges()}
function confirmClose(){if(qi>0&&qi<Q.length&&!confirm('Lõpetada tund? Edenemine salvestub.'))return;closeSes()}
function shell(inner,ctrl,kind){const p=Q.length?Math.round(qi/Q.length*100):0;
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="prog"><i style="width:${p}%"></i></div><div class="combo">${ss.combo>=3?'🔥'+ss.combo:''}</div></div>
  <div class="stage">${kind?`<div class="kind"><span class="k">${kind}</span></div>`:''}${inner}</div><div class="ctrl" id="ctrl">${ctrl||''}</div>`;$('#sx').onclick=confirmClose}
const next=()=>{qi++;step()};
function step(){stopAudio();stopListen();if(qi>=Q.length)return finish();const s=Q[qi];for(let k=qi+1;k<Math.min(Q.length,qi+4);k++){const it=ITEM[Q[k].id];if(it)prefetch(it.et)}
  let t=s.t;if(t==='speak'&&!canSpeak())t=s.alt||'build';({intro:exIntro,speak:exSpeak,build:exBuild,pick:exPick,type:exType,gap:exGap,dict:exDict}[t])(s,ITEM[s.id])}
function finish(){trackTime();const xp=today().xp-ss.xp0,acc=ss.tot?Math.round(ss.ok/ss.tot*100):100,min=Math.max(1,Math.round((Date.now()-(ss.t0||Date.now()))/60000));
  if(ss.perfectable&&ss.tot>=5&&ss.mistakes===0){S.badges._perfect=1;save()}sfx.win();
  $('#ses').innerHTML=`<div class="hd"></div><div class="stage done"><div class="big">${acc>=90?'🏆':acc>=70?'🎉':'💪'}</div><h1 style="margin:14px 0 6px">${acc>=90?'Suurepärane!':acc>=70?'Tubli töö!':'Hea pingutus!'}</h1>
   <div class="mut">${esc(ss.title)}</div><div class="kpis"><div class="kpi"><b style="color:var(--acc)">+${xp}</b><span>XP</span></div><div class="kpi"><b style="color:var(--ok)">${acc}%</b><span>täpsus</span></div><div class="kpi"><b style="color:var(--blue)">${ss.best}</b><span>parim seeria</span></div></div>
   <div class="mut sm">🔥 ${streak()} päeva järjest · täna ${today().xp}/${S.goal} XP</div>${sumList()}</div><div class="ctrl"><button class="btn" id="fin">Jätka</button></div>`;
  $$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say));
  $('#fin').onclick=()=>{closeSes();ss.onDone&&ss.onDone()}}
function sumList(){const m=new Map();ss.log.forEach(x=>m.set(x.id,(m.get(x.id)??true)&&x.ok));if(!m.size)return '';
  return `<div class="card" style="text-align:left;margin-top:18px;max-height:34vh;overflow:auto"><div class="cap" style="margin-bottom:8px">Selles tunnis (${m.size})</div>${[...m].map(([id,ok])=>{const it=ITEM[id];return `<div class="plan" style="padding:9px 0"><div class="chk ${ok?'on':''}" style="${ok?'':'border-color:var(--bad);color:var(--bad)'}">${ok?'✓':'!'}</div><div class="grow"><div style="font-weight:650">${esc(it.en)}</div><div class="sm mut">${esc(it.et)}</div></div><button class="play" data-say="${esc(it.en)}" style="margin:0;padding:6px 10px">🔊</button></div>`}).join('')}</div>`}
function result(ok,it,grade,extra=''){ // feedback sheet + FSRS
  ss.tot++;if(ok){ss.ok++;ss.combo++;ss.best=Math.max(ss.best,ss.combo);sfx.ok()}else{ss.combo=0;ss.mistakes++;sfx.bad()}
  const s=Q[qi];if(ss.mode==='exam'){if(it)ss.log.push({id:it.id,ok})}else if(s.t!=='intro'&&it){const c=S.cards[it.id]||{};const isNew=!c.reps;fsrs(c,grade);S.cards[it.id]=c;const d=today();d.rev++;if(ok)d.ok++;if(isNew)d.nw++;
    if(!ok){S.mist[it.id]=(S.mist[it.id]||0)+1}else if(S.mist[it.id]){if(--S.mist[it.id]<=0)delete S.mist[it.id]}
    ss.log.push({id:it.id,ok});
    if(!ok&&!s.again)Q.splice(Math.min(Q.length,qi+4),0,{t:s.t==='pick'?'build':s.t,id:it.id,again:1})}
  addXP(ok?(ss.combo>=5?4:3):0);
  const praise=rnd(['Suurepärane!','Täpselt!','Väga hea!','Super!','Perfektne!','Jätka samas vaimus!']);
  const sh=document.createElement('div');sh.className='sheet '+(ok?'ok':'bad');
  sh.innerHTML=`<div class="in"><h3>${ok?'✓ '+(grade===2?'Peaaegu õige':praise):'✕ Õige vastus:'}</h3>${it?`<div class="ansl">${enHtml(it.en)} <button class="play" id="sp" style="margin:0 0 0 6px;padding:5px 10px">🔊</button></div>`:''}${extra}<button class="btn ${ok?'ok':'bad'}" id="cont">Jätka</button></div>`;
  $('#ses').appendChild(sh);const c=$('#ctrl');if(c)c.style.visibility='hidden';
  if(it){$('#sp').onclick=()=>sayEn(it.en);if(!ok||s.t==='pick'||s.t==='type')sayEn(it.en)}
  $('#cont').onclick=()=>{stopAudio();next()}}

function exIntro(s,it){const tip=s.tip?`<div class="tipbox">💡 ${esc(s.tip)}</div>`:'';
  shell(`<div class="en">${enHtml(it.en)}</div><div class="et">${esc(it.et)}</div><div class="xs dim" style="margin-top:8px">Puuduta sõna, et näha tähendust</div>
   <div style="margin-top:14px"><button class="play" id="pe">🇪🇪 Eesti</button><button class="play" id="pn">🇬🇧 Inglise</button><button class="play" id="ps">🐢 Aeglaselt</button></div>${tip}`,
   (canSpeak()?`<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic">${MIC}</button><div class="sm mut" style="text-align:center;margin:-4px 0 12px">Ütle lause järele</div>`:'')+`<button class="btn" id="nx">Edasi</button>`,'Uus lause');
  const seq=async()=>{if(await sayEt(it.et)){await sleep(200);await sayEn(it.en)}};
  $('#pe').onclick=()=>{stopAudio();sayEt(it.et)};$('#pn').onclick=()=>{stopAudio();sayEn(it.en)};$('#ps').onclick=()=>{stopAudio();sayEn(it.en,0.6)};
  if(canSpeak())$('#mic').onclick=async()=>{const r=await doMic(it.en);if(r){sk('pron',r.sc);if(r.sc>=0.9){sfx.ok();addXP(1)}else sfx.tap()}};
  $('#nx').onclick=()=>{addXP(1);next()};if(S.set.autoplay)seq()}
async function doMic(target){const b=$('#mic');if(rec){stopListen();return null}b.classList.add('rec');$('#hd').innerHTML='<span class="mut">Kuulan…</span>';$('#sc').innerHTML='';
  const my=qi,alts=await listen(t=>{const h=$('#hd');if(h&&my===qi)h.textContent=t});if(my!==qi||!$('#mic'))return null;b.classList.remove('rec');if(micDead){step();return null}
  if(!alts||!alts.length){$('#hd').innerHTML='<span class="mut">Ei kuulnud – vajuta ja räägi uuesti</span>';return null}
  const r=score(target,alts);$('#hd').innerHTML=opsHtml(r.ops);$('#sc').innerHTML=r.sc>=0.9?`<span style="color:var(--ok)">${Math.round(r.sc*100)}% · suurepärane</span>`:r.sc>=0.7?`<span style="color:var(--mid)">${Math.round(r.sc*100)}% · peaaegu</span>`:`<span style="color:var(--bad)">${Math.round(r.sc*100)}% · proovi uuesti</span>`;return r}
function exSpeak(s,it){let tries=0;
  shell(`<div class="et big">${esc(it.et)}</div><div><button class="play" id="pe">🔊 Kuula</button></div>`,
   `<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic">${MIC}</button>
    <div class="two"><button class="btn ghost" id="nm">Ei saa praegu rääkida</button><button class="btn ghost" id="sh">Näita vastust</button></div>`,'Ütle inglise keeles');
  $('#pe').onclick=()=>{stopAudio();sayEt(it.et)};
  $('#nm').onclick=()=>{sesNoMic=true;toast('Mikrofon väljas selle tunni lõpuni');step()};
  $('#sh').onclick=()=>{sk('speak',0);result(false,it,1)};
  $('#mic').onclick=async()=>{const r=await doMic(it.en);if(!r)return;tries++;
    if(r.sc>=0.7){sk('speak',r.sc);sk('pron',r.sc);result(true,it,r.sc>=0.9?3:2,`<div class="sm" style="margin-bottom:12px">Sinu vastus: ${opsHtml(r.ops)}</div>`)}
    else if(tries>=2){sk('speak',r.sc);result(false,it,1,whyBtn(it,r.said))}else{sfx.bad();toast('Proovi veel kord 🎙️')}};
  setTimeout(()=>sayEt(it.et),150)}
function whyBtn(it,said){setTimeout(()=>{const b=$('#why');if(b)b.onclick=()=>{b.disabled=true;b.textContent='Mõtlen…';
  apiPost('check',{target:it.en,said}).then(r=>r.json()).then(j=>{b.outerHTML=`<div class="tipbox" style="margin:0 0 12px">🤖 ${esc(j.et||(j.error==='no_key'?'AI pole veel seadistatud.':'AI ei vastanud.'))}</div>`}).catch(()=>{b.textContent='AI ei vastanud'})}},50);
  return said?`<button class="play" id="why" style="margin:0 0 12px">🤖 Miks see vale oli?</button>`:''}
function tokens(en){return en.replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean)}
function exBuild(s,it){const tk=tokens(it.en);const pool=Object.values(ITEM).filter(x=>x.unit.level===it.unit.level&&x.id!==it.id);
  const lower=new Set(tk.map(w=>w.toLowerCase()));const extra=[];for(const x of shuffle(pool)){for(const w of tokens(x.en)){if(extra.length<Math.min(4,Math.ceil(tk.length/2))&&!lower.has(w.toLowerCase())){extra.push(w);lower.add(w.toLowerCase())}}if(extra.length>=3)break}
  const bank=shuffle([...tk,...extra].map((w,i)=>({w,i})));let picked=[];
  shell(`<div class="et big">${esc(it.et)}</div><div><button class="play" id="pe">🔊 Kuula</button></div><div class="slots" id="slots"></div><div class="bank" id="bank">${bank.map(b=>`<button class="wt" data-i="${b.i}">${esc(b.w)}</button>`).join('')}</div>`,
   `<button class="btn" id="ck" disabled>Kontrolli</button>`,'Ehita lause');
  $('#pe').onclick=()=>sayEt(it.et);
  const draw=()=>{$('#slots').innerHTML=picked.map(i=>`<button class="wt" data-p="${i}">${esc(bank.find(b=>b.i===i).w)}</button>`).join('');
    $$('#bank .wt').forEach(b=>b.classList.toggle('used',picked.includes(+b.dataset.i)));$('#ck').disabled=!picked.length;
    $$('#slots .wt').forEach(b=>b.onclick=()=>{sfx.tap();picked=picked.filter(x=>x!==+b.dataset.p);draw()})};
  $$('#bank .wt').forEach(b=>b.onclick=()=>{if(b.classList.contains('used'))return;sfx.tap();picked.push(+b.dataset.i);sayEn(b.textContent,1.05);draw()});
  $('#ck').onclick=()=>{const said=picked.map(i=>bank.find(b=>b.i===i).w).join(' ');const ok=norm(said).join(' ')===norm(it.en).join(' ');sk('build',ok?1:0);result(ok,it,ok?3:1)};
  setTimeout(()=>sayEt(it.et),150)}
function exPick(s,it){const pool=shuffle(Object.values(ITEM).filter(x=>x.unit.level===it.unit.level&&x.id!==it.id)).slice(0,3);const opts=shuffle([it,...pool]);let sel=null;
  shell(`<div style="text-align:center"><button class="bigplay" id="bp">🔊</button><button class="play" id="sl">🐢 Aeglaselt</button><button class="play" id="tx">👁 Näita teksti</button><div class="en hide" id="ent" style="margin-top:14px;font-size:24px">${enHtml(it.en)}</div></div>
   <div class="choices" style="margin-top:18px">${opts.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o.et)}</button>`).join('')}</div>`,`<button class="btn" id="ck" disabled>Kontrolli</button>`,'Kuula ja vali');
  $('#bp').onclick=()=>sayEn(it.en);$('#sl').onclick=()=>sayEn(it.en,0.6);$('#tx').onclick=()=>{$('#ent').classList.remove('hide');$('#tx').remove()};
  $$('.choice').forEach(b=>b.onclick=()=>{sfx.tap();$$('.choice').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=+b.dataset.i;$('#ck').disabled=false});
  $('#ck').onclick=()=>{const ok=opts[sel]===it;$$('.choice').forEach((b,i)=>{if(opts[i]===it)b.classList.add('ok');else if(i===sel)b.classList.add('bad')});sk('pick',ok?1:0);result(ok,it,ok?3:1,`<div class="sm" style="margin-bottom:12px">Tähendus: <b>${esc(it.et)}</b></div>`)};
  setTimeout(()=>sayEn(it.en),250)}
function exType(s,it){shell(`<div class="et big">${esc(it.et)}</div><div><button class="play" id="pe">🔊 Kuula</button></div><textarea class="ans" id="ta" placeholder="Kirjuta inglise keeles…" autocapitalize="sentences" autocomplete="off" spellcheck="false" style="margin-top:18px"></textarea>`,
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
  if(!out.length){const ex=nextNewIds(6);if(!ex.length){toast('Kõik läbitud! Vestle või kuula 🎧');return}return openSes('Lisatund',buildLearn(ex))}
  openSes('Päeva tund',out)}
function startReview(){const d=dueIds().slice(0,40);if(!d.length)return toast('Midagi pole korrata ✓');openSes('Kordamine',reviewQ(d))}
function startUnit(uid,direct){const u=C.units.find(x=>x.id===uid),ids=unitIds(u),nw=ids.filter(id=>!S.cards[id]);
  const go=()=>{if(nw.length)return openSes(u.title,buildLearn(nw));openSes(u.title+' · kordamine',reviewQ(shuffle(ids)))};if(direct)return go();
  const p=unitProgress(u),st=unitStars(u);$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="grow"></div><span class="pill lvl">${u.level}</span></div>
  <div class="stage" style="justify-content:flex-start"><div style="text-align:center;margin:8px 0 18px"><div class="uico">${u.ic}</div><div class="cap" style="margin-top:14px">Teema ${u.idx+1} / ${C.units.length}</div><h1 style="margin-top:6px">${esc(u.title)}</h1>
   <div class="mut" style="margin-top:6px">${p>=1?'★'.repeat(st)+'☆'.repeat(3-st)+' · läbitud':nw.length+' uut lauset · ~'+Math.ceil(nw.length*0.9+2)+' min'}</div></div>
   <div class="tipbox" style="margin:0 0 16px"><b>📖 Grammatika:</b> ${esc(u.tip)}</div>
   <div class="card flat"><div class="cap" style="margin-bottom:6px">Õpid ütlema</div>${u.items.slice(0,5).map(([et,en])=>`<div class="plan" style="padding:10px 0"><div class="grow"><div style="font-weight:650">${esc(en)}</div><div class="sm mut">${esc(et)}</div></div><button class="play" data-say="${esc(en)}" style="margin:0;padding:6px 10px">🔊</button></div>`).join('')}
   ${u.items.length>5?`<div class="sm mut" style="padding-top:8px">+ veel ${u.items.length-5} lauset</div>`:''}</div></div>
  <div class="ctrl"><button class="btn" id="ust">${nw.length?(p>0?'Jätka tundi':'Alusta tundi'):'Korda teemat'}</button></div>`;
  $('#sx').onclick=()=>{$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow=''};$$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say));$('#ust').onclick=()=>{sfx.tap();go()}}
function startMistakes(){const ids=Object.keys(S.mist).filter(id=>ITEM[id]).sort((a,b)=>S.mist[b]-S.mist[a]).slice(0,20);if(!ids.length)return toast('Vigu pole – tubli! ✓');
  openSes('Vigade parandus',shuffle(ids).flatMap(id=>[{t:'build',id},{t:canSpeak()?'speak':'type',id,alt:'type'}]),{mode:'mist'})}
function showGrammar(){$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="grow"><b>📖 Grammatika</b></div></div><div class="stage" style="justify-content:flex-start">${LEVELS.map(L=>`<div class="lv cap" style="margin:18px 0 8px;color:var(--acc)">${L} · ${LVN[L]}</div>`+C.units.filter(u=>u.level===L).map(u=>`<div class="card flat" style="margin-bottom:10px"><div class="row" style="margin-bottom:6px"><span>${u.ic}</span><b>${esc(u.title)}</b></div><div class="sm" style="color:var(--tipc);line-height:1.55">${esc(u.tip)}</div></div>`).join('')).join('')}</div>`;
  $('#sx').onclick=()=>{$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow=''}}

