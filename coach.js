'use strict';
/* Vestlusstuudio: Loora-tüüpi vestlustund. Teemade kogu, iga lause tagasiside (parandus, loomulikum sõnastus, kiitus),
   iga paranduse harjutamine häälega, „Kuidas öelda?“, tõlge puudutusega, lõpus põhiõppetund, hinded ja statistika. */
const ST9=[
  ['Igapäev',[['Minu päev','my day today: what I did and how I feel'],['Nädalavahetus','plans for the weekend'],['Toit ja kokkamine','food, cooking and favourite dishes'],['Kodu ja naabruskond','my home and the area where I live'],['Ilm ja aastaajad','weather and the seasons in Estonia']]],
  ['Töö ja karjäär',[['Minu töö','my job and what a normal workday looks like'],['Oma ettevõtte tutvustus','presenting my company and what makes it special'],['Tööintervjuu','R:Job interview for a manager position. You are the interviewer.'],['Koosolek kolleegidega','R:A team meeting about a project that is behind schedule. You are my colleague.'],['Hinnaläbirääkimine','R:Negotiating a price with a supplier. You are the supplier.']]],
  ['Reisimine',[['Reisiplaanid','travel plans and dream destinations'],['Lennujaamas','R:Checking in at the airport. You are the airline agent.'],['Hotellis','R:Checking into a hotel in London. You are the receptionist.'],['Restoranis','R:Ordering dinner at a restaurant. You are the waiter.'],['Parim reis','the best trip I have ever had']]],
  ['Vaba aeg',[['Filmid ja sarjad','films and TV series I like'],['Muusika','music I listen to'],['Sport ja trenn','sport and keeping fit'],['Raamatud','books and reading'],['Hobid','my hobbies and free time']]],
  ['Maailm ja ideed',[['Tehnoloogia ja AI','technology and artificial intelligence in everyday life'],['Energia ja keskkond','energy, solar power and the environment'],['Linnad','life in big cities versus the countryside'],['Tulevik','how life will look in ten years'],['Väitlus','R:Friendly debate: you politely disagree with my opinion on a topic I choose.']]],
  ['Inimesed',[['Pere ja sõbrad','family and friends'],['Lapsepõlv','childhood memories'],['Unistused','dreams and goals for the future'],['Kultuurid','differences between Estonia and England or America']]]];
const stu9=()=>S.coach||(S.coach={n:0,sec:0,takes:[]});
const fmtMin9=s=>{const m=Math.max(1,Math.round(s/60));return m+' '+(m===1?'minut':'minutit')};

function studioHome(){
  const C9=stu9(),tk=C9.takes.slice(-4).reverse();$('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx" aria-label="Sulge">✕</button><div class="grow"><b>Vestlusstuudio</b></div><span class="pill lvl">${esc(S.level)}</span></div>
   <div class="stage st9" style="justify-content:flex-start">
    <div class="card st9-hero"><div class="cap">Räägi õpetaja ${AIN()}ga</div><h2>Millest täna räägime?</h2>
     <p class="mut">Vali teema või räägi vabalt. Iga sinu lause saab tagasiside ja iga paranduse saad kohe häälega läbi harjutada. Lõpus näed, mis on sinu järgmine samm.</p>
     <button class="btn" id="st9free">Räägi vabalt</button>
     ${C9.n?`<div class="xs mut" style="margin-top:10px">Oled stuudios rääkinud ${C9.n} korda, kokku ${fmtMin9(C9.sec)}.</div>`:''}</div>
    ${tk.length?`<div class="cap" style="margin:18px 0 8px">Sinu viimased õppetunnid</div>`+tk.map(t=>`<div class="card flat st9-take"><div class="sm">${esc(t.t)}</div><div class="xs mut" style="margin-top:4px">${esc(t.topic||'Vaba vestlus')}</div></div>`).join(''):''}
    <div class="row st9-own"><input id="st9t" placeholder="Või kirjuta oma teema, näiteks kalapüük" autocomplete="off" enterkeyhint="go"><button class="btn sec" id="st9go" style="width:auto;flex:none">Alusta</button></div>
    ${ST9.map(([cat,list])=>`<div class="cap" style="margin:18px 0 8px">${cat}</div><div class="st9-grid">${list.map(([et,en])=>`<button class="st9-tp${en.startsWith('R:')?' role':''}" data-tp="${esc(en)}" data-tn="${esc(et)}"><b>${et}</b>${en.startsWith('R:')?'<span class="xs">Rollimäng</span>':''}</button>`).join('')}</div>`).join('')}
   </div>`;
  $('#sx').onclick=()=>{closeOv();render()};
  $('#st9free').onclick=()=>startStudio('','Vaba vestlus');
  const own=()=>{const v=$('#st9t').value.trim();if(v)startStudio(v.slice(0,120),v.slice(0,60))};$('#st9go').onclick=own;$('#st9t').onkeydown=e=>{if(e.key==='Enter')own()};
  $$('[data-tp]').forEach(b=>b.onclick=()=>startStudio(b.dataset.tp,b.dataset.tn));
}

function startStudio(topicRaw,topicName){
  const fn=S.set.friend||'Mia',role=topicRaw.startsWith('R:'),scenario=role?topicRaw.slice(2):'',topic=role?'':topicRaw;
  _vo=EN_READY?(teacherVoices[S.set.frV]?S.set.frV:(typeof lessonVoice==='function'&&lessonVoice())||'af_heart'):(S.set.frV||'__dev__');
  let hist=[],busy=false,sugg=[],open=true,turns=0,note='',showHelp=false,etTurns=0,words=0,fixes=0;const t0=Date.now();
  $('#ses').classList.remove('hide');document.body.style.overflow='hidden';
  const slim=n=>hist.slice(-n).map(m=>({role:m.role,text:m.text}));
  const fb=(m,i)=>{if(m.role!=='user')return '';const c=[];if(m.fix)c.push(`<button class="st9-fb bad" data-fx="${i}">Parandus</button>`);if(m.nat)c.push(`<button class="st9-fb nat" data-fx="${i}">Loomulikum nii</button>`);if(m.praise)c.push(`<span class="st9-fb ok">${esc(m.praise)}</span>`);return c.length?`<div class="st9-fbs">${c.join('')}</div>`:''};
  const bub=(m,i)=>m.role==='user'?`<div class="bubble you">${esc(m.text)}</div>${fb(m,i)}`
    :`<div class="bubble them">${enHtml(m.text)}<div class="st9-tools"><button class="st9-mini" data-rp="${i}" aria-label="Kuula uuesti">Kuula</button><button class="st9-mini" data-rs="${i}">Aeglaselt</button>${m.et?`<button class="st9-mini" data-tr="${i}">${m.showEt?'Peida tõlge':'Tõlge'}</button>`:''}</div>${m.et&&m.showEt?`<div class="t">${esc(m.et)}</div>`:''}</div>`;
  const mins=()=>Math.max(0,Math.round((Date.now()-t0)/60000));
  const draw=typing=>{if(!open)return;const pv=typing?'':(($('#ctx')||{}).value||''),foc=document.activeElement===$('#ctx');
    $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx" aria-label="Lõpeta vestlus">✕</button><div class="avatar st9-av">${esc(fn[0])}</div><div class="grow"><b>${esc(fn)}</b><div class="mut xs">${esc(topicName||'Vaba vestlus')}</div></div>
      ${AI_ON?'<button class="play" id="hfb">Häälvestlus</button>':''}</div>
     <div class="lang30"><select id="lang30" aria-label="Minu kõnekeel"><option value="et">Eesti</option><option value="en">Inglise</option></select><div role="status" id="hdc"></div><span class="xs mut st9-stat">${turns} vastust, ${mins()} min</span></div>
     <div class="stage" id="cst" style="justify-content:flex-start">${hist.map(bub).join('')}${typing?`<div class="bubble them"><span class="typing" aria-label="${esc(fn)} kirjutab"><i></i><i></i><i></i></span></div>`:''}${note?`<div class="tipbox" style="margin-top:8px">${note}</div>`:''}</div>
     <div class="ctrl">${showHelp&&sugg.length?`<div class="chips">${sugg.map(s=>`<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:''}
      <div class="st9-help"><button class="play" id="st9h">${showHelp?'Peida vihjed':'Vihje: mida öelda'}</button><button class="play" id="st9say">Kuidas öelda?</button>${turns>=2&&AI_ON?'<button class="play" id="endb">Lõpeta ja vaata tulemust</button>':''}</div>
      <div class="row"><input id="ctx" placeholder="Räägi või kirjuta siia" autocomplete="off" enterkeyhint="send"><button class="mic" id="micc" style="width:56px;height:56px;margin:0;flex:none">${MIC}</button></div></div>`;
    $('#sx').onclick=()=>{(turns>=2&&AI_ON)?report():close()};const eb=$('#endb');if(eb)eb.onclick=report;const st=$('#cst');st.scrollTop=st.scrollHeight;
    const lang=$('#lang30');lang.value=S.set.chatLang||'et';lang.onchange=()=>{S.set.chatLang=lang.value;save();call.language()};
    const h=$('#hfb');if(h)h.onclick=mic;call.paint();
    $('#st9h').onclick=()=>{showHelp=!showHelp;draw()};$('#st9say').onclick=howSay;
    $$('[data-s]').forEach(b=>b.onclick=()=>{const v=b.dataset.s;if(/\.\.\.|…/.test(v)){const c=$('#ctx');c.value=v.replace(/\s*(\.\.\.|…)\s*$/,' ');c.focus();c.oninput()}else send(v)});
    $$('[data-fx]').forEach(b=>b.onclick=()=>practice(hist[+b.dataset.fx]));
    $$('[data-rp]').forEach(b=>b.onclick=()=>{stopAudio();sayEn(hist[+b.dataset.rp].text)});$$('[data-rs]').forEach(b=>b.onclick=()=>{stopAudio();sayEn(hist[+b.dataset.rs].text,.6)});
    $$('[data-tr]').forEach(b=>b.onclick=()=>{const m=hist[+b.dataset.tr];m.showEt=!m.showEt;draw()});
    $('#ctx').onkeydown=e=>{if(e.key==='Enter'&&e.target.value.trim())send(e.target.value.trim())};
    const mb=$('#micc'),cx=$('#ctx');cx.oninput=()=>{const t=!!cx.value.trim();if(mb.dataset.snd!==String(t)){mb.dataset.snd=t;mb.innerHTML=t?'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>':MIC;mb.setAttribute('aria-label',t?'Saada':'Räägi')}};cx.oninput();
    mb.onclick=()=>{const v=cx.value.trim();v?send(v):mic()};if(pv){cx.value=pv;cx.oninput();if(foc)cx.focus({preventScroll:true})}};
  const call=voiceCall(fn,t=>send(t,true));
  const mic=()=>AI_ON?call.toggle():$('#ctx').focus();
  const close=()=>{open=false;call.destroy();const sec=Math.round((Date.now()-t0)/1000);today().sec=(today().sec||0)+sec;if(turns){const c=stu9();c.n++;c.sec+=sec}save();stopAudio();stopListen();_vo='';closeOv();render();checkBadges()};
  const send=async(text,spoken=false)=>{if(busy||!open)return;busy=true;call.think(true);note='';if(text){hist.push({role:'user',text});turns++;words+=text.trim().split(/\s+/).length}draw(true);
    try{const j=await (await apiPost('chat',{coach:1,topic,spokenLang:spoken?(S.set.chatLang||'et'):'',scenario,level:S.level,friend:fn,learner:learnerCtx(),history:slim(16)})).json();if(!open)return;
      if(j.error){note=j.error==='no_key'?aiNote():j.error==='auth'?'Sind logiti vahepeal välja. Palun logi uuesti sisse.':j.error==='rate'?esc(j.msg):'Ühendus katkes. Proovi palun uuesti.';call.think(false);draw();busy=false;return}
      if(text){const u=hist[hist.length-1];if(j.input_et)etTurns++;
        if(j.correction){u.fix=j.correction;u.tip=j.tip_et||'';fixes++}else if(j.natural){u.nat=j.natural;u.tip=j.why_natural_et||''}else if(j.praise_et)u.praise=String(j.praise_et).slice(0,60);
        addXP(j.correction?4:8);S.sk.chat=(S.sk.chat||0)+1;if(!today().talk)today().talk=1;save()}
      hist.push({role:'assistant',text:String(j.reply||''),et:j.reply_et||'',showEt:!!(j.input_et||S.level==='A1')});
      sugg=Array.isArray(j.suggestions)?j.suggestions.filter(x=>typeof x==='string'&&x.trim()).slice(0,3):[];draw();busy=false;
      if(!document.hidden)await call.speak(String(j.reply||''),(j.input_et===true||spoken&&S.set.chatLang!=='en')?String(j.reply_et||''):'');else call.think(false)}
    catch(e){if(!open)return;call.think(false);note='Ühendus katkes. Proovi palun uuesti.';draw();busy=false}};
  /* paranduse või loomulikuma lause harjutamine: kuula, ütle järele (3 katset), salvesta kordamisse */
  function practice(m){if(!m)return;const good=m.fix||m.nat;call.think(true);
    const sh=document.createElement('div');sh.className='sheet st9-sheet';sh.innerHTML=`<div class="in"><div class="cap">${m.fix?'Parandus':'Loomulikum sõnastus'}</div>
      <div class="w bad st9-said">${esc(m.text)}</div><div class="st9-good">${enHtml(good)}</div>${m.tip?`<div class="sm mut" style="margin:6px 0 12px">${esc(m.tip)}</div>`:''}
      <div style="margin-bottom:12px"><button class="play" id="pk1">Kuula</button><button class="play" id="pk2">Aeglaselt</button><button class="play" id="pk4">Salvesta kordamisse</button></div>
      ${canSpeak()?`<div class="heard" id="hd"></div><div class="score" id="sc"></div><button class="mic" id="pk3" aria-label="Ütle järele">${MIC}</button><div class="sm mut" id="pkm" style="text-align:center;margin:-2px 0 12px">Vajuta ja ütle õige lause järele</div>`:''}
      <button class="btn" id="pkx">Tagasi vestlusse</button></div>`;
    $('#ses').appendChild(sh);sayEn(good);
    $('#pk1').onclick=()=>{stopAudio();sayEn(good)};$('#pk2').onclick=()=>{stopAudio();sayEn(good,.6)};
    $('#pk4').onclick=()=>{const n=addMyWords([{en:good,et:m.tip||m.text}]);toast(n?'Lisatud sinu kordamisse.':'See lause on sul juba olemas.');$('#pk4').disabled=true};
    let tries=0;const mk=$('#pk3');if(mk)mk.onclick=async()=>{if(rec){stopListen();return}mk.classList.add('rec');$('#pkm').textContent='Räägi nüüd. Lõpetan ise, kui vaikseks jääd.';
      const alts=await listen(t=>{const h=$('#hd');if(h)h.textContent=t});if(!$('#pk3'))return;mk.classList.remove('rec');
      if(!alts||!alts.length){$('#pkm').textContent='Ei kuulnud sind. Proovi uuesti.';return}
      const r=score(good,alts);tries++;$('#hd').innerHTML=opsHtml(r.ops);
      if(r.sc>=.8){sfx.ok();sk('pron',r.sc);$('#sc').innerHTML=`<span style="color:var(--ok)">${Math.round(r.sc*100)}%, väga hea</span>`;$('#pkm').textContent='Just nii. Nüüd tuleb see sul juba loomulikult.'}
      else{sfx.tap();$('#sc').innerHTML=`<span class="mut">${Math.round(r.sc*100)}%</span>`;$('#pkm').textContent=tries<3?'Peaaegu. Kuula veel kord ja proovi uuesti.':'Hea katse. Kuula lauset paar korda ja proovi hiljem uuesti.'}};
    $('#pkx').onclick=()=>{stopListen();stopAudio();sh.remove();call.think(false)}}
  /* kuidas öelda: kirjuta eesti keeles, saad loomuliku inglise lause, mida kohe öelda */
  function howSay(){call.think(true);const sh=document.createElement('div');sh.className='sheet st9-sheet';
    sh.innerHTML=`<div class="in"><div class="cap">Kuidas öelda inglise keeles?</div><div class="row" style="margin:10px 0"><input id="hs9" placeholder="Kirjuta eesti keeles" autocomplete="off" enterkeyhint="go"><button class="btn sec" id="hs9b" style="width:auto;flex:none">Tõlgi</button></div><div id="hs9r"></div><button class="btn ghost" id="hs9x">Tagasi vestlusse</button></div>`;
    $('#ses').appendChild(sh);const inp=$('#hs9');inp.focus();
    const go=async()=>{const q=inp.value.trim();if(!q)return;$('#hs9r').innerHTML='<div class="mut">Mõtlen…</div>';let j=null;try{j=await (await apiPost('define',{q})).json()}catch(e){}
      if(!j||!j.en){$('#hs9r').innerHTML='<div class="mut">Ei leidnud head vastet. Proovi lühemalt öelda.</div>';return}
      $('#hs9r').innerHTML=`<div class="card flat"><div class="st9-good">${enHtml(j.en)}</div>${j.et?`<div class="sm mut">${esc(j.et)}</div>`:''}<div style="margin-top:10px"><button class="play" id="hs9p">Kuula</button><button class="play" id="hs9u">Kasuta vestluses</button></div></div>`;
      sayEn(j.en);$('#hs9p').onclick=()=>sayEn(j.en);$('#hs9u').onclick=()=>{sh.remove();call.think(false);const c=$('#ctx');c.value=j.en;c.oninput();c.focus()}};
    $('#hs9b').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go()};$('#hs9x').onclick=()=>{sh.remove();call.think(false)}}
  /* tulemus: põhiõppetund, tugevus, hinded, statistika, parandused harjutamiseks */
  const report=async()=>{open=false;call.destroy();stopAudio();stopListen();const sec=Math.round((Date.now()-t0)/1000);
    $('#ses').innerHTML=`<div class="hd"></div><div class="stage done"><div class="mut">Vaatan sinu vestluse üle…</div><button class="btn ghost" id="rpx" style="margin-top:24px">Sulge ilma tulemuseta</button></div>`;
    let j=null,gone=false;$('#rpx').onclick=()=>{gone=true;open=true;close()};
    try{j=await Promise.race([apiPost('report',{coach:1,level:S.level,scenario:scenario||topic,history:slim(40)}).then(r=>r.json()),new Promise(r=>setTimeout(()=>r(null),30000))])}catch(e){}if(gone)return;
    const c=stu9();c.n++;c.sec+=sec;today().sec=(today().sec||0)+sec;
    if(!j||j.error||!j.summary_et){save();open=true;return close()}
    if(j.takeaway_et){c.takes.push({t:String(j.takeaway_et).slice(0,240),topic:topicName||'',d:ymd()});c.takes=c.takes.slice(-30)}
    const added=addMyWords(j.phrases);save();
    const sc=j.scores&&typeof j.scores==='object'?j.scores:{},bar=(n,v)=>{v=Math.max(0,Math.min(5,+v||0));return v?`<div class="pl-sk"><div class="grow"><div class="pl-skh"><b>${n}</b><span>${v} 5-st</span></div><div class="pl-bar"><i style="width:${v*20}%"></i></div></div></div>`:''};
    const engPct=turns?Math.round((turns-etTurns)/turns*100):0;
    $('#ses').innerHTML=`<div class="hd"><button class="x" id="sx" aria-label="Sulge">✕</button><div class="grow"><b>Sinu tulemus</b></div>${j.cefr?`<span class="pill lvl">${esc(j.cefr)}</span>`:''}</div><div class="stage st9" style="justify-content:flex-start">
      ${j.takeaway_et?`<div class="card st9-key"><div class="cap">Sinu järgmine samm</div><div class="st9-keyt">${esc(j.takeaway_et)}</div></div>`:''}
      ${j.strength_et?`<div class="card flat"><div class="cap" style="color:var(--ok)">Mis läks hästi</div><div style="margin-top:4px">${esc(j.strength_et)}</div></div>`:''}
      <div class="st9-kpis"><div><b>${Math.max(1,Math.round(sec/60))}</b><span>minutit</span></div><div><b>${turns}</b><span>vastust</span></div><div><b>${words}</b><span>sõna ütlesid</span></div><div><b>${engPct}%</b><span>inglise keeles</span></div></div>
      ${(sc.grammar||sc.vocabulary||sc.fluency)?`<div class="card">${bar('Grammatika',sc.grammar)}${bar('Sõnavara',sc.vocabulary)}${bar('Ladusus',sc.fluency)}</div>`:''}
      <div class="card flat"><div class="sm">${esc(j.summary_et)}</div></div>
      ${(j.corrections||[]).length?`<div class="cap" style="margin:14px 0 8px">Harjuta neid lauseid</div>`+j.corrections.map((x,i)=>`<div class="card flat st9-corr"><div class="w bad st9-said">${esc(x.said)}</div><div class="st9-good">${esc(x.better)}</div><div class="sm mut">${esc(x.why_et||'')}</div><button class="play" data-cr="${i}" style="margin-top:8px">Harjuta ütlemist</button></div>`).join(''):''}
      ${(j.phrases||[]).length?`<div class="cap" style="margin:14px 0 8px">Jäta meelde${added?', lisasime need sinu kordamisse':''}</div><div class="card flat">`+j.phrases.map(p=>`<div class="plan" style="padding:9px 0"><div class="grow"><div style="font-weight:650">${esc(p.en)}</div><div class="sm mut">${esc(p.et)}</div></div><button class="play" data-say="${esc(p.en)}" style="margin:0;padding:6px 10px">Kuula</button></div>`).join('')+'</div>':''}
      <button class="btn" id="st9again" style="margin-top:16px">Räägi veel</button><button class="btn ghost" id="st9done">Valmis</button></div>`;
    const fin=()=>{_vo='';closeOv();render();checkBadges()};$('#sx').onclick=fin;$('#st9done').onclick=fin;$('#st9again').onclick=()=>{_vo='';studioHome()};
    $$('[data-say]').forEach(b=>b.onclick=()=>sayEn(b.dataset.say));
    $$('[data-cr]').forEach(b=>b.onclick=()=>{const x=j.corrections[+b.dataset.cr];practice({text:x.said,fix:x.better,tip:x.why_et||''})});
    sfx.win&&sfx.win()};
  draw();send('');if(AI_ON&&canSpeak()&&S.set.stuHands!==false)call.toggle();
}
/* sissepääs: Räägi vaate ja avalehe ülaossa eraldi kaart */
const render9=render;render=function(){render9();if(!S.onb||$('#stu9'))return;const v=$('#app .view');if(!v||(tab!=='talk'&&tab!=='home'))return;
  const card=`<button class="card st9-entry" id="stu9"><div class="grow"><div class="cap">Uus</div><b>Vestlusstuudio</b><div class="sm mut">Vestlustund õpetajaga: iga lause saab tagasiside, parandusi harjutad häälega ja lõpus näed oma järgmist sammu.</div></div><span class="st9-arrow">›</span></button>`;
  if(tab==='talk'){const h=v.querySelector('h1');(h||v.firstElementChild).insertAdjacentHTML('afterend',card)}else{const g=v.querySelector('.sec-t');if(g)g.insertAdjacentHTML('beforebegin',card);else v.insertAdjacentHTML('beforeend',card)}
  $('#stu9').onclick=()=>{sfx.tap();studioHome()}};
