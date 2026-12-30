'use strict';
// Single loopback process behind Nginx. Only this process opens the MP4 files.
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const LIMIT=8_000_000_000_000;
const month=()=>new Date().toISOString().slice(0,7);

function save(file,data){
  const tmp=file+'.next';
  const fd=fs.openSync(tmp,'w',0o600);
  try{fs.writeFileSync(fd,JSON.stringify(data));fs.fsyncSync(fd)}
  finally{fs.closeSync(fd)}
  fs.renameSync(tmp,file);
  if(process.platform!=='win32'){
    const dir=fs.openSync(path.dirname(file),'r');
    try{fs.fsyncSync(dir)}finally{fs.closeSync(dir)}
  }
}
// Reserve 32 MiB at a time BEFORE delivery. After a restart, unused reservations
// remain counted. Never reset a missing, unreadable or future-dated ledger.
function budget(file,cap=LIMIT,clock=month){
  if(!Number.isSafeInteger(cap)||cap<1||cap>LIMIT)throw Error('Invalid media cap');
  let state=JSON.parse(fs.readFileSync(file,'utf8')),remaining=0;
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(state.month)||!Number.isSafeInteger(state.bytes)||state.bytes<0||state.bytes>LIMIT)
    throw Error('Invalid media ledger');
  return bytes=>{
    const now=clock();
    if(now<state.month||!Number.isSafeInteger(bytes)||bytes<=0)return false;
    if(now>state.month){state={month:now,bytes:0};remaining=0}
    if(bytes>remaining){
      const reserve=Math.min(cap-state.bytes,Math.max(32*1024*1024,bytes-remaining));
      if(reserve+remaining<bytes)return false;
      const next={month:now,bytes:state.bytes+reserve};
      save(file,next);
      state=next;
      remaining+=reserve;
    }
    remaining-=bytes;
    return true;
  };
}
function byteRange(value,size){
  if(value===undefined)return [0,size-1];
  const m=/^bytes=(\d*)-(\d*)$/.exec(value);
  if(!m||(!m[1]&&!m[2]))return null;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  return start<=end?[start,end]:null;
}
function createServer({dir,origins,charge}){
  if(!origins.length||origins.some(s=>!/^https:\/\/[a-z0-9.-]+$/.test(s)||new URL(s).origin!==s))
    throw Error('Expected an exact list of trusted HTTPS website origins');
  return http.createServer((req,res)=>{
    const fail=(status,extra={})=>res.writeHead(status,{'Cache-Control':'no-store',...extra}).end();
    const name=/^\/clips\/(\d{4}\.mp4)(?:\?v=[A-Za-z0-9._%~-]+)?$/.exec(req.url)?.[1];
    if(!name)return fail(404);
    const origin=req.headers.origin;
    res.setHeader('Vary','Origin');
    if(!origins.includes(origin))return fail(403);
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Access-Control-Expose-Headers','Content-Range, Accept-Ranges');
    if(req.method==='OPTIONS')return res.writeHead(204,{
      'Access-Control-Allow-Methods':'GET, HEAD','Access-Control-Allow-Headers':'Range, If-Range',
      'Access-Control-Max-Age':'86400'
    }).end();
    if(!['GET','HEAD'].includes(req.method))return fail(405);
    const file=path.join(dir,name);
    fs.open(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0),(error,fd)=>{
      if(error)return fail(error.code==='ENOENT'?404:503);
      const close=()=>fs.close(fd,()=>{});
      if(res.destroyed)return close();
      try{
        const stat=fs.fstatSync(fd),size=stat.size;
        if(!stat.isFile()||size===0){close();return fail(404)}
        const tag='"'+size+'-'+Math.trunc(stat.mtimeMs)+'"';
        const range=req.headers['if-range']&&req.headers['if-range']!==tag?undefined:req.headers.range;
        const interval=byteRange(range,size);
        if(!interval){close();return fail(416,{'Content-Range':'bytes */'+size})}
        const [start,end]=interval,len=end-start+1;
        const headers={'Content-Type':'video/mp4','Content-Length':len,'Accept-Ranges':'bytes',
          'Cache-Control':'private, max-age=2592000','ETag':tag,'X-Content-Type-Options':'nosniff'};
        if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
        if(req.method==='HEAD'){close();return res.writeHead(range?206:200,headers).end()}
        // Count entire approved responses including cancelled playback, plus a safety allowance.
        if(!charge(len+2048)){close();return fail(503,{'Retry-After':'3600'})}
        res.writeHead(range?206:200,headers);
        const stream=fs.createReadStream(file,{fd,start,end,autoClose:true});
        stream.on('error',()=>res.destroy());
        res.on('close',()=>stream.destroy());
        stream.pipe(res);
      }catch(e){
        close();
        console.error('Media delivery stopped:',e.message);
        if(res.headersSent)res.destroy();else fail(503);
      }
    });
  });
}
if(require.main===module){
  const ledger='/var/lib/cr1000/quota.json';
  const origins=(process.env.SITE_ORIGINS||'').split(',').filter(Boolean);
  createServer({dir:'/srv/cr1000/clips',origins,charge:budget(ledger)}).listen(8791,'127.0.0.1');
}
module.exports={createServer,budget,byteRange};
