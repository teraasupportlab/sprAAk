/* Piper ONNX inference in a dedicated classic worker. No browser speech fallback. */
const ROOT=new URL('assets/',self.location.href).href;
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
  const m=/^nl_NL-mls-medium:(0|[1-9]\d?)$/.exec(id);
  if(m&&Number(m[1])<52)return {model:'nl_NL-mls-medium',speaker:Number(m[1])};
  if(/^(nl_BE-(rdh|flemishguy|nathalie)|nl_NL-(pim|ronnie|alex))-medium$/.test(id))return {model:id,speaker:0};
  throw Error('Onbekende stem');
}
function voicePath(model){return ROOT+'voices/'+model+'.onnx';}
async function loadModel(path){
  const res=await fetch(path+'.parts.json',{cache:'no-cache'});
  if(!res.ok)throw Error('Stem ontbreekt op sprAAk. Voer eerst Setup-sprAAk.ps1 uit en upload de map assets.');
  const info=await res.json();
  if(!Array.isArray(info.parts)||!info.parts.length||info.parts.length>32||!Number.isInteger(info.bytes)||info.bytes>100000000)throw Error('Ongeldige stemindex.');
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
async function speak(text,rate,ipa){
  if(!session)throw Error('Laad eerst een stem.');
  const lines=ipa?[{phoneme_ids:idsFromIPA(text)}]:await phonemize(text);
  const parts=[];
  for(const line of lines){
    const ids=line.phoneme_ids;
    if(!ids?.length)continue;
    const inputs={input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
      scales:new ort.Tensor('float32',Float32Array.of(config.inference.noise_scale,config.inference.length_scale/rate,config.inference.noise_w),[3])};
    if(session.inputNames.includes('sid'))inputs.sid=new ort.Tensor('int64',BigInt64Array.of(BigInt(speakerId)),[1]);
    const result=await session.run(inputs);parts.push(Float32Array.from(result[session.outputNames[0]].data));
  }
  if(!parts.length)throw Error('Geen audio gegenereerd.');
  const samples=new Float32Array(parts.reduce((n,p)=>n+p.length,0));let pos=0;for(const p of parts){samples.set(p,pos);pos+=p.length;}
  return {samples,sampleRate:config.audio.sample_rate};
}
self.onmessage=async({data})=>{
  const {id,action,voice,text,rate,ipa}=data;
  try{
    if(action==='load'){const result=await load(voice);send('done',{id,...result});}
    else if(action==='speak'){
      if(voice){const v=parseVoice(voice);if(v.model!==current)throw Error('Laad eerst de gekozen stem.');speakerId=v.speaker;}
      const {samples,sampleRate}=await speak(text,rate,ipa);postMessage({kind:'done',id,samples,sampleRate},[samples.buffer]);}
    else throw Error('Onbekende opdracht');
  }catch(e){send('error',{id,message:e?.message||String(e)});}
};
