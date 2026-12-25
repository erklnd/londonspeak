/* LondonSpeak – rääkivad fotoportreed.
   Suu avaneb kõne helitugevuse järgi (helifailist arvutatud kõverast, heli ise jääb puutumata),
   silmad pilgutavad aeg-ajalt. Joonistatakse lõuendile foto peale, 384×384 koordinaatides. */
(()=>{
// m:[suu keskpunkt x, huulte vahe y, suu laius], c: lõua y, e: silmad [x,y], ew: silma laius
const LM9={
  mia:{m:[180,185,70],c:224,e:[[150,111],[214,117]],ew:30},
  bella:{m:[210,224,77],c:262,e:[[177,141],[251,141]],ew:34},
  emma:{m:[181,195,72],c:238,e:[[147,134],[216,134]],ew:30},
  sarah:{m:[196,229,84],c:284,e:[[158,141],[248,145]],ew:36},
  kate:{m:[187,190,60],c:228,e:[[154,129],[211,128]],ew:28},
  ava:{m:[183,184,64],c:220,e:[[148,111],[215,115]],ew:30},
  isabella:{m:[184,193,66],c:226,e:[[153,119],[220,124]],ew:30},
};
window.LM9=LM9;
const IMG9={};
function img9(n){if(IMG9[n])return IMG9[n];const i=new Image();i.decoding='async';i.src=`img/t/${n}.webp?v=1`;IMG9[n]=i;return i}
let off=null;
function frame(cv,a,bl){const n=cv.dataset.t,L=LM9[n],im=img9(n);if(!im.complete||!im.naturalWidth)return false;
  const x=cv.getContext('2d');x.drawImage(im,0,0,384,384);
  if(!L)return true;
  if(a>0.02){const [mx,my,mw]=L.m,ch=L.c,bot=ch+(ch-my)*0.55,d=Math.min(1,a)*mw*0.115,rw=mw*0.9,rx=mx-rw,W=rw*2,H=bot-my;
    // suuõõs: pehmete servadega
    x.save();x.translate(mx,my+d*0.5);x.scale(1,Math.max(0.05,(d*0.5+1.2)/(mw*0.42)));const g=x.createRadialGradient(0,0,0,0,0,mw*0.42);g.addColorStop(0,'rgba(46,16,18,.96)');g.addColorStop(0.72,'rgba(64,24,26,.9)');g.addColorStop(1,'rgba(90,40,40,0)');x.fillStyle=g;x.fillRect(-mw*0.42,-mw*0.42,mw*0.84,mw*0.84);x.restore();
    // alahuul + lõug liiguvad alla, kael jääb paigale
    if(!off){off=document.createElement('canvas');off.width=384;off.height=384}
    const o=off.getContext('2d');o.globalCompositeOperation='source-over';o.clearRect(0,0,384,384);
    o.drawImage(im,rx,my,W,H,rx,my+d,W,H-d);
    o.globalCompositeOperation='destination-in';o.save();o.translate(mx,my+H*0.45);o.scale(1,(H*0.62)/rw);
    const mg=o.createRadialGradient(0,0,rw*0.45,0,0,rw);mg.addColorStop(0,'rgba(0,0,0,1)');mg.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=mg;o.fillRect(-rw,-rw,rw*2,rw*2);o.restore();
    o.globalCompositeOperation='destination-out';const tg=o.createLinearGradient(0,my+d-1.5,0,my+d+2.5);tg.addColorStop(0,'rgba(0,0,0,1)');tg.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=tg;o.fillRect(rx,my-2,W,d+4.5);
    o.globalCompositeOperation='source-over';
    x.drawImage(off,0,0)}
  if(bl>0.05){const ew=L.ew;for(const [ex,ey] of L.e){const w=ew*0.8,top=ey-ew*0.62,lid=ew*0.34;
      // silmalau nahk veniks üle silma
      if(!off){off=document.createElement('canvas');off.width=384;off.height=384}
      const o=off.getContext('2d');o.clearRect(0,0,384,384);o.globalCompositeOperation='source-over';
      const cover=ew*0.62*bl;o.drawImage(im,ex-w,top,w*2,lid,ex-w,top,w*2,lid+cover);
      o.globalCompositeOperation='destination-in';o.save();o.translate(ex,ey-ew*0.1);o.scale(1,0.5);const mg=o.createRadialGradient(0,0,w*0.5,0,0,w);mg.addColorStop(0,'rgba(0,0,0,1)');mg.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=mg;o.fillRect(-w,-w,w*2,w*2);o.restore();o.globalCompositeOperation='source-over';
      x.drawImage(off,0,0);
      if(bl>0.6){x.save();x.strokeStyle='rgba(40,25,20,.55)';x.lineWidth=1.6;x.beginPath();x.moveTo(ex-ew*0.5,ey+ew*0.05);x.quadraticCurveTo(ex,ey+ew*0.22,ex+ew*0.5,ey+ew*0.05);x.stroke();x.restore()}}}
  return true}
window.talkFrame9=frame;
// helikõver: RMS 60 korda sekundis
const ENV9=new Map();let dec=null;
window.envFor9=async function(url,blob){if(ENV9.has(url))return ENV9.get(url);try{dec=dec||new (window.AudioContext||window.webkitAudioContext)();
  const buf=await new Promise((res,rej)=>{const p=dec.decodeAudioData(blob,res,rej);if(p&&p.then)p.then(res,rej)});
  const ch=buf.getChannelData(0),sr=buf.sampleRate,step=Math.round(sr/60),n=Math.ceil(ch.length/step),e=new Float32Array(n);let mx=1e-4;
  for(let i=0;i<n;i++){let s=0;const a=i*step,b=Math.min(ch.length,a+step);for(let j=a;j<b;j+=2)s+=ch[j]*ch[j];e[i]=Math.sqrt(s/Math.max(1,(b-a)/2));if(e[i]>mx)mx=e[i]}
  for(let i=0;i<n;i++)e[i]=Math.min(1,Math.max(0,(e[i]/mx-0.08)/0.6));ENV9.set(url,e);if(ENV9.size>60)ENV9.delete(ENV9.keys().next().value);return e}catch(err){return null}};
let cur=null,amp=0,raf=0;window.setEnv9=e=>{cur=e};
const ACT='.face9 canvas.tk9,#ses .hd canvas.tk9,.t9-hero canvas.tk9,.voicehero canvas.tk9,.lrow.spk9 canvas.tk9';
function loop(){raf=0;const au=document.getElementById('au');const on=au&&!au.paused&&!au.ended&&document.body.classList.contains('au-on');
  let tgt=0;if(on){if(cur){const i=Math.floor(au.currentTime*60);tgt=cur[Math.min(cur.length-1,i)]||0}else{const t=performance.now()/1000;tgt=0.35+0.3*Math.sin(t*11)*Math.sin(t*3.3)}}
  amp+=(tgt-amp)*(tgt>amp?0.55:0.3);
  document.querySelectorAll(ACT).forEach(cv=>frame(cv,amp,0));
  if(on||amp>0.02)raf=requestAnimationFrame(loop);else document.querySelectorAll(ACT).forEach(cv=>frame(cv,0,0))}
function kick(){if(!raf)raf=requestAnimationFrame(loop)}
document.addEventListener('play',e=>{if(e.target&&e.target.id==='au')kick()},true);
new MutationObserver(()=>{if(document.body.classList.contains('au-on'))kick()}).observe(document.body,{attributes:true,attributeFilter:['class']});
// uued lõuendid: joonista foto, pilgutused
setInterval(()=>{document.querySelectorAll('canvas.tk9:not([data-ok])').forEach(cv=>{if(frame(cv,0,0))cv.dataset.ok=1})},250);
function blink(){const list=[...document.querySelectorAll('canvas.tk9[data-ok]')].filter(c=>c.offsetParent);if(list.length){const t0=performance.now();
  const st=()=>{const k=(performance.now()-t0)/160,b=k<0.5?k*2:2-k*2;list.forEach(cv=>frame(cv,raf?amp:0,Math.max(0,b)));if(k<1)requestAnimationFrame(st);else list.forEach(cv=>frame(cv,raf?amp:0,0))};st()}
  setTimeout(blink,2600+Math.random()*3400)}
setTimeout(blink,2000);
// vestluses suur „videokõne“ portree vestluse kohal (sama element jääb alles, et pilt ei vilguks)
const F9=document.createElement('div');F9.className='face9';F9.innerHTML='<div class="f9-pic"><canvas class="tk9" width="384" height="384" role="img"></canvas></div><div class="f9-st"><b></b><span></span></div>';
function place9(){const cst=document.getElementById('cst'),ses=document.getElementById('ses');
  const v=typeof curT9==='function'?curT9():null,n=v&&typeof PH9==='object'?PH9[v]:null;
  if(!cst||!ses||!n||!ses.querySelector('.hd .avatar.has9')){if(F9.isConnected)F9.remove();return}
  const cv=F9.querySelector('canvas');if(cv.dataset.t!==n){cv.dataset.t=n;delete cv.dataset.ok;cv.setAttribute('aria-label',TEACH9[v]||'')}
  const nb=F9.querySelector('b'),sp=F9.querySelector('span'),talking=document.body.classList.contains('au-on'),nm=TEACH9[v]||'',hd9=(document.getElementById('hdc')||{}).textContent||'',st=talking||/räägib/i.test(hd9)?'räägib':/mõtle/i.test(hd9)?'mõtleb':'kuulab sind';if(nb.textContent!==nm)nb.textContent=nm;if(sp.textContent!==st)sp.textContent=st;if(F9.classList.contains('on')!==talking)F9.classList.toggle('on',talking);
  if(cst.previousElementSibling!==F9)cst.before(F9)}
new MutationObserver(place9).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
})();
