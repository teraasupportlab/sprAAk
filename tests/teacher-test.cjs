const vm=require('vm'),fs=require('fs'),assert=require('assert');
class E{constructor(){this.hidden=true;this.style={};this.dataset={};this.value='';this.className='';this.textContent='';this.innerHTML='';this.isConnected=true;}focus(){}replaceChildren(){}append(){}after(){}setAttribute(){}querySelectorAll(){return []}getContext(){return {clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},arc(){},fill(){}}}}
const els=new Map();const get=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)};const data={};
const doc={getElementById:get,createElement:()=>new E(),documentElement:{style:{setProperty(){}}},addEventListener(){},activeElement:new E()};
const context=vm.createContext({document:doc,console,location:{search:'?docent=1'},URLSearchParams,window:{},RobotSpraak:null,innerWidth:1000,innerHeight:500,localStorage:{getItem:k=>data[k],setItem:(k,v)=>data[k]=v},addEventListener(){},setTimeout(){return 1},clearTimeout(){},setInterval(){},Date,Number,Math});
vm.runInContext(fs.readFileSync('data.js','utf8')+'\n'+fs.readFileSync('app.js','utf8'),context);
const ev=s=>vm.runInContext(s,context);
const getS=()=>JSON.parse(data['twidde.business.v6.docent']);

for(let i=0;i<20;i++){ev('teacherSeed('+i+')');let s=getS();assert.equal(s.active,i);assert(['open','progress'].includes(s.jobs[i].status));assert(s.cash>=0);assert(ev('usedSpace()<=CAPACITY'));if(i===19)assert.equal(s.jobs[18].status,'progress');console.log('PASS docenttest '+(i+1))}
assert(!data['twidde.business.v6']);
