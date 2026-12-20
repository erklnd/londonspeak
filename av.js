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
/* diagnostika: telefoni heli-, mikrofoni- ja skriptivead lähevad serverisse (ainult tehniline info, mitte kõne ega tekst) */
let dg9=0;const diag9=(ev,d)=>{if(++dg9>40)return;try{navigator.sendBeacon('api.php?a=clog',JSON.stringify({ev,d:String(d||'').slice(0,300),v:(document.querySelector('script[src*="av.js"]')||{}).src?.split('v=')[1]||'',ua:navigator.userAgent.slice(0,160),sr:!!SR,stt:!!STT_READY,en:!!EN_READY}))}catch(e){}};
addEventListener('error',e=>diag9('js',(e.message||'')+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));
addEventListener('unhandledrejection',e=>diag9('promise',e.reason&&(e.reason.name+': '+e.reason.message)));
AU.addEventListener('error',()=>diag9('audio',(AU.error&&AU.error.code)+' '+AU.src.split('?')[1]));
if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){const gm=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>gm(c).then(s=>{diag9('mic-ok','');return s},e=>{diag9('mic',e&&e.name+': '+e.message);throw e})}else diag9('mic','getUserMedia puudub');
document.addEventListener('click',e=>{const b=e.target.closest('[data-vp],#hfb,#mic,#micc,.play');if(b)diag9('tap',(b.id||b.dataset.vp||b.textContent||'').trim().slice(0,30))},true);
const toast9=toast;toast=function(m,...a){diag9('toast',m);return toast9(m,...a)};
