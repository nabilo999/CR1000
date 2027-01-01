// Update the local Al-Nassr calendar and crests without changing the goal index.
// Run manually with node --use-system-ca scripts/fixtures.cjs
const fs=require('node:fs/promises');
const path=require('node:path');
const root=path.join(__dirname,'..');
const schedule=path.join(root,'src','fixtures.json');
const badges=path.join(root,'assets','fixtures');
const {source,parse}=require('./fixture-feed.cjs');
async function download(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error(url+' returned '+response.status);
 return response;
}
async function crest(id){
 const dest=path.join(badges,id+'.png');
 try{await fs.access(dest);return}catch{}
 const response=await download('https://images.fotmob.com/image_resources/logo/teamlogo/'+id+'.png');
 const bytes=Buffer.from(await response.arrayBuffer());
 if(!bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))||bytes.length>1000000)throw Error('Invalid badge '+id);
 await fs.writeFile(dest,bytes);
}
async function refresh(){
 // A static release should never freeze a momentary match status.
 const games=parse(await (await download(source)).text()).map(({started,...game})=>game);
 if(!games.length)throw Error('No upcoming fixtures in feed');
 await fs.mkdir(badges,{recursive:true});
 const ids=[...new Set(games.map(g=>g.badge))];
 for(let i=0;i<ids.length;i+=4)await Promise.all(ids.slice(i,i+4).map(crest));
 const tmp=schedule+'.'+process.pid+'.tmp';
 await fs.writeFile(tmp,JSON.stringify({source,updated:new Date().toISOString(),games},null,2)+'\n');
 await fs.rename(tmp,schedule);
 console.log(games.length+' fixtures, '+games.filter(g=>g.kickoff).length+' confirmed kickoffs, '+ids.length+' crests');
}
if(require.main===module)refresh().catch(err=>{console.error(err.message);process.exitCode=1});
module.exports={parse};
