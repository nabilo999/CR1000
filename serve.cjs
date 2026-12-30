// Node.js, no install required. Serve only the archive and its local MP4 files.
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const {execFile}=require('node:child_process');
const port = 4992;
const files = new Map([
  ['/', ['index.html','text/html; charset=utf-8']],
  ['/archive.css', ['archive.css','text/css']],
  ['/archive.js', ['archive.js','text/javascript']],
  ['/fixtures.json',['src/fixtures.json','application/json']],
  ['/cover.png', ['cover.png','image/png']],
  ['/anton.woff2',['anton.woff2','font/woff2']],
  ['/inter.woff2',['inter.woff2','font/woff2']],
  ['/chakra-petch.woff2',['chakra-petch.woff2','font/woff2']],
  ['/roboto-condensed.woff2',['roboto-condensed.woff2','font/woff2']],
]);
for(let n=0;n<10;n++)files.set('/digits/'+n+'.png',['digits/'+n+'.png','image/png']);
for(const name of ['arcade','about','trophies','stats'])
  files.set('/features/'+name+'.js',['features/'+name+'.js','text/javascript; charset=utf-8']);
// Only refresh when someone uses the archive. Failed checks keep the last good copy.
let checkAfter=Date.parse(require('./src/fixtures.json').updated)+6*3600000;
function refreshIfDue(){
  if(Date.now()<checkAfter)return;
  checkAfter=Date.now()+6*3600000;
  const flags=process.allowedNodeEnvironmentFlags.has('--use-system-ca')?['--use-system-ca']:[];
  execFile(process.execPath,[...flags,path.join(__dirname,'scripts','fixtures.cjs')],{timeout:60000,windowsHide:true},err=>{
    if(err){checkAfter=Date.now()+3600000;console.warn('Keeping saved fixtures:',err.message)}
  });
}
const server = http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  const url = req.url.split('?')[0];
  const clip = /^\/clips\/(\d{4})\.mp4$/.exec(url);
  if(url==='/fixtures.json')refreshIfDue();
  const badge=/^\/badges\/(\d+)\.png$/.exec(url);
  const art=/^\/trophies\/[\w-]+\.webp$/.test(url)?'image/webp':/^\/crests\/[a-z0-9]+\.png$/.test(url)?'image/png':null;
  const record = clip ? [url.slice(1),'video/mp4'] : badge ? ['assets/fixtures/'+badge[1]+'.png','image/png'] :
    art ? ['assets'+url,art] : files.get(url);
  if(!record) return res.writeHead(404).end();
  const file=path.join(__dirname,record[0]);
  fs.stat(file,(err,stat)=>{
    if(err||!stat.isFile())return res.writeHead(404).end();
    let start=0, end=stat.size-1, code=200;
    const headers={'Content-Type':record[1],'Accept-Ranges':'bytes',
      'Cache-Control':clip?'private, max-age=1800':'no-cache',
      'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"};
    if(req.headers.range) {
      const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if(m && m[1]){start=Number(m[1]); if(m[2])end=Math.min(end,Number(m[2]))}
      else if(m && m[2]) start=Math.max(0,stat.size-Number(m[2]));
      else start=stat.size;
      if(start>end) return res.writeHead(416,{'Content-Range':'bytes */'+stat.size}).end();
      code=206;
      headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;
    }
    headers['Content-Length']=end-start+1;
    res.writeHead(code,headers);
    if(req.method==='HEAD')return res.end();
    const stream=fs.createReadStream(file,{start,end});
    res.on('close',()=>stream.destroy());
    stream.on('error',()=>res.destroy());
    stream.pipe(res);
  });
});
server.on('error',err=>{
  if(err.code==='EADDRINUSE')console.log('Port '+port+' is already in use. Check whether the archive is running.');
  else throw err;
});
server.listen(port,'127.0.0.1',()=>console.log('CR1000  http://127.0.0.1:'+port+'/'));

