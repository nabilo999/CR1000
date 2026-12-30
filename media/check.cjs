'use strict';
// Loopback only. Compare byte ranges to the originals without using hosting traffic.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer,budget}=require('./server.cjs');
const clips=require('../clips.json');
async function check(){
  const state=fs.mkdtempSync(path.join(os.tmpdir(),'cr1000-check-'));
  const file=path.join(state,'ledger');
  fs.writeFileSync(file,JSON.stringify({month:new Date().toISOString().slice(0,7),bytes:0}));
  const dir=path.resolve(__dirname,'../clips'),origin='https://archive.example.org';
  const server=createServer({dir,origins:[origin],charge:budget(file)});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    let cursor=0,bytes=0;
    const start=Date.now();
    async function client(){
      while(cursor<10000){
        const index=cursor++,item=clips[index%clips.length];
        const name=path.basename(item.file),local=path.join(dir,name);
        const size=fs.statSync(local).size;
        const at=(index*65537)%(size-16384);
        const r=await fetch('http://127.0.0.1:'+server.address().port+'/clips/'+name,{
          headers:{Origin:origin,Range:'bytes='+at+'-'+(at+16383)}
        });
        assert.equal(r.status,206);
        const chunk=Buffer.from(await r.arrayBuffer());
        assert.equal(chunk.length,16384);
        if(index<clips.length){
          const expected=Buffer.alloc(chunk.length),fd=fs.openSync(local,'r');
          try{fs.readSync(fd,expected,0,expected.length,at)}finally{fs.closeSync(fd)}
          assert.ok(expected.equals(chunk),'Unexpected bytes for '+name);
        }
        bytes+=chunk.length;
      }
    }
    await Promise.all(Array.from({length:32},client));
    console.log('Verified '+clips.length+' clips. 10,000 local 16 KiB range requests, 32 clients, '+bytes+' bytes, '+(Date.now()-start)+' ms.');
  }finally{
    server.close();server.closeAllConnections();
    fs.rmSync(state,{recursive:true,force:true});
  }
}
check().catch(e=>{console.error(e.message);process.exitCode=1});
