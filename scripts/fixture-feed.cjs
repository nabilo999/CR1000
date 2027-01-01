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
   competition:aliases[competition]||competition,date:utc.slice(0,10),kickoff:unknown?null:utc,provisional,
   started:!!g.status.started};
 }).sort((a,b)=>a.date.localeCompare(b.date));
}
module.exports={source,parse};
