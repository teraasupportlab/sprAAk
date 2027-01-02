const vm=require('vm'),fs=require('fs'),assert=require('assert');
class E{constructor(){this.hidden=true;this.style={};this.dataset={};this.value='';this.className='';this.textContent='';this.innerHTML='';this.isConnected=true;}focus(){}replaceChildren(){}append(){}after(){}setAttribute(){}querySelectorAll(){return []}getContext(){return {clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},arc(){},fill(){}}}}
const els=new Map();const get=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)};const data={};
const doc={getElementById:get,createElement:()=>new E(),documentElement:{style:{setProperty(){}}},addEventListener(){},activeElement:new E()};
const context=vm.createContext({document:doc,console,window:{},RobotSpraak:null,innerWidth:1000,innerHeight:500,localStorage:{getItem:k=>data[k],setItem:(k,v)=>data[k]=v},addEventListener(){},setTimeout(){return 1},clearTimeout(){},setInterval(){},Date,Number,Math});
vm.runInContext(fs.readFileSync('data.js','utf8')+'\n'+fs.readFileSync('app.js','utf8'),context);
const ev=s=>vm.runInContext(s,context);
const getS=()=>JSON.parse(data['twidde.business.v6']);
ev('start()');
ev('finishTicket(0)');assert.equal(getS().jobs[0].status,'open');
function run(i){ev('selectJob('+i+')');while(ev('Boolean(next())')){
 const n=ev('next().id');
 if(n==='buycase'){ev("addStock({matx:1},20);cash(-20,'test verkeerde kast','buy')");assert.equal(ev('applyEffect("case").ok'),false);ev("selectedGood='atx';$('qty').value='1';tradeGood('atx',true)");assert.equal(ev('applyEffect("case").ok'),true)}
 if(n==='price')ev('S.price=200');
 if(n==='tradeiron'){ev("selectedGood='iron';$('qty').value='2';tradeGood('iron',false)")};
 const r=ev('applyEffect(next().fx)');assert(r.ok,'effect failed '+n+': '+r.message);
 ev('finishStep(next())');
 if(n==='batch'){assert.equal(getS().jobs[19].status,'open');assert.notEqual(getS().jobs[18].status,'closed')}
 }
 ev("job().note='test';job().find='test';job().work='test';job().solution='test';$('ticketName').value='Teststudent';finishTicket("+i+")");assert.equal(getS().jobs[i].status,'closed','job '+i);console.log('PASS',i+1,ev('S.cash'),ev('usedSpace()'));
}
for(let i=0;i<18;i++)run(i);
ev('selectJob(18);finishStep((applyEffect(next().fx),next()))');assert.equal(getS().jobs[19].status,'open');
run(19);assert.equal(getS().jobs[18].status,'progress');run(18);
assert.equal(getS().complete,true);assert.equal(getS().stats.completed,20);
ev("let beforeCash=S.cash;$('qty').value='9999';tradeGood('ram',true);if(S.cash!==beforeCash)throw Error('invalid buys accepted')");
ev("let beforeStock=S.inv.copper;$('qty').value=String(S.inv.copper+1);tradeGood('copper',false);if(S.inv.copper!==beforeStock)throw Error('oversell accepted')");
assert(getS().cash>=0);assert(Object.values(getS().inv).every(x=>x>=0));assert(ev('usedSpace()<=CAPACITY'));
console.log('PASS all twenty jobs, concurrent urgent before 19 completes, budget and stock safeguards, final saldo '+getS().cash);
