/* Local speech effects, shared by sprAAk's worker and Audiostudio. No network or audio files. */
(function(g){
 'use strict';
 const names=Object.freeze({clean:'Origineel',nasal:'Nasaal',radio:'Telefoon / radio',robot:'Robot',echo:'Echo',room:'Ruimtegalm'});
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
