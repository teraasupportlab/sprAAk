'use strict';
const $=id=>document.getElementById(id);
const status=(text,bad=false)=>{$('status').textContent=text;$('status').classList.toggle('error',bad)};
let profiles={},selected='',draft={effect:'clean',effectMix:.65},busy=false,mode='effects',heard='';
const descriptions={clean:['◉','Zonder extra bewerking'],nasal:['≈','Smalle, nasale resonantie'],radio:['▤','Telefoon- en radioklank'],robot:['◎','Elektronische stemklank'],echo:['◌','Herhaling van het geluid'],room:['⌁','Korte ruimtegalm']};
const previewClient=SprAAk.create();
const dirty=()=>selected&& (draft.effect!==profiles[selected].effect||draft.effectMix!==profiles[selected].effectMix);
const confirmDiscard=()=>!dirty()||confirm('Niet-opgeslagen effectinstellingen verwerpen?');
function refreshProfileButtons(){
 $('robots').replaceChildren();
 const entries=Object.entries(profiles);$('approvalCount').textContent=entries.filter(([,p])=>p.approved).length+' / '+entries.length+' goedgekeurd';const query=$('robotSearch').value.toLowerCase(),filter=$('approvalFilter').value;
 for(const [id,p] of entries.sort((a,b)=>a[1].name.localeCompare(b[1].name,'nl'))){if(![id,p.name,p.project].join(' ').toLowerCase().includes(query)||(filter==='approved'&&!p.approved)||(filter==='pending'&&p.approved))continue;let b=document.createElement('button');b.className='robot'+(id===selected?' selected':'');let name=document.createElement('strong');name.textContent=p.name;let small=document.createElement('small');small.textContent=p.approved?'✓ Goedgekeurd':'○ Nog te keuren';small.className=p.approved?'ok':'';let info=document.createElement('span');info.append(name,small);if(p.image){let img=document.createElement('img');img.src=new URL(p.image,SprAAk.base);img.alt='';b.append(img);}b.append(info);b.dataset.profile=id;b.disabled=busy;b.onclick=()=>{if(confirmDiscard()){selected=id;heard='';resetDraft();renderProfile()}};$('robots').append(b);}
 const select=$('clipRobot');let previous=select.value;select.replaceChildren();for(const [id,p] of Object.entries(profiles)){let o=document.createElement('option');o.value=id;o.textContent=p.name+' · '+p.project;select.append(o);}if(Object.hasOwn(profiles,previous))select.value=previous;else select.value=selected;
}
$('robotSearch').oninput=refreshProfileButtons;$('approvalFilter').onchange=refreshProfileButtons;
function approvalState(){const p=profiles[selected];if(!p)return;const next=SprAAk.withApproval(p,{...p,...draft});const b=$('approveVoice');b.textContent=next.approved?'✓ Goedgekeurd · intrekken':'✓ Stem goedkeuren';b.classList.toggle('approved',next.approved);b.disabled=busy||(!next.approved&&heard!==selected+SprAAk.voiceSignature(next));b.title=next.approved?'Trek goedkeuring in':'Beluister het gekozen effect eerst';}
function resetDraft(){let p=profiles[selected];if(p)draft={effect:p.effect,effectMix:p.effectMix};}
function renderProfile(){
 refreshProfileButtons();const p=profiles[selected];if(!p)return;
 const img=$('robotPortrait');img.hidden=!p.image;if(p.image)img.src=new URL(p.image,SprAAk.base);$('robotName').textContent=p.name;$('robotMeta').textContent=[p.project,'Code: '+selected,SprAAk.voices[p.voice],p.rate.toFixed(2).replace('.',',')+'×',p.pitch+' st',Math.round(p.volume*100)+'% volume'].filter(Boolean).join(' · ');
 $('effectGrid').replaceChildren();
 for(const [key,name] of Object.entries(SprAAk.effects)){
  const b=document.createElement('button');b.className='effect-card'+(key===draft.effect?' selected':'');b.dataset.effect=key;b.setAttribute('aria-pressed',String(key===draft.effect));b.disabled=busy;
  let icon=document.createElement('span');icon.className='symbol';icon.textContent=descriptions[key][0];let text=document.createElement('div'),strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=name;small.textContent=descriptions[key][1];text.append(strong,small);b.append(icon,text);b.onclick=()=>{draft.effect=key;renderProfile();status('Effect gekozen. Beluister en sla op.');};$('effectGrid').append(b);
 }
 $('mix').value=draft.effectMix;$('mixValue').textContent=Math.round(draft.effectMix*100)+'%';$('mix').disabled=busy||draft.effect==='clean';
 $('profileState').textContent=dirty()?'Niet opgeslagen':'Opgeslagen';$('profileState').style.color=dirty()?'#ffc18c':'#b9d1db';
 for(const id of ['testText','preview','cleanPreview','saveProfile','reloadProfiles','exportProfiles','copyLink'])$(id).disabled=busy||!selected;
 $('previewStop').disabled=!busy;approvalState();
}
async function loadProfiles(){try{profiles=await SprAAk.getProfiles();if(!Object.hasOwn(profiles,selected))selected=Object.keys(profiles)[0];resetDraft();renderProfile();status('Kies een robot en stel zijn vaste audio-effect in.');}catch(e){status(e.message,true)}}
function saveProfile(){if(!selected)return false;try{profiles=SprAAk.saveProfiles({...profiles,[selected]:SprAAk.withApproval(profiles[selected],{...profiles[selected],...draft})});renderProfile();status('Robotprofiel lokaal opgeslagen. Exporteer profiles.json voor alle apparaten.');return true;}catch(e){status(e.message,true);return false;}}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function preview(clean){if(busy||!selected)return;const text=$('testText').value.trim();if(!text)return status('Vul eerst testtekst in.',true);
 busy=true;renderProfile();status('Robotspraak genereren…');
 try{await previewClient.speak(text,{profile:selected,effect:clean?'clean':draft.effect,effectMix:draft.effectMix,onProgress:status,onStart:()=>status('Robotstem wordt afgespeeld…')});if(!clean||draft.effect==='clean')heard=selected+SprAAk.voiceSignature({...profiles[selected],...draft});status('Afspelen voltooid.');}catch(e){status(e.message,e.message!=='Geannuleerd')}finally{busy=false;renderProfile()}
}
$('mix').oninput=()=>{draft.effectMix=Number($('mix').value);$('mixValue').textContent=Math.round(draft.effectMix*100)+'%';$('profileState').textContent=dirty()?'Niet opgeslagen':'Opgeslagen';$('profileState').style.color=dirty()?'#ffc18c':'#b9d1db';approvalState()};
$('preview').onclick=()=>preview(false);$('cleanPreview').onclick=()=>preview(true);$('previewStop').onclick=()=>previewClient.stop();
$('approveVoice').onclick=()=>{const p=profiles[selected],next=SprAAk.withApproval(p,{...p,...draft});if(!next.approved&&heard!==selected+SprAAk.voiceSignature(next))return;try{profiles=SprAAk.saveProfiles({...profiles,[selected]:SprAAk.withApproval(p,next,!next.approved)});renderProfile();status(profiles[selected].approved?'Stem goedgekeurd en lokaal opgeslagen.':'Goedkeuring ingetrokken.');}catch(e){status(e.message,true);}};
$('saveProfile').onclick=saveProfile;$('reloadProfiles').onclick=()=>{if(confirmDiscard())loadProfiles()};
$('exportProfiles').onclick=()=>{if(dirty()&&!saveProfile())return;download(new Blob([JSON.stringify(profiles,null,2)],{type:'application/json'}),'profiles.json');status('Profielbestand geëxporteerd. Upload dit in de hoofdmap van sprAAk.');};
$('copyLink').onclick=async()=>{
 if(!selected)return;
 const code='<script src="https://teraasupportlab.github.io/sprAAk/sprAAk.js?v=7"><'+'/script>\n<button id="robotSpeak">Beluister '+profiles[selected].name.replace(/[<>&"]/g,'')+'</button>\n<script>\n  document.getElementById("robotSpeak").onclick = () => SprAAk.speak("Hallo, welkom bij Ter AA!", {profile: '+JSON.stringify(selected)+', published: true});\n<'+'/script>';
 try{await navigator.clipboard.writeText(code);status('Koppeling gekopieerd. Plak de code in je andere GitHub-pagina.')}catch{prompt('Kopieer deze HTML-koppeling:',code);}
};
const montage=window.createMontage({status,download,profiles:()=>profiles});
function setMode(m){if(m===mode)return;if(mode==='effects'&&!confirmDiscard())return;if(mode==='effects'&&dirty())resetDraft();previewClient.stop();montage.pause();mode=m;
 $('effectsPage').hidden=m!=='effects';$('montagePage').hidden=m!=='montage';$('effectFooter').hidden=m!=='effects';$('montageFooter').hidden=m!=='montage';$('effectsTab').classList.toggle('active',m==='effects');$('montageTab').classList.toggle('active',m==='montage');$('modeInfo').textContent=m==='effects'?'6 Piper-basisstemmen · lokaal gegenereerd':'Montage · maximaal 5 minuten · geen MP3-export';
 if(m==='effects'){renderProfile();status('Kies een robot en stel een effect in.');}else{montage.render();status('Kies een bron en een spoor. Klik op de tijdlijn om de cursor te verplaatsen.');}}
$('effectsTab').onclick=()=>setMode('effects');$('montageTab').onclick=()=>setMode('montage');
window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});
loadProfiles();
