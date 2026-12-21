/* LondonSpeak – kirjuta puuduv sõna (aktiivne meenutamine lause sees, nagu Lingvistis)
   Näitab eestikeelset lauset ja ingliskeelset lauset ühe lüngaga. Kasutaja kirjutab sõna ise.
   Kirjaviga (1 täht pikemas sõnas) = „Peaaegu“, tähtede kaupa näidatakse, kus läks valesti. */
(()=>{
const NAMES=/^(Jack|Tom|Anna|Mary|John|Peter|Estonia|Tallinn|London|Juhan|Mari)$/;
function clozeWord(it){const tk=it.en.split(/\s+/);const c=tk.map((w,i)=>({w:w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g,''),i,raw:w}))
  .filter(x=>x.w.length>2&&!STOP.has(x.w.toLowerCase())&&!(x.i>0&&/^[A-Z]/.test(x.w))&&!NAMES.test(x.w));
  if(!c.length)return null;c.sort((a,b)=>b.w.length-a.w.length);return {tk,g:rnd(c.slice(0,Math.min(3,c.length)))}}
const norm=s=>String(s||'').toLowerCase().replace(/[’`´]/g,"'").replace(/[^a-z']/g,'');
function letters(want,got){ // tähtede kaupa: roheline õige, punane vale/puudu
  const a=want,b=got;const n=a.length,m=b.length;const d=Array.from({length:n+1},(_,i)=>{const r=new Array(m+1).fill(0);r[0]=i;return r});for(let j=0;j<=m;j++)d[0][j]=j;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1].toLowerCase()===b[j-1].toLowerCase()?0:1));
  const out=[];let i=n,j=m;while(i>0||j>0){if(i>0&&j>0&&d[i][j]===d[i-1][j-1]+(a[i-1].toLowerCase()===b[j-1].toLowerCase()?0:1)){out.unshift([a[i-1],a[i-1].toLowerCase()===b[j-1].toLowerCase()]);i--;j--}else if(i>0&&d[i][j]===d[i-1][j]+1){out.unshift([a[i-1],false]);i--}else j--}
  return out.map(([ch,ok])=>`<b class="${ok?'lt-ok':'lt-bad'}">${esc(ch)}</b>`).join('')}
window.exCloze=function(s,it){const cw=clozeWord(it);if(!cw)return exGap(s,it);const {tk,g}=cw;let hint=0;
  const shown=tk.map((w,i)=>{if(i!==g.i)return esc(w);const pre=w.slice(0,w.indexOf(g.w)),post=w.slice(w.indexOf(g.w)+g.w.length);
    return `${esc(pre)}<input id="cz" class="cz" data-i="${i}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" aria-label="Puuduv sõna" style="width:${Math.max(4,g.w.length)+1.5}ch">${esc(post)}`}).join(' ');
  shell(`<div class="et" style="margin-bottom:14px">${esc(it.et)}</div><div class="en cz-line">${shown}</div>
    <div class="cz-tools"><button class="play" id="czh" type="button">Vihje</button><button class="play" id="czl" type="button">Kuula lauset</button><span class="xs dim" id="czn">${g.w.length} tähte</span></div>`,
    `<button class="btn" id="ck" disabled>Kontrolli</button>`,'Kirjuta puuduv sõna');
  const inp=$('#cz');inp.oninput=()=>{$('#ck').disabled=!inp.value.trim()};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(inp.value.trim())$('#ck').click()}};
  $('#czh').onclick=()=>{hint=Math.min(g.w.length-1,hint+1);inp.value=g.w.slice(0,hint);inp.oninput();inp.focus();$('#czn').textContent=hint>=g.w.length-1?'Viimane täht jääb sinu teha':`${g.w.length} tähte, ${hint} näidatud`};
  $('#czl').onclick=()=>sayEn(it.en,0.85);
  $('#ck').onclick=()=>{inp.blur();const got=inp.value.trim(),a=norm(got),w=norm(g.w);const dist=lev(a,w);
    const exact=a===w,typo=!exact&&w.length>=5&&dist===1,ok=exact||typo;inp.readOnly=true;inp.classList.add(ok?'ok':'bad');
    sk('type',exact&&!hint?1:0);
    const grade=exact?(hint?2:3):typo?2:1;
    const extra=exact?'':`<div class="sm" style="margin-bottom:12px">${typo?'Peaaegu, üks täht oli valesti: ':'Õige sõna: '}<span class="lt">${letters(g.w,got)}</span>${got?` · sinu vastus „${esc(got)}“`:''}</div>`;
    result(ok,it,grade,extra)};
  setTimeout(()=>{sayEt(it.et);if(!isIOS)inp.focus()},150)};
if(typeof HOW5==='object')HOW5['Kirjuta puuduv sõna']='Kirjuta lünka puuduv ingliskeelne sõna. Vajadusel vaata vihjet.';
/* kordamisel: osa valikuga harjutustest asendub kirjutamisega – aktiivne meenutamine jääb paremini meelde */
const pickType8=pickType;pickType=function(c){let t=pickType8(c);if(c&&c.reps>=2&&(t==='gap'||t==='pick'||t==='build')&&Math.random()<0.45)t='cloze';return t};
})();
