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
function voiceCall(name,deliver){
  let context,stream,node,source,request,epoch=0,play=0,waiting=false,talking=false,decoding=false;
  let frames=[],hot=0,quiet=0,length=0,active=false,floor=.003;
  const clear=()=>{frames=[];hot=quiet=length=0;active=false};
  let message='',native=null,enabled=false,retry,attempts=0;
  function nativeListen(){
    clearTimeout(retry);
    if(!enabled||STT_READY||native||waiting||talking||document.hidden||$('#ctx')?.value.trim())return;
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
      r.onend=()=>{if(native!==r)return;native=null;if(id===epoch){if(++attempts>8)return stop('Mikrofon pausil');retry=setTimeout(nativeListen,350)}};
      r.start();paint();
    }catch{stop('Tekstivestlus')}
  }
  function pauseNative(){const r=native;native=null;try{r?.abort()}catch{}}
  function language(){clear();attempts=0;pauseNative();request?.abort();request=null;decoding=false;if(enabled&&!STT_READY)nativeListen();paint()}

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
      const res=await fetch('api.php?a=stt&lang='+(S.set.chatLang==='en'?'en':'et'),{method:'POST',headers:{'Content-Type':'audio/wav','X-CSRF':CSRF},body:data,signal:ctrl.signal});
      if(!res.ok)throw Error();
      const j=await res.json();if(id!==epoch||request!==ctrl)return;
      decoding=false;paint();
      if(j.text?.trim()&&!$('#ctx')?.value.trim())deliver(j.text.trim());
    }catch{if(id===epoch&&request===ctrl)stop('Häälühendus katkes. Uuesti alustamiseks puuduta mikrofoni.')}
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
    const id=++epoch;message='';if(!STT_READY){nativeListen();paint();return}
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
    }catch(e){if(id===epoch)stop(e.name==='NotAllowedError'?'Luba mikrofon brauseri seadetes.':'Tekstivestlus · Häälega rääkimiseks ava leht Safaris või Chrome’is.')}
  }
  async function speak(text,estonian){
    const id=++play;waiting=false;talking=true;clear();paint();
    const parts=text.trim().split(/(?<=[.!?])\s+/).filter(Boolean);
    try{
      if(estonian){
        const prev=S.set.etV;
        if(!['mari','liivika','külli','vesta'].includes(prev))S.set.etV='mari';
        const first=sayEt(estonian);S.set.etV=prev;await first;
      }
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
