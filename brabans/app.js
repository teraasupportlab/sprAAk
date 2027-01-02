'use strict';
const $=id=>document.getElementById(id);
const DEFAULT_VOICE='nl_NL-alex-medium', DEFAULT_RATE=.8;
const KEY='braabans-piper-test-v2', OLD_KEY='braabans-piper-test-v1', CACHE='sprAAk-selfhost-v2';
const norm=s=>String(s??'').normalize('NFC').toLocaleLowerCase('nl').replace(/’/g,"'").trim();
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{};}catch{return {};}};
const saved=read(KEY),legacy=read(OLD_KEY);
const restoreAlex=saved.centralRestore!==1;
if(restoreAlex&&saved.items?.length){try{localStorage.setItem(KEY+'-backup-voor-centraal-herstel',JSON.stringify(saved));}catch{}}
const clone=o=>JSON.parse(JSON.stringify(o));
const byId=new Map((saved.items||[]).map(a=>[a.id,a]));
const byWord=new Map((legacy.items||[]).map(a=>[norm(a.spelling),a]));
const state=window.BRAABANS_DATA.map(base=>{
 const a=clone(base),old=byWord.get(norm(a.spelling)),current=byId.get(a.id);
 if(old?.voices){for(const [v,r] of Object.entries(old.voices)){if(!a.voices[v]?.approved)a.voices[v]=clone(r);}}
 if(current){a.spelling=typeof current.spelling==='string'?current.spelling:a.spelling;a.voices={...a.voices,...clone(current.voices||{})};}
 if(restoreAlex&&base.voices[DEFAULT_VOICE]?.approved){a.spelling=base.spelling;a.voices[DEFAULT_VOICE]=clone(base.voices[DEFAULT_VOICE]);}
 return a;
});
let idx=Math.max(0,state.findIndex(a=>a.id===saved.selectedId)),busy=false,worker,req=0,pending=new Map(),loadedVoice=null,audioCtx,source,playing=false,heard=null;
const voice=()=>$('voice').value;
const item=()=>state[idx];
function entry(i=idx){const it=state[i];return it.voices[voice()] ||= {pronunciation:it.defaultPronunciation,rate:voice()===DEFAULT_VOICE?DEFAULT_RATE:1,ipa:false,approved:false};}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({centralRestore:1,voice:voice(),selectedId:item().id,items:state}));}catch(e){status('Opslaan lokaal mislukt; exporteer je correcties. '+e.message,true);}}
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function signature(){return JSON.stringify([voice(),idx,item().spelling,entry().pronunciation,entry().rate,entry().ipa]);}
function visibleIndices(){
 const query=norm($('search').value),pending=$('pendingOnly').checked;
 return state.map((v,i)=>i).filter(i=>(!pending||!entry(i).approved)&&(!query||norm(state[i].spelling+' '+(state[i].meaning||'')).includes(query)));
}
function renderList(){
 const list=$('list'),top=list.scrollTop,left=list.scrollLeft;
 list.replaceChildren();let approved=state.reduce((n,_,i)=>n+Number(entry(i).approved),0);
 for(const i of visibleIndices()){
  const v=state[i],a=entry(i),b=document.createElement('button');b.className='item'+(idx===i?' active':'');b.disabled=busy;b.dataset.index=i;b.textContent=v.spelling;
  const span=document.createElement('span');span.className='tick';span.textContent=a.approved?'✓':'';b.append(span);b.onclick=()=>navigate(i);list.append(b);
 }
 $('count').textContent=approved+'/'+state.length;
 if(!list.children.length){const p=document.createElement('p');p.className='empty';p.textContent='Geen passende woorden.';list.append(p);}
 list.scrollTop=top;list.scrollLeft=left;
}
function adjacent(dir){const all=visibleIndices();return dir>0?all.find(i=>i>idx):all.slice().reverse().find(i=>i<idx);}
function render(){const a=entry();$('step').textContent=(idx+1)+' / '+state.length;$('spelling').value=item().spelling;$('meaning').textContent=item().meaning||'—';$('pronunciation').value=a.pronunciation;$('ipa').checked=a.ipa;$('rate').value=a.rate;$('rateVal').textContent=a.rate.toFixed(2).replace('.',',')+'×';renderApproval();renderList();buttons();}
function renderApproval(){const a=entry();$('approved').textContent=a.approved?'Goedgekeurd':'Nog niet beoordeeld';$('approved').className='tag'+(a.approved?' ok':'');$('approve').textContent=a.approved?'Goedkeuring intrekken':'✓ Goedkeuren';}
function buttons(){for(const id of ['voice','load','clear','spelling','pronunciation','ipa','rate','play','search','pendingOnly'])$(id).disabled=busy;$('prev').disabled=busy||adjacent(-1)===undefined;$('next').disabled=busy||adjacent(1)===undefined;$('approve').disabled=busy||(!entry().approved&&heard!==signature());$('stop').disabled=!busy&&!playing;document.querySelectorAll('.item').forEach(b=>b.disabled=busy);}
function edit(){const a=entry();if(item().spelling!==$('spelling').value){item().spelling=$('spelling').value;Object.values(item().voices).forEach(v=>v.approved=false);}a.pronunciation=$('pronunciation').value;a.rate=Number($('rate').value);a.ipa=$('ipa').checked;a.approved=false;heard=null;$('rateVal').textContent=a.rate.toFixed(2).replace('.',',')+'×';persist();renderApproval();renderList();buttons();}
function navigate(i){if(i===undefined||i<0||i>=state.length)return;stopAudio();idx=i;heard=null;render();persist();$('list').querySelector('[data-index="'+i+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});}
function getWorker(){if(worker)return worker;worker=new Worker('../engine.js?v=2');worker.onmessage=({data})=>{if(data.kind==='progress'){status(data.message);return;}const p=pending.get(data.id);if(!p)return;pending.delete(data.id);clearTimeout(p.timer);data.kind==='error'?p.reject(Error(data.message)):p.resolve(data);};worker.onerror=e=>{terminate(e.message||'WASM-worker fout');};return worker;}
function terminate(reason='Geannuleerd'){if(worker)worker.terminate();worker=null;loadedVoice=null;for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}pending.clear();}
function call(action,args={}){return new Promise((resolve,reject)=>{const id=++req;const timer=setTimeout(()=>terminate('Time-out: controleer internet of probeer opnieuw.'),240000);pending.set(id,{resolve,reject,timer});try{getWorker().postMessage({id,action,...args});}catch(e){clearTimeout(timer);pending.delete(id);reject(e);}});}
async function cacheStatus(){try{const c=await caches.open(CACHE),keys=await c.keys();const models=new Set(keys.filter(k=>/\.onnx\.part\d+$/.test(k.url)).map(k=>k.url.replace(/\.part\d+$/,''))).size;$('cache').textContent=models+' stemmodel(len) in cache';}catch{$('cache').textContent='Cache niet beschikbaar';}}
const sec=ms=>(ms/1000).toFixed(2).replace('.',',')+' s';
async function ensure(){if(voice()===loadedVoice)return;const t=performance.now();await call('load',{voice:voice()});loadedVoice=voice();$('loadTime').textContent=sec(performance.now()-t);await cacheStatus();}
async function load(){if(busy)return;busy=true;buttons();try{await ensure();status('Stem gereed. Klik op Beluisteren.');}catch(e){terminate();status('Laden mislukt: '+e.message,true);}finally{busy=false;buttons();}}
function stopAudio(){if(source){source.onended=null;try{source.stop();}catch{}source=null;}playing=false;}
async function play(){if(busy)return;const a=entry();const text=a.pronunciation.trim();if(!text){status('Vul eerst een uitspraak in.',true);return;}stopAudio();heard=null;busy=true;buttons();const start=performance.now();$('genTime').textContent='—';$('reactTime').textContent='—';try{
  audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();await audioCtx.resume();
  await ensure();status('Piper genereert spraak op dit apparaat…');
  const t=performance.now();const {samples,sampleRate}=await call('speak',{text,rate:a.rate,ipa:a.ipa});$('genTime').textContent=sec(performance.now()-t);
  const buffer=audioCtx.createBuffer(1,samples.length,sampleRate);buffer.copyToChannel(samples,0);
  source=audioCtx.createBufferSource();source.buffer=buffer;source.connect(audioCtx.destination);source.onended=()=>{playing=false;source=null;buttons();};source.start();
  $('reactTime').textContent=sec(performance.now()-start);playing=true;heard=signature();status('Afgespeeld met Piper. Klopt de uitspraak? Geef je goedkeuring.');
}catch(e){status('Afspelen mislukt: '+e.message,true);}finally{busy=false;buttons();}}
$('voice').value=restoreAlex?DEFAULT_VOICE:Array.from($('voice').options).some(o=>o.value===saved.voice)?saved.voice:DEFAULT_VOICE;
if(!saved.selectedId)idx=Math.max(0,state.findIndex((_,i)=>!entry(i).approved));
$('voice').onchange=()=>{stopAudio();heard=null;$('loadTime').textContent='—';$('genTime').textContent='—';$('reactTime').textContent='—';persist();render();status('Andere stem geselecteerd.');};
for(const id of ['spelling','pronunciation','rate','ipa'])$(id).addEventListener('input',edit);
$('load').onclick=load;$('play').onclick=play;$('stop').onclick=()=>{stopAudio();if(busy)terminate();else status('Afspelen gestopt.');buttons();};
$('approve').onclick=()=>{const a=entry();if(!a.approved&&heard!==signature())return;a.approved=!a.approved;persist();render();status(a.approved?'Uitspraak goedgekeurd voor deze stem.':'Goedkeuring ingetrokken.');};
$('prev').onclick=()=>navigate(adjacent(-1));$('next').onclick=()=>navigate(adjacent(1));
function filter(){const visible=visibleIndices();if(visible.length&&!visible.includes(idx)){navigate(visible[0]);}else{renderList();buttons();}}
$('search').oninput=filter;$('pendingOnly').onchange=filter;
$('clear').onclick=async()=>{if(busy||!confirm('Alle Piper-stemmodellen voor deze testpagina uit de browsercache verwijderen? Correcties blijven bewaard.'))return;stopAudio();terminate();try{await caches.delete(CACHE);await caches.delete('sprAAk-selfhost-v1');$('loadTime').textContent='—';await cacheStatus();status('Stemcache gewist.');}catch(e){status('Cache wissen mislukt: '+e.message,true);}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'braabans-piper-test-v2',exportedAt:new Date().toISOString(),selectedVoice:voice(),items:state},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='braabans-piper-uitspraak.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
render();if(restoreAlex){persist();status('Alle centraal goedgekeurde Alex-uitspraken zijn hersteld.');}cacheStatus();$('list').querySelector('[data-index="'+idx+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});if(!window.isSecureContext||location.protocol==='file:')status('Open deze pagina via HTTPS (GitHub Pages) of localhost, niet als lokaal bestand.',true);
