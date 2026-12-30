'use strict';
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dayGroups=new Map(),days=[];
let records=[],dayIndex=0,loadError=false;
const plural=(n,noun='goal')=>n+' '+noun+(n===1?'':noun==='match'?'es':'s');
const element=(tag,cls,text)=>{
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text!==undefined)el.textContent=text;
 return el;
};
const action=(cls,text,handler)=>{
 const btn=element('button',cls,text);btn.onclick=handler;return btn;
};
const videos=rows=>rows.filter(g=>available.has(g.number)).map(g=>g.number);
let navigation=0,arcadeView;
async function switchView(id){
 const ticket=++navigation;
 view=id;
 usage.tab(id);
 document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.id===id)));
 $('archive').hidden=id!=='all';
 for(const panel of ['museum','games','aboutPage','statistics'])$(panel).hidden=true;
 if(arcadeView)arcadeView(false);
 if(id==='birthday'&&records.length&&!days.length)buildCalendar();
 $('calendar').hidden=id!=='birthday'||!records.length;
 const notice=$('notice');
 notice.hidden=true;
 if(id==='all'){
  filterArchive(selectedTag);
  showMilestone();
 }else stopMilestone();
 if(loadError){
  notice.textContent='Unable to load the archive. Refresh to try again.';
  notice.hidden=false;
  return;
 }
 if(!featurePaths[id])return;
 notice.textContent='Loading '+$(id).textContent+'…';
 notice.hidden=false;
 try{
  const {default:show}=await import(featurePaths[id]);
  if(ticket!==navigation)return;
  if(id==='arcade')arcadeView=show;
  const panel={arcade:'games',stats:'statistics',about:'aboutPage',trophies:'museum'}[id];
  $(panel).hidden=false;
  show(true);
  notice.hidden=true;
 }catch(error){
  if(ticket!==navigation)return;
  console.error(error);
  notice.textContent='Could not load this tab. ';
  notice.append(action('','Reload',()=>location.reload()));
 }
}
const views=['birthday','stats','trophies','arcade','about','all'];
function fromLink(){
 if(dialog.open)closeClip();
 if($('dayDialog').open)$('dayDialog').close();
 const id=location.hash.slice(1);
 switchView(views.includes(id)?id:'all');
 if(id==='stars')filterArchive('star');
}
window.addEventListener('hashchange',fromLink);
for(const b of document.querySelectorAll('.tabs button'))b.onclick=()=>{
 history.replaceState(null,'',location.pathname+location.search+(b.id==='all'?'':'#'+b.id));
 if(b.id==='all'&&view==='all')filterArchive('');
 switchView(b.id);
};

function goalRow(g,sequence,teamLabel=null){
 const playable=available.has(g.number);
 const row=playable?action('record','',()=>openClip(g.number,sequence)):element('div','record pending');
 const info=element('span','opposition');
 const fixture=element('strong','',g.team+' vs '+g.opponent);
 if(teamLabel){
  fixture.className='scoreLine';
  const score=element('span','score',g.score);
  score.title='Score after goal #'+g.number;
  fixture.replaceChildren(teamLabel(g.team),score,teamLabel(g.opponent));
 }
 info.append(fixture,element('span','sub',g.when+' · '+g.competition));
 const icon=element('span','watch',playable?'':'No clip yet');
 if(playable){
  icon.innerHTML='<svg aria-hidden="true"><use href="#playIcon"/></svg>';
  row.setAttribute('aria-label','Play goal '+g.number+', '+g.team+' vs '+g.opponent+', '+g.when+(teamLabel?', score after goal '+g.score:''));
 }
 row.append(element('span','goalId','#'+g.number),info);
 if(!teamLabel)row.append(element('span','method',g.type));
 row.append(icon);
 return row;
}
function buildCalendar(){
 records.forEach(g=>{
  const key=g.date.slice(5);
  if(!dayGroups.has(key))dayGroups.set(key,[]);
  dayGroups.get(key).push(g);
 });
 months.forEach((name,m)=>{
  const section=element('section','month');
  section.id='month-'+m;
  const header=element('h3','',name);
  const dates=element('div','dates');
  let total=0;
  for(let day=1;day<=new Date(2000,m+1,0).getDate();day++){
   const key=String(m+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
   const rows=dayGroups.get(key)||[],n=rows.length,idx=days.length;
   const label=name+' '+day;
   days.push({key,label,rows});
   const btn=action('day',day,()=>showDay(idx));
   btn.title=label+' · '+plural(n);
   btn.setAttribute('aria-label',btn.title);
   btn.setAttribute('aria-haspopup','dialog');
   btn.dataset.level=n>=6?4:n>=4?3:n>=2?2:n;
   total+=n;
   dates.append(btn);
  }
  header.append(element('span','',plural(total)));
  section.append(header,dates);
  $('months').append(section);
 });
}
function showDay(index){
 document.querySelector('.dateFoot').hidden=false;
 dayIndex=(index+days.length)%days.length;
 const {label,rows}=days[dayIndex],playable=videos(rows);
 $('dateHeading').textContent=label;
 $('dayCount').textContent=rows.length?plural(rows.length)+' · '+plural(playable.length,'video'):'No goals on this date';
 const list=$('dateResults');
 list.replaceChildren(...rows.map(g=>goalRow(g,playable)));
 if(!rows.length)list.append(element('p','empty','Ronaldo hasn’t scored on '+label+' in this archive. Try a nearby date.'));
 if(!$('dayDialog').open)$('dayDialog').showModal();
 list.scrollTop=0;
}
$('today').onclick=()=>{
 const d=new Date();
 showDay(days.findIndex(x=>x.label===months[d.getMonth()]+' '+d.getDate()));
};
$('dayBack').onclick=()=>showDay(dayIndex-1);
$('dayNext').onclick=()=>showDay(dayIndex+1);
$('closeDay').onclick=()=>$('dayDialog').close();
$('dayDialog').onclick=e=>{
 if(e.target!==$('dayDialog'))return;
 const {left,right,top,bottom}=e.target.getBoundingClientRect();
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)e.target.close();
};
$('dayDialog').onkeydown=e=>{
 if(!document.querySelector('.dateFoot').hidden&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();showDay(dayIndex+(e.key==='ArrowLeft'?-1:1))}
};

async function initExplore(){
 const data=goalIndex;
 if(!data.length||!data.every((g,i)=>g.number===i+1))throw Error('Unexpected goal sequence');
 records=data;
 records.forEach(g=>{
  const [year,month,day]=g.date.split('-');
  g.year=year;g.when=Number(day)+' '+months[month-1].slice(0,3)+' '+year;
  byNumber.set(g.number,g);
 });
 buildArchive();fromLink();
}
initExplore().catch(error=>{console.error(error);records=[];loadError=true;switchView(view)});

