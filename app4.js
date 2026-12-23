'use strict';
/* LondonSpeak v5: külalisrežiim, õppija mudel v2, adaptiivne test, sõnastik, väljakutsed, liiga, seeria külmutus, meeldetuletused, käivitus */

/* ---------- seeria + külmutus ---------- */
function streak(){const has=d=>S.days[ymd(d)]?.xp>0,fr=d=>!!(S.frz&&S.frz.used&&S.frz.used[ymd(d)]);let n=0,d=new Date();if(!has(d))d=new Date(d-DAY);
  while(has(d)||fr(d)){if(has(d))n++;d=new Date(d-DAY)}return n}
function freezeCheck(){if(!S.frz||typeof S.frz!=='object')S.frz={n:0,used:{}};if(!S.frz.used)S.frz.used={};
  const has=d=>S.days[ymd(d)]?.xp>0,y=new Date(Date.now()-DAY),y2=new Date(Date.now()-2*DAY);
  if(!has(y)&&!S.frz.used[ymd(y)]&&(has(y2)||S.frz.used[ymd(y2)])&&S.frz.n>0){S.frz.n--;S.frz.used[ymd(y)]=1;save();toast('Eile jäi õppimata, aga kasutasime sinu vaba päeva. Päevade rida jätkub.',4000)}
  const s=streak();if(s>0&&s%7===0&&has(new Date())&&S.frz.aw!==ymd()){S.frz.aw=ymd();S.frz.n=Math.min(2,(S.frz.n||0)+1);save();toast('Seitse päeva järjest! Said ühe vaba päeva varuks.',4000)}}

/* ---------- õppija mudel v2 ---------- */
function weakUnits(){return C.units.map(u=>({u,m:unitIds(u).reduce((a,id)=>a+(S.mist[id]||0),0)})).filter(x=>x.m>0).sort((a,b)=>b.m-a.m).slice(0,3)}
const SKN={speak:'rääkimine',build:'lauseehitus',pick:'kuulamine',type:'kirjutamine'};
function weakSkill(){let w=null,mn=2;for(const k of ['speak','build','pick','type']){const a=S.sk[k];if(a&&a[1]>=5){const r=a[0]/a[1];if(r<mn){mn=r;w=k}}}return mn<0.85?w:null}
function pickType(c){let t=pickType0(c);const w=weakSkill();if(w&&c&&c.reps&&Math.random()<0.3){t=({speak:'speak',build:rnd(['build','gap']),pick:rnd(['pick','dict']),type:'type'})[w];if(t==='speak'&&!canSpeak())t='type'}return t}
function acc7(){let ok=0,rev=0;for(let i=0;i<7;i++){const d=S.days[ymd(new Date(Date.now()-i*DAY))];if(d){ok+=d.ok||0;rev+=d.rev||0}}return rev>=20?ok/rev:null}
function newQuota(){const a=acc7(),b=S.set.newPerDay;return a==null?b:a<0.75?Math.max(3,Math.round(b/2)):a>0.92?b+5:b}
function learnerCtx(){const weak=Object.keys(S.mist).filter(id=>ITEM[id]).sort((a,b)=>S.mist[b]-S.mist[a]).slice(0,6).map(id=>ITEM[id].en);
  const recent=Object.entries(S.cards).filter(([id,c])=>ITEM[id]&&c.reps).sort((a,b)=>(b[1].last||0)-(a[1].last||0)).slice(0,8).map(([id])=>({en:ITEM[id].en,et:ITEM[id].et}));
  const cu=curUnit();const focus=[...weakUnits().map(x=>x.u),...(cu?[cu]:[])].slice(0,3).map(u=>u.title+': '+u.tip);
  return {weak,recent,focus,style:S.set.frStyle||'',known:knownWords()}}
function knowCard(){return ''}
function progLinks(){const r=(a,i,t,d)=>`<button class="lrow" ${a}><div class="ico">${i}</div><div class="grow"><b>${t}</b><div class="sm mut">${d}</div></div><span class="mut">›</span></button>`;
  return '<div class="sec-t"><h3>Veel</h3></div>'+r('data-x5="course"','📘','Õppekava ja metoodika','Kuidas kursus on üles ehitatud')+(USER&&!USER.guest?r('data-act="history"','💬','Vestlused AI-ga','Varasemad vestlused ja kokkuvõtted')+r('data-act="errs"','✍️','Vestlustes tehtud vead',AIN()+' jättis need meelde. Siin saad neid korrata.'):'')}

/* ---------- adaptiivne tasemetest ---------- */
function catNext(){const L=LEVELS[OB.li],used=new Set(OB.qs.map(q=>q.en));const items=C.units.filter(u=>u.level===L).flatMap(u=>unitIds(u).map(id=>ITEM[id]));
  const it=rnd(items.filter(x=>!used.has(x.en)))||rnd(items);const opts=shuffle([it.et,...shuffle(items.filter(x=>x!==it)).slice(0,3).map(x=>x.et)]);return {L,en:it.en,opts,ok:opts.indexOf(it.et)}}
function catStep(ok){OB.tr.push(OB.li+(ok?0.5:-0.5));OB.li=Math.max(0,Math.min(LEVELS.length-1,OB.li+(ok?1:-1)))}
function catLevel(){const t=OB.tr.slice(-6),m=t.reduce((a,b)=>a+b,0)/Math.max(1,t.length);return LEVELS[Math.max(0,Math.min(LEVELS.length-1,Math.floor(m+0.25)))]}

/* ---------- väljakutsed ja liiga ---------- */
const CH=[['Kogu {n} punkti',d=>d.xp,[40,60,90]],['Õpi {n} uut lauset',d=>d.nw,[5,8,10]],['Korda {n} lauset',d=>d.rev,[10,20,30]],['Vasta {n} korda õigesti',d=>d.ok,[10,15,25]],['Tee üks rääkimisharjutus',d=>d.talk?1:0,[1]],['Õpi {n} minutit',d=>Math.floor((d.sec||0)/60),[5,10,15]]];
function dayCh(){const seed=+ymd().replace(/-/g,''),idx=[seed%6,(seed*7+2)%6,(seed*13+4)%6],out=[];for(let i of idx){while(out.some(o=>o.i===i))i=(i+1)%6;const c=CH[i],n=c[2][seed%c[2].length];out.push({i,t:c[0].replace('{n}',n),n,v:Math.min(n,c[1](today()))})}return out}
function homeExtras(){freezeCheck();const ch=dayCh(),d=today(),n=ch.filter(c=>c.v>=c.n).length,done=n===ch.length;if(done&&!d.chb){d.chb=1;addXP(15);setTimeout(()=>{sfx.win();toast('Päeva väljakutsed on tehtud. Said 15 lisapunkti!',3500)},400)}
  return `${USER&&USER.guest&&!localStorage.getItem('ls.noguest')?`<div class="card g5c"><div class="grow sm"><b>See on demo.</b> Sinu edenemine jääb alles siis, kui lood konto.</div><button class="play" data-act="mkacc">Loo konto</button><button class="x" data-act="noguest" aria-label="Sulge">✕</button></div>`:''}
  <details class="card fold"><summary><h3>Päeva väljakutsed</h3><span class="sm mut">${done?'Kõik tehtud':n+' tehtud '+ch.length+'-st'}${S.frz&&S.frz.n?', varuks '+nEt(S.frz.n,'vaba päev','vaba päeva'):''}</span></summary>
   ${ch.map(c=>`<div class="plan" style="padding:10px 0"><div class="chk ${c.v>=c.n?'on':''}">${c.v>=c.n?'✓':''}</div><div class="grow"><div style="font-weight:650;font-size:15px">${c.t}</div><div class="bar" style="margin-top:6px;height:6px"><i style="width:${c.v/c.n*100}%"></i></div></div><span class="sm mut">${c.v>=c.n?'Tehtud':'Veel '+(c.n-c.v)}</span></div>`).join('')}</details>`}
function leagueCard(){const now=new Date(),dow=(now.getDay()+6)%7,ws=new Date(now-dow*DAY);let me=0;for(let i=0;i<=dow;i++)me+=S.days[ymd(new Date(+ws+i*DAY))]?.xp||0;
  const wk=Math.floor((Date.now()/DAY+3)/7),frac=(dow+now.getHours()/24+0.05)/7;
  const rows=['Mia','Leo','Anna','Oskar','Emma','Karl','Liis'].map((n,i)=>({n,xp:Math.round((0.45+Math.abs(Math.sin(wk*7.13+i*3.7))*1.2)*S.goal*7*frac)}));
  rows.push({n:(uname()||'Sina')+' (sina)',xp:me,me:1});rows.sort((a,b)=>b.xp-a.xp);const pos=rows.findIndex(r=>r.me)+1;
  return `<div class="sec-t"><h3>Nädala liiga</h3><span class="sm mut">${pos}. koht</span></div><div class="card">${rows.map((r,i)=>`<div class="plan" style="padding:9px 0"><div class="chk ${i<3?'on':''}" style="${r.me?'background:var(--acc);border-color:var(--acc);color:#1d1606':''}">${i+1}</div><div class="grow" style="font-weight:${r.me?800:600}">${esc(r.n)}</div><span class="sm" style="font-weight:700">${r.xp} punkti</span></div>`).join('')}</div>`}

/* ---------- sõnastik ---------- */
function addWord(en,et){const n=addMyWords([{en,et}]);toast(n?'Lisasin selle sinu sõnade hulka.':'See sõna on sul juba olemas.')}
function showDict(q0=''){overlay('Sõnastik',`<input id="dq" placeholder="Otsi inglise või eesti keeles" autocomplete="off" autocapitalize="none" value="${esc(q0)}"><div id="dres" style="margin-top:14px"></div>`);
  const row=(en,et,extra='')=>`<div class="lrow" style="cursor:default"><div class="grow"><b>${esc(en)}</b><div class="sm mut">${esc(et)}</div>${extra}</div><button class="play" data-say="${esc(en)}" style="margin:0;padding:7px 10px">🔊</button><button class="play" data-add="${esc(en)}" data-et="${esc(et)}" style="margin:0;padding:7px 10px">＋</button></div>`;
  const bind=()=>{$$('#dres [data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say,0.9));$$('#dres [data-add]').forEach(b=>b.onclick=()=>addWord(b.dataset.add,b.dataset.et))};
  const askAI=async q=>{const r=$('#dres');r.innerHTML='<div class="mut">Otsin…</div>';let j=null;try{j=await (await apiPost('define',{q})).json()}catch(e){}
    if(!j||j.error){r.innerHTML=`<div class="card flat mut">${j&&j.error==='no_key'?'Seda sõna ei saa praegu AI abil otsida.':j&&j.error==='rate'?esc(j.msg):'Seda sõna ma ei leidnud. Proovi mõnda teist.'}</div>`;return}
    r.innerHTML=row(j.en,j.et,`<div class="xs dim" style="margin-top:4px">${[j.ipa,j.pos].filter(Boolean).map(esc).join(', ')}</div>${j.ex_en?`<div class="sm" style="margin-top:6px">${esc(j.ex_en)}<br><span class="mut">${esc(j.ex_et||'')}</span></div>`:''}`);bind()};
  const run=()=>{const q=$('#dq').value.trim().toLowerCase(),r=$('#dres');if(q.length<2){r.innerHTML=`<div class="mut sm">Sõnastikus on ${Object.keys(G).length+(BD.idx?BD.idx.n:0)} sõna ja kõik kursuse ${C.units.length*10} lauset. ${AI_ON?'Kui mõnda sõna siin pole, otsib AI selle üles.':''}<br>Plussmärgiga lisad sõna oma kordamisse.</div>${AI_ON&&USER&&!USER.guest?`<div class="card" style="margin-top:16px"><h3>Erialasõnad</h3><div class="sm mut" style="margin:6px 0 10px">Kirjuta oma eriala või teema ja AI koostab 12 sõna ja fraasi, mida selles töös päriselt kasutatakse.</div><input id="pk" placeholder="näiteks keevitus või raamatupidamine" maxlength="80"><div style="margin-top:10px"><button class="btn sec" id="pkb">Koosta sõnaloend</button></div><div id="pkr" style="margin-top:12px"></div></div>`:''}`;
      const pb=$('#pkb');if(pb)pb.onclick=async()=>{const t=$('#pk').value.trim();if(!t)return;pb.disabled=true;$('#pkr').innerHTML='<div class="mut">Koostan…</div>';let j=null;try{j=await (await apiPost('pack',{topic:t,level:S.level})).json()}catch(e){}pb.disabled=false;
        if(!j||!j.items){$('#pkr').innerHTML=`<div class="mut sm">${j&&j.error==='rate'?esc(j.msg):'Seekord ei õnnestunud. Proovi palun uuesti.'}</div>`;return}
        $('#pkr').innerHTML=`<button class="btn" id="pka" style="margin-bottom:12px">Lisa kõik ${j.items.length} kordamisse</button>`+j.items.map(it=>row(it.en,it.et)).join('');$$('#pkr [data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say,0.9));$$('#pkr [data-add]').forEach(b=>b.onclick=()=>addWord(b.dataset.add,b.dataset.et));
        $('#pka').onclick=()=>{const n=addMyWords(j.items);toast(n?'Lisasin '+n+' sõna sinu kordamisse.':'Need sõnad on sul juba olemas.');$('#pka').disabled=true}};return}
    const ws=Object.entries(G).filter(([k,v])=>k.startsWith(q)||v.toLowerCase().includes(q)).sort((a,b)=>(a[0].startsWith(q)?0:1)-(b[0].startsWith(q)?0:1)||a[0].length-b[0].length).slice(0,25);
    const ss=Object.values(ITEM).filter(it=>it.en.toLowerCase().includes(q)||it.et.toLowerCase().includes(q)).slice(0,8);
    r.innerHTML=(ws.length?ws.map(([k,v])=>row(k,v)).join(''):'')+'<div id="dbig"></div>'+(ss.length?`<div class="cap" style="margin:14px 0 8px">Laused</div>`+ss.map(it=>row(it.en,it.et)).join(''):'')+
      (AI_ON?`<button class="btn sec" id="dai" style="margin-top:8px">Küsi AI-lt sõna „${esc(q)}“ kohta</button>`:(!ws.length&&!ss.length?'<div class="card flat mut">Ei leidnud midagi. Proovi mõnda teist sõna.</div>':''));bind();const b=$('#dai');if(b)b.onclick=()=>askAI(q);
    bdSearch(q).then(rows=>{const d=$('#dbig');if(!d||$('#dq').value.trim().toLowerCase()!==q)return;const have=new Set(ws.map(x=>x[0]));rows=rows.filter(x=>!have.has(x[0]));if(!rows.length)return;d.innerHTML=rows.map(([k,v])=>row(k,v)).join('');bind()})};
  $('#dq').oninput=run;run();if(!isIOS)$('#dq').focus()}

/* ---------- suur sõnastik (dict/): laetakse osade kaupa vajadusel ---------- */
const BD={idx:null,ch:{},p:null};
function bdInit(){return BD.p||(BD.p=fetch('dict/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.e)BD.idx=j}).catch(()=>{}))}
function bdAt(L,w){let lo=0,hi=L.length-1,a=0;while(lo<=hi){const m=(lo+hi)>>1;if(L[m]<=w){a=m;lo=m+1}else hi=m-1}return a}
async function bdChunk(k,i){const id=k+i;if(!BD.ch[id])BD.ch[id]=await fetch('dict/'+id+'.json?v='+BD.idx.v).then(r=>r.json()).catch(()=>({}));return BD.ch[id]}
async function bdLook(w){await bdInit();if(!BD.idx)return null;w=String(w).toLowerCase();const c=await bdChunk('e',bdAt(BD.idx.e,w));return c[w]||c[w.replace(/'s$/,'')]||null}
async function bdSearch(q){await bdInit();if(!BD.idx||q.length<2)return[];const out=[];
  for(const k of ['e','r']){const L=BD.idx[k]||[];if(!L.length)continue;for(let i=bdAt(L,q),n=0;i<L.length&&n<3;i++,n++){if(n&&L[i]>q&&!L[i].startsWith(q))break;const c=await bdChunk(k,i);for(const w in c)if(w.startsWith(q))out.push(k==='e'?[w,c[w]]:[c[w],w])}}
  const seen=new Set();return out.filter(x=>!seen.has(x[0])&&seen.add(x[0])).sort((a,b)=>a[0].length-b[0].length).slice(0,30)}
window.bdLook=bdLook;

/* ---------- vahelesegamine: kasutaja hakkab rääkima ja AI-õpetaja jääb vait ---------- */
function bargeIn(reply,Ctor=SR){if(!Ctor||S.set.barge===false)return null;const known=new Set(norm(reply));
  let br=null,cut=false,over=false,n=0,ci=0,text='',tm=0,done;const p=new Promise(r=>done=r);
  const start=()=>{if(over||n++>3)return;try{br=new Ctor();br.lang=S.set.enLang;br.interimResults=true;br.continuous=true;
    br.onresult=e=>{if(over)return;const part=i=>{let t='';for(let x=i;x<e.results.length;x++)t+=e.results[x][0].transcript+' ';return t.trim()};
      if(!cut){const i=e.results.length-1,w=norm(part(i)),nw=w.filter(x=>!known.has(x)).length;
        if(w.length>=2&&nw/w.length>=.5){cut=true;ci=i;stopAudio();buzz(8);const m=$('#micc');if(m)m.classList.add('rec')}}
      if(cut){text=part(ci);const h=$('#hdc');if(h)h.textContent=text;clearTimeout(tm);tm=setTimeout(()=>{try{br.stop()}catch(e){}},1500)}};
    br.onerror=()=>{};br.onend=()=>{if(cut){over=true;const m=$('#micc');if(m)m.classList.remove('rec');done(text)}else if(!over)setTimeout(start,250)};br.start()}catch(e){}};
  setTimeout(start,350);
  return{done(){if(cut)return p;over=true;try{br&&br.abort()}catch(e){}return Promise.resolve('')}}}

/* ---------- lood: lugemine ja kuulamine ---------- */
let STORIES=null;
function storyRow(){if(!STORIES)return '';const li=LEVELS.indexOf(levelInfo().level);const s=STORIES.find(x=>!S.cards['st:'+x.id]&&LEVELS.indexOf(x.level)<=li+1);
  return s?`<button class="lrow" data-act="story:${s.id}"><div class="ico">📚</div><div class="grow"><b>Loe ja kuula: ${esc(s.title)}</b><div class="sm mut">Tase ${s.level}, lühike lugu ${s.q.length} küsimusega</div></div><span class="mut">›</span></button>`:''}
async function showStories(){if(!STORIES){try{STORIES=await (await fetch('stories.json?v='+CV9+'')).json()}catch(e){toast('Lugusid ei õnnestunud laadida. Kontrolli internetiühendust.',3500);return}}
  overlay('Lood',`<div class="mut sm" style="margin-bottom:12px">Loe, kuula ja kontrolli, kas said aru. Puuduta sõna, kui tahad näha selle tähendust.</div>`+STORIES.map(s=>`<button class="lrow" data-st="${s.id}"><div class="ico">${S.cards['st:'+s.id]?'✓':s.level}</div><div class="grow"><b>${esc(s.title)}</b><div class="sm mut">Tase ${s.level}, ${s.paras.join(' ').split(/\s+/).length} sõna ja ${s.q.length} küsimust</div></div><span class="mut">›</span></button>`).join(''));
  $$('[data-st]').forEach(b=>b.onclick=()=>openStory(b.dataset.st))}
function openStory(id){const s=STORIES.find(x=>x.id===id);if(!s)return;let tok=0;
  overlay(esc(s.title),`<div class="row" style="margin-bottom:16px"><button class="play" id="stp" style="margin:0">Kuula</button><button class="play" id="sts" style="margin:0">Aeglaselt</button><span class="pill lvl" style="margin-left:auto">${s.level}</span></div>`+s.paras.map((p,i)=>`<p class="story" id="sp${i}">${enHtml(p)}</p>`).join('')+`<div class="xs dim" style="margin:4px 0 20px">Puuduta sõna, et näha selle tähendust.</div><div id="stq"></div>`);
  const play=async rate=>{const my=++tok;stopAudio();for(let i=0;i<s.paras.length;i++){$$('.story').forEach((e,k)=>e.classList.toggle('on',k===i));
      for(const t of (s.paras[i].match(/[^.!?]+[.!?]+["”]?\s*/g)||[s.paras[i]])){if(my!==tok||!$('#sp0'))return;if(!(await sayEn(t.trim(),rate)))return}}$$('.story').forEach(e=>e.classList.remove('on'))};
  $('#stp').onclick=()=>play();$('#sts').onclick=()=>play(0.7);$('#sx').onclick=()=>{tok++;stopAudio();showStories()};
  const qs=s.q.map(([q,o])=>{const opts=shuffle(o);return {q,opts,ok:opts.indexOf(o[0])}}),ans=[];
  const drawQ=()=>{const done=qs.every((_,i)=>ans[i]!=null);$('#stq').innerHTML=`<div class="cap" style="margin-bottom:10px">Kas said aru?</div>`+qs.map((q,i)=>`<div class="card flat"><b>${esc(q.q)}</b><div class="choices" style="margin-top:10px">${q.opts.map((o,k)=>`<button class="choice ${ans[i]==null?'':k===q.ok?'ok':ans[i]===k?'bad':''}" data-q="${i}" data-k="${k}">${esc(o)}</button>`).join('')}</div></div>`).join('')+
      (done?`<button class="btn" id="stf">Valmis, ${nEt(qs.filter((q,i)=>ans[i]===q.ok).length,'õige vastus','õiget vastust')} ${qs.length}-st</button>`:'');
    $$('#stq .choice').forEach(b=>b.onclick=()=>{const i=+b.dataset.q;if(ans[i]!=null)return;ans[i]=+b.dataset.k;const ok=ans[i]===qs[i].ok;ok?sfx.ok():sfx.bad();sk('pick',ok?1:0);addXP(ok?4:0);drawQ();const f2=$('#stf');if(f2)f2.scrollIntoView({behavior:'smooth',block:'center'})});
    const f=$('#stf');if(f)f.onclick=()=>{tok++;stopAudio();if(!S.cards['st:'+s.id]){S.cards['st:'+s.id]={done:Date.now(),due:9e15};addXP(8)}save();closeOv();render()}};
  drawQ()}

/* ---------- sõnasprint ---------- */
function gamePool(){const ok=v=>v&&v.length<=26&&v[0]!=='('&&!/^[A-ZÕÄÖÜ]/.test(v);const ws=new Set();
  const add=it=>(it.en.toLowerCase().match(/[a-z']+/g)||[]).forEach(w=>{if(w.length>2&&ok(G[w]))ws.add(w)});
  Object.keys(S.cards).forEach(id=>{if(ITEM[id])add(ITEM[id])});if(ws.size<25){const cu=curUnit()||C.units[0];C.units.filter(u=>u.level===cu.level).forEach(u=>unitIds(u).forEach(id=>add(ITEM[id])))}return [...ws]}
function startGame(sec=60){const pool=shuffle(gamePool());if(pool.length<8){toast('Õpi enne mõni tund ära, siis saad ka mängida.',3500);return}let i=0,score=0,combo=0,left=sec,miss=[],lock=false;
  $('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  const end=()=>{clearInterval(tm);const rec=score>(S.gbest||0);if(rec)S.gbest=score;addXP(Math.min(15,score));sk('pick',score,score+miss.length);save();rec?sfx.win():sfx.ok();
    $('#ses').innerHTML=`<div class="hd"></div><div class="stage done"><div class="big">⏱</div><h1 style="margin:14px 0 6px">${nEt(score,'õige sõna','õiget sõna')}</h1><div class="mut">${rec?'Uus rekord!':'Sinu rekord on '+(S.gbest||0)+'.'} Said ${Math.min(15,score)} punkti.</div>
     ${miss.length?`<div class="card" style="text-align:left;margin-top:18px;max-height:36vh;overflow:auto"><div class="cap" style="margin-bottom:6px">Korda neid</div>${[...new Set(miss)].map(w=>`<div class="plan" style="padding:8px 0"><div class="grow"><b>${esc(w)}</b><div class="sm mut">${esc(G[w])}</div></div><button class="play" data-say="${esc(w)}" style="margin:0;padding:6px 10px">🔊</button></div>`).join('')}</div>`:''}</div>
     <div class="ctrl"><div class="two"><button class="btn sec" id="gag">Mängi uuesti</button><button class="btn" id="gfin">Valmis</button></div></div>`;
    $$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say,0.9));$('#gfin').onclick=()=>{closeOv();render();checkBadges()};$('#gag').onclick=()=>startGame(sec)};
  const draw=()=>{const w=pool[i%pool.length],opts=shuffle([G[w],...shuffle(pool.filter(x=>x!==w&&G[x]!==G[w])).slice(0,3).map(x=>G[x])]);lock=false;
    $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="prog"><i id="gbar" style="width:${left/sec*100}%"></i></div><div class="combo" style="min-width:60px">${score} õiget</div></div>
     <div class="stage"><div class="kind" style="justify-content:center"><span class="k">Sõnasprint${combo>=3?', '+combo+' õiget järjest':''}</span></div><div class="hf" id="gw" data-w="${esc(w)}" style="margin-bottom:28px">${esc(w)}</div>
     <div class="choices">${opts.map(o=>`<button class="choice" style="text-align:center">${esc(o)}</button>`).join('')}</div></div>`;
    $('#sx').onclick=()=>{clearInterval(tm);closeOv();render()};
    $$('#ses .choice').forEach(b=>b.onclick=()=>{if(lock)return;lock=true;const ok=b.textContent===G[w];if(ok){score++;combo++;b.classList.add('ok');buzz(8);tone([[880,.08]])}
      else{combo=0;miss.push(w);b.classList.add('bad');$$('#ses .choice').forEach(x=>{if(x.textContent===G[w])x.classList.add('ok')});buzz([20,30,20])}
      i++;setTimeout(()=>{if(left>0&&!sesClosed())draw()},ok?180:900)})};
  const tm=setInterval(()=>{if(sesClosed()){clearInterval(tm);return}left-=0.25;const b=$('#gbar');if(b)b.style.width=Math.max(0,left/sec*100)+'%';if(left<=0)end()},250);draw()}

/* ---------- meeldetuletused (Web Push) ---------- */
function pushCard(){return !USER||USER.guest?'':pushCard0()}
function pushCard0(){const h=S.set.remind;return `<div class="card"><h3>Meeldetuletus</h3><div class="sm mut" style="margin:6px 0 4px">Saadame teavituse valitud kellaajal, aga ainult siis, kui sa pole sel päeval veel õppinud.${isIOS&&!standalone?' iPhone’is lisa LondonSpeak enne avakuvale. Selleks vajuta Jaga ja vali Lisa avakuvale.':''}</div>
  <label class="f">Kellaaeg</label><select id="rh"><option value="-1" ${h<0?'selected':''}>Väljas</option>${[7,8,9,12,17,18,19,20,21].map(x=>`<option value="${x}" ${h===x?'selected':''}>${x}:00</option>`).join('')}</select></div>`}
const b64uToBytes=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const b=atob(s+'==='.slice((s.length+3)%4));return Uint8Array.from(b,c=>c.charCodeAt(0))};
async function pushSet(h){try{if(h<0){await apiPost('push_unsub',{});try{const r=await navigator.serviceWorker.ready;const s=await r.pushManager.getSubscription();if(s)await s.unsubscribe()}catch(e){}S.set.remind=-1;save();toast('Meeldetuletus on välja lülitatud.');return}
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){toast(isIOS?'Lisa LondonSpeak enne avakuvale. Vajuta Jaga ja vali Lisa avakuvale.':'See brauser ei oska teavitusi saata.',4500);return}
    if(await Notification.requestPermission()!=='granted'){toast('Teavitused on selles seadmes keelatud. Luba need seadme seadetes.',4000);return}
    const reg=await navigator.serviceWorker.ready,k=(await (await fetch('api.php?a=push_key',{cache:'no-store'})).json()).key;
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToBytes(k)});
    const j=await (await apiPost('push_sub',{endpoint:sub.endpoint,hour:h,tz:-new Date().getTimezoneOffset()})).json();if(!j.ok)throw 0;S.set.remind=h;save();toast('Tuletame sulle iga päev kell '+h+':00 meelde.')}
  catch(e){toast('Meeldetuletust ei õnnestunud sisse lülitada. Proovi hiljem uuesti.',4000)}}

/* ---------- külalisrežiim ---------- */
const authScreen0=authScreen;
window.authScreen=function(note){authScreen0(note);const f=$('#af');if(!f)return;const d=document.createElement('div');
  d.innerHTML=`<button class="btn" id="guest" type="button">Alusta kohe ilma kontota</button><div class="xs dim" style="text-align:center;margin:10px 0 4px">Kõik on proovimiseks avatud. Kui tahad, et edenemine alles jääks, loo konto.</div><div class="cap" style="text-align:center;margin:18px 0 0">või kasuta kontot</div>`;
  const seg=$('.ob .seg');seg.parentNode.insertBefore(d,seg);const sb=$('#asub');if(sb)sb.classList.add('sec');
  $('#guest').onclick=()=>{try{sessionStorage.removeItem('ls.demo')}catch(e){}localStorage.setItem('ls.guest','1');location.replace(location.pathname)}};
const accountCard0=accountCard;
window.accountCard=function(){if(USER&&USER.guest)return `<div class="card"><h3>Konto</h3><div class="sm mut" style="margin:8px 0 14px">Praegu proovid demot ja iga külastus algab algusest. Kui lood konto kohe, tuleb tänane edenemine kaasa. Kontoga näed telefonis ja arvutis sama seisu ning saad kasutada õpetaja mälu ja meeldetuletusi.</div><button class="btn" data-act="mkacc">Loo tasuta konto</button></div>`;return accountCard0()};

/* ---------- AI seaded (admin) ---------- */
function aiNote(){return USER&&USER.guest?AIN()+' vestleb kontoga kasutajatega. Loo Seadetes tasuta konto, siis saate kohe rääkima hakata.':USER&&USER.admin?'Vestlus AI-ga vajab Anthropicu API võtit. Lisa see Seadete Admini lehel.':'Vestlus AI-ga pole veel sisse lülitatud. Dialoogid, tunnid ja hääldus töötavad ka ilma.'}
window.showAdmin=async function(){overlay('Admin','<div class="mut">Laadin…</div>');let j={},c={};try{[j,c]=await Promise.all([fetch('api.php?a=admin',{cache:'no-store'}).then(r=>r.json()),fetch('api.php?a=admin_cfg',{cache:'no-store'}).then(r=>r.json())])}catch(e){}
  const d=t=>t?new Date(t*1000).toLocaleDateString('et-EE'):'–',b=$('#ovb');if(!b)return;
  b.innerHTML=`<div class="card"><h3>AI seaded</h3><div class="sm" style="margin:8px 0 2px;font-weight:700;color:${c.has_key?'var(--ok)':'var(--bad)'}" id="kst">${c.has_key?'API võti on serveris olemas.':'API võti puudub. AI-õpetaja ja AI-sõnastik ei tööta.'}</div>
    <label class="f">Anthropicu API võti, algab tähtedega sk-ant-</label><input id="akey" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${c.has_key?'Uue võtme sisestamine asendab vana':'Kleebi võti siia'}" style="-webkit-text-security:disc">
    <div class="xs dim" style="margin-top:6px">Võti salvestatakse ainult serverisse väljapoole veebikausta ja seda ei näidata enam kunagi. Võtme saad lehelt platform.claude.com, kui valid API keys ja Create key.</div>
    <label class="f">AI ka külalistele ilma kontota</label><select id="agu"><option value="0" ${c.ai_guests?'':'selected'}>Ei, ainult sisselogitud kasutajatele</option><option value="1" ${c.ai_guests?'selected':''}>Jah, kõigile külastajatele, kulu on suurem</option></select>
    <div id="amsg2" class="sm" style="min-height:20px;margin:10px 0 6px"></div><button class="btn" id="asave">Salvesta ja testi</button></div>
   <div class="kpis"><div class="kpi"><b>${(j.users||[]).length}</b><span>kasutajat</span></div><div class="kpi"><b>${j.convos||0}</b><span>AI vestlust</span></div><div class="kpi"><b>${j.facts||0}</b><span>mälufakti</span></div></div>`+
   (j.users||[]).map(u=>`<div class="lrow" style="cursor:default"><div class="avatar">${esc((u.name[0]||'?').toUpperCase())}</div><div class="grow"><b>${esc(u.name)}</b><div class="sm mut">${esc(u.email)}</div><div class="xs dim">Tase ${esc(u.level)}, ${u.cards} lauset, ${u.xp} punkti, ${u.days} päeva, viimati ${d(u.last_seen)}</div></div></div>`).join('');
  $('#asave').onclick=async()=>{const m=$('#amsg2'),body={ai_guests:$('#agu').value==='1'},k=$('#akey').value.trim();if(k)body.key=k;$('#asave').disabled=true;m.style.color='var(--mut)';m.textContent='Salvestan ja testin ühendust…';
    let r={};try{r=await (await apiPost('admin_cfg',body)).json()}catch(e){}$('#asave').disabled=false;
    if(!r.ok){m.style.color='var(--bad)';m.textContent=r.msg||'Salvestamine ebaõnnestus.';return}$('#akey').value='';
    if(r.test){AI_ON=true;m.style.color='var(--ok)';m.textContent='Salvestatud. Võti töötab ja AI-õpetaja on sees.';$('#kst').style.color='var(--ok)';$('#kst').textContent='API võti on serveris olemas.';sfx.win()}
    else if(r.has_key){m.style.color='var(--bad)';m.textContent='Salvestatud, aga Anthropic ei võtnud võtit vastu. Kontrolli, et võti on õige ja kontol on krediiti.'}
    else{m.style.color='var(--mut)';m.textContent='Salvestatud. Võtit pole veel lisatud.'}}};

/* ---------- avalehe harjutuste ruudustik ---------- */
function practiceGrid(){const st=STORIES?'Loetud '+STORIES.filter(x=>S.cards['st:'+x.id]).length+' lugu '+STORIES.length+'-st':'Loe ja kuula';
  const T=[['friend','🤖',AIT(),'Vestle vabalt inglise keeles'],['hf','🎧','Kuulamisrežiim','Kuula lauseid näiteks autos'],['stories','📚','Lood',st],['game','⏱','Sõnasprint',S.gbest?'Rekord '+S.gbest+' sõna':'60 sekundit'],['snd','👄','Hääldus','Rasked häälikud ja rõhk'],['dict','🔎','Sõnastik','Otsi ja lisa sõnu']];
  return `<div class="sec-t"><h3>Vaba harjutamine</h3><span class="sm mut">Vali ise, mida veel teha</span></div><div class="grid2">${T.map(([a,i,t,d])=>`<button class="tile" data-act="${a}"><div class="ic">${practiceIcon30(a)}</div><div><b>${t}</b><span>${d}</span></div></button>`).join('')}</div>`}

/* ---------- vestluste ajalugu ja vead ---------- */
const dstr=t=>new Date(t*1000).toLocaleDateString('et-EE',{day:'numeric',month:'short'});
async function showHistory(){overlay('Vestlused AI-ga','<div class="mut">Laadin…</div>');let j={convos:[]};try{j=await (await fetch('api.php?a=convos',{cache:'no-store'})).json()}catch(e){}const b=$('#ovb');if(!b)return;
  b.innerHTML=(j.convos||[]).length?j.convos.map(c=>`<button class="lrow" data-cv="${c.id}"><div class="ico">${esc(c.cefr||'💬')}</div><div class="grow"><b>${dstr(c.created)}, ${esc(c.scenario||'Vaba vestlus')}</b><div class="sm mut">${esc(c.summary)}</div></div><span class="mut">›</span></button>`).join(''):'<div class="card flat mut">Siia ilmuvad sinu vestlused AI-ga koos kokkuvõttega. Kokkuvõte tekib siis, kui oled vestluses vähemalt kolm korda vastanud.</div>';
  $$('[data-cv]').forEach(x=>x.onclick=async()=>{let c=null;try{c=await (await fetch('api.php?a=convos&id='+x.dataset.cv,{cache:'no-store'})).json()}catch(e){}if(!c||c.error)return;const r=c.report||{};
    overlay(dstr(c.created)+', '+esc(c.scenario||'Vaba vestlus'),`<div class="card hero"><div style="position:relative;z-index:1"><div class="cap">Kokkuvõte${r.cefr?', tase '+esc(r.cefr):''}</div><div style="margin-top:6px">${esc(r.summary_et||'')}</div></div></div>
     ${(r.corrections||[]).map(k=>`<div class="card flat" style="margin-bottom:10px"><div class="w bad" style="text-decoration:line-through">${esc(k.said)}</div><div style="color:var(--ok);font-weight:650;margin:4px 0">${esc(k.better)}</div><div class="sm mut">${esc(k.why_et||'')}</div></div>`).join('')}
     <div class="cap" style="margin:10px 0">Vestlus</div>${(c.turns||[]).map(m=>`<div class="bubble ${m.role==='user'?'you':'them'}" style="animation:none">${m.role==='user'?esc(m.content):enHtml(m.content)}</div>`).join('')}`);$('#sx').onclick=showHistory})}
async function showErrs(){overlay('Vestlustes tehtud vead','<div class="mut">Laadin…</div>');let j={errs:[]};try{j=await (await fetch('api.php?a=errs',{cache:'no-store'})).json()}catch(e){}const b=$('#ovb');if(!b)return;const L=j.errs||[];
  b.innerHTML=`<div class="mut sm" style="margin-bottom:12px">${AIN()} jätab meelde vead, mida sa vestlustes teed, ja harjutab neid sinuga uuesti. Siin saad neid ise korrata.</div>`+
   (L.length?`<button class="btn" id="eq" style="margin-bottom:14px">Paranda ${nEt(Math.min(10,L.length),'lause','lauset')}</button>`+L.map(e=>`<div class="card flat" style="margin-bottom:10px"><div class="row"><div class="grow"><div class="w bad" style="text-decoration:line-through">${esc(e.said)}</div><div style="color:var(--ok);font-weight:650;margin:4px 0">${esc(e.better)}</div><div class="sm mut">${esc(e.why||'')}</div></div><button class="play" data-say="${esc(e.better)}" style="margin:0;padding:6px 10px">🔊</button><button class="x" data-eid="${e.id}">✕</button></div></div>`).join(''):'<div class="card flat mut">Vigu pole veel kogunenud. Pärast vestlust AI-ga ilmuvad parandused siia.</div>');
  $$('#ovb [data-say]').forEach(x=>x.onclick=()=>sayEn(x.dataset.say));$$('[data-eid]').forEach(x=>x.onclick=async()=>{await apiPost('errs',{id:+x.dataset.eid});showErrs()});
  const q=$('#eq');if(q)q.onclick=()=>errQuiz(shuffle(L).slice(0,10))}
function errQuiz(L){let i=0,ok=0;const step=()=>{if(i>=L.length){addXP(ok*3);sfx.win();overlay('Vestlustes tehtud vead',`<div class="done" style="margin-top:60px"><div class="big">${ok===L.length?'🏆':'💪'}</div><h1 style="margin:14px 0 6px">${nEt(ok,'õige vastus','õiget vastust')} ${L.length}-st</h1><div class="mut">Said ${ok*3} punkti.</div></div><div style="margin-top:30px"><button class="btn" id="eqf">Valmis</button></div>`);$('#eqf').onclick=showErrs;$('#sx').onclick=showErrs;return}
    const e=L[i];overlay(`Paranda ${i+1}. lause ${L.length}-st`,`<div class="kind"><span class="k">Sinu varasem viga</span></div><div class="en w bad" style="text-decoration:line-through;font-size:24px">${esc(e.said)}</div>
     <textarea class="ans" id="eta" placeholder="Kirjuta lause õigesti" autocapitalize="sentences" autocomplete="off" spellcheck="false" style="margin-top:8px"></textarea><div id="efb" style="margin:14px 0"></div><button class="btn" id="eck">Kontrolli</button>`);$('#sx').onclick=showErrs;
    $('#eck').onclick=()=>{if($('#eck').dataset.n){i++;step();return}const r=score(e.better,[$('#eta').value],true),good=r.sc>=0.85;if(good){ok++;sfx.ok()}else sfx.bad();
      $('#efb').innerHTML=`<div class="card flat"><b style="color:${good?'var(--ok)':'var(--bad)'}">${good?'Õige!':'Õige on nii:'}</b><div style="margin:6px 0;font-weight:650">${enHtml(e.better)}</div><div class="sm mut">${esc(e.why||'')}</div></div>`;sayEn(e.better);$('#eck').textContent='Edasi';$('#eck').dataset.n=1}};step()}

/* ---------- hääled ---------- */
const ETV=[['mari','Mari','naishääl'],['liivika','Liivika','naishääl'],['külli','Külli','naishääl'],['vesta','Vesta','naishääl'],['albert','Albert','meeshääl'],['kalev','Kalev','meeshääl'],['meelis','Meelis','meeshääl'],['tambet','Tambet','meeshääl'],['peeter','Peeter','meeshääl'],['indrek','Indrek','meeshääl']];
let _vo='';
function bestVoice(){const pick=_vo||S.set.enV;if(pick){const v=voices.find(v=>v.name===pick);if(v)return v}
  const want=S.set.enLang.toLowerCase(),pool=voices.filter(v=>v.lang.toLowerCase().replace('_','-')===want),all=pool.length?pool:voices;
  for(const re of [/samantha|ava|zoe|serena|aria|jenny|sonia|libby|female/i,/premium/i,/enhanced/i,/natural/i,/neural/i,/siri/i,/google/i,/samantha|daniel|ava|zoe|serena|evan|aria|jenny|sonia|ryan|libby/i]){const v=all.find(v=>re.test(v.name));if(v)return v}return all[0]}
const startFriend0=startFriend;window.startFriend=function(sc){_vo=EN_READY?lessonVoice():(S.set.frV||'__dev__');return startFriend0(sc)};
/* inglise neurohääl serverist (ette loodud laused); muu tekst ja vead → seadme hääl */
const EN_MISS=new Set();
function sayEnDev(t,rate){return new Promise(res=>{if(!('speechSynthesis' in window))return res(false);const tok=playTok;try{speechSynthesis.cancel()}catch(e){}
  const u=new SpeechSynthesisUtterance(t);const v=bestVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang=S.set.enLang;u.rate=rate||S.set.rate;
  let done=false;const fin=()=>{if(!done){done=true;res(tok===playTok)}};u.onend=fin;u.onerror=fin;speechSynthesis.speak(u);setTimeout(fin,4000+t.length*150)})}
let EN_READY=false,STT_READY=false;
const teacherVoices={'af_heart':'Heart','af_bella':'Bella','bf_emma':'Emma'};
const voiceMore={'af_sarah':'Sarah','af_kore':'Kore','af_aoede':'Aoede','bf_isabella':'Isabella'},voiceSub={af_heart:'Soe ja rahulik Ameerika hääl, meie soovitus',af_bella:'Elav ja selge Ameerika hääl',bf_emma:'Selge ja rahulik Briti hääl',af_sarah:'Pehme Ameerika hääl',af_kore:'Noorem ja kiirem Ameerika hääl',af_aoede:'Mahe Ameerika hääl',bf_isabella:'Ametlikum Briti hääl'};
const lessonVoice=()=>teacherVoices[S.set.enV]?S.set.enV:(EN_READY?'af_heart':'');
const teacherName=v=>teacherVoices[v]||v||(EN_READY?'Heart':'Seadme hääl');
const BL9=new Map(),BR9=new Map();async function blob9(u){if(BL9.has(u))return BL9.get(u);const r=await fetch(u);if(!r.ok)throw new Error('http '+r.status);const b=await r.blob();if(b.size<200)throw new Error('short');const o=URL.createObjectURL(b);BL9.set(u,o);BR9.set(u,b);if(BR9.size>48)BR9.delete(BR9.keys().next().value);if(BL9.size>48){const k=BL9.keys().next().value;URL.revokeObjectURL(BL9.get(k));BL9.delete(k)}return o}
function playUrl9(url,tok,onFail){AU.dataset.u=url;return new Promise(res=>{let done=false,tries=0;const fin=ok=>{if(!done){done=true;res(ok)}};
  const go=async()=>{let o;try{o=await blob9(url)}catch(e){return fail()}if(done)return;if(tok!==playTok)return fin(false);
    if(window.envFor9){setEnv9(null);const bb=BR9.get(url);if(bb)bb.arrayBuffer().then(ab=>envFor9(url,ab)).then(e=>{if(AU.dataset.u===url)setEnv9(e)}).catch(()=>{})}
    AU.onended=()=>fin(tok===playTok);AU.onerror=()=>{BL9.delete(url);fail()};AU.src=o;AU.defaultPlaybackRate=1;AU.playbackRate=1;
    const p=AU.play();if(p&&p.catch)p.catch(e=>{if(e&&e.name==='AbortError')return fin(false);fail()})};
  const fail=()=>{if(done)return;if(tok!==playTok)return fin(false);if(++tries<3)return setTimeout(go,400*tries);done=true;onFail?onFail().then(res):res(false)};
  go();setTimeout(()=>fin(false),40000)})}
function sayEn(t0,rate){const t1=String(t0||'').trim(),t=t1.includes(' ')?t1:t1.toLowerCase();const voice=EN_READY?(teacherVoices[_vo]?_vo:lessonVoice()):'';if(!EN_READY||!t||!voice)return sayEnDev(t1,rate);
  try{speechSynthesis.cancel()}catch(e){}const sp=Math.round(Math.max(0.6,Math.min(1.3,(rate||S.set.rate)/0.95))*20)/20;
  const url='api.php?a=tts&v=en&t='+encodeURIComponent(t)+'&voice='+voice+(sp!==1?'&sp='+sp:'');
  return playUrl9(url,playTok,()=>sayEnDev(t1,rate))}
function sayEt(t){return playUrl9(etUrl(t),playTok)}
const closeOv0=closeOv;window.closeOv=function(){_vo='';closeOv0()};
const vFlag=l=>({'en-us':'Ameerika hääl','en-gb':'Briti hääl','en-au':'Austraalia hääl','en-ie':'Iiri hääl','en-in':'India hääl','en-za':'Lõuna-Aafrika hääl','en-ca':'Kanada hääl','en-nz':'Uus-Meremaa hääl'})[l.toLowerCase().replace('_','-')]||l;
const vQual=n=>/premium/i.test(n)?'parim kvaliteet':/enhanced|natural|neural/i.test(n)?'hea kvaliteet':'';
const STYLES=[['','Sõbralik'],['teacher','Selgitav õpetaja'],['funny','Humoorikas ja kerge'],['business','Asjalik ärikeel'],['companion','Soe vestluskaaslane']];
function voicesCard(){const ev=(ETV.find(x=>x[0]===S.set.etV)||ETV[0])[1],dv=EN_READY?'LondonSpeaki hääl':'Seadme parim hääl',sel=(id,o,cur)=>`<select id="${id}">${o.map(([v,l])=>`<option value="${v}" ${String(v)===String(cur)?'selected':''}>${l}</option>`).join('')}</select>`,
   r=(b,t)=>`<div class="plan" style="padding:8px 0;min-height:0"><div class="grow sm mut">${t}</div><b>${esc(b)}</b></div>`;
  return `<div class="card"><h3>Hääled</h3>${r(ev,'Eesti hääl')}${r(S.set.enV||dv,'Inglise hääl tundides')}${r(teacherName(S.set.frV),'Vestlus AI-ga')}
   <button class="btn sec" data-act="voices" style="margin-top:10px">Kuula ja vali hääl</button>
   <details class="fold" style="margin-top:10px"><summary><b>Kiirus ja aktsent</b></summary>
   <label class="f">Eesti hääle kiirus</label>${sel('ets',[[0.8,'Aeglane'],[1,'Tavaline'],[1.2,'Kiire']],S.set.etSpeed)}
   <label class="f">Inglise hääle kiirus</label>${sel('rate',[[0.75,'Aeglane'],[0.85,'Rahulik'],[0.95,'Tavaline'],[1.05,'Loomulik']],S.set.rate)}
   <label class="f">Seadme hääle aktsent</label>${sel('enl',[['en-US','Ameerika'],['en-GB','Briti']],S.set.enLang)}
   <label class="f">Kuulamisrežiimi paus lausete vahel</label>${sel('hfp',[[0.7,'Lühike'],[1,'Tavaline'],[1.5,'Pikk']],S.set.hfPause)}</details></div>`}
let vTab='et';
function showVoices(){loadVoices();const en=[...voices].sort((a,b)=>(vQual(b.name)?1:0)-(vQual(a.name)?1:0)||a.lang.localeCompare(b.lang)||a.name.localeCompare(b.name));
  const row=(id,name,sub,on)=>`<div class="lrow" style="cursor:default;${on?'border-color:var(--acc);background:var(--accd)':''}"><button class="play" aria-label="Kuula häält ${esc(name)}" data-vp="${esc(id)}" style="margin:0;padding:9px 12px">▶</button><div class="grow"><b>${esc(name)}</b><div class="sm mut">${sub}</div></div><button class="go" data-vs="${esc(id)}">${on?'Valitud':'Vali'}</button></div>`;
  let body='';
  if(vTab==='et')body=ETV.map(([id,n,g])=>row(id,n,g,S.set.etV===id)).join('');
  else{const cur=vTab==='en'?S.set.enV:S.set.frV;body=(EN_READY?Object.entries(teacherVoices).map(([id,label])=>row(id,label,voiceSub[id]||'naishääl',(teacherVoices[cur]?cur:vTab==='fr'&&lessonVoice()||'af_heart')===id)).join(''):row('',vTab==='en'&&EN_READY?'LondonSpeaki hääl':'Seadme parim hääl',vTab==='en'&&EN_READY?'Ameerika hääl, mis kõlab igas seadmes ühtemoodi':'LondonSpeak valib sinu seadmest parima hääle',!cur))+(vTab==='en'&&!EN_READY?'<div class="cap" style="margin:14px 0 8px">Sinu seadme hääled</div>':'')+
    (EN_READY?'':en.length?en.map(v=>row(v.name,v.name,vFlag(v.lang)+(vQual(v.name)?', '+vQual(v.name):''),cur===v.name)).join(''):'<div class="card flat mut">Selles seadmes pole ühtegi inglise häält.</div>')+
    (EN_READY?`<div class="tipbox">${vTab==='en'?'Kuula näidiseid ja vali hääl, mis sulle kõige rohkem meeldib. Sama hääl loeb ette tunnid, sõnad ja testid. Häält saad siin igal ajal vahetada.':'Kuula näidiseid ja vali hääl, millega õpetaja sinuga vestleb. Kui sa siin häält ei vali, räägib õpetaja sama häälega nagu tundides.'}</div>`:`<div class="tipbox">${isIOS?'<b>Parem hääl iPhone’is.</b> Ava iPhone’i Seaded ning vali Hõlbustus, Kõnesisu ja Hääled. Laadi English alt alla mõni Premium-hääl, näiteks Ava või Zoe. Pärast seda ilmub hääl siia.':'<b>Parem hääl.</b> Androidis ava Seaded, vali Kõnesüntees ja Google ning laadi alla inglise hääled. Arvutis kõlavad kõige paremini Edge’i „Natural“ ja Chrome’i „Google“ hääled.'}</div>`)}
  overlay('Hääled',`<div class="seg" style="margin-top:0">${(EN_READY?[['en','Inglise'],['et','Eesti']]:[['et','Eesti'],['en','Inglise'],['fr',AIN()]]).map(([k,l])=>`<button data-vt="${k}" class="${vTab===k?'on':''}">${l}</button>`).join('')}</div>${body}`);
  $('#sx').onclick=()=>{stopAudio();closeOv();render()};$$('[data-vt]').forEach(b=>b.onclick=()=>{vTab=b.dataset.vt;showVoices()});
  $$('[data-vp]').forEach(b=>b.onclick=()=>{stopAudio();const id=b.dataset.vp;if(vTab==='et'){const o=S.set.etV;S.set.etV=id;sayEt('Tere! Mina olen sinu eesti keele hääl.');S.set.etV=o}
    else if(vTab==='en'&&!id){const o=S.set.enV;S.set.enV='';sayEn('Nice to meet you.').then(()=>0);S.set.enV=o}
    else{_vo=id||'__auto__';sayEn(vTab==='fr'?'Hi '+uname()+', I am '+S.set.friend+'. How was your day?':'Hello! This is how I sound in your lessons.');_vo=''}});
  $$('[data-vs]').forEach(b=>b.onclick=()=>{const id=b.dataset.vs;if(vTab==='et')S.set.etV=id;else if(EN_READY&&teacherVoices[id]){S.set.enV=S.set.frV=id}else if(vTab==='en')S.set.enV=id;else S.set.frV=id;save();sfx.ok();showVoices()})}

/* ---------- tegevused (delegeeritud) ---------- */
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;sfx.tap();
  if(a==='dict')showDict();else if(a==='voices')showVoices();else if(a==='hf')startHandsfree();else if(a==='friend')startFriend();else if(a==='snd'){talkSeg='snd';$('[data-t=talk]').click()}else if(a==='history')showHistory();else if(a==='errs')showErrs();else if(a==='stories')showStories();else if(a==='game')startGame();else if(a.startsWith('story:')){showStories().then(()=>openStory(a.slice(6)))}else if(a.startsWith('unit:'))startUnit(a.slice(5));else if(a==='noguest'){localStorage.setItem('ls.noguest','1');render()}
  else if(a==='mkacc'){localStorage.removeItem('ls.guest');sessionStorage.setItem('ls.am','register');location.replace(location.pathname)}});

/* ---------- käivitus ---------- */
(async()=>{applyTheme();let me=null;const meP=fetch('api.php?a=me',{cache:'no-store'});
  await new Promise(r=>{if(window.ready9)return r();window.ready9cb=r;setTimeout(r,15000)});
  try{me=await (await meP).json()}catch(e){try{const c=JSON.parse(localStorage.getItem('ls.lastuser')||'null');if(c)me={user:c,csrf:'',ai:false};else if(localStorage.getItem('ls.guest'))me={user:null,csrf:'',ai:false}}catch(e2){}}
  if(!me){$('#tabs').classList.add('hide');$('#app').innerHTML='<div class="card" style="margin-top:40px">Internetiühendust ei ole. Kontrolli ühendust ja proovi uuesti.<br><button class="btn" style="margin-top:16px" data-reload>Proovi uuesti</button></div>';return}
  CSRF=me.csrf||'';AI_ON=!!me.ai;EN_READY=!!me.en;if(me.voices)Object.assign(teacherVoices,voiceMore);STT_READY=!!me.stt;const guest=!me.user&&localStorage.getItem('ls.guest')==='1';
  if(!me.user&&!guest){localStorage.removeItem('ls.lastuser');if(sessionStorage.getItem('ls.am')==='register'){authMode='register';sessionStorage.removeItem('ls.am')}
    return authScreen(new URLSearchParams(location.search).get('link')==='expired'?'See sisselogimislink on aegunud. Küsi palun uus link.':'')}
  USER=me.user||{id:0,name:'sõber',email:'',guest:true};if(me.user){localStorage.setItem('ls.lastuser',JSON.stringify(USER));localStorage.removeItem('ls.guest')}
  LS=USER.guest?'londonspeak.guest':'londonspeak.u'+USER.id;if(USER.guest)demoReset();S=hydrate(JSON.parse(localStorage.getItem(LS)||'null'));applyTheme();
  bdInit();
  try{await loadContent()}catch(e){$('#app').innerHTML='<div class="card" style="margin-top:40px">Tundide laadimine ei õnnestunud. Kontrolli internetiühendust ja proovi uuesti.<br><button class="btn" style="margin-top:16px" data-reload>Proovi uuesti</button></div>';return}
  for(const f of ['glossary2','glossary3'])try{Object.assign(G,await (await fetch(f+'.json?v='+CV9)).json())}catch(e){}
  fetch('stories.json?v='+CV9+'').then(r=>r.json()).then(j=>{STORIES=j;if(tab==='home'&&sesClosed()&&S.onb)render()}).catch(()=>{});
  regMy();if(!USER.guest){await pull();const g=localStorage.getItem('londonspeak.guest');
    if(g&&!S.updatedAt){try{S=hydrate(JSON.parse(g));regMy();save();localStorage.removeItem('londonspeak.guest');setTimeout(()=>toast('Demos tehtud edenemine on nüüd sinu kontol.',3500),600)}catch(e){}}}
  applyTheme();render();if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  let d0=ymd();setInterval(()=>{if(ymd()!==d0){d0=ymd();if(tab==='home'&&sesClosed()&&S.onb)render()}},60000)})();

/* demo (ilma kontota): iga lehe avamine ja värskendus algab puhtalt lehelt – eelmise külastaja testid ja saavutused ei jää ette */
function demoReset(){try{Object.keys(localStorage).filter(k=>k.startsWith('londonspeak.guest')).forEach(k=>localStorage.removeItem(k));localStorage.removeItem('ls.noguest');sessionStorage.removeItem('ls.demo')}catch(e){}}

function practiceIcon30(key){
  const paths={
    friend:'M21 11a9 8 0 0 1-9 8 11 11 0 0 1-4-.7L3 21l1.5-5A8 8 0 0 1 3 11a9 8 0 0 1 18 0ZM8 10v2m4-5v8m4-6v4',
    hf:'M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v8H5a2 2 0 0 1-2-2Zm18 0h-4v8h2a2 2 0 0 0 2-2Z',
    stories:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    game:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM10 2h4m-2 0v4m6 2 2-2m-8 8 3-4',
    snd:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
    dict:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6'
  };
  return I5('<path d="'+paths[key]+'"/>');
}
