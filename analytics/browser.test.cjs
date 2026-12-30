const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
function create({origin='https://cr1000.me',navigator={},search=''}={}){
 const handlers={},elements={},events=[],store=new Map();
 let now=0,timer;
 const listener=(name,fn)=>handlers[name]=fn;
 const document={hidden:false,addEventListener:listener,getElementById:id=>elements[id]??={}};
 const context={location:{origin,search},mediaOrigin:'https://media.cr1000.me',navigator,document,
  localStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)},
  performance:{now:()=>now},crypto,URLSearchParams,window:{addEventListener:listener},
  fetch:async(url,options)=>{events.push(JSON.parse(options.body))},setInterval:fn=>timer=fn};
 const api=vm.runInNewContext(fs.readFileSync('src/analytics.js','utf8')+'\nusage',context);
 api.tab('all');
 return {api,handlers,elements,events,document,step(ms){now+=ms;timer?.()}};
}
test('no tracking by default, during development, after opt-out or with privacy signals',()=>{
 for(const opts of [{},{origin:'http://localhost'},{navigator:{globalPrivacyControl:true}},
    {navigator:{webdriver:true}},{search:'?analytics=off'}]){
  const app=create(opts);app.step(20000);app.api.tab('about');assert.equal(app.events.length,0);
 }
 const app=create();app.elements.usageNo.onclick();app.step(20000);assert.equal(app.events.length,0);
});
test('activity stops on idle and while hidden; switching tabs flushes elapsed time',()=>{
 const {api,handlers,elements,events,document,step}=create();
 elements.usageYes.onclick();step(20000);step(20000);step(20000);
 assert.equal(events.reduce((n,e)=>n+e.ms,0),30000);
 handlers.pointerdown({isTrusted:true});api.tab('arcade');
 assert.equal(events.at(-2).engaged,true);
 document.hidden=true;handlers.visibilitychange();step(100000);
 document.hidden=false;handlers.visibilitychange();step(2500);api.tab('stats');
 assert.equal(events.at(-2).tab,'arcade');assert.equal(events.at(-2).ms,2500);
 elements.usageToggle.onclick();let count=events.length;step(2000);api.tab('birthday');assert.equal(events.length,count);
});
test('one outcome per clip, video continues to count past idle timeout',()=>{
 const {api,handlers,elements,events,step}=create();
 elements.usageYes.onclick();
 const target={isConnected:true,hasAttribute:()=>true};
 api.clip(target,649);handlers.playing({target});handlers.playing({target});step(20000);step(20000);
 api.clip(target,0);target.error={};handlers.error({target});
 assert.deepEqual(events.filter(e=>e.outcome).map(e=>[e.goal,e.outcome]),[[649,'play'],[0,'fail']]);
 assert.equal(events.reduce((n,e)=>n+e.ms,0),40000);
});
test('leaving the default archive for another tab is not archive interaction',()=>{
 const {api,handlers,elements,events,step}=create();
 elements.usageYes.onclick();step(1000);
 handlers.pointerdown({isTrusted:true,target:{closest:s=>s.includes('.tabs')}});
 api.tab('arcade');
 assert.equal(events.at(-2).tab,'all');
 assert.equal(events.at(-2).engaged,false);
});
