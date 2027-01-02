/* Twidde hAAnds v6.1 — centrale Piper via sprAAk. Eén seriële client, exacte gepubliceerde robotprofielen. */
window.RobotSpraak=(()=>{
 const BASE='https://teraasupportlab.github.io/sprAAk/';
 const names=['schrAAp','hAArrie'];
 const modelState=new Map(names.map(n=>[n,{state:'wacht',detail:'Nog niet geladen'}]));
 const models=new Map(),items=new Map(),queue=[];
 let init=null,client=null,active=false,audioContext=null,source=null,sequence=0,playing=null;
 const key=(name,text)=>name+'|'+text;
 function signal(){if(typeof CustomEvent!=='undefined')window.dispatchEvent(new CustomEvent('twidde-spraakstatus',{detail:status()}))}
 function setModel(name,state,detail){modelState.set(name,{state,detail});signal()}
 function status(){return Object.fromEntries(names.map(name=>{
  const list=[...items.values()].filter(x=>x.name===name&&x.text);
  return [name,{...modelState.get(name),ready:list.filter(x=>x.state==='ready').length,pending:list.filter(x=>['queued','running'].includes(x.state)).length}];
 }))}
 function getProfiles(){
  if(!init)init=(async()=>{
   if(!/^https?:$/.test(location.protocol))throw Error('Open via GitHub Pages.');
   if(!window.SprAAk)await new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=BASE+'sprAAk.js?v=13';script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('sprAAk is niet bereikbaar.'))};document.head.append(script)
   });
   if(!window.SprAAk?.create||!window.SprAAk?.getPublishedProfiles)throw Error('Centrale spraakinterface ontbreekt.');
   const profiles=await window.SprAAk.getPublishedProfiles();
   if(!profiles||typeof profiles!=='object')throw Error('Geen gepubliceerde robotprofielen.');
   client??=window.SprAAk.create();
   return profiles
  })().catch(e=>{init=null;throw e});
  return init
 }
 async function ensure(name){
  if(models.has(name))return models.get(name);
  if(modelState.get(name)?.state==='unapproved')throw Error(modelState.get(name).detail);
  setModel(name,'laden','Centraal profiel en Piper-model laden…');
  try{
   const profiles=await getProfiles();
   const id=Object.keys(profiles).find(k=>String(profiles[k]?.name||k).toLowerCase()===name.toLowerCase());
   if(!id||!profiles[id].approved){const detail=id?'Profiel staat nog op Nog te keuren in sprAAk.':'Geen goedgekeurd gepubliceerd profiel gevonden.';setModel(name,'unapproved',detail);throw Error(detail)}
   const options={profile:id,published:true,browserVoice:null};
   const info=await client.preload(options);
   if(info?.backend!=='piper')throw Error('Geen Piper-stem beschikbaar.');
   models.set(name,options);setModel(name,'gereed','Goedgekeurd Piper-profiel geladen.');
   return options
  }catch(e){if(modelState.get(name)?.state!=='unapproved')setModel(name,'fout',e.message||'Laden mislukt.');throw e}
 }
 function trim(){for(const [k,v] of items){if(items.size<=96)break;if(v.state==='ready')items.delete(k)}}
 function request(name,text,priority=false){
  if(!names.includes(name))return Promise.reject(Error('Onbekend robotprofiel.'));
  const k=key(name,text||'');
  if(items.has(k)){
   const existing=items.get(k);if(priority&&existing.state==='queued'){const at=queue.indexOf(existing);if(at>=0){queue.splice(at,1);queue.unshift(existing)}}
   return existing.promise
  }
  if(['unapproved','fout'].includes(modelState.get(name)?.state)&&!priority)return Promise.reject(Error(modelState.get(name).detail));
  let resolve,reject;const promise=new Promise((ok,no)=>{resolve=ok;reject=no});
  const item={name,text:text||'',state:'queued',promise,resolve,reject,k};
  items.set(k,item);priority?queue.unshift(item):queue.push(item);signal();pump();return promise
 }
 async function pump(){
  if(active)return;active=true;
  try{while(queue.length){
   const item=queue.shift();item.state='running';signal();
   try{
    const options=await ensure(item.name);
    const audio=item.text?await client.generate(item.text,options):null;
    if(item.text&&(!audio?.samples?.length||!audio?.sampleRate))throw Error('Piper leverde geen audio.');
    item.state='ready';item.resolve(audio);trim()
   }catch(e){items.delete(item.k);item.reject(e);if(['unapproved','fout'].includes(modelState.get(item.name)?.state)){
    for(let i=queue.length-1;i>=0;i--)if(queue[i].name===item.name){const x=queue.splice(i,1)[0];items.delete(x.k);x.reject(e)}
   }}
   signal()
  }}finally{active=false}
 }
 function vooraf(name,text=''){return request(name,text).catch(()=>null)}
 function open(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio ontbreekt.');audioContext??=new C();return audioContext}
 function stop(){sequence++;playing=null;if(source){source.onended=null;try{source.stop()}catch{}try{source.disconnect()}catch{}source=null}}
 async function spreek(name,text,callback=()=>{}){
  stop();const id=sequence;
  try{
   const ctx=open();if(ctx.state!=='running')await ctx.resume();
   if(id!==sequence)return;
   callback(items.get(key(name,text))?.state==='ready'?'gereed':'laden');
   const a=await request(name,text,true);
   if(id!==sequence)return;
   if(ctx.state!=='running')throw Error('Klik op Luister om geluid toe te staan.');
   const buffer=ctx.createBuffer(1,a.samples.length,a.sampleRate);buffer.copyToChannel(a.samples,0);
   source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);playing=name;
   source.onended=()=>{if(id===sequence){source?.disconnect();source=null;playing=null;callback('klaar')}};
   source.start();callback('speelt')
  }catch(e){if(id===sequence)callback('fout',e.message||'Spraak niet beschikbaar.')}
 }
 function retry(){
  // Reload published profile data and retry only through the central studio.
  // Existing playback and the current queue are never discarded.
  if(active)return false;
  init=null;for(const name of names)if(!models.has(name))setModel(name,'wacht','Profiel opnieuw controleren');
  return true
 }
 addEventListener('pagehide',stop);
 return {vooraf,spreek,stop,open,status,retry}
})();
