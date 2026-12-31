/* Piper ONNX inference in a dedicated classic worker. No browser speech fallback. */
const ROOT=new URL('assets/',self.location.href).href;
importScripts(new URL('audio-effects.js?v=2',self.location.href).href);
const ORT=ROOT+'runtime/';
const PH=ORT;
const CACHE='sprAAk-selfhost-v2';
let session, config, current, speakerId=0, runtime=false, phData, phWasm;
const send=(kind,data={})=>postMessage({kind,...data});
async function fetchAsset(url, persistent=true){
  let cache;
  if(persistent)try{cache=await caches.open(CACHE); const hit=await cache.match(url); if(hit){send('progress',{message:'Uit browsercache: '+url.split('/').pop()});return hit.arrayBuffer();}}catch{}
  const res=await fetch(url); if(!res.ok)throw Error('HTTP '+res.status+' bij '+url);
  const total=Number(res.headers.get('content-length'))||0;
  let bytes;
  if(res.body){const reader=res.body.getReader(), chunks=[];let loaded=0,last=0;
    while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.length;
      if(performance.now()-last>150){send('progress',{message:'Ophalen: '+url.split('/').pop()+' · '+(loaded/1048576).toFixed(1)+' MB'+(total?' / '+(total/1048576).toFixed(1)+' MB':'')});last=performance.now();}}
    bytes=new Uint8Array(loaded);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  }else bytes=new Uint8Array(await res.arrayBuffer());
  if(cache)try{await cache.put(url,new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}}));}catch(e){send('progress',{message:'Cache niet beschikbaar: '+e.message});}
  return bytes.buffer;
}
function parseVoice(id){
  if(/^(nl_BE-(rdh|flemishguy|nathalie)|nl_NL-(pim|ronnie|alex|cml496))-medium$/.test(id))return {model:id,speaker:0};
  throw Error('Onbekende stem');
}
function voicePath(model){return ROOT+'voices/'+model+'.onnx';}
async function loadModel(path){
  const res=await fetch(path+'.parts.json',{cache:'no-cache'});
  if(!res.ok)throw Error('Stem ontbreekt op sprAAk. Voer eerst Setup-sprAAk.ps1 uit en upload de map assets.');
  const info=await res.json();
  if(!Array.isArray(info.parts)||!info.parts.length||info.parts.length>16||!Number.isInteger(info.bytes)||info.bytes>100000000)throw Error('Ongeldige stemindex.');
  const model=new Uint8Array(info.bytes);let pos=0;
  for(let i=0;i<info.parts.length;i++){
    const expected=path.split('/').pop()+'.part'+i;
    if(info.parts[i]!==expected)throw Error('Ongeldige modeldeelnaam.');
    const data=new Uint8Array(await fetchAsset(path+'.part'+i));model.set(data,pos);pos+=data.length;
  }
  if(pos!==info.bytes)throw Error('Stemmodel onvolledig.');
  return model.buffer;
}
async function load(id){
  const voice=parseVoice(id);
  if(current===voice.model&&session){speakerId=voice.speaker;return {reused:true};}
  if(!runtime){
    send('progress',{message:'WASM-spraakmotor laden…'});
    try{importScripts(ORT+'ort.min.js',PH+'piper_phonemize.js');}catch(e){throw Error('Lokale spraakbestanden ontbreken. Voer Setup-sprAAk.ps1 uit en upload assets. '+e.message);}
    ort.env.wasm.numThreads=1; ort.env.wasm.wasmPaths=ORT;
    [phData,phWasm]=await Promise.all([fetchAsset(PH+'piper_phonemize.data'),fetchAsset(PH+'piper_phonemize.wasm')]);
    runtime=true;
  }
  if(session){await session.release();session=null;current=null;}
  const path=voicePath(voice.model);
  const [meta,model]=await Promise.all([fetchAsset(path+'.json'),loadModel(path)]);
  config=JSON.parse(new TextDecoder().decode(meta));
  send('progress',{message:'ONNX-model initialiseren…'});
  session=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
  if(voice.speaker>=config.num_speakers)throw Error('Spreker ontbreekt in het model.');
  current=voice.model;speakerId=voice.speaker;return {reused:false};
}
async function phonemize(text){
  const outputs=[];let errors=[];
  const mod=await createPiperPhonemize({noInitialRun:true,wasmBinary:phWasm,
    getPreloadedPackage:()=>phData,locateFile:n=>PH+n,
    print:line=>{try{outputs.push(JSON.parse(line));}catch{}},printErr:line=>errors.push(line)});
  mod.callMain(['-l',config.espeak.voice,'--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data']);
  if(!outputs.length)throw Error('Geen fonemen ontvangen. '+errors.join(' ').slice(0,200));
  return outputs;
}
function idsFromIPA(ipa){
  const map=config.phoneme_id_map, ids=[...(map['^']||[1]),...(map['_']||[0])];
  for(const char of Array.from(ipa.normalize('NFD'))){
    if(!map[char])throw Error('Onbekend IPA-teken: '+char);
    ids.push(...map[char],...(map['_']||[0]));
  }
  ids.push(...(map['$']||[2]));return ids;
}
async function speak(text,rate,ipa,pitch=0,volume=1,expression="normal",effect="clean",effectMix=.65){
  if(!session)throw Error('Laad eerst een stem.');
  if(!Number.isFinite(rate)||rate<.65||rate>1.35||!Number.isFinite(pitch)||pitch< -6||pitch>6||!Number.isFinite(volume)||volume<.5||volume>1.5||!['calm','normal','expressive'].includes(expression))throw Error('Ongeldige steminstellingen.');
  const variation=expression==='calm'?.75:expression==='expressive'?1.2:1;
  const lines=ipa?[{phoneme_ids:idsFromIPA(text)}]:await phonemize(text);
  const parts=[];
  for(const line of lines){
    const ids=line.phoneme_ids;
    if(!ids?.length)continue;
    const inputs={input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
      scales:new ort.Tensor('float32',Float32Array.of(config.inference.noise_scale*variation,config.inference.length_scale/rate,config.inference.noise_w*variation),[3])};
    if(session.inputNames.includes('sid'))inputs.sid=new ort.Tensor('int64',BigInt64Array.of(BigInt(speakerId)),[1]);
    const result=await session.run(inputs);const audio=Float32Array.from(result[session.outputNames[0]].data);parts.push(config.max_pause?shortenPauses(audio,config.audio.sample_rate,config.max_pause):audio);
  }
  if(!parts.length)throw Error('Geen audio gegenereerd.');
  const samples=new Float32Array(parts.reduce((n,p)=>n+p.length,0));let pos=0;for(const p of parts){samples.set(p,pos);pos+=p.length;}
  return {samples:SprAAkEffects.apply(shapeVoice(samples,config.audio.sample_rate,pitch,volume),config.audio.sample_rate,effect,effectMix),sampleRate:config.audio.sample_rate};
}
// Only for voices with max_pause (seconds) in their .onnx.json: shorten long silences, fade 5 ms at each cut.
function shortenPauses(x,sr,max){
  const L=Math.round(sr*.01),n=Math.floor(x.length/L),fade=Math.round(sr*.005);let peak=0;for(const v of x)peak=Math.max(peak,Math.abs(v));
  const quiet=i=>{let e=0;for(let j=i*L;j<i*L+L;j++)e+=x[j]*x[j];return Math.sqrt(e/L)<peak*.025;};
  const out=[];let from=0;
  for(let i=0;i<n;){
    if(!quiet(i)){i++;continue;}
    let j=i;while(j<n&&quiet(j))j++;
    const keep=Math.round((i===0||j===n?max/2:max)*sr/2),a=i*L,b=j===n?x.length:j*L;
    if(b-a>2*keep+2*fade){out.push([from,a+keep]);from=b-keep;}
    i=j;
  }
  out.push([from,x.length]);
  const y=new Float32Array(out.reduce((s,[a,b])=>s+b-a,0));let p=0;
  out.forEach(([a,b],k)=>{y.set(x.subarray(a,b),p);for(let f=0;f<fade;f++){if(k)y[p+f]*=f/fade;if(k<out.length-1)y[p+b-a-1-f]*=f/fade;}p+=b-a;});
  return y;
}
// Pitch independent of tempo: resample, then restore duration with waveform-similarity overlap/add.
// A zero-pitch, unit-volume profile passes its original waveform through unchanged.
function shapeVoice(input,sr,pitch,volume){
  let samples=input;
  if(pitch!==0&&input.length>2){
    const ratio=2**(pitch/12), n=Math.max(2,Math.round(input.length/ratio)), shifted=new Float32Array(n);
    // Linear interpolation is sufficient for these small speech pitch shifts.
    for(let i=0;i<n;i++){
      const pos=Math.min(input.length-1,i*ratio),j=Math.floor(pos),f=pos-j;
      const a=input[j],b=input[Math.min(j+1,input.length-1)];shifted[i]=a+(b-a)*f;
    }
    const target=input.length, frame=Math.min(Math.max(32,Math.round(sr*.04)),n,target), hop=Math.max(1,Math.floor(frame/2));
    const overlap=frame-hop, search=Math.round(sr*.012), output=new Float32Array(target);
    output.set(shifted.subarray(0,frame));
    for(let out=hop;out<target;out+=hop){
      const nominal=Math.round(out/ratio), maxStart=Math.max(0,n-frame);
      const lo=Math.max(0,Math.min(maxStart,nominal-search)),hi=Math.max(lo,Math.min(maxStart,nominal+search));
      let best=Math.min(maxStart,nominal), bestScore=-Infinity;
      const count=Math.min(overlap,target-out);
      // Select a waveform-aligned input frame instead of repeating or dropping at arbitrary points.
      for(let pos=lo;pos<=hi;pos+=2){
        let xy=0,xx=0,yy=0;for(let k=0;k<count;k+=3){const x=output[out+k],y=shifted[pos+k];xy+=x*y;xx+=x*x;yy+=y*y;}
        const score=xy/Math.sqrt(xx*yy+1e-12)-.015*Math.abs(pos-nominal)/Math.max(1,search);
        if(score>bestScore){bestScore=score;best=pos;}
      }
      const len=Math.min(frame,target-out,n-best);
      for(let k=0;k<len;k++){
        if(k<overlap){const f=(k+.5)/overlap;output[out+k]=output[out+k]*(1-f)+shifted[best+k]*f;}
        else output[out+k]=shifted[best+k];
      }
    }
    // Quiet the final milliseconds, so pitch correction never introduces an abrupt cut.
    const fade=Math.min(Math.round(sr*.006),Math.floor(output.length/2));
    for(let i=0;i<fade;i++)output[output.length-1-i]*=i/Math.max(1,fade-1);
    samples=output;
  }
  if(volume!==1){
    let peak=0;for(const sample of samples)peak=Math.max(peak,Math.abs(sample));
    const gain=Math.min(volume,peak>0?.98/peak:volume),out=new Float32Array(samples.length);
    for(let i=0;i<samples.length;i++)out[i]=samples[i]*gain;
    samples=out;
  }
  return samples;
}
self.onmessage=async({data})=>{
  const {id,action,voice,text,rate,ipa,pitch=0,volume=1,expression='normal',effect='clean',effectMix=.65}=data;
  try{
    if(action==='load'){const result=await load(voice);send('done',{id,...result});}
    else if(action==='speak'){
      if(voice){const v=parseVoice(voice);if(v.model!==current)throw Error('Laad eerst de gekozen stem.');speakerId=v.speaker;}
      const {samples,sampleRate}=await speak(text,rate,ipa,pitch,volume,expression,effect,effectMix);postMessage({kind:'done',id,samples,sampleRate},[samples.buffer]);}
    else throw Error('Onbekende opdracht');
  }catch(e){send('error',{id,message:e?.message||String(e)});}
};
