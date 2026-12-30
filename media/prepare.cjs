'use strict';
// Stage only the listed clips, server and deployment files. No keys or local history.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const clips=require('../clips.json');
const target=path.join(root,'media-upload');
const optimized=process.argv.includes('--optimized');
const mediaRoot=optimized?path.join(root,'media-optimized'):root;
async function prepare(){
  const files=new Set(['media/server.cjs','media/nginx.conf','media/install.sh']);
  for(const {number,file} of clips){
    if(!/^clips\/\d{4}\.mp4$/.test(file)||file!=='clips/'+String(number).padStart(4,'0')+'.mp4'||files.has(file))
      throw Error('Invalid or duplicate clip path');
    files.add(file);
  }
  for(const sub of ['','media','clips']){
    const dir=path.join(target,sub);
    if(!fs.existsSync(dir))fs.mkdirSync(dir);
    if(!fs.lstatSync(dir).isDirectory())throw Error('Invalid upload folder');
    for(const item of fs.readdirSync(dir,{withFileTypes:true})){
      if(!sub&&item.isDirectory()&&['media','clips'].includes(item.name))continue;
      const name=path.posix.join(sub,item.name);
      if(!item.isFile()||(!files.has(name)&&name!=='SHA256SUMS'))throw Error('Review unexpected upload file '+name);
    }
  }
  const checks=[];
  for(const file of files){
    const src=path.join(file.startsWith('clips/')?mediaRoot:root,file),dst=path.join(target,file);
    if(!fs.lstatSync(src).isFile())throw Error('Expected a file: '+file);
    if(fs.existsSync(dst))fs.unlinkSync(dst);
    if(file.startsWith('clips/'))fs.linkSync(src,dst);
    else fs.copyFileSync(src,dst);
    const hash=createHash('sha256');
    for await(const chunk of fs.createReadStream(dst))hash.update(chunk);
    checks.push(hash.digest('hex')+'  '+file);
  }
  const list=path.join(target,'SHA256SUMS');
  if(fs.existsSync(list))fs.unlinkSync(list);
  fs.writeFileSync(list,checks.join('\n')+'\n',{flag:'wx'});
  console.log('Prepared media-upload with '+clips.length+(optimized?' optimized':' original')+' MP4s and '+checks.length+' checksums.');
}
prepare().catch(e=>{console.error(e.message);process.exitCode=1});
