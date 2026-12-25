'use strict';
/* Õpetajad: iga hääl on üks õpetaja – nimi, portree ja hääl käivad koos. Portree elab kaasa, kui õpetaja räägib. */
const TEACH9={af_heart:'Mia',af_bella:'Bella',bf_emma:'Emma',af_sarah:'Sarah',af_kore:'Kate',af_aoede:'Ava',bf_isabella:'Isabella'};
const AV9=true;
const curT9=()=>AV9&&EN_READY&&TEACH9[lessonVoice()]?lessonVoice():'';
/* Õpetajate näod: käsitsi joonistatud SVG-portreed (ilma välise teenuseta). Pilgutavad, hingavad, suu liigub, kui õpetaja räägib. */
const FACE9={
 af_heart:{sk:'#f1c6a5',sh:'#e2a985',hr:'#6b3f22',hl:'#8a5530',st:'wavy',ey:'#8a6a3a',li:'#c46f6a',cl:'#efe4d2',c2:'#e2d3bb',bg:['#f6e3c8','#e9c99d']},
 af_bella:{sk:'#f6d3ba',sh:'#e8b597',hr:'#d9b26a',hl:'#efcf8a',st:'long',ey:'#4a7fb5',li:'#d1767a',cl:'#a9c4e4',c2:'#8fb0d6',bg:['#dbe9f6','#b9d2ec']},
 bf_emma:{sk:'#efc4a4',sh:'#dcaa86',hr:'#8b6748',hl:'#a7825f',st:'bun',ey:'#7a8f7a',li:'#bf6b67',cl:'#2c3e63',c2:'#22314f',bg:['#e8e2f2','#cfc4e3']},
 af_sarah:{sk:'#f5ceb3',sh:'#e4b192',hr:'#9c4a26',hl:'#bd6334',st:'bob',ey:'#4f8a5a',li:'#c86b6b',cl:'#9cb49a',c2:'#86a184',bg:['#e1efe0','#c4dec2']},
 af_kore:{sk:'#e2ad8a',sh:'#cc9170',hr:'#3d2618',hl:'#5a3a24',st:'pony',ey:'#5a3b24',li:'#b9615f',cl:'#5b7aa6',c2:'#f4f1ea',bg:['#fde6d6','#f5c9ae']},
 af_aoede:{sk:'#c98e6a',sh:'#b27552',hr:'#1d1512',hl:'#33251e',st:'longwavy',ey:'#3a2518',li:'#a65552',cl:'#d8c3a5',c2:'#c6ae8d',bg:['#f3e0d0','#e4c2a6']},
 bf_isabella:{sk:'#f3cbb0',sh:'#e2b090',hr:'#b08a56',hl:'#cba56d',st:'side',ey:'#6d8396',li:'#c26a6c',cl:'#3b3f47',c2:'#f4f1ea',bg:['#e6edf2','#c8d6e1']}};
const HAIR9={
 wavy:['M50,104 C38,40 162,40 150,104 C158,140 152,172 146,188 C128,196 72,196 54,188 C48,172 42,140 50,104Z','M53,108 C46,32 154,32 147,104 C130,74 102,68 78,80 C66,86 58,96 53,108Z'],
 long:['M48,100 C44,34 156,34 152,100 L160,236 L40,236Z','M53,106 C46,32 154,32 147,106 C142,76 122,62 100,60 C78,62 58,76 53,106Z'],
 bun:['M54,104 C50,46 150,46 146,104 C150,90 150,80 148,72 C138,52 62,52 52,72 C50,80 50,90 54,104Z','M54,98 C48,34 152,34 146,98 C138,70 118,58 100,57 C82,58 62,70 54,98Z'],
 bob:['M48,102 C44,40 156,40 152,102 C155,140 151,162 142,168 L58,168 C49,162 45,140 48,102Z','M52,100 C46,32 154,32 148,100 C140,88 118,84 100,86 C82,84 60,88 52,100Z'],
 pony:['M54,102 C50,44 150,44 146,102 C148,86 148,78 146,70 C136,52 64,52 54,70 C52,78 52,86 54,102Z','M54,98 C48,34 152,34 146,98 C138,70 118,58 100,57 C82,58 62,70 54,98Z'],
 longwavy:['M46,102 C38,30 162,30 154,102 C162,142 150,172 164,212 C142,236 58,236 36,212 C50,172 38,142 46,102Z','M52,108 C44,32 156,32 148,98 C128,72 100,66 84,72 C70,78 60,92 52,108Z'],
 side:['M50,104 C40,40 160,40 150,104 C156,138 150,160 144,172 L56,172 C50,160 44,138 50,104Z','M52,110 C42,34 152,30 150,96 C128,68 96,68 76,82 C66,90 58,100 52,110Z']};
function faceSVG(v){const f=FACE9[v]||FACE9.af_heart,[back,front]=HAIR9[f.st],u=v.slice(3);
 const extra=f.st==='bun'?`<circle cx="100" cy="40" r="23" fill="${f.hr}"/><path d="M84,34 C92,24 110,24 118,36" stroke="${f.hl}" stroke-width="3" fill="none" opacity=".6"/>`:f.st==='pony'?`<path d="M142,66 C182,78 180,160 156,196 C166,152 160,112 140,92Z" fill="${f.hr}"/>`:'';
 const eye=x=>`<g><ellipse cx="${x}" cy="110" rx="11" ry="7.6" fill="#fff"/><circle cx="${x}" cy="110.5" r="6.4" fill="${f.ey}"/><circle cx="${x}" cy="110.5" r="3" fill="#1b1410"/><circle cx="${x+1.8}" cy="108.4" r="1.4" fill="#fff"/>
   <path d="M${x-12},109 C${x-6},100.5 ${x+6},100.5 ${x+12},107.5" stroke="#2a1d16" stroke-width="2.8" fill="none" stroke-linecap="round"/><ellipse class="lid" cx="${x}" cy="110" rx="12" ry="8.4" fill="${f.sk}"/></g>`;
 return `<svg class="fc9" viewBox="22 22 156 156" role="img" aria-label="${esc(TEACH9[v]||'')}"><defs><radialGradient id="g${u}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${f.bg[0]}"/><stop offset="1" stop-color="${f.bg[1]}"/></radialGradient>
  <linearGradient id="s${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.sk}"/><stop offset="1" stop-color="${f.sh}"/></linearGradient></defs>
  <rect width="200" height="200" fill="url(#g${u})"/><g class="hd9">
  <path d="${back}" fill="${f.hr}"/>${extra}
  <path d="M86,150 L86,176 C86,182 114,182 114,176 L114,150Z" fill="${f.sh}"/>
  <path d="M30,200 C34,176 62,168 86,166 C92,178 108,178 114,166 C138,168 166,176 170,200Z" fill="${f.cl}"/>${f.c2!==f.cl?`<path d="M86,166 C92,180 108,180 114,166 L110,200 L90,200Z" fill="${f.c2}"/>`:''}
  <ellipse cx="54" cy="114" rx="6" ry="9" fill="${f.sh}"/><ellipse cx="146" cy="114" rx="6" ry="9" fill="${f.sh}"/>
  <ellipse cx="100" cy="106" rx="45" ry="54" fill="url(#s${u})"/>
  <ellipse cx="78" cy="128" rx="9" ry="5" fill="#e88c8c" opacity=".22"/><ellipse cx="122" cy="128" rx="9" ry="5" fill="#e88c8c" opacity=".22"/>
  <path d="M71,97 C77,92 86,92 91,95" stroke="${f.hr}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M109,95 C114,92 123,92 129,97" stroke="${f.hr}" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${eye(81)}${eye(119)}
  <path d="M100,112 C98,122 96,126 99,128 C101,129 103,128 104,127" stroke="${f.sh}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <g class="mo9"><path d="M88,138 C94,143 106,143 112,138 C108,141 92,141 88,138Z" fill="${f.li}"/><ellipse class="in9" cx="100" cy="140.5" rx="9.5" ry="4.5" fill="#5a2a2a"/><path d="M87,138 C93,146 107,146 113,138" stroke="${f.li}" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>
  <path d="${front}" fill="${f.hr}"/><path d="${front}" fill="none" stroke="${f.hl}" stroke-width="2" opacity=".35"/>
  </g></svg>`}
/* fotoportreed (img/t/<nimi>.webp); kui fotot pole, joonistatud nägu */
const PH9={af_heart:'mia',af_bella:'bella',bf_emma:'emma',af_sarah:'sarah',af_kore:'kate',af_aoede:'ava',bf_isabella:'isabella'};
const avImg=(v,cls)=>PH9[v]?`<span class="${cls} fcw ph9"><canvas class="tk9" data-t="${PH9[v]}" width="384" height="384" role="img" aria-label="${esc(TEACH9[v]||'')}"></canvas></span>`:`<span class="${cls} fcw">${faceSVG(v)}</span>`;
/* häälte vaade: iga rida on õpetaja koos näo ja nimega */
const showVoices9=showVoices;showVoices=function(){showVoices9();if(!AV9||!EN_READY||vTab==='et')return;
  $$('[data-vs]').forEach(b=>{const id=b.dataset.vs,row=b.closest('.lrow');if(!TEACH9[id]||!row||row.querySelector('.av9'))return;
    row.classList.add('t9');const pv=row.querySelector('[data-vp]');if(pv)pv.addEventListener('click',()=>{$$('.lrow.spk9').forEach(r=>r.classList.remove('spk9'));row.classList.add('spk9')});row.insertAdjacentHTML('afterbegin',avImg(id,'av9',true));const nm=row.querySelector('.grow b');if(nm)nm.textContent=TEACH9[id]});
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
window.diag9=diag9;
addEventListener('error',e=>diag9('js',(e.message||'')+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));
addEventListener('unhandledrejection',e=>diag9('promise',e.reason&&(e.reason.name+': '+e.reason.message)));
AU.addEventListener('error',()=>diag9('audio',(AU.error&&AU.error.code)+' '+AU.src.split('?')[1]));
if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){const gm=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>gm(c).then(s=>{diag9('mic-ok','');return s},e=>{diag9('mic',e&&e.name+': '+e.message);throw e})}else diag9('mic','getUserMedia puudub');
document.addEventListener('click',e=>{const b=e.target.closest('button,[data-vp]');if(b)diag9('tap',(b.id||b.dataset.vp||b.textContent||'').trim().slice(0,30))},true);
const toast9=toast;toast=function(m,...a){diag9('toast',m);return toast9(m,...a)};
(()=>{const f=()=>{const b=document.getElementById('slow9');document.body.classList.toggle('slw9',!!(b&&b.parentNode===document.body&&b.classList.contains('on')))};new MutationObserver(f).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});f()})();
document.addEventListener('scroll',()=>{let y=document.scrollingElement.scrollTop||0;document.querySelectorAll('#ses .stage').forEach(st=>{y+=st.scrollTop||0});if(document.body.classList.contains('scl9')!==(y>36))document.body.classList.toggle('scl9',y>36)},{capture:true,passive:true});
window.ready9=1;window.ready9cb&&window.ready9cb();
