'use strict';
// Compare MP4 track metadata locally, including the original audio sample count.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'media-optimized');
const digest=buf=>createHash('sha256').update(buf).digest('hex');

function boxes(buf,type){
  const matches=[];
  for(let p=0;p<buf.length;){
    let size=buf.readUInt32BE(p), header=8;
    if(size===1){size=Number(buf.readBigUInt64BE(p+8));header=16}
    if(size===0)size=buf.length-p;
    assert(size>=header && p+size<=buf.length,'Truncated box');
    if(buf.toString('ascii',p+4,p+8)===type)matches.push(buf.subarray(p+header,p+size));
    p+=size;
  }
  return matches;
}
function one(buf,type){
  const b=boxes(buf,type);
  assert.equal(b.length,1,type);
  return b[0];
}
function tracks(buf,fastStart){
  const movie=one(buf,'moov');
  if(fastStart)assert(movie.byteOffset<one(buf,'mdat').byteOffset,'Missing fast start');
  return boxes(movie,'trak').map(track=>{
    const mdia=one(track,'mdia'),head=one(mdia,'mdhd');
    const table=one(one(mdia,'minf'),'stbl');
    const desc=one(table,'stsd');
    const kind=one(mdia,'hdlr').toString('ascii',8,12);
    const duration=head[0]===1?Number(head.readBigUInt64BE(24))/head.readUInt32BE(20)
                              :head.readUInt32BE(16)/head.readUInt32BE(12);
    const frames=one(table,'stsz').readUInt32BE(8);
    return {kind,duration,frames,codec:desc.toString('ascii',12,16),
      dimensions:kind==='vide'?[desc.readUInt16BE(40),desc.readUInt16BE(42)]:null};
  }).filter(x=>['vide','soun'].includes(x.kind)).sort((a,b)=>a.kind.localeCompare(b.kind));
}
function verify(file){
  const src=fs.readFileSync(path.join(root,file)),dest=fs.readFileSync(path.join(out,file));
  const r=JSON.parse(fs.readFileSync(path.join(out,file+'.json')));
  assert.equal(digest(src),r.original);
  assert.equal(digest(dest),r.digest);
  assert.equal(dest.length,r.bytes);
  const before=tracks(src,false),after=tracks(dest,true);
  assert.equal(before.length,after.length);
  assert(after.some(t=>t.kind==='vide' && t.codec==='avc1' && t.frames>0));
  for(const [i,x] of before.entries()){
    const y=after[i];
    assert.deepEqual(y.dimensions,x.dimensions);
    assert.equal(y.kind,x.kind);
    assert.equal(y.frames,x.frames,'Sample count '+x.kind+' '+x.frames+' -> '+y.frames);
    assert(Math.abs(y.duration-x.duration)<0.05,'Track length changed');
    if(x.kind==='soun')assert.equal(y.codec,x.codec);
  }
  return {original:src.length,bytes:dest.length,digest:r.digest};
}
if(require.main===module){
  const partial=process.argv.includes('--partial');
  let input=0,output=0,verified=0;
  const hashes=[],errors=[];
  for(const {file} of require('../clips.json')){
    if(partial&&!fs.existsSync(path.join(out,file+'.json')))continue;
    try{
      const r=verify(file);
      input+=r.original;output+=r.bytes;verified++;
      hashes.push(r.digest+'  '+file+'\n');
    }catch(e){errors.push(file+' '+e.message)}
  }
  console.log({verified,input,output,savings:(100*(1-output/input)).toFixed(2)+'%',errors:errors.length});
  if(errors.length){console.error(errors.slice(0,6));process.exitCode=1}
  else if(!partial)assert.equal(hashes.join('')===fs.readFileSync(path.join(out,'SHA256SUMS'),'utf8'),true,'Checksum manifest mismatch');
}
module.exports={verify};
