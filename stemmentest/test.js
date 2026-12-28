'use strict';
const $=id=>document.getElementById(id);
const KEY='sprAAk-mls-stemmentest-v1';
const options=Object.keys(SprAAk.voices).filter(k=>k.startsWith('nl_NL-mls-medium:'));
const caption=i=>'MLS '+String(i+1).padStart(2,'0');
let stored={};try{stored=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
let selected=Number.isInteger(stored.selected)&&stored.selected>=0&&stored.selected<52?stored.selected:0;
const records=options.map((voice,i)=>{const a=stored.records?.find?.(r=>r.voice===voice)||{};return {voice,label:caption(i),rating:['approved','rejected'].includes(a.rating)?a.rating:'neutral',heard:!!a.heard,rate:Number(a.rate)>=.65&&Number(a.rate)<=1.35?Number(a.rate):1,note:typeof a.note==='string'?a.note.slice(0,160):''};});
if(typeof stored.text==='string')$('testText').value=stored.text.slice(0,500);
let busy=false, buttons=[];
function status(text,bad=false){$('status').textContent=text;$('status').classList.toggle('error',bad);}
function save(){try{localStorage.setItem(KEY,JSON.stringify({selected,text:$('testText').value,records}));}catch(e){status('Opslaan op dit apparaat lukt niet. Exporteer je beoordelingen.',true);}}
function draw(){
 const a=records[selected];$('current').textContent=a.label;$('rate').value=a.rate;$('rateVal').textContent=a.rate.toFixed(2).replace('.',',')+'×';$('note').value=a.note;
 const labels={neutral:'Onbeoordeeld',approved:'Goedgekeurd',rejected:'Afgekeurd'};
 $('ratingTag').textContent=labels[a.rating];$('ratingTag').className='rating-tag '+a.rating;
 const yes=records.filter(r=>r.rating==='approved').length,no=records.filter(r=>r.rating==='rejected').length;
 $('counts').textContent=(yes+no)+' / 52 beoordeeld · '+yes+' goedgekeurd';$('progress').value=yes+no;
 buttons.forEach((b,i)=>{const r=records[i];b.dataset.rating=r.rating;b.classList.toggle('selected',i===selected);b.setAttribute('aria-pressed',String(i===selected));b.setAttribute('aria-label',r.label+' · '+labels[r.rating]);b.querySelector('.mark').textContent=r.rating==='approved'?'✓':r.rating==='rejected'?'×':r.heard?'•':'○';b.disabled=busy;});
 $('prev').disabled=busy||selected===0;$('next').disabled=busy||selected===51;
 for(const id of ['play','rate','testText','approve','reject','neutral','note'])$(id).disabled=busy;
 $('stop').disabled=!busy;
}
function choose(i){if(busy||i<0||i>51)return;selected=i;draw();save();status(records[i].label+' geselecteerd. Klik op Beluisteren.');}
records.forEach((r,i)=>{const b=document.createElement('button');b.type='button';b.className='voice-btn';const n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');const m=document.createElement('span');m.className='mark';b.append(n,m);b.onclick=()=>choose(i);$('voices').append(b);buttons.push(b);});
$('prev').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
$('rate').oninput=()=>{records[selected].rate=Number($('rate').value);$('rateVal').textContent=records[selected].rate.toFixed(2).replace('.',',')+'×';save();};
$('note').oninput=()=>{records[selected].note=$('note').value;save();};$('testText').oninput=save;
function rate(v){records[selected].rating=v;draw();save();status(v==='approved'?'Stem goedgekeurd.':v==='rejected'?'Stem afgekeurd.':'Beoordeling gewist.');}
$('approve').onclick=()=>rate('approved');$('reject').onclick=()=>rate('rejected');$('neutral').onclick=()=>rate('neutral');
$('play').onclick=async()=>{if(busy)return;const a=records[selected],text=$('testText').value.trim();if(!text){status('Vul eerst testtekst in.',true);return;}busy=true;draw();status('Stem voorbereiden…');try{
 const res=await SprAAk.speak(text,{voice:a.voice,rate:a.rate,onProgress:m=>status(m),onStart:()=>status(a.label+' spreekt…')});
 a.heard=true;save();status(a.label+' afgespeeld · genereren '+(res.generateMs/1000).toFixed(2).replace('.',',')+' s. Wat vind je?');
 }catch(e){status(e.message,e.message!=='Geannuleerd');}finally{busy=false;draw();}
};
$('stop').onclick=()=>SprAAk.stop();
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({format:'sprAAk-mls-stemmentest-v1',exportedAt:new Date().toISOString(),text:$('testText').value,records},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sprAAk-MLS-beoordelingen.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
draw();
