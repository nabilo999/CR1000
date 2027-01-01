// Finished matches are removed by the feed. Use a bounded estimate when offline.
function fixtureState(g,updated,now){
 const start=Date.parse(g.kickoff);
 const recent=now-updated<4*60000;
 if(recent&&g.started)return 'live';
 if(!g.kickoff)return now<Date.parse(g.date+'T23:59:59+03:00')?'upcoming':'ended';
 if(now<start)return 'upcoming';
 if(recent&&updated>=start&&g.started===false)return 'upcoming';
 return now-start<120*60000?'live':'ended';
}

// The calendar only follows Al-Nassr. A fixture does not guarantee selection.
function initFixtures(snapshot,matchPages){
 const list=$('fixtureList'),prev=$('previousFixtures'),next=$('moreFixtures');
 const timeZone='America/New_York';
 const eastern=new Intl.DateTimeFormat('en-US',{month:'short',day:'2-digit',timeZone});
 const dateOnly=new Intl.DateTimeFormat('en-US',{month:'short',day:'2-digit',timeZone:'UTC'});
 const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone});
 const full=new Intl.DateTimeFormat('en-US',{dateStyle:'full',timeStyle:'short',timeZone});
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let schedule=snapshot,rendered='';
 function direction(){
  const start=list.scrollTop<=2;
  const end=list.scrollHeight-list.clientHeight-list.scrollTop<=2;
  if((start&&document.activeElement===prev)||(end&&document.activeElement===next)){
   list.focus({preventScroll:true});
  }
  prev.hidden=next.hidden||start;
  next.disabled=end;
 }
 function page(step){
  list.scrollBy({top:step*list.clientHeight,behavior:reduced.matches?'instant':'smooth'});
 }
 prev.onclick=()=>page(-1);
 next.onclick=()=>page(1);
 list.onscroll=direction;
 function row(g){
  const li=document.createElement('li'),img=new Image(),team=document.createElement('strong');
  const when=document.createElement('time'),time=document.createElement('small');
  img.src='/badges/'+g.badge+'.png';
  img.alt='';
  img.onerror=()=>img.hidden=true;
  team.textContent=(g.home?'vs ':'at ')+g.opponent;
  const date=new Date(g.kickoff||g.date);
  when.dateTime=g.kickoff||g.date;
  when.textContent=(g.kickoff?eastern:dateOnly).format(date);
  if(g.kickoff)time.textContent=clock.format(date);
  else{
   time.className='pending-time';
   time.textContent=g.provisional?'Tentative':'Time TBC';
  }
  when.append(time);
  const details=g.kickoff?full.format(date)+' ET':g.date+(g.provisional?' (provisional date, kickoff TBC)':' (kickoff TBC)');
  li.title=[g.competition,g.home?'Home':'Away',details].join(' · ');
  if(g.live){
   const live=document.createElement('span');
   live.className='liveBadge';live.textContent='LIVE';
   team.append(live);
   li.title='LIVE · '+li.title;
  }
  const url=matchPages[g.id];
  const target=url?document.createElement('a'):li;
  if(url){
   target.href=url;target.target='_blank';target.rel='noopener noreferrer';
   li.title+=' · Open match on Google ↗';
   li.append(target);
  }
  target.setAttribute('aria-label','Al-Nassr '+(g.home?'vs ':'at ')+g.opponent+' · '+li.title);
  target.append(img,team,when);
  return li;
 }
 function render(){
  const now=Date.now();
  // Fixtures without a confirmed kickoff stay listed until midnight in Riyadh.
  const games=schedule.games.map(g=>{
   // FotMob marks the May 28 derby date as TBD. Google lists the final
   // round on May 29. Defer to the feed as soon as the date changes or firms up.
   if(g.id===1000021661&&g.provisional&&!g.kickoff&&g.date==='2027-05-28')
    return {...g,date:'2027-05-29'};
   return g;
  }).flatMap(g=>{
   const state=fixtureState(g,Date.parse(schedule.updated),now);
   return state==='ended'?[]:[{...g,live:state==='live'}];
  });
  const key=JSON.stringify(games);
  if(key===rendered)return;
  rendered=key;
  list.replaceChildren(...games.map(row));
  if(!games.length){
   const note=document.createElement('li');
   note.className='fixture-note';
   note.textContent='No upcoming fixtures listed.';
   list.append(note);
  }
  next.hidden=games.length<=3;
  list.tabIndex=next.hidden?-1:0;
  list.scrollTop=0;
  direction();
 }
 let lastCheck=0;
 async function refresh(){
  const now=Date.now();
  const nearMatch=schedule.games.some(g=>g.started||
   (g.kickoff&&Math.abs(Date.parse(g.kickoff)-now)<3*3600000));
  if(document.hidden||now-lastCheck<(nearMatch?2:15)*60000)return;
  lastCheck=now;
  try{
   const res=await fetch('/fixtures.json',{cache:'no-store'});
   if(!res.ok)return;
   const data=await res.json();
   if(data.updated>schedule.updated&&Array.isArray(data.games))schedule=data;
  }catch{/* Keep the bundled schedule when the local server is offline. */}
  render();
 }
 render();
 refresh();
 new ResizeObserver(()=>{
  if(list.clientHeight){
   const rowHeight=list.firstElementChild.getBoundingClientRect().height;
   if(rowHeight)list.scrollTop=Math.round(list.scrollTop/rowHeight)*rowHeight;
   direction();
  }
 }).observe(list);
 function tick(){if(!document.hidden){render();refresh()}}
 setInterval(tick,30000);
 document.addEventListener('visibilitychange',tick);
}
