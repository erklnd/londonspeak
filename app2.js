'use strict';
/* ============ handsfree ============ */
function startHandsfree(){const learned=Object.keys(S.cards).filter(k=>ITEM[k]).sort((a,b)=>S.cards[a].due-S.cards[b].due);
  let ids=[...learned.slice(0,40),...nextNewIds(8)];if(!ids.length)ids=nextNewIds(15);let i=0,paused=false,tok=0;const t0=Date.now();
  $('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  const exit=()=>{tok++;today().sec=(today().sec||0)+Math.round((Date.now()-t0)/1000);save();stopAudio();$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow='';render()};
  const draw=(it,ph)=>{$('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="prog"><i style="width:${i/ids.length*100}%"></i></div><span class="pill">${i+1}/${ids.length}</span></div>
   <div class="stage" style="text-align:center"><div class="kind" style="justify-content:center"><span class="k">Kuulamisrežiim</span></div><div class="et" style="font-size:22px;margin-bottom:24px">${esc(it.et)}</div>
   <div class="hf" style="opacity:${ph>=2?1:.08};transition:opacity .4s">${esc(it.en)}</div><div class="mut" style="margin-top:26px;font-weight:700">${['Kuula','Ütle nüüd ise inglise keeles','Kuula ja korda järele','Kuula veel kord'][ph]}</div></div>
   <div class="ctrl"><div class="grid3"><button class="btn sec" id="hp">⏮</button><button class="btn" id="hpp">${paused?'▶':'⏸'}</button><button class="btn sec" id="hn">⏭</button></div></div>`;
   $('#sx').onclick=exit;$('#hp').onclick=()=>{i=Math.max(0,i-1);run()};$('#hn').onclick=()=>{i++;run()};$('#hpp').onclick=()=>{paused=!paused;if(paused){tok++;stopAudio();draw(it,ph)}else run()}};
  async function run(){const my=++tok;stopAudio();paused=false;
    while(my===tok&&i<ids.length){const it=ITEM[ids[i]];if(ITEM[ids[i+1]])prefetch(ITEM[ids[i+1]].et);const P=S.set.hfPause;
      draw(it,0);await sayEt(it.et);if(my!==tok)return;draw(it,1);await sleep((1800+it.en.length*70)*P);if(my!==tok)return;
      draw(it,2);await sayEn(it.en,S.set.rate*0.92);if(my!==tok)return;await sleep((1400+it.en.length*55)*P);if(my!==tok)return;
      draw(it,3);await sayEn(it.en);if(my!==tok)return;await sleep(900*P);addXP(1);i++}
    if(my===tok&&i>=ids.length){exit();toast('Kuulamine on läbi. Tubli töö!')}}
  if('mediaSession' in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:'LondonSpeak',artist:'Kuulamisrežiim'})}catch(e){}
  run()}

/* ============ dialogs ============ */
function startDialog(did){const d=C.dialogs.find(x=>x.id===did);let i=0,log='',ok=0,tot=0;const t0=Date.now();$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  const exit=()=>{today().sec=(today().sec||0)+Math.round((Date.now()-t0)/1000);save();stopAudio();stopListen();$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow='';render();checkBadges()};
  const drawD=ctrl=>{$('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="prog"><i style="width:${i/d.turns.length*100}%"></i></div><span class="pill">${esc(d.title)}</span></div>
   <div class="stage" id="dst" style="justify-content:flex-end">${log}</div><div class="ctrl">${ctrl}</div>`;$('#sx').onclick=exit;const st=$('#dst');st.scrollTop=st.scrollHeight};
  const turn=async()=>{if(i>=d.turns.length){S.cards['dlg:'+d.id]={done:Date.now(),due:9e15};today().talk++;addXP(10);sfx.win();
      drawD(`<div style="text-align:center;margin-bottom:14px"><div style="font-size:48px">🎉</div><b>Dialoog on läbitud</b><div class="sm mut">${tot?'Ütlesid ise õigesti '+nEt(ok,'lause','lauset')+' '+tot+'-st':''}</div></div><button class="btn" id="fin">Valmis</button>`);$('#fin').onclick=exit;return}
    const t=d.turns[i];
    if(t.who==='them'){log+=`<div class="bubble them">${enHtml(t.en)}<div class="t">${esc(t.et)}</div></div>`;drawD(`<div class="mut sm" style="text-align:center;padding:30px 0">Kuula</div>`);await sayEn(t.en);i++;turn();return}
    const sp=canSpeak();
    drawD(`<div class="et" style="text-align:center;margin-bottom:10px">Ütle inglise keeles: <b style="color:var(--tx)">${esc(t.et)}</b></div>`+(sp?`<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic">${MIC}</button>`:`<input id="dt" placeholder="Kirjuta siia inglise keeles" style="margin-bottom:10px"><button class="btn" id="dk" style="margin-bottom:10px">Saada</button>`)+`<div class="sm" id="hn5" style="text-align:center;min-height:20px;margin:6px 0;color:var(--tipc)"></div><div class="two"><button class="btn ghost" id="hint">Vihje</button><button class="btn ghost" id="skip">Näita vastust, loeb veaks</button></div>`);
    $('#hint').onclick=()=>{$('#hn5').textContent=t.en;sayEn(t.en)};$('#skip').onclick=()=>{tot++;log+=`<div class="bubble you">${esc(t.en)}</div>`;i++;turn()};
    const accept=async r=>{tot++;sk('speak',r.sc);if(r.sc>=0.75){ok++;sfx.ok();addXP(5);await sleep(500);log+=`<div class="bubble you">${esc(r.said)}${r.sc<0.95?`<div class="fix">Täpsemalt: ${esc(t.en)}</div>`:''}</div>`;i++;turn()}else{sfx.bad();addXP(1);sayEn(t.en,0.85)}};
    if(sp)$('#mic').onclick=async()=>{const r=await doMic(t.en);if(r)accept(r)};
    else $('#dk').onclick=()=>{const v=$('#dt').value.trim();if(v)accept(score(t.en,[v],true))}};
  turn()}

/* ============ AI chat ============ */
function startChat(scenario){let hist=[],busy=false,log='';const t0=Date.now();$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  const exit=()=>{today().sec=(today().sec||0)+Math.round((Date.now()-t0)/1000);save();stopAudio();stopListen();$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow='';render();checkBadges()};
  const draw=(sugg,typing)=>{$('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="grow"><b>Mia</b> <span class="mut sm">${esc(scenario)}</span></div></div>
   <div class="stage" id="cst" style="justify-content:flex-start">${log}${typing?'<div class="bubble them"><span class="mut">Mia kirjutab</span></div>':''}</div>
   <div class="ctrl">${sugg&&sugg.length?`<div class="chips">${sugg.map(s=>`<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:''}
   <div class="heard" id="hdc" style="min-height:0"></div><div class="row"><input id="ctx" placeholder="Kirjuta või räägi" autocomplete="off" enterkeyhint="send"><button class="mic" id="micc" style="width:56px;height:56px;margin:0;flex:none">${MIC}</button></div></div>`;
   $('#sx').onclick=exit;const st=$('#cst');st.scrollTop=st.scrollHeight;
   $$('[data-s]').forEach(b=>b.onclick=()=>{sayEn(b.dataset.s,0.9);$('#ctx').value=b.dataset.s});
   $('#ctx').onkeydown=e=>{if(e.key==='Enter'&&e.target.value.trim())send(e.target.value.trim())};
   $('#micc').onclick=async()=>{if(!SR){toast('Selles brauseris ei saa rääkida. Kirjuta oma vastus.');return}if(rec){stopListen();return}$('#micc').classList.add('rec');
     const alts=await listen(t=>{const h=$('#hdc');if(h)h.textContent=t});const m=$('#micc');if(m)m.classList.remove('rec');if(alts&&alts[0])send(alts[0])}};
  const send=async text=>{if(busy)return;busy=true;if(text){hist.push({role:'user',text});log+=`<div class="bubble you" id="u${hist.length}">${esc(text)}</div>`}draw(null,true);
    try{const r=await apiPost('chat',{scenario,level:S.level,history:hist});const j=await r.json();
      if(j.error==='no_key'){log+=`<div class="bubble them">Vestlus AI-ga pole veel sisse lülitatud. Seni saad harjutada dialoogidega.</div>`;draw();busy=false;return}
      if(j.error){log+=`<div class="bubble them">Ühendus katkes. Proovi palun uuesti.</div>`;draw();busy=false;return}
      if(j.correction&&text)log=log.replace(new RegExp(`(<div class="bubble you" id="u${hist.length}">[\\s\\S]*?)</div>$`),`$1<div class="fix"><b>Parem nii:</b> ${esc(j.correction)}${j.tip_et?'<br><span class="mut">'+esc(j.tip_et)+'</span>':''}</div></div>`);
      if(text){addXP(j.correction?4:8);S.sk.chat=(S.sk.chat||0)+1;if(!today().talk)today().talk=1}
      hist.push({role:'assistant',text:j.reply});log+=`<div class="bubble them">${enHtml(j.reply)}${j.reply_et?`<div class="t">${esc(j.reply_et)}</div>`:''}</div>`;draw(j.suggestions);sayEn(j.reply)}
    catch(e){log+=`<div class="bubble them">Ühendus katkes. Proovi palun uuesti.</div>`;draw()}busy=false};
  draw();send('')}

/* ============ sounds ============ */
function startSound(sid){const s=C.sounds.find(x=>x.id===sid);const items=[...s.pairs.map(p=>({pair:p})),...s.sentences.map(t=>({sent:t}))];let i=0,ok=0,tot=0;const t0=Date.now();
  $('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  const exit=()=>{today().sec=(today().sec||0)+Math.round((Date.now()-t0)/1000);save();stopAudio();stopListen();$('#ses').classList.add('hide');$('#ses').innerHTML='';document.body.style.overflow='';render();checkBadges()};
  const draw=()=>{if(i>=items.length){S.cards['snd:'+sid]={done:Date.now(),due:9e15};today().talk++;addXP(8);sfx.win();
      $('#ses').innerHTML=`<div class="hd"></div><div class="stage done"><div class="big">👄</div><h1 style="margin:14px 0 6px">${esc(s.title)} on läbitud</h1><div class="mut">${tot?'Sinu täpsus oli '+Math.round(ok/tot*100)+'%':'Kui harjutad mikrofoniga, saad ka hinnangu'}</div></div><div class="ctrl"><button class="btn" id="fin">Valmis</button></div>`;$('#fin').onclick=exit;return}
    const it=items[i],target=it.pair?it.pair[0]:it.sent,sp=!!SR&&!S.set.noMic;
    $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx">✕</button><div class="prog"><i style="width:${i/items.length*100}%"></i></div><span class="pill">${esc(s.title)}</span></div>
    <div class="stage">${i===0?`<div class="tipbox" style="margin:0 0 20px">${esc(s.tip)}</div>`:''}
     ${it.pair?`<div class="kind"><span class="k">Sõnapaar</span></div><div class="pairs"><button id="a">${esc(it.pair[0])}</button><button id="b" style="color:var(--mut)">${esc(it.pair[1])}</button></div><div class="mut">Puuduta sõnu ja kuula, mille poolest need erinevad. Siis ütle <b style="color:var(--tx)">${esc(it.pair[0])}</b>.</div>`
      :`<div class="kind"><span class="k">Lause</span></div><div class="en">${enHtml(it.sent)}</div><button class="play" id="a">Kuula</button><button class="play" id="sl">Aeglaselt</button>`}</div>
    <div class="ctrl">${sp?`<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="mic">${MIC}</button>`:''}<button class="btn sec" id="nx">Edasi</button></div>`;
    $('#sx').onclick=exit;$('#a').onclick=()=>sayEn(target);if($('#b'))$('#b').onclick=()=>sayEn(it.pair[1]);if($('#sl'))$('#sl').onclick=()=>sayEn(target,0.6);
    $('#nx').onclick=()=>{i++;draw()};if(sp)$('#mic').onclick=async()=>{const r=await doMic(target);if(r){tot++;sk('pron',r.sc);if(r.sc>=0.9){ok++;sfx.ok();addXP(3)}else sfx.bad()}};sayEn(target,0.85)};
  draw()}

function boot2(){render()}
/* ---- lünk ja dikteerimine ---- */
const STOP=new Set('a an the to of i you we he she it is are am be in on at and or for my your our this that'.split(' '));
function exGap(s,it){const tk=it.en.split(/\s+/);const cand=tk.map((w,i)=>({w:w.replace(/[.,!?]/g,''),i})).filter(x=>x.w.length>2&&!STOP.has(x.w.toLowerCase())&&!(x.i>0&&/^[A-Z]/.test(x.w))&&!/^(Jack|Tom|Anna|Mary|John|Peter|Estonia|Tallinn|London)$/.test(x.w));
  if(!cand.length)return exBuild(s,it);const g=rnd(cand);const inS=new Set(tk.map(w=>w.replace(/[.,!?]/g,'').toLowerCase()));const pool=new Set();for(const x of shuffle(Object.values(ITEM)))for(const w of x.en.replace(/[.,!?]/g,'').split(/\s+/)){if(pool.size<3&&w.length>2&&!inS.has(w.toLowerCase())&&!STOP.has(w.toLowerCase())&&Math.abs(w.length-g.w.length)<4)pool.add(w)}
  const opts=shuffle([g.w,...pool]);let sel=null;const shown=tk.map((w,i)=>i===g.i?`<span class="gap" id="gp">${'\u2007'.repeat(Math.max(4,g.w.length))}</span>${/[.,!?]$/.test(w)?w.slice(-1):''}`:esc(w)).join(' ');
  shell(`<div class="et" style="margin-bottom:14px">${esc(it.et)}</div><div class="en" style="line-height:1.6">${shown}</div><div class="choices" style="grid-template-columns:1fr 1fr;margin-top:18px">${opts.map((o,i)=>`<button class="choice" data-i="${i}" style="text-align:center">${esc(o)}</button>`).join('')}</div>`,`<button class="btn" id="ck" disabled>Kontrolli</button>`,'Täida lünk');
  $$('.choice').forEach(b=>b.onclick=()=>{sfx.tap();$$('.choice').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=+b.dataset.i;$('#gp').textContent=opts[sel];$('#gp').classList.add('on');$('#ck').disabled=false});
  $('#ck').onclick=()=>{const ok=opts[sel]===g.w;$$('.choice').forEach((b,i)=>{if(opts[i]===g.w)b.classList.add('ok');else if(i===sel)b.classList.add('bad')});sk('build',ok?1:0);result(ok,it,ok?3:1)}}
function exDict(s,it){shell(`<div style="text-align:center"><button class="bigplay" id="bp">🔊</button><button class="play" id="sl">Aeglaselt</button></div><textarea class="ans" id="ta" placeholder="Kirjuta siia, mida kuulsid" autocapitalize="sentences" autocomplete="off" spellcheck="false" style="margin-top:18px"></textarea>`,
  `<button class="btn" id="ck" disabled>Kontrolli</button>`,'Kuula ja kirjuta');
  $('#bp').onclick=()=>sayEn(it.en);$('#sl').onclick=()=>sayEn(it.en,0.6);const ta=$('#ta');ta.oninput=()=>{$('#ck').disabled=!ta.value.trim()};
  ta.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(ta.value.trim())$('#ck').click()}};
  $('#ck').onclick=()=>{ta.blur();const r=score(it.en,[ta.value],true);const ok=r.sc>=0.85;sk('pick',ok?1:0);result(ok,it,r.sc>=0.97?3:ok?2:1,`<div class="sm" style="margin-bottom:4px">${esc(it.et)}</div><div class="sm" style="margin-bottom:12px">Sinu vastus: ${opsHtml(r.ops)}</div>`)};
  setTimeout(()=>sayEn(it.en),250)}
