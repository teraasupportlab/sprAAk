/* Local speech effects, shared by sprAAk's worker and Audiostudio. No network or audio files. */
(function(g){
 'use strict';
 const names=Object.freeze({clean:'Origineel',nasal:'Nasaal',radio:'Telefoon / radio',robot:'Robot',echo:'Echo',room:'Ruimtegalm',whisper:'Fluisterstem',giant:'Reus',cartoon:'Cartoon',metal:'Metaal',double:'Dubbele stem',megaphone:'Megafoon'});
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function biquad(x,sr,type,f,q=.707,db=0){
  const w=2*Math.PI*clamp(f,20,sr*.45)/sr, c=Math.cos(w), a=Math.sin(w)/(2*q), A=10**(db/40);
  let b0,b1,b2,a0,a1,a2;
  if(type==='high'){b0=(1+c)/2;b1=-(1+c);b2=b0;a0=1+a;a1=-2*c;a2=1-a;}
  else if(type==='low'){b0=(1-c)/2;b1=1-c;b2=b0;a0=1+a;a1=-2*c;a2=1-a;}
  else {b0=1+a*A;b1=-2*c;b2=1-a*A;a0=1+a/A;a1=-2*c;a2=1-a/A;}
  b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;
  let x1=0,x2=0,y1=0,y2=0;const out=new Float32Array(x.length);
  for(let i=0;i<x.length;i++){let s=x[i],y=b0*s+b1*x1+b2*x2-a1*y1-a2*y2;out[i]=y;x2=x1;x1=s;y2=y1;y1=y;}
  return out;
 }
 function limit(out){let peak=0;for(let i=0;i<out.length;i++)peak=Math.max(peak,Math.abs(out[i]));if(peak>.98)for(let i=0;i<out.length;i++)out[i]*=.98/peak;return out;}
 // Resampling and waveform-aligned overlap-add: change pitch without changing speech length.
 function pitchShift(input,sr,semitones){
  if(!semitones||input.length<32)return new Float32Array(input);
  const ratio=2**(semitones/12),n=Math.max(2,Math.round(input.length/ratio)),shifted=new Float32Array(n);
  for(let i=0;i<n;i++){const pos=Math.min(input.length-1,i*ratio),j=Math.floor(pos),f=pos-j;shifted[i]=input[j]+(input[Math.min(j+1,input.length-1)]-input[j])*f;}
  const target=input.length,frame=Math.min(Math.max(32,Math.round(sr*.04)),n,target),hop=Math.max(1,Math.floor(frame/2)),overlap=frame-hop,search=Math.round(sr*.009),out=new Float32Array(target);
  out.set(shifted.subarray(0,frame));
  for(let at=hop;at<target;at+=hop){
   const nominal=Math.round(at/ratio),maxStart=Math.max(0,n-frame),lo=Math.max(0,Math.min(maxStart,nominal-search)),hi=Math.max(lo,Math.min(maxStart,nominal+search));
   let best=Math.min(maxStart,nominal),bestScore=-Infinity;const count=Math.min(overlap,target-at);
   for(let pos=lo;pos<=hi;pos+=3){let xy=0,xx=0,yy=0;for(let k=0;k<count;k+=4){const x=out[at+k],y=shifted[pos+k];xy+=x*y;xx+=x*x;yy+=y*y;}const score=xy/Math.sqrt(xx*yy+1e-12)-.015*Math.abs(pos-nominal)/Math.max(1,search);if(score>bestScore){bestScore=score;best=pos;}}
   const len=Math.min(frame,target-at,n-best);
   for(let k=0;k<len;k++){if(k<overlap){const f=(k+.5)/Math.max(1,overlap);out[at+k]=out[at+k]*(1-f)+shifted[best+k]*f;}else out[at+k]=shifted[best+k];}
  }
  const fade=Math.min(Math.round(sr*.006),Math.floor(out.length/2));for(let i=0;i<fade;i++)out[out.length-1-i]*=i/Math.max(1,fade-1);return out;
 }
 function whisper(input,sr){
  // Envelope-controlled filtered noise and a trace of speech. A whisper-like effect,
  // not a linguistically modelled whisper. Silence stays silent.
  const body=biquad(biquad(input,sr,'high',700),sr,'low',6500),noise=new Float32Array(input.length);
  const attack=Math.exp(-1/(sr*.004)),release=Math.exp(-1/(sr*.025));let env=0,state=182287;
  for(let i=0;i<input.length;i++){const x=Math.abs(input[i]),a=x>env?attack:release;env=a*env+(1-a)*x;state=(Math.imul(state,1664525)+1013904223)|0;noise[i]=(state/2147483648)*Math.max(0,env-.002)*1.8;}
  const airy=biquad(biquad(noise,sr,'high',1000),sr,'low',7000),out=new Float32Array(input.length);
  for(let i=0;i<out.length;i++)out[i]=body[i]*.32+airy[i]*.70;
  return out;
 }
 function apply(input,sr,effect='clean',mix=.65){
  if(!Object.hasOwn(names,effect)||!Number.isFinite(mix)||mix<0||mix>1)throw Error('Ongeldig audio-effect.');
  if(effect==='clean'||mix===0||!input.length)return input;
  let wet,tail=0,taps=null;
  if(effect==='nasal'){
   wet=biquad(biquad(input,sr,'high',280),sr,'low',3700);
   wet=biquad(wet,sr,'peak',1100,2.1,10);wet=biquad(wet,sr,'peak',2050,2.7,-7);
  }else if(effect==='radio'){
   wet=biquad(biquad(input,sr,'high',440),sr,'low',2800);
   for(let i=0;i<wet.length;i++)wet[i]=Math.tanh(wet[i]*2)*.7;
  }else if(effect==='robot'){
   wet=biquad(input,sr,'high',180);const phase=2*Math.PI*48/sr;
   for(let i=0;i<wet.length;i++){const mod=.25+.75*Math.cos(phase*i);wet[i]=Math.round(wet[i]*mod*120)/120;}
   wet=biquad(wet,sr,'low',5200);
  }else if(effect==='whisper'){
   wet=whisper(input,sr);
  }else if(effect==='giant'){
   wet=biquad(pitchShift(input,sr,-5*mix),sr,'peak',210,1.1,5*mix);
   wet=biquad(wet,sr,'low',sr*.45+(3300-sr*.45)*mix);return limit(wet);
  }else if(effect==='cartoon'){
   wet=biquad(pitchShift(input,sr,5*mix),sr,'high',20+140*mix);
   wet=biquad(wet,sr,'peak',2700,1.2,3*mix);return limit(wet);
  }else if(effect==='metal'){
   const body=biquad(biquad(input,sr,'peak',1500,3.8,8),sr,'peak',3100,4.2,6);
   const d1=Math.max(1,Math.round(.0035*sr)),d2=Math.max(1,Math.round(.008*sr));wet=new Float32Array(input.length);
   for(let i=0;i<wet.length;i++)wet[i]=.65*body[i]+.36*(body[i-d1]||0)-.26*(body[i-d2]||0);
  }else if(effect==='double'){
   const low=pitchShift(input,sr,-3),delay=Math.max(1,Math.round(.033*sr));tail=delay;
   wet=new Float32Array(input.length+delay);for(let i=0;i<wet.length;i++)wet[i]=.71*(input[i]||0)+.56*(low[i-delay]||0);
  }else if(effect==='megaphone'){
   wet=biquad(biquad(input,sr,'high',320),sr,'low',4200);wet=biquad(wet,sr,'peak',1700,1.2,9);
   for(let i=0;i<wet.length;i++)wet[i]=Math.tanh(wet[i]*4.5)*.8;
  }else{
   taps=effect==='echo'?[[.135,.65],[.27,.36],[.405,.19]]:[[.023,.35],[.037,.27],[.052,.23],[.071,.18],[.093,.14],[.127,.11],[.171,.07],[.225,.04]];
   tail=Math.ceil(sr*taps.at(-1)[0]);wet=new Float32Array(input.length+tail);
   const filtered=biquad(input,sr,'low',effect==='echo'?4000:5500);
   for(const [delay,gain] of taps){const d=Math.round(sr*delay);for(let i=0;i<input.length;i++)wet[i+d]+=filtered[i]*gain;}
  }
  const out=new Float32Array(input.length+tail);
  for(let i=0;i<out.length;i++){const dry=input[i]||0;out[i]=taps?dry*(1-.18*mix)+wet[i]*mix:dry*(1-mix)+wet[i]*mix;}
  return limit(out);
 }
 g.SprAAkEffects=Object.freeze({names,apply});
})(typeof self!=='undefined'?self:globalThis);
