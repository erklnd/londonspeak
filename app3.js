'use strict';
/* LondonSpeak v4: kontod, teema, AI-sõber mäluga, õppija mudel, admin */
function applyTheme(){const t=(S&&S.set.theme)||'auto';const light=t==='light'||(t==='auto'&&matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme=light?'light':'dark';const m=$('meta[name=theme-color]');if(m)m.content=light?'#f6f4ee':'#0b0d12'}
try{matchMedia('(prefers-color-scheme: light)').addEventListener('change',applyTheme)}catch(e){}
function overlay(title,html){$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="grow"><b>${title}</b></div></div><div class="stage" style="justify-content:flex-start" id="ovb">${html}</div>`;$('#sx').onclick=closeOv}
function closeOv(){$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow=''}

/* ---------- sisselogimine ---------- */
let authMode='login';
function authScreen(note=''){$('#tabs').classList.add('hide');const reg=authMode==='register';
  $('#app').innerHTML=`<div class="ob view"><div><div class="logo" style="font-size:32px;margin-bottom:8px">London<b>Speak</b></div>
  <p class="mut" style="font-size:17px;margin:0">Sinu isiklik inglise keele treener ja AI-keelesõber.</p>
  <div class="seg"><button data-am="login" class="${reg?'':'on'}">Logi sisse</button><button data-am="register" class="${reg?'on':''}">Loo konto</button></div>
  <form id="af" autocomplete="on">${reg?'<label class="f" for="an">Nimi</label><input id="an" name="name" autocomplete="name" required maxlength="60">':''}
  <label class="f" for="ae">E-post</label><input id="ae" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" required>
  <label class="f" for="ap">Parool${reg?' (vähemalt 8 märki)':''}</label><input id="ap" name="password" type="password" autocomplete="${reg?'new-password':'current-password'}" required minlength="${reg?8:1}">
  <div id="amsg" class="sm" style="color:var(--bad);min-height:22px;margin:10px 0 6px">${esc(note)}</div>
  <button class="btn" id="asub" type="submit">${reg?'Loo konto':'Logi sisse'}</button></form>
  ${reg?'':'<button class="btn ghost" id="aml" type="button">Saada sisselogimislink e-postile</button>'}</div>
  <div class="xs dim" style="text-align:center;margin-top:20px">Sinu edenemine salvestatakse sinu kontole ja sünkroonitakse kõigis seadmetes.</div></div>`;
  $$('[data-am]').forEach(b=>b.onclick=()=>{authMode=b.dataset.am;authScreen()});
  $('#af').onsubmit=async e=>{e.preventDefault();const btn=$('#asub');btn.disabled=true;
    try{const r=await apiPost(reg?'register':'login',{name:reg?$('#an').value:'',email:$('#ae').value,password:$('#ap').value});const j=await r.json();
      if(j.ok){location.replace(location.pathname);return}$('#amsg').textContent=j.msg||'Midagi läks valesti. Proovi uuesti.'}
    catch(err){$('#amsg').textContent='Ühendus puudub. Proovi uuesti.'}btn.disabled=false};
  const ml=$('#aml');if(ml)ml.onclick=async()=>{const em=$('#ae').value.trim();if(!em){$('#amsg').textContent='Sisesta kõigepealt e-post.';return}
    try{await apiPost('magic',{email:em});$('#amsg').style.color='var(--ok)';$('#amsg').textContent='Kui see konto on olemas, saatsime lingi. Vaata postkasti (ka rämpsposti).'}catch(e){$('#amsg').textContent='Ühendus puudub.'}}}

/* ---------- konto, mälu, admin ---------- */
function accountCard(){if(!USER)return '';return `<div class="card"><h3>Konto</h3><div class="row" style="margin-top:14px"><div class="avatar">${esc((uname()[0]||'?').toUpperCase())}</div><div class="grow"><b>${esc(USER.name)}</b><div class="sm mut">${esc(USER.email)}</div></div></div>
  <div class="grid2" style="margin-top:16px"><button class="btn sec" id="mem">🧠 AI mälu</button><button class="btn sec" id="lo">Logi välja</button></div>
  ${USER.admin?'<div style="margin-top:12px"><button class="btn sec" id="adm">⚙︎ Admin</button></div>':''}
  <div class="two" style="margin-top:8px"><a class="btn ghost" href="api.php?a=export" download>Minu andmed</a><button class="btn ghost" id="del" style="color:var(--bad)">Kustuta konto</button></div></div>`}
function accountBinds(){
  on('#lo',async()=>{clearTimeout(syncT);await push();await apiPost('logout',{});localStorage.removeItem('ls.lastuser');location.replace(location.pathname)});
  on('#mem',showMemory);on('#adm',showAdmin);
  on('#del',()=>{overlay('Kustuta konto',`<div class="card"><b>See kustutab jäädavalt sinu konto, edenemise ja AI mälu.</b><div class="sm mut" style="margin:8px 0 4px">Kinnitamiseks sisesta parool.</div>
    <input id="dp" type="password" autocomplete="current-password"><div id="dm" class="sm" style="color:var(--bad);min-height:20px;margin:8px 0"></div><button class="btn bad" id="dgo">Kustuta jäädavalt</button></div>`);
    $('#dgo').onclick=async()=>{const j=await (await apiPost('delete',{password:$('#dp').value})).json();if(j.ok){localStorage.removeItem(LS);localStorage.removeItem('ls.lastuser');location.replace(location.pathname)}else $('#dm').textContent=j.msg||'Ei õnnestunud.'}})}
async function showMemory(){overlay('🧠 Mida '+esc(S.set.friend||'Sam')+' sinust mäletab','<div class="mut">Laadin…</div>');
  const load=async()=>{let j={facts:[]};try{j=await (await fetch('api.php?a=memory',{cache:'no-store'})).json()}catch(e){}const b=$('#ovb');if(!b)return;
    b.innerHTML=`<div class="mut sm" style="margin-bottom:12px">AI-sõber jätab vestlustest meelde, mida sa enda kohta räägid, et järgmine kord sealt jätkata. Saad iga fakti kustutada.</div>`+
     ((j.facts||[]).length?j.facts.map(f=>`<div class="lrow" style="cursor:default"><div class="grow">${esc(f.fact)}</div><button class="x" data-mid="${f.id}">✕</button></div>`).join(''):'<div class="card flat mut">Veel pole midagi meeles. Räägi sõbraga!</div>');
    $$('[data-mid]').forEach(x=>x.onclick=async()=>{await apiPost('memory',{id:+x.dataset.mid});load()})};load()}
async function showAdmin(){overlay('⚙︎ Admin','<div class="mut">Laadin…</div>');let j={};try{j=await (await fetch('api.php?a=admin',{cache:'no-store'})).json()}catch(e){}
  const d=t=>t?new Date(t*1000).toLocaleDateString('et-EE'):'–';const b=$('#ovb');if(!b)return;
  b.innerHTML=`<div class="kpis" style="margin-top:0"><div class="kpi"><b>${(j.users||[]).length}</b><span>kasutajat</span></div><div class="kpi"><b>${j.convos||0}</b><span>AI vestlust</span></div><div class="kpi"><b>${j.facts||0}</b><span>mälufakti</span></div></div>`+
   (j.users||[]).map(u=>`<div class="lrow" style="cursor:default"><div class="avatar">${esc((u.name[0]||'?').toUpperCase())}</div><div class="grow"><b>${esc(u.name)}</b><div class="sm mut">${esc(u.email)}</div><div class="xs dim">${u.level} · ${u.cards} lauset · ${u.xp} XP · ${u.days} päeva · viimati ${d(u.last_seen)}</div></div></div>`).join('')}

/* ---------- õppija mudel ---------- */
function learnerCtx(){const weak=Object.keys(S.mist).filter(id=>ITEM[id]).sort((a,b)=>S.mist[b]-S.mist[a]).slice(0,6).map(id=>ITEM[id].en);
  const recent=Object.entries(S.cards).filter(([id,c])=>ITEM[id]&&c.reps).sort((a,b)=>(b[1].last||0)-(a[1].last||0)).slice(0,8).map(([id])=>({en:ITEM[id].en,et:ITEM[id].et}));
  return {weak,recent,known:knownWords()}}
function addMyWords(list){let n=0;for(const p of (list||[])){if(!p||typeof p.en!=='string'||typeof p.et!=='string')continue;const en=p.en.trim().slice(0,160),et=p.et.trim().slice(0,160);
  if(!en||!et||S.myw.length>=500||S.myw.some(w=>w.en.toLowerCase()===en.toLowerCase()))continue;S.myw.push({en,et});const id='my:'+(S.myw.length-1);
  S.cards[id]={s:0,d:5,reps:0,last:Date.now(),due:Date.now()};n++}if(n){regMy();save()}return n}
function knowCard(){const weak=Object.keys(S.mist).filter(id=>ITEM[id]).sort((a,b)=>S.mist[b]-S.mist[a]).slice(0,5);
  return `<div class="sec-t"><h3>Mida harjutame</h3><span class="sm mut">sinu õppija mudel</span></div><div class="card">${weak.length?weak.map(id=>`<div class="plan" style="padding:10px 0"><div class="chk" style="border-color:var(--bad);color:var(--bad)">${S.mist[id]}</div><div class="grow"><div style="font-weight:650">${esc(ITEM[id].en)}</div><div class="sm mut">${esc(ITEM[id].et)}</div></div></div>`).join(''):'<div class="mut sm" style="padding:4px 0 10px">Raskeid lauseid pole veel kogunenud. Eksimused ilmuvad siia ja AI-sõber harjutab neid sinuga vestluses.</div>'}
   <div class="plan"><div class="chk on">${S.myw.length}</div><div class="grow"><b>Minu sõnad ja fraasid</b><div class="sm mut">Kogutud AI-vestlustest, korduvad päevatunnis</div></div></div></div>`}

/* ---------- AI-sõber ---------- */
function startFriend(scenario=''){const fn=S.set.friend||'Sam',ck=LS+'.chat';let hist=[];if(!scenario){try{hist=JSON.parse(localStorage.getItem(ck)||'[]')||[]}catch(e){hist=[]}}
  let busy=false,hf=false,sugg=[],open=true,turns=0,note='';const t0=Date.now();$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  const keep=()=>{if(!scenario)try{localStorage.setItem(ck,JSON.stringify(hist.slice(-30)))}catch(e){}};
  const close=()=>{open=false;today().sec=(today().sec||0)+Math.round((Date.now()-t0)/1000);save();stopAudio();stopListen();closeOv();render();checkBadges()};
  const slim=n=>hist.slice(-n).map(m=>({role:m.role,text:m.text}));
  const bub=m=>m.role==='user'?`<div class="bubble you">${esc(m.text)}${m.fix?`<div class="fix">✓ <b>Parem:</b> ${esc(m.fix)}${m.tip?'<br><span class="mut">'+esc(m.tip)+'</span>':''}</div>`:''}</div>`
    :`<div class="bubble them">${enHtml(m.text)}${m.et?`<div class="t">${esc(m.et)}</div>`:''}</div>`;
  const draw=typing=>{if(!open)return;const pv=typing?'':(($('#ctx')||{}).value||'');$('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="avatar" style="width:36px;height:36px;font-size:16px">${esc(fn[0])}</div><div class="grow"><b>${esc(fn)}</b> <span class="mut xs">AI${scenario?' · '+esc(((window.SCL||[]).find(x=>x[1]===scenario)||[])[2]||scenario):'-keelesõber'}</span></div>
    ${SR?`<button class="play" id="hfb" style="margin:0;${hf?'border-color:var(--acc);color:var(--acc)':''}">🎧 ${hf?'Sees':'Käed-vabad'}</button>${hf?`<button class="play" id="bgb" title="Vahelesegamine" style="margin:0 0 0 6px;${S.set.barge===false?'opacity:.5':'border-color:var(--acc);color:var(--acc)'}">✋</button>`:''}`:''}</div>
   <div class="stage" id="cst" style="justify-content:flex-start">${hist.map(bub).join('')}${typing?`<div class="bubble them"><span class="typing" aria-label="${esc(fn)} kirjutab"><i></i><i></i><i></i></span></div>`:''}${note?`<div class="tipbox" style="margin-top:8px">${note}</div>`:''}</div>
   <div class="ctrl">${sugg.length?`<div class="chips">${sugg.map(s=>`<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:''}
   ${turns>=2&&AI_ON?'<button class="btn ghost" id="endb" style="min-height:36px;padding:6px 0;font-size:14px">Lõpeta vestlus ja vaata raportit</button>':''}<div class="xs dim" style="text-align:center;margin:2px 0 6px">${sugg.length?'Vali valmis vastus, kirjuta ise'+(SR&&!micDead?' või vajuta mikrofoni':'')+'. Eesti keeles võib ka.':'Vasta inglise keeles: kirjuta'+(SR&&!micDead?' või vajuta mikrofoni':'')+'. Eesti keeles võib ka.'}</div><div class="heard" id="hdc" style="min-height:0"></div><div class="row"><input id="ctx" placeholder="Kirjuta vastus…" autocomplete="off" enterkeyhint="send"><button class="mic" id="micc" style="width:56px;height:56px;margin:0;flex:none">${MIC}</button></div></div>`;
   $('#sx').onclick=()=>{(turns>=2&&AI_ON)?report():close()};const eb=$('#endb');if(eb)eb.onclick=report;const st=$('#cst');st.scrollTop=st.scrollHeight;
   const h=$('#hfb');if(h)h.onclick=()=>{hf=!hf;draw();if(hf&&!busy)mic()};const bb=$('#bgb');if(bb)bb.onclick=()=>{S.set.barge=S.set.barge===false;save();toast(S.set.barge?'✋ Vahelesegamine sees: hakka lihtsalt rääkima ja sõber jääb vait':'Vahelesegamine väljas');draw()};
   $$('[data-s]').forEach(b=>b.onclick=()=>{const v=b.dataset.s;if(/\.\.\.|…/.test(v)){const c=$('#ctx');c.value=v.replace(/\s*(\.\.\.|…)\s*$/,' ');c.focus();c.oninput()}else send(v)});
   $('#ctx').onkeydown=e=>{if(e.key==='Enter'&&e.target.value.trim())send(e.target.value.trim())};
   const mb=$('#micc'),cx=$('#ctx');cx.oninput=()=>{const t=!!cx.value.trim();if(mb.dataset.snd!==String(t)){mb.dataset.snd=t;mb.innerHTML=t?'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>':MIC;mb.setAttribute('aria-label',t?'Saada':'Räägi')}};mb.onclick=()=>{const v=cx.value.trim();v?send(v):mic()};if(pv){cx.value=pv;cx.oninput()}};
  const mic=async()=>{if(!SR||micDead){toast('Kõnetuvastus ei tööta selles brauseris – kirjuta vastus');const c=$('#ctx');c&&c.focus();return}if(rec){stopListen();return}const m=$('#micc');if(m)m.classList.add('rec');const h0=$('#hdc');if(h0)h0.textContent='Kuulan… räägi nüüd. Lõpetamiseks vajuta nuppu uuesti.';
    const alts=await listen(t=>{const h=$('#hdc');if(h)h.textContent=t});const m2=$('#micc');if(m2)m2.classList.remove('rec');const h1=$('#hdc');if(open&&alts&&alts[0])send(alts[0]);else if(h1)h1.textContent=micDead?'Kõnetuvastus ei tööta selles brauseris – kirjuta vastus.':'Ei kuulnud midagi. Proovi uuesti või kirjuta vastus.'};
  const send=async text=>{if(busy||!open)return;busy=true;note='';if(text){hist.push({role:'user',text});turns++}draw(true);
    try{const j=await (await apiPost('chat',{scenario,level:S.level,friend:fn,learner:learnerCtx(),history:slim(16)})).json();
      if(j.error){note=j.error==='no_key'?aiNote():j.error==='auth'?'Sessioon aegus – logi uuesti sisse.':j.error==='rate'?esc(j.msg):'Ühendus katkes – proovi uuesti.';draw();busy=false;return}
      if(text){const u=hist[hist.length-1];if(j.correction){u.fix=j.correction;u.tip=j.tip_et||''}addXP(j.correction?4:8);S.sk.chat=(S.sk.chat||0)+1;if(!today().talk){today().talk=1;save()}}
      hist.push({role:'assistant',text:String(j.reply||''),et:j.reply_et||''});sugg=Array.isArray(j.suggestions)?j.suggestions.filter(x=>typeof x==='string'&&x.trim()).slice(0,3):[];if(!sugg.length)sugg=turns?['Can you say that again?','Tell me more.','I don\'t understand.']:['My name is ...','Nice to meet you!','I\'m from Estonia.'];keep();draw();busy=false;
      const rp=String(j.reply||''),bg=hf?bargeIn(rp):null;const ok=await sayEn(rp);const cut=bg?await bg.done():'';if(!open)return;if(cut)send(cut);else if(hf&&ok&&!rec&&!busy)mic()}
    catch(e){note='Ühendus katkes.';draw();busy=false}};
  const report=async()=>{open=false;stopAudio();stopListen();$('#ses').innerHTML=`<div class="hd"></div><div class="stage done"><div class="big">📝</div><div class="mut">Koostan vestluse raportit…</div><button class="btn ghost" id="rpx" style="margin-top:24px">Sulge ilma raportita</button></div>`;
    let j=null,gone=false;$('#rpx').onclick=()=>{gone=true;open=true;close()};try{j=await Promise.race([apiPost('report',{level:S.level,scenario,history:slim(40)}).then(r=>r.json()),new Promise(r=>setTimeout(()=>r(null),30000))])}catch(e){}if(gone)return;
    if(!j||j.error||!j.summary_et){open=true;return close()}const added=addMyWords(j.phrases);
    $('#ses').innerHTML=`<div class="hd"><div class="grow"><b>Vestluse raport</b></div><span class="pill lvl">${esc(j.cefr||'')}</span></div><div class="stage" style="justify-content:flex-start">
     <div class="card"><div><div class="cap">Kokkuvõte</div><div style="margin-top:6px;font-size:16.5px">${esc(j.summary_et)}</div><div class="sm mut" style="margin-top:8px">${turns} repliiki · hinnanguline tase ${esc(j.cefr||'–')}</div></div></div>
     ${(j.corrections||[]).length?`<div class="cap" style="margin:8px 0">Parandused</div>`+j.corrections.map(c=>`<div class="card flat" style="margin-bottom:10px"><div class="w bad" style="text-decoration:line-through">${esc(c.said)}</div><div style="color:var(--ok);font-weight:650;margin:4px 0">${esc(c.better)}</div><div class="sm mut">${esc(c.why_et||'')}</div></div>`).join(''):''}
     ${(j.phrases||[]).length?`<div class="cap" style="margin:8px 0">Jäta meelde${added?' · lisatud kordamisse':''}</div><div class="card flat">`+j.phrases.map(p=>`<div class="plan" style="padding:9px 0"><div class="grow"><div style="font-weight:650">${esc(p.en)}</div><div class="sm mut">${esc(p.et)}</div></div><button class="play" data-say="${esc(p.en)}" style="margin:0;padding:6px 10px">🔊</button></div>`).join('')+'</div>':''}
     </div><div class="ctrl"><button class="btn" id="fin">Valmis</button></div>`;
    $$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say));sfx.win();addXP(10);$('#fin').onclick=()=>{open=true;close()}};
  if(!AI_ON)note=aiNote();
  draw();if(AI_ON&&(!hist.length||scenario))send('')}

