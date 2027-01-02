/* Shared browser speech client. Load this script from sprAAk on the same origin. */
(() => {
  'use strict';
  const base=new URL('./',document.currentScript.src);
  const STORE='sprAAk-profielen-v1';
  const voices=Object.freeze({
    'nl_BE-rdh-medium':'RDH · Vlaams',
    'nl_BE-flemishguy-medium':'Flemishguy · Vlaams',
    'nl_BE-nathalie-medium':'Nathalie · Vlaams',
    'nl_NL-pim-medium':'Pim · Nederlands',
    'nl_NL-ronnie-medium':'Ronnie · Nederlands',
    'nl_NL-alex-medium':'Alex · Nederlands'
  });
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const synth=()=>window.speechSynthesis;
  const isDutch=v=>/^nl(?:[-_]|$)/i.test(v.lang||'');
  function browserVoices(){return (synth()?.getVoices()||[]).filter(isDutch);}
  function browserDescriptor(v){
    if(v==null)return null;
    if(typeof v!=='object'||typeof v.name!=='string'||!v.name.trim()||v.name.length>250||typeof v.lang!=='string'||!/^nl(?:[-_][a-z0-9]+)*$/i.test(v.lang)||typeof v.voiceURI!=='string'||v.voiceURI.length>500)throw Error('Ongeldige browserstem.');
    return {name:v.name,lang:v.lang,voiceURI:v.voiceURI};
  }
  function findBrowserVoice(d){if(!d)return null;return browserVoices().find(v=>v.lang===d.lang&&v.voiceURI===d.voiceURI&&v.name===d.name)||browserVoices().find(v=>v.lang===d.lang&&v.name===d.name)||null;}
  async function awaitBrowserVoice(d){
    if(!d||!synth())return null;
    const ready=findBrowserVoice(d);if(ready||synth().getVoices().length)return ready;
    return new Promise(resolve=>{const engine=synth();let timer;const done=()=>{clearTimeout(timer);engine.removeEventListener('voiceschanged',changed);resolve(findBrowserVoice(d));};const changed=()=>{if(engine.getVoices().length)done();};engine.addEventListener('voiceschanged',changed);timer=setTimeout(done,800);changed();});
  }

  const fallbackVoice={haarrie:'nl_NL-alex-medium',saam:'nl_BE-nathalie-medium',aadje:'nl_NL-pim-medium',aadrie:'nl_NL-ronnie-medium',saartje:'nl_BE-nathalie-medium',maartin:'nl_NL-alex-medium',haarald:'nl_BE-flemishguy-medium',retorteraa:'nl_NL-pim-medium'};
  const removed=/^(?:nl_NL-mls-medium:(?:[0-9]|[1-4][0-9]|5[01])|nl_NL-(?:dii|miro)-medium|kitten-nl-(?:sanne|fenna|daan|bram|joris))$/;
  const effects=Object.freeze({clean:'Origineel',nasal:'Nasaal',radio:'Telefoon / radio',robot:'Robot',echo:'Echo',room:'Ruimtegalm',whisper:'Fluisterstem',giant:'Reus',cartoon:'Cartoon',metal:'Metaal',double:'Dubbele stem',megaphone:'Megafoon'});
  function tuning(p={}){
    const pitch=Number(p.pitch??0),volume=Number(p.volume??1),expression=p.expression??'normal';
    if(!Number.isFinite(pitch)||pitch< -6||pitch>6||!Number.isFinite(volume)||volume<.5||volume>1.5||!['calm','normal','expressive'].includes(expression))throw Error('Ongeldige steminstellingen.');
    const effect=p.effect??'clean',effectMix=Number(p.effectMix??.65);
    if(!own(effects,effect)||!Number.isFinite(effectMix)||effectMix<0||effectMix>1)throw Error('Ongeldig audio-effect.');
    return {pitch,volume,expression,effect,effectMix};
  }
  let profilePromise;
  const copy=obj=>JSON.parse(JSON.stringify(obj));
  function validate(input){
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Ongeldig profielbestand.');
    const out=Object.create(null);
    const entries=Object.entries(input);
    if(!entries.length||entries.length>100)throw Error('Gebruik 1–100 profielen.');
    for(const [key,p] of entries){
      if(!/^[a-z0-9_-]{1,48}$/.test(key)||!p||typeof p!=='object')throw Error('Ongeldig profiel: '+key);
      const chosen=own(voices,p.voice)?p.voice:removed.test(p.voice)?(own(fallbackVoice,key)?fallbackVoice[key]:'nl_NL-alex-medium'):null;
      if(!chosen)throw Error('Ongeldige stem in profiel: '+key);
      const rate=Number(p.rate);if(!Number.isFinite(rate)||rate<.65||rate>1.35)throw Error('Ongeldige snelheid: '+key);
      const replacements=Object.create(null);
      const rules=Object.entries(p.replacements||{});
      if(rules.length>250)throw Error('Te veel uitspraakregels.');
      for(const [from,to] of rules){if(!from.trim()||from.length>160||typeof to!=='string'||to.length>200||!to.trim())throw Error('Ongeldige uitspraakregel.');replacements[from]=to;}
      const image=/^assets\/robots\/[a-z0-9_-]+\.webp$/.test(p.image||'')?p.image:'';
      out[key]={image,approved:p.approved===true,...(p.approved===true&&typeof p.approvedAt==='string'?{approvedAt:p.approvedAt}:{}),name:String(p.name||key).slice(0,80),project:String(p.project||'').slice(0,100),voice:chosen,rate,...tuning(p),replacements};
      if(p.browserVoice)out[key].browserVoice=browserDescriptor(p.browserVoice);
      if(p.utterances){
        const settings=Object.create(null);
        for(const [text,u] of Object.entries(p.utterances)){
          if(!own(replacements,text))continue;
          if(!u||!Number.isFinite(u.rate)||u.rate<.65||u.rate>1.35||typeof u.ipa!=='boolean')throw Error('Ongeldige uitspraakinstelling.');
          settings[text]={rate:u.rate,ipa:u.ipa};
        }
        out[key].utterances=settings;
      }
    }
    return out;
  }
  async function getPublishedProfiles(){
    profilePromise||=fetch(new URL('profiles.json',base),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Profielen ophalen mislukt.');return r.json()}).then(validate).catch(e=>{profilePromise=null;throw e;});
    return copy(await profilePromise);
  }
  function voiceSignature(p){return JSON.stringify([p.utterances||{},p.voice,p.browserVoice||null,Number(p.rate),...Object.values(tuning(p)),Object.entries(p.replacements||{}).sort(([a],[b])=>a.localeCompare(b))]);}
  function withApproval(previous,next,approve){
    const same=previous&&voiceSignature(previous)===voiceSignature(next);
    const approved=approve===undefined?!!(same&&previous.approved):approve===true;
    const out={...next,approved};delete out.approvedAt;
    if(approved)out.approvedAt=same&&previous.approvedAt||new Date().toISOString();
    return out;
  }
  function mergeProfiles(published,local){
    const merged={...published};
    for(const [id,p] of Object.entries(local)){
      const old=published[id];
      merged[id]={...old,...p,image:p.image||old?.image||''};
      if(!p.browserVoice)delete merged[id].browserVoice;
      if(id==='retorteraa'&&merged[id].name==='Reportage')merged[id].name='ReporterAA';
    }
    return validate(merged);
  }
  async function getProfiles(){
    let local;try{const raw=localStorage.getItem(STORE);if(raw)local=validate(JSON.parse(raw));}catch{}
    try{const published=await getPublishedProfiles();return local?copy(mergeProfiles(published,local)):published;}catch(e){if(local)return copy(local);throw e;}
  }
  function saveProfiles(data){const checked=validate(data);localStorage.setItem(STORE,JSON.stringify(checked));return copy(checked);}
  function resetProfiles(){localStorage.removeItem(STORE);profilePromise=null;}
  const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function replaceWords(text,rules){
    const keys=Object.keys(rules).sort((a,b)=>b.length-a.length);if(!keys.length)return text;
    const rx=new RegExp('(^|[^\\p{L}\\p{N}])('+keys.map(escapeRE).join('|')+')(?=$|[^\\p{L}\\p{N}])','gu');
    return text.replace(rx,(_,boundary,word)=>boundary+rules[word]);
  }
  // The same tokenizer is used by the word editor and the speech client.
  const schraapWordKey=text=>String(text).normalize('NFC').toLocaleLowerCase('nl').replace(/’/g,"'");
  const schraapTokens=text=>Array.from(String(text).matchAll(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu));
  function schraapInheritedWords(rules){
    const out=Object.create(null);
    for(const [text,value] of Object.entries(rules||{})){
      const tokens=schraapTokens(text);
      if(tokens.length===1&&tokens[0][0]===text&&!own(out,schraapWordKey(text)))out[schraapWordKey(text)]=value;
    }
    return out;
  }
  function checkedSchraapWords(words){
    const out=Object.create(null);
    for(const [word,value] of Object.entries(words||{})){
      if(!value||value.approved!==true||typeof value.pronunciation!=='string'||value.pronunciation.length>200||word.length>160)continue;
      const correction=value.pronunciation.trim();if(correction)out[schraapWordKey(word)]=correction;
    }
    return out;
  }
  function replaceSchraapWords(text,rules,words){
    const inherited=schraapInheritedWords(rules),merged={...rules};
    const tokens=schraapTokens(text);
    for(const token of tokens){const word=token[0],key=schraapWordKey(word);if(!own(merged,word)&&own(inherited,key))merged[word]=inherited[key];}
    let result='',last=0;
    // Explicit word corrections beat inherited spelling rules, including inside phrases.
    for(const token of tokens){const word=token[0],key=schraapWordKey(word);if(!own(words,key))continue;
      result+=replaceWords(text.slice(last,token.index),merged)+words[key];last=token.index+word.length;
    }
    return result+replaceWords(text.slice(last),merged);
  }
  // AA is the Ter AA brand spelling. Keep displayed text and explicit phonetics intact.
  function pronunciationText(text,p,options){
    if(options.ipa)return text;
    const spoken=p.sentenceText||(p.schraapWords&&!p.ipa?replaceSchraapWords(text,p.replacements,p.schraapWords):replaceWords(text,p.replacements));
    return p.ipa?spoken:spoken.replace(/AA/g,'A');
  }
  // Goedgekeurde zinnen voor schrAAp: een afzonderlijke centrale lijst.
  // Een ontbrekende of ongeldige lijst blokkeert de normale Piper-stem niet.
  let schraapSentencePromise;
  function getSchraapSentences(){
    if(!schraapSentencePromise)schraapSentencePromise=fetch(new URL('schraap/uitspraken.json',base),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Zinnenlijst niet beschikbaar');return r.json();}).then(data=>{
      if(!data||data.version!==1||!data.overrides||typeof data.overrides!=='object'||Array.isArray(data.overrides))throw Error('Ongeldige zinnenlijst');
      const valid=Object.create(null);
      for(const [text,v] of Object.entries(data.overrides)){
        if(text.length>500||!v||v.approved!==true||typeof v.pronunciation!=='string'||v.pronunciation.length>500||!(v.rate===null||(Number.isFinite(v.rate)&&v.rate>=.65&&v.rate<=1.35)))continue;
        valid[text]={pronunciation:v.pronunciation.trim(),rate:v.rate};
      }
      return {sentences:valid,words:checkedSchraapWords(data.words)};
    }).catch(()=>({sentences:Object.create(null),words:Object.create(null)}));
    return schraapSentencePromise;
  }
  class Client {
    constructor(){this.worker=null;this.pending=new Map();this.serial=Promise.resolve();this.next=0;this.token=0;this.voice=null;this.audio=null;this.playback=null;this.progress=null;}
    enqueue(fn){const token=this.token;const op=this.serial.then(()=>{if(token!==this.token)throw Error('Geannuleerd');return fn(token);});this.serial=op.catch(()=>{});return op;}
    ensureWorker(){
      if(this.worker)return this.worker;
      if(base.origin!==location.origin)throw Error('sprAAk moet op hetzelfde domein staan als deze website.');
      const worker=new Worker(new URL('engine.js?v=7',base));this.worker=worker;
      worker.onmessage=({data})=>{if(data.kind==='progress'){try{this.progress?.(data.message);}catch{}return;}
        const p=this.pending.get(data.id);if(!p)return;this.pending.delete(data.id);clearTimeout(p.timer);data.kind==='error'?p.reject(Error(data.message)):p.resolve(data);};
      worker.onerror=e=>this.killWorker(e.message||'WASM-worker fout');
      return worker;
    }
    killWorker(reason){this.worker?.terminate();this.worker=null;this.voice=null;for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}this.pending.clear();}
    call(action,args){return new Promise((resolve,reject)=>{const id=++this.next;let timer;try{const worker=this.ensureWorker();timer=setTimeout(()=>this.killWorker('Time-out bij laden/genereren.'),240000);this.pending.set(id,{resolve,reject,timer});worker.postMessage({id,action,...args});}catch(e){clearTimeout(timer);this.pending.delete(id);reject(e);}});}
    async resolve(options,text){
      const profile=options.profile==='reporteraa'?'retorteraa':options.profile;
      const profiles=profile?(options.published?await getPublishedProfiles():await getProfiles()):{};
      if(profile&&!own(profiles,profile))throw Error('Onbekend profiel: '+options.profile);
      const p=profiles[profile]||{};
      const voice=options.voice||p.voice||'nl_BE-rdh-medium';
      const exact=text && !options.ipa && !options.replacements && voice===p.voice && p.utterances && own(p.utterances,text) ? p.utterances[text] : null;
      const useSchraap=(profile==='schraap'||profile==='haarrie')&&text&&!options.ipa&&!options.replacements&&voice===p.voice;
      const list=useSchraap&&options.sentenceOverrides!==false?await getSchraapSentences():null;
      const sentence=profile==='schraap'?list?.sentences[text]||null:null;
      // A previously approved whole phrase of hAArrie remains exact; shared words apply elsewhere.
      const protectedPhrase=profile==='haarrie'&&useSchraap&&schraapTokens(text).length>1&&own(p.replacements||{},text)?p.replacements[text]:'';
      const schraapWords=useSchraap?(own(options,'schraapWordRules')?checkedSchraapWords(options.schraapWordRules):list?.words||Object.create(null)):null;
      const rate=Number(options.rate??sentence?.rate??exact?.rate??p.rate??1);
      if(!own(voices,voice)||!Number.isFinite(rate)||rate<.65||rate>1.35)throw Error('Ongeldige stem/snelheid.');
      const browserVoice=browserDescriptor(own(options,'browserVoice')?options.browserVoice:options.voice?null:p.browserVoice);
      return {voice,browserVoice,rate,sentenceText:sentence?.pronunciation||protectedPhrase||'',schraapWords,ipa:options.ipa??(sentence?.pronunciation||schraapWords&&own(schraapWords,schraapWordKey(text))?false:exact?.ipa)??false,...tuning({...p,...options}),replacements:options.replacements||p.replacements||{}};
    }
    async loadVoice(voice){if(this.voice===voice&&this.worker)return 0;const start=performance.now();try{await this.call('load',{voice});this.voice=voice;return performance.now()-start;}catch(e){this.voice=null;throw e;}}
    preload(options={}){return this.enqueue(async token=>{try{this.progress=options.onProgress;const p=await this.resolve(options);if(token!==this.token)throw Error('Geannuleerd');const t=performance.now();const v=await awaitBrowserVoice(p.browserVoice);if(token!==this.token)throw Error('Geannuleerd');if(v)return {voice:p.voice,browserVoice:p.browserVoice,backend:'browser',loadMs:performance.now()-t};return {voice:p.voice,backend:'piper',fallback:!!p.browserVoice,loadMs:await this.loadVoice(p.voice)};}finally{this.progress=null;}});}
    generate(text,options={}){
      text=String(text).trim();if(!text||text.length>500)return Promise.reject(Error('Gebruik 1–500 tekens per uiting.'));
      return this.enqueue(async token=>{
        try{
          this.progress=options.onProgress;const p=await this.resolve(options,text);if(token!==this.token)throw Error('Geannuleerd');
          const pronunciation=pronunciationText(text,p,options);
          if(pronunciation.length>800)throw Error('Uitspraaktekst is te lang.');
          const loadMs=await this.loadVoice(p.voice);if(token!==this.token)throw Error('Geannuleerd');
          const t=performance.now();const {samples,sampleRate}=await this.call('speak',{text:pronunciation,voice:p.voice,rate:p.rate,pitch:p.pitch,volume:p.volume,expression:p.expression,effect:p.effect,effectMix:p.effectMix,ipa:!!p.ipa});if(token!==this.token)throw Error('Geannuleerd');
          return {...p,backend:'piper',fallback:!!p.browserVoice,samples,sampleRate,loadMs,generateMs:performance.now()-t,duration:samples.length/sampleRate,pronunciation};
        }finally{this.progress=null;}
      });
    }
    async speakBrowser(p,v,pronunciation,options,start,loadMs){
      const engine=synth(),u=new window.SpeechSynthesisUtterance(pronunciation);
      u.voice=v;u.lang=v.lang;u.rate=p.rate;u.pitch=Math.min(2,Math.max(0,Math.pow(2,p.pitch/12)));u.volume=Math.min(1,p.volume);
      return new Promise((resolve,reject)=>{
        const result={...p,backend:'browser',fallback:false,loadMs,generateMs:null,responseMs:null,duration:null,pronunciation};
        let started=false,timer,at=0;
        const clean=()=>{clearTimeout(timer);u.onstart=u.onend=u.onerror=null;if(this.playback?.utterance===u)this.playback=null;};
        const fail=message=>{clean();reject(Error(message));};
        this.playback={utterance:u,reject:err=>{clean();reject(err);}};
        u.onstart=()=>{started=true;at=performance.now();result.responseMs=at-start;clearTimeout(timer);timer=setTimeout(()=>{fail('Browserstem reageert niet meer.');engine.cancel();},180000);try{options.onStart?.({...result});}catch{}};
        u.onend=()=>{if(!started){fail('Browserstem heeft geen hoorbare start gemeld.');return;}result.duration=(performance.now()-at)/1000;clean();resolve(result);};
        u.onerror=e=>fail('Browserstem: '+(e.error||'afspelen mislukt'));
        timer=setTimeout(()=>{fail('Browserstem start niet. Kies een andere stem of Piper.');engine.cancel();},12000);
        try{engine.speak(u);}catch(e){fail(e.message);}
      });
    }
    speak(text,options={}){
      text=String(text).trim();if(!text||text.length>500)return Promise.reject(Error('Gebruik 1–500 tekens per uiting.'));
      const start=performance.now();
      // Unlock during the click/tap, before asynchronous model loading.
      let unlock;
      try{this.audio ||=new (window.AudioContext||window.webkitAudioContext)();unlock=this.audio.resume();}catch(e){unlock=Promise.reject(e);}
      unlock.catch(()=>{});
      return this.enqueue(async token=>{
        try{
          this.progress=options.onProgress;if(token!==this.token)throw Error('Geannuleerd');
          const p=await this.resolve(options,text);if(token!==this.token)throw Error('Geannuleerd');
          const pronunciation=pronunciationText(text,p,options);
          if(pronunciation.length>800)throw Error('Uitspraaktekst is te lang.');
          const voiceStart=performance.now();const v=p.ipa?null:await awaitBrowserVoice(p.browserVoice);if(token!==this.token)throw Error('Geannuleerd');
          if(v)return await this.speakBrowser(p,v,pronunciation,options,start,performance.now()-voiceStart);
          if(p.browserVoice)try{options.onProgress?.('Browserstem '+(p.ipa?'ondersteunt geen IPA':'niet beschikbaar')+'; Piper-reservestem laden…');}catch{}
          await unlock;if(token!==this.token)throw Error('Geannuleerd');
          const loadMs=await this.loadVoice(p.voice);if(token!==this.token)throw Error('Geannuleerd');
          const t=performance.now();const {samples,sampleRate}=await this.call('speak',{text:pronunciation,voice:p.voice,rate:p.rate,pitch:p.pitch,volume:p.volume,expression:p.expression,effect:p.effect,effectMix:p.effectMix,ipa:!!p.ipa});if(token!==this.token)throw Error('Geannuleerd');
          const generateMs=performance.now()-t;const buffer=this.audio.createBuffer(1,samples.length,sampleRate);buffer.copyToChannel(samples,0);
          const source=this.audio.createBufferSource();source.buffer=buffer;source.connect(this.audio.destination);
          const result={voice:p.voice,backend:'piper',fallback:!!p.browserVoice,rate:p.rate,pitch:p.pitch,volume:p.volume,expression:p.expression,effect:p.effect,effectMix:p.effectMix,loadMs,generateMs,responseMs:0,duration:samples.length/sampleRate,pronunciation};
          await new Promise((resolve,reject)=>{this.playback={source,reject};source.onended=()=>{this.playback=null;resolve();};
            try{source.start();result.responseMs=performance.now()-start;try{options.onStart?.({...result});}catch{}}catch(e){this.playback=null;reject(e);}
          });return result;
        }finally{this.progress=null;}
      });
    }
    stop(){this.token++;if(this.playback){const {source,utterance,reject}=this.playback;this.playback=null;if(utterance){utterance.onstart=utterance.onend=utterance.onerror=null;reject(Error('Geannuleerd'));try{synth()?.cancel();}catch{}}else{source.onended=null;try{source.stop();}catch{}reject(Error('Geannuleerd'));}}if(this.pending.size)this.killWorker('Geannuleerd');}
  }
  const main=new Client();
  window.SprAAk=Object.freeze({voices,effects,browserVoices,findBrowserVoice,schraapWordKey,schraapTokens,schraapInheritedWords,base:base.href,getProfiles,getPublishedProfiles,saveProfiles,resetProfiles,validateProfiles:validate,mergeProfiles,voiceSignature,withApproval,
    create:()=>new Client(),generate:(...args)=>main.generate(...args),speak:(...args)=>main.speak(...args),preload:(...args)=>main.preload(...args),stop:()=>main.stop()});
})();
