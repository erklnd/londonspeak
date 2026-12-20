'use strict';
/* Õpetajad: iga hääl on üks õpetaja – nimi, portree ja hääl käivad koos. Portree elab kaasa, kui õpetaja räägib. */
const TEACH9={af_heart:'Mia',af_bella:'Bella',bf_emma:'Emma',af_sarah:'Sarah',af_kore:'Kate',af_aoede:'Ava',bf_isabella:'Isabella'};
const avSrc=(v,big)=>'img/av/'+v.slice(3)+(big?'':'-s')+'.webp';
let AV9=false;{const i=new Image();i.onload=()=>{AV9=true;try{if(S.onb)render()}catch(e){}};i.src='img/av/heart.webp'}   // näod ilmuvad alles siis, kui pildid on serveris olemas
const curT9=()=>AV9&&EN_READY&&TEACH9[lessonVoice()]?lessonVoice():'';
const avImg=(v,cls,big)=>`<img class="${cls}" src="${avSrc(v,big)}" alt="${esc(TEACH9[v]||'')}" decoding="async">`;
/* häälte vaade: iga rida on õpetaja koos näo ja nimega */
const showVoices9=showVoices;showVoices=function(){showVoices9();if(!AV9||!EN_READY||vTab==='et')return;
  $$('[data-vs]').forEach(b=>{const id=b.dataset.vs,row=b.closest('.lrow');if(!TEACH9[id]||!row||row.querySelector('.av9'))return;
    row.classList.add('t9');row.insertAdjacentHTML('afterbegin',avImg(id,'av9',true));const nm=row.querySelector('.grow b');if(nm)nm.textContent=TEACH9[id]});
  const tip=$('#ses .tipbox');if(tip&&vTab!=='et')tip.textContent='Vali õpetaja, kes sulle meeldib. Vajuta ▶, et tema häält kuulata. Sama õpetaja loeb ette tunnid ja räägib sinuga vestlustes. Õpetajat saad igal ajal vahetada.';
  $$('[data-vs]').forEach(b=>{const id=b.dataset.vs;if(!TEACH9[id])return;const f=b.onclick;b.onclick=e=>{const o=S.set.friend;if(!o||Object.values(TEACH9).includes(o))S.set.friend=TEACH9[id];f&&f.call(b,e)}})};
/* vestluse päises õpetaja nägu; rääkimise ajal elab portree kaasa */
setInterval(()=>{const v=curT9();if(!v)return;$$('#ses .hd .avatar').forEach(a=>{if(a.dataset.av===v)return;a.dataset.av=v;a.classList.add('has9');a.innerHTML=avImg(v,'',false)})},300);
['play','playing'].forEach(e=>AU.addEventListener(e,()=>document.body.classList.add('au-on')));['pause','ended','emptied','error'].forEach(e=>AU.addEventListener(e,()=>document.body.classList.remove('au-on')));
/* Vestlusstuudio ja Räägi vaade: suur portree ja „Vaheta õpetajat“ */
if(typeof studioHome==='function'){const sh9=studioHome;studioHome=function(){sh9();const v=curT9(),h=$('.st9-hero');if(!v||!h)return;
  h.insertAdjacentHTML('afterbegin',`<div class="t9-hero">${avImg(v,'t9-big',true)}<div><div class="cap">Sinu õpetaja</div><b>${esc(TEACH9[v])}</b><button class="play" id="t9ch">Vaheta õpetajat</button></div></div>`);
  $('#t9ch').onclick=()=>{vTab='en';showVoices()}}}
const render10=render;render=function(){render10();const v=curT9();if(!v)return;const h=$('.voicehero');if(h&&!h.querySelector('.t9-big')){h.classList.add('t9h');h.insertAdjacentHTML('afterbegin',avImg(v,'t9-big t9-r',true))}};
