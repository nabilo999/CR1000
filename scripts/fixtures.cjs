// Update the local Al-Nassr calendar and crests without changing the goal index.
// Run manually with node --use-system-ca scripts/fixtures.cjs
const fs=require('node:fs/promises');
const path=require('node:path');
const root=path.join(__dirname,'..');
const schedule=path.join(root,'src','fixtures.json');
const badges=path.join(root,'assets','fixtures');
const source='https://www.fotmob.com/teams/101918/fixtures/al-nassr-fc';
const teamId=101918;
const aliases={'Al Fateh FC':'Al Fateh','Shabab Al-Ahli Dubai FC':'Shabab Al Ahli','AFC Champions League Elite West':'AFC Champions League Elite'};
function parse(html){
 const data=html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
 if(!data)throw Error('Missing fixtures data');
 const games=JSON.parse(data[1]).props.pageProps.fallback['team-'+teamId].fixtures.allFixtures.fixtures;
 if(!games?.length)throw Error('Empty team feed');
 return games.filter(g=>(g.notStarted||g.status.started)&&!g.status.finished&&!g.status.cancelled&&!g.status.postponed).map(g=>{
  const {id,name}=g.opponent;
  const competition=g.tournament.name;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(g.id)||!name||!competition||
   ![g.home.id,g.away.id].includes(teamId)||![g.home.id,g.away.id].includes(id))throw Error('Unexpected fixture');
  const utc=new Date(g.status.utcTime).toISOString();
  // Unscheduled matchdays are often published as midnight UTC. Never display
  // that placeholder as a kickoff, or shift it a day by converting time zones.
  const provisional=!!g.status.matchDateTbd;
  const unknown=provisional||g.status.matchTimeTbd||utc.endsWith('T00:00:00.000Z');
  return {id:g.id,opponent:aliases[name]||name,badge:id,home:g.home.id===teamId,
   competition:aliases[competition]||competition,date:utc.slice(0,10),kickoff:unknown?null:utc,provisional};
 }).sort((a,b)=>a.date.localeCompare(b.date));
}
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
 const games=parse(await (await download(source)).text());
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
