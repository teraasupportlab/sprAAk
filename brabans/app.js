'use strict';
const $=id=>document.getElementById(id);
const words=[
['skôn','skôn'],['houdoe','houdoe'],['wa','wa'],['da','da'],['gij','gij'],['ge','ge'],['kei','kei'],['bèkske','bèkske'],['pilske','pilske'],['hèdde','hèdde'],['hedde gij','hedde gij'],['nie','nie'],['effe','effe'],['mèns','mèns'],['Helmond','Helmond'],['Wa zedde gij aan ’t doen?','Wa zedde gij aan het doen?'],['Da is kei skôn!','Da is kei skôn!'],['Zulle we een bèkske koffie doen?','Zulle we een bèkske koffie doen?'],['Ik ga efkes naar de stad.','Ik ga efkes naar de stad.'],['Houdoe, tot de volgende keer!','Houdoe, tot de volgende keer!']];
const KEY='braabans-piper-test-v1', CACHE='sprAAk-selfhost-v1';
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
let state=words.map(([spelling,pronunciation],i)=>({id:i+1,spelling, defaultPronunciation:pronunciation,voices:{},...saved.items?.[i]}));
let idx=0,busy=false,worker,req=0,pending=new Map(),loadedVoice=null,audioCtx,source,playing=false,heard=null;
const voice=()=>$('voice').value;
const item=()=>state[idx];
function entry(i=idx){const it=state[i];return it.voices[voice()] ||= {pronunciation:it.defaultPronunciation,rate:1,ipa:false,approved:false};}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({voice:voice(),items:state}));}catch(e){status('Opslaan lokaal mislukt; exporteer je correcties. '+e.message,true);}}
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function signature(){return JSON.stringify([voice(),idx,item().spelling,entry().pronunciation,entry().rate,entry().ipa]);}
function renderList(){const list=$('list');list.replaceChildren();let approved=0;state.forEach((v,i)=>{const a=entry(i).approved;if(a)approved++;const b=document.createElement('button');b.className='item'+(idx===i?' active':'');b.disabled=busy;b.textContent=v.spelling;const span=document.createElement('span');span.className='tick';span.textContent=a?'✓':'';b.append(span);b.onclick=()=>navigate(i);list.append(b);});$('count').textContent=approved+'/20';}
function render(){const a=entry();$('step').textContent=(idx+1)+' / 20';$('spelling').value=item().spelling;$('pronunciation').value=a.pronunciation;$('ipa').checked=a.ipa;$('rate').value=a.rate;$('rateVal').textContent=a.rate.toFixed(2).replace('.',',')+'×';renderApproval();renderList();buttons();}
function renderApproval(){const a=entry();$('approved').textContent=a.approved?'Goedgekeurd':'Nog niet beoordeeld';$('approved').className='tag'+(a.approved?' ok':'');$('approve').textContent=a.approved?'Goedkeuring intrekken':'✓ Goedkeuren';}
function buttons(){for(const id of ['voice','load','clear','spelling','pronunciation','ipa','rate','play'])$(id).disabled=busy;$('prev').disabled=busy||idx===0;$('next').disabled=busy||idx===state.length-1;$('approve').disabled=busy||(!entry().approved&&heard!==signature());$('stop').disabled=!busy&&!playing;document.querySelectorAll('.item').forEach(b=>b.disabled=busy);}
function edit(){const a=entry();if(item().spelling!==$('spelling').value){item().spelling=$('spelling').value;Object.values(item().voices).forEach(v=>v.approved=false);}a.pronunciation=$('pronunciation').value;a.rate=Number($('rate').value);a.ipa=$('ipa').checked;a.approved=false;heard=null;$('rateVal').textContent=a.rate.toFixed(2).replace('.',',')+'×';persist();renderApproval();renderList();buttons();}
function navigate(i){stopAudio();idx=i;heard=null;render();$('list').children[i]?.scrollIntoView({block:'nearest',inline:'nearest'});}
function getWorker(){if(worker)return worker;worker=new Worker('../engine.js');worker.onmessage=({data})=>{if(data.kind==='progress'){status(data.message);return;}const p=pending.get(data.id);if(!p)return;pending.delete(data.id);clearTimeout(p.timer);data.kind==='error'?p.reject(Error(data.message)):p.resolve(data);};worker.onerror=e=>{terminate(e.message||'WASM-worker fout');};return worker;}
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
$('voice').value=Array.from($('voice').options).some(o=>o.value===saved.voice)?saved.voice:'nl_BE-rdh-medium';
$('voice').onchange=()=>{stopAudio();heard=null;$('loadTime').textContent='—';$('genTime').textContent='—';$('reactTime').textContent='—';persist();render();status('Andere stem geselecteerd.');};
for(const id of ['spelling','pronunciation','rate','ipa'])$(id).addEventListener('input',edit);
$('load').onclick=load;$('play').onclick=play;$('stop').onclick=()=>{stopAudio();if(busy)terminate();else status('Afspelen gestopt.');buttons();};
$('approve').onclick=()=>{const a=entry();if(!a.approved&&heard!==signature())return;a.approved=!a.approved;persist();render();status(a.approved?'Uitspraak goedgekeurd voor deze stem.':'Goedkeuring ingetrokken.');};
$('prev').onclick=()=>navigate(idx-1);$('next').onclick=()=>navigate(idx+1);
$('clear').onclick=async()=>{if(busy||!confirm('Alle Piper-stemmodellen voor deze testpagina uit de browsercache verwijderen? Correcties blijven bewaard.'))return;stopAudio();terminate();try{await caches.delete(CACHE);$('loadTime').textContent='—';await cacheStatus();status('Stemcache gewist.');}catch(e){status('Cache wissen mislukt: '+e.message,true);}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'braabans-piper-test-v1',exportedAt:new Date().toISOString(),selectedVoice:voice(),items:state},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='braabans-piper-uitspraak.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
render();cacheStatus();if(!window.isSecureContext||location.protocol==='file:')status('Open deze pagina via HTTPS (GitHub Pages) of localhost, niet als lokaal bestand.',true);
