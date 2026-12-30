'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {budget,createServer,byteRange}=require('./server.cjs');
const site='https://cr1000.example.org';
function tmp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cr1000-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test('single ranges, open ends, suffixes and invalid requests',()=>{
  for(const [value,expected] of [[undefined,[0,9]],['bytes=5-',[5,9]],['bytes=-2',[8,9]],
    ['bytes=5-20',[5,9]],['bytes=0-0',[0,0]],['bytes=3-2',null],['bytes=10-',null],
    ['bytes=-0',null],['bytes=-',null],['bytes=0-1,4-5',null]])assert.deepEqual(byteRange(value,10),expected);
});
test('a restart cannot restore reserved bytes and rollover happens only in a new UTC month',t=>{
  const file=path.join(tmp(t),'ledger');
  let now='2026-12';
  assert.throws(()=>budget(file));
  fs.writeFileSync(file,'{}');
  assert.throws(()=>budget(file));
  fs.writeFileSync(file,JSON.stringify({month:now,bytes:40}));
  const first=budget(file,100,()=>now);
  assert.equal(first(61),false);
  assert.equal(first(50),true);
  const second=budget(file,100,()=>now);
  assert.equal(second(1),false);
  now='2027-01';
  assert.equal(second(100),true);
  assert.equal(second(1),false);
  now='2026-12';
  assert.equal(second(1),false);
});
async function start(t,charge){
  const dir=tmp(t);
  fs.writeFileSync(path.join(dir,'0001.mp4'),'0123456789');
  const s=createServer({dir,origins:[site],charge});
  await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));
  t.after(()=>{s.close();s.closeAllConnections()});
  return (headers={},method='GET',file='0001.mp4')=>fetch('http://127.0.0.1:'+s.address().port+'/clips/'+file,{method,headers:{Origin:site,...headers}});
}
test('allowlisted browser playback, seeking and CORS, deny other sites and unknown files',async t=>{
  const charges=[];
  const request=await start(t,n=>{charges.push(n);return true});
  assert.equal((await request({Origin:'https://cr1000.example.org.fake'})).status,403);
  assert.equal((await request({Origin:'null'})).status,403);
  assert.equal((await request({},'OPTIONS')).status,204);
  assert.equal((await request({},'HEAD')).status,200);
  assert.equal((await request({},'GET','private.json')).status,404);
  assert.equal((await request({Range:'bytes=30-'})).status,416);
  const r=await request({Range:'bytes=2-5'},'GET','0001.mp4?v=2');
  assert.equal(r.status,206);
  assert.equal(r.headers.get('content-range'),'bytes 2-5/10');
  assert.equal(r.headers.get('access-control-allow-origin'),site);
  assert.equal(await r.text(),'2345');
  assert.equal(await (await request()).text(),'0123456789');
  assert.deepEqual(charges,[2052,2058]);
});
test('concurrent downloads cannot exceed the reserved allowance',async t=>{
  const file=path.join(tmp(t),'quota');
  fs.writeFileSync(file,JSON.stringify({month:'2026-11',bytes:0}));
  const request=await start(t,budget(file,2058*3,()=>'2026-11'));
  const statuses=await Promise.all(Array.from({length:24},async()=>{
    const res=await request();await res.arrayBuffer();return res.status;
  }));
  assert.equal(statuses.filter(n=>n===200).length,3);
  assert.equal(statuses.filter(n=>n===503).length,21);
});
