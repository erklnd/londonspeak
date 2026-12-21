'use strict';
// Mono PCM16. Average each source interval before reducing the sample rate.
function voiceWav(blocks,rate){
  const count=blocks.reduce((a,b)=>a+b.length,0),pcm=new Float32Array(count);
  let p=0;for(const b of blocks){pcm.set(b,p);p+=b.length}
  const n=Math.floor(count*16000/rate),buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  const mark=(at,t)=>[...t].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
  const u=(at,x)=>v.setUint32(at,x,true),s=(at,x)=>v.setInt16(at,x,true);
  mark(0,'RIFF');u(4,36+n*2);mark(8,'WAVEfmt ');u(16,16);s(20,1);s(22,1);
  u(24,16000);u(28,32000);s(32,2);s(34,16);mark(36,'data');u(40,n*2);
  for(let i=0,k=0;i<n;i++){
    const end=Math.floor((i+1)*rate/16000),start=k;let sum=0;
    while(k<end)sum+=pcm[k++];
    s(44+i*2,32767*Math.max(-1,Math.min(1,sum/(end-start))));
  }
  return buf;
}
/* serveri kõnetuvastus on usaldusväärne ainult inglise keeles; eesti kõne jääb brauseri tuvastusele (Safari) */
const srvSTT=()=>STT_READY&&!sttOff9&&(S.set.chatLang==='en'||!SR);
function voiceCall(name,deliver){
  let context,stream,node,source,request,epoch=0,play=0,waiting=false,talking=false,decoding=false;
  let frames=[],hot=0,quiet=0,length=0,active=false,floor=.003;
  const clear=()=>{frames=[];hot=quiet=length=0;active=false};
  let message='',native=null,enabled=false,retry,attempts=0;
  function nativeListen(){
    clearTimeout(retry);
    if(!enabled||srvSTT()||native||waiting||talking||document.hidden||$('#ctx')?.value.trim())return;
    if(!SR){stop('Tekstivestlus');return}
    const id=epoch;
    try{
      const r=native=new SR();
      r.lang=S.set.chatLang==='en'?'en-US':'et-EE';r.interimResults=false;r.continuous=false;
      r.onresult=e=>{
        if(id!==epoch||native!==r)return;
        const t=e.results[0][0].transcript.trim();attempts=0;
        if(t&&!$('#ctx')?.value.trim())deliver(t);
      };
      r.onerror=e=>{if(id===epoch&&native===r&&e.error!=='no-speech'&&e.error!=='aborted')stop(e.error==='not-allowed'?'Mikrofon on välja lülitatud.':'Tekstivestlus')};
      r.onend=()=>{if(native!==r)return;native=null;if(id===epoch){if(++attempts>8)return stop('Mikrofon on pausil.');retry=setTimeout(nativeListen,350)}};
      r.start();paint();
    }catch{stop('Tekstivestlus')}
  }
  function pauseNative(){const r=native;native=null;try{r?.abort()}catch{}}
  function language(){clear();attempts=0;pauseNative();request?.abort();request=null;decoding=false;if(enabled){stop();toggle()}else paint()}

  function paint(){
    const el=$('#hdc');if(!el)return;
    const label=message||(waiting||decoding?'Mõtlen…':talking?name+' räägib':(stream||native)?'Kuulan':context?'Ühendan…':'');
    el.dataset.live=(stream||native)&&!talking&&!waiting&&!decoding?'yes':'no';el.dataset.info=message?'yes':'no';
    if(el.textContent!==label)el.textContent=label;
    const b=$('#hfb');if(b){b.textContent=enabled?'Mikrofon sees':'Häälvestlus';b.setAttribute('aria-pressed',String(enabled))}
    $('#micc')?.classList.toggle('rec',!!(stream||native)&&!waiting&&!decoding&&!talking);
  }
  function cut(){play++;talking=false;stopAudio();paint()}
  function stop(reason=''){
    enabled=false;pauseNative();clearTimeout(retry);epoch++;request?.abort();request=null;decoding=false;clear();
    if(node){node.onaudioprocess=null;node.disconnect();node=null}
    source?.disconnect();source=null;
    stream?.getTracks().forEach(t=>t.stop());stream=null;
    context?.close().catch(()=>{});context=null;message=reason;paint();
  }
  async function decode(data){
    const id=epoch,ctrl=request=new AbortController();decoding=true;paint();
    const timeout=setTimeout(()=>ctrl.abort(),18000);
    try{
      const res=await fetch('api.php?a=stt&lang=en',{method:'POST',headers:{'Content-Type':'audio/wav','X-CSRF':CSRF},body:data,signal:ctrl.signal});
      if(!res.ok)throw Error();
      const j=await res.json();if(id!==epoch||request!==ctrl)return;
      decoding=false;paint();
      if(j.text?.trim()&&!$('#ctx')?.value.trim())deliver(j.text.trim());
    }catch{if(id===epoch&&request===ctrl)stop('Ühendus katkes. Jätkamiseks puuduta mikrofoni.')}
    finally{clearTimeout(timeout)}
  }
  function sample(input,rate){
    if(waiting||decoding||(talking&&S.set.barge===false)||$('#ctx')?.value.trim()){clear();return}
    const dt=input.length/rate;
    let energy=0;for(const x of input)energy+=x*x;
    const rms=Math.sqrt(energy/input.length),loud=rms>Math.max(talking?.036:.014,floor*3);
    if(!active&&!loud)floor=Math.min(.016,.95*floor+.05*rms);
    frames.push(input.slice());length+=dt;
    if(!active){
      hot=loud?hot+dt:0;
      if(length>.4){frames.shift();length-=dt}
      if(hot<(talking?.17:.09))return;
      active=true;if(talking)cut();
    }
    quiet=loud?0:quiet+dt;
    if(quiet>=.95||length>=24){
      const data=voiceWav(frames,rate);clear();decode(data);
    }
  }
  async function toggle(){
    if(enabled){stop();return}enabled=true;attempts=0;
    const id=++epoch;message='';if(STT_READY&&!SR&&S.set.chatLang!=='en'&&!window.etHint9){window.etHint9=1;toast('Selles brauseris saad eesti keeles kirjutada. Rääkida saad inglise keeles.',6000)}if(!srvSTT()){nativeListen();paint();return}
    try{
      context=new (window.AudioContext||window.webkitAudioContext)();
      const ctx=context;
      paint();
      const resumed=ctx.resume().catch(()=>{});
      const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
      if(id!==epoch){media.getTracks().forEach(t=>t.stop());return}
      stream=media;await resumed;if(id!==epoch)return;
      stream.getAudioTracks()[0].onended=()=>{if(id===epoch)stop('Mikrofon on välja lülitatud.')};
      source=ctx.createMediaStreamSource(stream);node=ctx.createScriptProcessor(2048,1,1);
      node.onaudioprocess=e=>{if(id===epoch)sample(e.inputBuffer.getChannelData(0),ctx.sampleRate)};
      source.connect(node);node.connect(ctx.destination);paint();
    }catch(e){if(id===epoch)stop(e.name==='NotAllowedError'?'Luba mikrofon brauseri seadetes.':'Tekstivestlus. Häälega rääkimiseks ava leht Safaris või Chrome’is.')}
  }
  async function speak(text,estonian){
    const id=++play;waiting=false;talking=true;clear();paint();
    const ss=text.trim().split(/(?<=[.!?])\s+/).filter(Boolean);const parts=ss.length>1?[ss[0],ss.slice(1).join(' ')]:ss;
    try{
      if(estonian){
        const prev=S.set.etV;
        if(!['mari','liivika','külli','vesta'].includes(prev))S.set.etV='mari';
        const first=sayEt(estonian);S.set.etV=prev;await first;
      }
      // järgmised laused tehakse serveris valmis juba esimese lause ajal, et vahele ei tekiks pausi
      if(typeof EN_READY!=='undefined'&&EN_READY&&teacherVoices[_vo])parts.slice(1).forEach(l=>{const t=l.trim();fetch('api.php?a=tts&v=en&t='+encodeURIComponent(t.includes(' ')?t:t.toLowerCase())+'&voice='+_vo).catch(()=>{})});
      for(const line of parts){
        if(play!==id)break;
        await sayEn(line);
      }
    }finally{if(play===id){talking=false;paint();nativeListen()}}
  }
  const hide=()=>{if(document.hidden){stop();cut()}};
  document.addEventListener('visibilitychange',hide);
  return {toggle,language,paint,speak,think(on){waiting=on;if(on){pauseNative();cut();clear()}else nativeListen();paint()},
    destroy(){document.removeEventListener('visibilitychange',hide);stop();cut()}};
}

/* tunnid ja hääldus: sama serveripoolne kõnetuvastus nagu vestluses, ei sõltu brauseri kõnetuvastusest */
let sttFail9=0,sttOff9=false;const srvOnly9=()=>false;
const srvMic=()=>!sttOff9&&typeof STT_READY!=='undefined'&&STT_READY&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
let mic9=null,micT9=0;
async function micOpen9(){
  clearTimeout(micT9);if(mic9)return mic9;
  const ctx=new (window.AudioContext||window.webkitAudioContext)(),resumed=ctx.resume().catch(()=>{});
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
  await resumed;
  const source=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(2048,1,1);
  source.connect(node);node.connect(ctx.destination);
  return mic9={ctx,stream,source,node};
}
function micClose9(){
  clearTimeout(micT9);const m=mic9;mic9=null;if(!m)return;
  m.node.onaudioprocess=null;try{m.node.disconnect();m.source.disconnect()}catch{}
  m.stream.getTracks().forEach(t=>t.stop());m.ctx.close().catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)micClose9()});
const listen9=listen;
listen=function(onI){
  if(!srvMic())return listen9(onI);
  return new Promise(async res=>{
    stopAudio();
    let done=false,frames=[],len=0,hot=0,quiet=0,active=false,floor=.003,total=0,ctrl=null;
    const end=v=>{
      if(done)return;done=true;if(mic9)mic9.node.onaudioprocess=null;ctrl&&ctrl.abort();
      if(rec===handle)rec=null;if(recEnd===stopper)recEnd=null;
      micT9=setTimeout(micClose9,90000);res(v||[]);
    };
    const handle={abort(){end([])}},stopper=()=>end([]);rec=handle;recEnd=stopper;
    let m;
    try{m=await micOpen9()}
    catch(e){micDead=true;toast(e&&e.name==='NotAllowedError'?'Mikrofon on keelatud. Luba see brauseri seadetes. Seni jätkame ilma rääkimata.':'Mikrofoni ei saa praegu kasutada. Jätkame ilma rääkimata.');return end([])}
    if(done)return;
    const rate=m.ctx.sampleRate;
    async function send(data){
      onI&&onI('Panen kirja…');ctrl=new AbortController();const t=setTimeout(()=>ctrl.abort(),18000);
      try{
        const go=()=>fetch('api.php?a=stt&lang=en',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'audio/wav','X-CSRF':CSRF},body:data,signal:ctrl.signal});
        let r=await go();
        if(r.status===403){try{const me=await (await fetch('api.php?a=me',{credentials:'same-origin'})).json();if(me&&me.csrf)CSRF=me.csrf}catch(e){}r=await go()}
        const j=await r.json().catch(()=>null),tx=r.ok&&j&&j.text?j.text.trim():'';
        if(!r.ok){window.diag9&&diag9('stt',r.status+' '+(j&&j.error)+' '+data.byteLength);sttFail9++;
          if(!done){if(sttFail9>=2&&typeof SR!=='undefined'&&SR&&!srvOnly9()){sttOff9=true;toast('Lülitan ümber brauseri kõnetuvastusele.');end([]);return}toast('Kuulamine ei õnnestunud. Proovi palun uuesti.')}}
        else sttFail9=0;
        end(tx?[tx]:[]);
      }catch(e){if(!done){window.diag9&&diag9('stt','net '+(e&&e.name));toast('Kuulamine ei õnnestunud. Proovi palun uuesti.');end([])}}
      finally{clearTimeout(t)}
    }
    m.node.onaudioprocess=e=>{
      if(done)return;
      const input=e.inputBuffer.getChannelData(0),dt=input.length/rate;
      let en=0;for(const x of input)en+=x*x;
      const rms=Math.sqrt(en/input.length),loud=rms>Math.max(.014,floor*3);
      total+=dt;if(!active&&!loud)floor=Math.min(.016,.95*floor+.05*rms);
      frames.push(input.slice());len+=dt;
      if(!active){
        hot=loud?hot+dt:0;
        if(len>.4){frames.shift();len-=dt}
        if(hot>=.09)active=true;else{if(total>8)end([]);return}
      }
      quiet=loud?0:quiet+dt;
      if(quiet>=.9||len>=14){m.node.onaudioprocess=null;send(voiceWav(frames,rate))}
    };
  });
};
