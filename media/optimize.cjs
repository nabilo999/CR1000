'use strict';
// Rebuild only new/changed clips. Keep source footage and the serving directory separate.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const exec=require('node:util').promisify(require('node:child_process').execFile);
const root=path.resolve(__dirname,'..'), clips=require('../clips.json');
const ff=process.env.FFMPEG || 'ffmpeg';
const profile='x264-medium-crf23-copyaudio-v1';
const output=path.join(root,'media-optimized');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const dir=path.join(output,'clips');
const manifest=path.join(output,'manifest.json');
const jobs=2;
const records={};
let cursor=0, completed=0;
async function encode(item) {
  const name=String(item.number).padStart(4,'0')+'.mp4';
  if(!/^\d{4}\.mp4$/.test(name)||item.file!=='clips/'+name)throw Error('Bad clip path');
  const src=path.join(root,item.file),dst=path.join(dir,name),tmp=dst+'.'+process.pid+'.tmp.mp4';
  const original=hash(src);
  const receipt=dst+'.json';
  if(fs.existsSync(receipt)&&fs.existsSync(dst)){
    const prev=JSON.parse(fs.readFileSync(receipt));
    if(prev.original===original && prev.profile===profile && prev.digest===hash(dst))return prev;
  }
  try{
    await exec(ff,['-nostdin','-v','error','-xerror','-threads','2','-i',src,
      '-map','0:v:0','-map','0:a:0?','-c:v','libx264','-threads','3','-crf','23','-preset','medium',
      '-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart','-n',tmp],{windowsHide:true});
    const bytes=fs.statSync(tmp).size;
    if(!bytes)throw Error('Empty output '+name);
    const result={profile,original,digest:hash(tmp),bytes};
    fs.renameSync(tmp,dst);
    fs.writeFileSync(receipt,JSON.stringify(result));
    return result;
  }finally{fs.rmSync(tmp,{force:true})}
}
async function worker(){
  while(cursor<clips.length){
    const item=clips[cursor++];
    records[item.file]=await encode(item);
    if(++completed%100===0)console.log('Encoded',completed);
  }
}
async function main(){
  fs.mkdirSync(dir,{recursive:true});
  if(new Set(clips.map(c=>c.file)).size!==clips.length)throw Error('Duplicate clip paths');
  await Promise.all(Array.from({length:jobs},worker));
  const entries=clips.map(({file})=>[file,records[file]]);
  fs.writeFileSync(manifest,JSON.stringify(Object.fromEntries(entries),null,2)+'\n');
  fs.writeFileSync(path.join(output,'SHA256SUMS'),entries.map(([file,r])=>r.digest+'  '+file+'\n').join(''));
  console.log('Ready:',completed,'clips,',entries.reduce((sum,[,r])=>sum+r.bytes,0),'bytes');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
