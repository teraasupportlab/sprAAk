'use strict';
const $=id=>document.getElementById(id);
const status=(text,bad=false)=>{$('status').textContent=text;$('status').classList.toggle('error',bad)};
let profiles={};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
const montage=window.createMontage({status,download,profiles:()=>profiles});
montage.render();
(async()=>{try{
 profiles=await SprAAk.getProfiles();
 const select=$('clipRobot');select.replaceChildren();
 for(const [id,p] of Object.entries(profiles).sort((a,b)=>a[1].name.localeCompare(b[1].name,'nl'))){
  const o=document.createElement('option');o.value=id;o.textContent=p.name+' · '+p.project;select.append(o);
 }
 status('Kies een bron en een spoor. Klik op de tijdlijn om de cursor te verplaatsen.');
}catch(e){status(e.message,true)}})();
