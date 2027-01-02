'use strict';
const $=id=>document.getElementById(id);
const KEY='sprAAk-schraap-zinnen-v1';
let rows=[],published={},edits={},profile=null,index=0,ready=false,busy=false,heard=null,serial=0;
const msg=(s,bad=false)=>{$('status').textContent=s;$('status').classList.toggle('error',bad)};
const row=()=>rows[index];
const draft=()=>({pronunciation:$('pronunciation').value.trim(),rate:$('inherit').checked?null:Number($('rate').value)});
const current=()=>edits[row()?.text]||{pronunciation:'',rate:null,approved:false};
const sig=d=>JSON.stringify([row()?.id,d.pronunciation,d.rate]);
const normalized=o=>({pronunciation:typeof o?.pronunciation==='string'?o.pronunciation.slice(0,500):'',rate:Number.isFinite(o?.rate)&&o.rate>=.65&&o.rate<=1.35?o.rate:null,approved:o?.approved===true});
const getJson=async(path)=>{const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path+' niet beschikbaar');return r.json()};
function unpack(d){const out=Object.create(null);if(d?.version!==1||!d.overrides||typeof d.overrides!=='object')return out;for(const r of rows)if(Object.hasOwn(d.overrides,r.text))out[r.text]=normalized(d.overrides[r.text]);return out}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({version:1,overrides:edits}));}catch(e){msg('Browseropslag niet beschikbaar; exporteer je correcties.',true)}}
function listIndices(){const q=$('search').value.toLowerCase(),g=$('group').value;return rows.map((r,i)=>({r,i})).filter(({r})=>(!g||r.group===g)&&(!q||(r.label+' '+r.text).toLowerCase().includes(q))&&(!$('pending').checked||!edits[r.text]?.approved)).map(({i})=>i)}
function renderList(){const l=$('list'),top=l.scrollTop;l.replaceChildren();let approved=rows.filter(r=>edits[r.text]?.approved).length;$('count').textContent=approved+' / '+rows.length+' goedgekeurd';$('progress').max=rows.length;$('progress').value=approved;
 for(const i of listIndices()){const r=rows[i],b=document.createElement('button');b.type='button';b.disabled=busy;b.classList.toggle('active',i===index);const t=document.createElement('span');t.textContent=r.label;const mark=document.createElement('span');mark.className='tick';mark.textContent=edits[r.text]?.approved?'✓':'';const desc=document.createElement('small');desc.textContent=r.text;b.append(t,mark,desc);b.onclick=()=>choose(i);l.append(b)}if(!l.children.length)l.textContent='Geen zinnen gevonden.';l.scrollTop=top;
}
function buttons(){const d=draft(),a=current();for(const id of ['search','group','pending','pronunciation','inherit','play','reset','export','published'])$(id).disabled=!ready||busy;$('rate').disabled=!ready||busy||$('inherit').checked;$('stop').disabled=!busy;$('approve').disabled=!ready||busy||(!a.approved&&heard!==sig(d));$('approve').textContent=a.approved?'Goedkeuring intrekken':'✓ Goedkeuren';$('approval').textContent=a.approved?'Goedgekeurd':'Nog te keuren';$('approval').classList.toggle('ok',a.approved);$('prev').disabled=!ready||busy||!listIndices().some(i=>i<index);$('next').disabled=!ready||busy||!listIndices().some(i=>i>index);$('rateValue').textContent=Number(d.rate??profile?.rate??1).toFixed(2).replace('.',',')+'×'}
function choose(i){if(!rows[i]||busy)return;index=i;heard=null;const r=row(),v=current();$('position').textContent=(i+1)+' / '+rows.length+' · '+r.group;$('heading').textContent=r.label;$('original').value=r.text;$('pronunciation').value=v.pronunciation;$('inherit').checked=v.rate===null;$('rate').value=v.rate??profile.rate;renderList();buttons();msg('Beluister de uitspraak en keur deze goed als hij klopt.')}
function edit(){if(!ready||busy)return;heard=null;edits[row().text]={...draft(),approved:false};persist();renderList();buttons();msg('Wijziging lokaal opgeslagen; beluister opnieuw voordat je goedkeurt.')}
for(const id of ['pronunciation','rate','inherit'])$(id).oninput=edit;
const filter=()=>{renderList();buttons()};$('search').oninput=filter;$('group').onchange=filter;$('pending').onchange=filter;
$('prev').onclick=()=>choose(listIndices().filter(i=>i<index).at(-1));$('next').onclick=()=>choose(listIndices().find(i=>i>index));
$('play').onclick=async()=>{if(!ready||busy)return;const d=draft(),r=row(),t=++serial;heard=null;busy=true;buttons();renderList();msg('Piper bereidt de zin voor…');try{
 const opts={profile:'schraap',published:true,browserVoice:null,sentenceOverrides:false,...(d.rate===null?{}:{rate:d.rate}),onProgress:m=>{if(t===serial)msg(m)}};
 const spoken=d.pronunciation||r.text;if(d.pronunciation)opts.replacements={};
 await SprAAk.speak(spoken,opts);if(t===serial){heard=sig(d);msg('Afgespeeld. Klopt de uitspraak? Geef je goedkeuring.')}
 }catch(e){if(t===serial)msg(e.message,true)}finally{if(t===serial){busy=false;renderList();buttons()}}};
$('stop').onclick=()=>{serial++;SprAAk.stop();busy=false;heard=null;renderList();buttons();msg('Gestopt.')};
$('approve').onclick=()=>{const a=current();if(!a.approved&&heard!==sig(draft()))return;edits[row().text]={...draft(),approved:!a.approved};persist();renderList();buttons();msg(a.approved?'Goedkeuring ingetrokken.':'Uitspraak goedgekeurd. Exporteer om de wijziging in het spel te publiceren.')};
$('reset').onclick=()=>{if(!confirm('De correctie voor deze zin verwijderen en de basisuitspraak herstellen?'))return;delete edits[row().text];persist();choose(index)};
$('published').onclick=async()=>{if(!confirm('Lokale wijzigingen vervangen door de gepubliceerde versie?'))return;try{published=unpack(await getJson('uitspraken.json'));edits={...published};persist();choose(index)}catch(e){msg(e.message,true)}};
$('export').onclick=()=>{persist();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,overrides:edits},null,2)+'\n'],{type:'application/json'}));a.download='uitspraken.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);msg('Export gereed. Upload uitspraken.json naar sprAAk/schraap/.')};
buttons();
(async()=>{try{const [source,online,profiles]=await Promise.all([getJson('zinnen.json'),getJson('uitspraken.json'),SprAAk.getPublishedProfiles()]);rows=source.sentences;if(!Array.isArray(rows)||!rows.length)throw Error('Geen zinnen gevonden');profile=profiles.schraap;if(!profile)throw Error('schrAAp-profiel ontbreekt.');published=unpack(online);edits={...published};try{const raw=localStorage.getItem(KEY);if(raw)edits=unpack(JSON.parse(raw));}catch{}for(const group of new Set(rows.map(r=>r.group)))$('group').add(new Option(group,group));$('profileInfo').textContent=(SprAAk.voices[profile.voice]||profile.voice)+' · '+profile.rate.toFixed(2).replace('.',',')+'× · Piper';ready=true;choose(Math.max(0,rows.findIndex(r=>!edits[r.text]?.approved)))}catch(e){msg('Laden mislukt: '+e.message,true)}})();
