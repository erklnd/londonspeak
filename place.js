'use strict';
/* Tasemetest sisseelamisel: sõnavara, kuulamine, tõlkimine ja hääldus → keeletase ja oskuste profiil.
   Kohandub vastuste järgi (õige vastus → raskem tase, vale → lihtsam). */
const PLP=[['voc','Sõnavara','Mida see lause tähendab?',5],['lis','Kuulamine','Kuula ja vali, mida öeldi.',3],['tr','Tõlkimine','Vali õige ingliskeelne lause.',3],['pron','Hääldus','Kuula lauset ja ütle see valjult järele.',2]];
const PLD={A1:'Saad aru lihtsatest sõnadest ja lausetest. Alustame päris algusest ja ehitame kindla põhja.',A2:'Saad hakkama lihtsate igapäevaste olukordadega. Edasi õpime rääkima vabamalt ja pikemate lausetega.',B1:'Suhtled tuttavatel teemadel iseseisvalt. Edasi lihvime täpsust ning sõnavara tööks ja reisimiseks.',B2:'Suhtled vabalt ja saad aru ka keerulisemast jutust. Edasi tulevad nüansid, väljendid ja ametlik keel.',C1:'Kasutad keelt paindlikult ja täpselt. Keskendume idioomidele ja keerukale eneseväljendusele.'};
const PLI={voc:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M9 8h6M9 12h4"/>',lis:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',tr:'<path d="M4 7h10M9 4v3M6 7c1 4 4 6 7 7M12 7c-1 4-4 6-7 7"/><path d="m13 20 3.5-8 3.5 8M14.2 17.5h4.6"/>',pron:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'};
const plIc=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${PLI[k]}</svg>`;
const plItems=L=>{const a=C.units.filter(u=>u.level===L).flatMap(u=>unitIds(u).map(id=>ITEM[id])).filter(x=>x&&x.en&&x.et);if(a.length>=4)return a;
  const b=Object.values(ITEM).filter(x=>x&&x.en&&x.et&&x.unit&&x.unit.level);if(window.diag9)diag9('place-empty',L+' units='+C.units.length+' items='+b.length);return a.length?a.concat(b.filter(x=>x.unit.level<=L)).slice(0,400):b};
const plWrap=(inner,foot)=>{scrollTo(0,0);$('#app').innerHTML=`<div class="ob view pl"><div>${inner}</div><div id="plf" style="margin-top:24px">${foot||''}</div></div>`};

function plIntro(){
  const mic=canSpeak();
  plWrap(`<div class="cap">2. samm 3-st</div><h1 style="margin-top:8px">Selgitame välja sinu taseme</h1>
    <p class="mut" style="font-size:17px;margin-top:10px">Lühike test näitab, kust sul on kõige parem alustada. Nii ei pea sa kordama seda, mida juba oskad.</p>
    <div class="card pl-list">${PLP.map(([k,t,,n])=>`<div class="pl-row${k==='pron'&&!mic?' off':''}"><span class="pl-ic">${plIc(k)}</span><div class="grow"><b>${t}</b><div class="sm mut">${k==='pron'?(mic?n+' lauset mikrofoniga':'Jääb vahele, sest mikrofoni ei saa praegu kasutada'):n+' küsimust'}</div></div></div>`).join('')}</div>
    <div class="sm mut" style="margin-top:14px">Test võtab umbes 3 minutit. Kui sa vastust ei tea, vali julgelt „Ei tea“. Huupi pakkumine teeb tulemuse ebatäpseks.</div>`,
    `<button class="btn" id="t">Alusta testi</button><button class="btn ghost" id="z" style="margin-top:6px">Olen algaja, alustan algusest</button>`);
  $('#z').onclick=()=>finishOB('A1');
  $('#t').onclick=()=>{unlock();const plan=[];for(const[k,,,n]of PLP){if(k==='pron'&&!canSpeak())continue;for(let j=0;j<n;j++)plan.push(k)}
    OB.pl={i:0,li:1,tr:[],res:{voc:[],lis:[],tr:[],pron:[]},used:new Set(),q:null,plan};OB.step=3;onboarding()};
}
function plQ(k,L){
  const P=OB.pl,all=plItems(L),short=k==='pron'||k==='lis'?all.filter(x=>x.en.length<=48):all;
  const pool=(short.length>8?short:all).filter(x=>!P.used.has(x.id)),it=rnd(pool.length?pool:all);P.used.add(it.id);
  if(k==='pron')return {it};
  const key=k==='tr'?'en':'et',near=all.filter(x=>x!==it&&x[key]!==it[key]).sort((a,b)=>Math.abs(a[key].length-it[key].length)-Math.abs(b[key].length-it[key].length)).slice(0,8);
  const opts=shuffle([it[key],...shuffle(near).slice(0,3).map(x=>x[key])]);
  return {it,opts,ok:opts.indexOf(it[key])};
}
function plNext(ok,adapt){const P=OB.pl;if(adapt){P.tr.push(P.li+(ok?.5:-.5));P.li=Math.max(0,Math.min(LEVELS.length-1,P.li+(ok?1:-1)))}P.i++;P.q=null;stopAudio();onboarding()}
function plShow(){
  const P=OB.pl,plan=P.plan;if(P.i>=plan.length)return plDone();if(!Object.keys(ITEM).length){OB.pl=null;return finishOB('A1')}
  const k=plan[P.i],part=PLP.find(p=>p[0]===k),kinds=[...new Set(plan)],q=P.q||(P.q=plQ(k,LEVELS[P.li])),it=q.it;
  const head=`<div class="pl-top"><button class="x" id="plx" aria-label="Katkesta test">✕</button><div class="prog"><i style="width:${P.i/plan.length*100}%"></i></div></div>
    <div class="pl-part"><span class="pl-ic sm5">${plIc(k)}</span>${part[1]}</div><h2 class="pl-how">${part[2]}</h2>`;
  if(k==='pron'){
    plWrap(head+`<div class="card pl-say"><div class="pl-en">${esc(it.en)}</div><div class="et">${esc(it.et)}</div></div><div style="margin-top:12px"><button class="play" id="pl">Kuula</button><button class="play" id="pls">Aeglaselt</button></div>`,
      `<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic" aria-label="Räägi">${MIC}</button><div class="sm mut" id="plm" style="text-align:center;margin:-2px 0 12px">Vajuta ja ütle lause</div><button class="btn ghost" id="sk">Jäta hääldus vahele</button>`);
    $('#pl').onclick=()=>{stopListen();sayEn(it.en)};$('#pls').onclick=()=>{stopListen();sayEn(it.en,.6)};sayEn(it.en);
    const skip=()=>{stopListen();P.plan=P.plan.filter((x,j)=>j<P.i||x!=='pron');P.q=null;onboarding()};$('#sk').onclick=skip;
    let empty=0,tries=0,best=0;$('#mic').onclick=async()=>{if(rec){stopListen();return}const m=$('#mic'),hd=$('#hd'),my=P.i;m.classList.add('rec');hd.innerHTML='<span class="mut">Kuulan…</span>';$('#plm').textContent='Räägi nüüd. Lõpetan ise, kui vaikseks jääd.';
      const alts=await listen(t=>{const h=$('#hd');if(h&&my===P.i)h.textContent=t});if(my!==P.i||!$('#mic'))return;m.classList.remove('rec');$('#plm').textContent='Vajuta ja ütle lause';
      if(micDead)return skip();
      if(!alts||!alts.length){hd.innerHTML='<span class="mut">Ei kuulnud sind. Proovi uuesti või jäta vahele.</span>';if(++empty>=2)$('#sk').classList.remove('ghost');return}
      const r=score(it.en,alts);hd.innerHTML=opsHtml(r.ops);$('#sc').innerHTML=`<span style="color:var(--${r.sc>=.7?'ok':'mut'})">${Math.round(r.sc*100)}%${r.sc>=.9?', väga selge':r.sc>=.7?', arusaadav':''}</span>`;
      tries++;best=Math.max(best,r.sc);   // kuni kolm katset: tuvastus võib aktsendi tõttu eksida, loeb parim tulemus
      if(r.sc<.7&&tries<3){sfx.tap();$('#plm').textContent=tries===1?'Ei saanud päris täpselt aru. Ütle sama lause veel kord, rahulikult.':'Proovi veel üks kord. Enne võid lause uuesti kuulata.';return}
      P.res.pron.push(best);best>=.7?sfx.ok():sfx.tap();m.disabled=true;setTimeout(()=>{if(my===P.i)plNext(best>=.7,false)},1400)};
  }else{
    const body=k==='lis'?`<div style="text-align:center;margin-top:8px"><button class="bigplay" id="pl" aria-label="Kuula uuesti">🔊</button><div class="sm mut" style="margin-top:8px">Vajuta, et kuulata uuesti</div></div>`
      :k==='tr'?`<div class="pl-q">${esc(it.et)}</div>`:`<div class="pl-q">${esc(it.en)}</div><button class="play" id="pl">Kuula</button>`;
    plWrap(head+body+`<div class="choices" style="margin-top:18px">${q.opts.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o)}</button>`).join('')}<button class="choice pl-dk" data-i="-1">Ei tea</button></div>`);
    const pl=$('#pl');if(pl)pl.onclick=()=>sayEn(it.en);if(k!=='tr')sayEn(it.en);
    let locked=false;$$('.pl [data-i]').forEach(b=>b.onclick=()=>{if(locked)return;locked=true;const ok=+b.dataset.i===q.ok;b.classList.add(ok?'ok':+b.dataset.i<0?'sel':'bad');ok?sfx.ok():sfx.tap();P.res[k].push(ok);
      const right=$$('.pl [data-i]')[q.ok];if(right&&!ok)right.classList.add('ok');   // õige vastus on alati näha enne järgmist küsimust
      if(ok)return void setTimeout(()=>plNext(true,true),900);
      $$('.pl [data-i]').forEach(x=>{if(x!==right&&x!==b)x.classList.add('dim')});
      $('#plf').innerHTML=`<div class="pl-fb"><div class="cap">Õige vastus</div><div class="pl-fbt">${esc(k==='tr'?it.en:it.et)}</div>${k==='tr'?'':`<div class="sm mut" style="margin-top:4px">${esc(it.en)}</div>`}<div style="margin-top:10px"><button class="play" id="plh">Kuula</button><button class="play" id="plhs">Aeglaselt</button></div></div><button class="btn" id="plgo">Edasi</button>`;
      $('#plh').onclick=()=>sayEn(it.en);$('#plhs').onclick=()=>sayEn(it.en,.6);$('#plgo').onclick=()=>plNext(false,true);if(k!=='voc')sayEn(it.en);
      $('#plgo').scrollIntoView({block:'end',behavior:'smooth'})});
  }
  $('#plx').onclick=()=>{stopAudio();stopListen();OB.step=2;OB.pl=null;onboarding()};
}
function plDone(){
  const P=OB.pl,t=P.tr.slice(-7),m=t.reduce((a,b)=>a+b,0)/Math.max(1,t.length),L=LEVELS[Math.max(0,Math.min(LEVELS.length-1,Math.floor(m+.25)))];
  const cnt=k=>P.res[k].filter(Boolean).length,pr=P.res.pron.length?Math.round(P.res.pron.reduce((a,b)=>a+b,0)/P.res.pron.length*100):null;
  S.level=L;S.goal=OB.goal;S.startIdx=Math.max(0,C.units.findIndex(u=>u.level===L));S.set.newPerDay=OB.goal>=130?15:10;
  S.place={L,d:ymd(),voc:cnt('voc'),lis:cnt('lis'),tr:cnt('tr'),pron:pr};
  const u=C.units[S.startIdx],row=(k,name,val,max)=>`<div class="pl-sk"><span class="pl-ic sm5">${plIc(k)}</span><div class="grow"><div class="pl-skh"><b>${name}</b><span>${val==null?'Hindamata':max?val+' õiget '+max+'-st':val+'%'}</span></div><div class="pl-bar"><i style="width:${val==null?0:max?val/max*100:val}%"></i></div></div></div>`;
  plWrap(`<div class="cap">Sinu tulemus</div>
    <div class="pl-res"><div class="pl-ring"><b>${L}</b><span>tase</span></div><div class="grow"><h1>${LVN[L]}</h1><p class="mut">${PLD[L]}</p></div></div>
    <div class="pl-scale">${LEVELS.map(x=>`<span class="${x===L?'on':LEVELS.indexOf(x)<LEVELS.indexOf(L)?'past':''}">${x}</span>`).join('')}</div>
    <div class="card"><h3 style="margin-bottom:6px">Oskused testi põhjal</h3>${row('voc','Sõnavara',cnt('voc'),P.res.voc.length)+row('lis','Kuulamine',cnt('lis'),P.res.lis.length)+row('tr','Tõlkimine',cnt('tr'),P.res.tr.length)+row('pron','Hääldus',pr,0)}
      <div class="xs mut" style="margin-top:10px">Iga õige vastuse järel läksid küsimused raskemaks. Arvud näitavad, kui hästi sul läks just sinu taseme küsimustega.</div></div>
    <div class="card flat" style="margin-top:12px"><b>Alustad tunnist „${esc(u.title)}“.</b><div class="sm mut" style="margin-top:4px">Kõik tunnid on avatud. Õpirajalt saad igal ajal valida lihtsama või raskema tunni.</div></div>`,
    `<button class="btn" id="n">Alusta õppimist</button><button class="btn ghost" id="a1" style="margin-top:6px">Alustan siiski päris algusest</button>`);
  sfx.win&&sfx.win();
  $('#n').onclick=()=>{S.onb=true;save();render();startUnit(curUnit().id,true)};
  $('#a1').onclick=()=>finishOB('A1');
}
const onboarding0=onboarding;
onboarding=function(){if(OB.step===2)return plIntro();if(OB.step>=3&&OB.pl){$('#tabs').classList.add('hide');return plShow()}return onboarding0()};
