const $=id=>document.getElementById(id);
const dialog=$('player'), video=document.querySelector('video'), grid=$('grid');
const milestones=n=>n===1||n%100===0;
const available=new Set(allNumbers);
function setClip(player,n,manual=false){
 usage.clip(player,manual?n:0);
 if(mediaOrigin)player.crossOrigin='anonymous';
 const version=[mediaOrigin?'opt1':'',revisions[n]].filter(Boolean).join('-');
 player.src=mediaOrigin+'/clips/'+String(n).padStart(4,'0')+'.mp4'+(version?'?v='+encodeURIComponent(version):'');
}
let active=0, serial=0, loadingTimer, view='all', queue=allNumbers, choices=allNumbers;
const byNumber=new Map();
const icon=(id,symbol,label)=>{
 const el=typeof id==='string'?$(id):id;
 el.querySelector('use').setAttribute('href','#'+symbol+'Icon');
 el.setAttribute('aria-label',label); el.title=label;
};
function updateSound(){
 document.querySelectorAll('.mute').forEach(btn=>icon(btn,video.muted?'mute':'sound',video.muted?'Unmute':'Mute'));
}
video.muted=localStorage.getItem('muted')==='1';
updateSound();
function mute(){video.muted=!video.muted;localStorage.setItem('muted',video.muted?'1':'0');updateSound()}
document.querySelectorAll('.mute').forEach(b=>b.onclick=mute);
function busy(show){
 clearTimeout(loadingTimer);
 $('busy').hidden=true;
 if(show)loadingTimer=setTimeout(()=>{$('busy').hidden=false},130);
}
function time(){
 const t=video.currentTime, end=video.duration||0;
 $('seek').max=end||1;$('seek').value=t;
 $('seek').style.setProperty('--pos',100*t/(end||1)+'%');
 $('time').textContent='0:'+String(Math.ceil(Math.max(0,end-t))).padStart(2,'0');
}
function controls(){
 const state=video.ended?'replay':video.paused?'play':'pause';
 const label=state[0].toUpperCase()+state.slice(1);
 icon('toggle',state,label);icon('resume',state,label);
 $('resume').hidden=!video.paused||!$('failure').hidden;
}
function failure(){
 if(!dialog.open||!video.error)return;
 busy(false);$('failure').hidden=false;$('resume').hidden=true;
}
function start(){
 const ticket=serial;
 video.play().catch(e=>{
  if(ticket!==serial||!dialog.open||e.name==='AbortError')return;
  busy(false);
  if(video.error)failure();else controls();
 });
}
function openClip(n,sequence=allNumbers,manual=true){
 if(!Number.isInteger(n)||n<1||!available.has(n)||!sequence.includes(n))return;
 selectGoal(n);queue=sequence;
 serial++;active=n;
 $('title').textContent='Goal '+String(n).padStart(3,'0');
 const goal=byNumber.get(n);
 $('matchInfo').textContent=goal?goal.team+' vs '+goal.opponent+' · '+goal.when+' · '+goal.competition:'';
 $('prev').disabled=n===queue[0];$('next').disabled=n===queue.at(-1);
 $('failure').hidden=true;$('resume').hidden=true;
 if(!dialog.open){dialog.showModal();document.body.classList.add('watching')}
 busy(true);
 setClip(video,n,manual);
 start();
 time();
}
function closeClip(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 dialog.close();
}
dialog.onclose=()=>{
 serial++;video.pause();video.removeAttribute('src');video.load();busy(false);
 document.body.classList.remove('watching');
};
dialog.onclick=e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeClip();
};
function advance(step,manual=true){openClip(queue[queue.indexOf(active)+step],queue,manual)}
function toggle(){
 if(video.error)openClip(active,queue);
 else if(video.paused){if(video.ended)video.currentTime=0;start()}
 else video.pause();
}
$('close').onclick=closeClip;
$('retry').onclick=()=>openClip(active,queue);
$('toggle').onclick=$('resume').onclick=video.onclick=toggle;
$('prev').onclick=()=>advance(-1);
$('next').onclick=()=>advance(1);
$('expand').onclick=()=>{
 if(document.fullscreenElement) document.exitFullscreen();
 else if(video.requestFullscreen)video.requestFullscreen().catch(()=>video.webkitEnterFullscreen?.());
 else video.webkitEnterFullscreen?.();
};
$('seek').oninput=()=>{video.currentTime=Number($('seek').value);time()};
video.onplaying=()=>{busy(false);controls()};
video.onwaiting=()=>busy(true);
video.onpause=()=>{if(video.paused){busy(false);controls()}};
video.ontimeupdate=video.onloadedmetadata=time;
video.onerror=failure;
video.onended=()=>{
 if($('continuous').checked&&!$('next').disabled)advance(1,false);
 else controls();
};
document.addEventListener('keydown',e=>{
 if(!dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key.toLowerCase()==='m')mute();
 if(e.target.tagName==='INPUT')return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}
 if(e.code==='Space'&&e.target===dialog){e.preventDefault();toggle()}
});

// Final matches, including both legs of two-legged finals.
// https://messivsronaldo.football/stats/finals, plus the Dec 2026 Saudi Super Cup.
const finalGoals=new Set([11,39,117,224,237,306,307,362,424,426,427,569,570,571,599,600,605,624,674,760,843,844,897,938,939,992]);
// Editorial picks, keyed to the local career index. Notes appear on hover.
const iconic={
 6:'First United goal',63:'Solo winner at Fulham',102:'Portsmouth knuckleball',
 117:'Moscow final header',140:'Long-range strike at Porto',143:'Free kick at Arsenal',
 224:'Extra-time Clásico winner',275:'Levante hat-trick strike',295:'Calma at Camp Nou',
 395:'Play-off hat-trick in Sweden',538:'Wolfsburg comeback free kick',
 605:'Super Cup strike at Camp Nou',649:'Bicycle kick in Turin',
 657:'Hat-trick free kick against Spain',682:'Atlético comeback hat-trick',
 712:'Leaping header at Sampdoria',784:'International scoring record',
 790:'Stoppage-time winner against Villarreal',819:'Scored at a fifth World Cup',
 844:'Extra-time winner against Al-Hilal',954:'Overhead kick against Al-Khaleej'
};
const tags={star:milestones,cup:n=>finalGoals.has(n),bolt:n=>n in iconic};
const tagNames={star:'Milestone',cup:'Final',bolt:'Iconic'};
const keys=document.querySelectorAll('.keys button');
let selectedTag='', selectedGoal;
function selectGoal(n){
 selectedGoal?.removeAttribute('aria-current');
 selectedGoal=grid.children[n-1];
 selectedGoal?.setAttribute('aria-current','true');
}
function filterArchive(tag){
 selectedTag=tag;
 const matches=tags[tag]||(()=>true);
 for(const b of keys)b.setAttribute('aria-pressed',String(b.dataset.tag===tag));
 for(const b of grid.children)b.hidden=!matches(Number(b.value));
 choices=allNumbers.filter(matches);
 $('shuffle').disabled=!choices.length;
}
for(const b of keys)b.onclick=()=>filterArchive(selectedTag===b.dataset.tag?'':b.dataset.tag);
function showGoal(n,sequence){
 if(available.has(n))return openClip(n,sequence);
 const goal=byNumber.get(n);
 if(!goal)return;
 selectGoal(n);
 $('dateHeading').textContent='Goal '+n;
 $('dayCount').textContent=goal.when;
 $('dateResults').replaceChildren(goalRow(goal,[]));
 document.querySelector('.dateFoot').hidden=true;
 $('dayDialog').showModal();
}
function buildArchive(){
 const fragment=document.createDocumentFragment();
 for(const g of goalIndex){
  const n=g.number, labels=Object.keys(tags).filter(key=>tags[key](n));
  const b=element('button','goal',n);
  b.value=n;
  b.title=[g.team+' vs '+g.opponent,g.when,...labels.map(k=>tagNames[k]),iconic[n],!available.has(n)?'No clip yet':''].filter(Boolean).join(' · ');
  b.setAttribute('aria-label',(available.has(n)?'Play goal ':'Goal ')+n+', '+b.title);
  if(labels.length){
   const marks=element('span','marks');
   marks.innerHTML=labels.map(k=>'<svg aria-hidden="true"><use href="#'+k+'Icon"/></svg>').join('');
   b.append(marks);
  }
  b.onclick=()=>showGoal(n,choices);
  fragment.append(b);
 }
 grid.append(fragment);
 initCounter();
 selectGoal(1);
}
$('shuffle').onclick=()=>{
 const pool=choices.length>1?choices.filter(n=>n!==active):choices;
 openClip(pool[Math.floor(Math.random()*pool.length)],choices);
};
const field=$('number');
field.oninput=()=>field.setCustomValidity(field.value&&(!Number.isInteger(+field.value)||+field.value<1||+field.value>grid.children.length)?'Choose a goal from 1 to '+grid.children.length+'.':'');
$('jump').onsubmit=e=>{
 e.preventDefault();
 const n=Number(field.value);
 if(selectedTag&&!tags[selectedTag](n))filterArchive('');
 if(n>goalIndex.length)grid.children[n-1]?.scrollIntoView({block:'center'});
 else showGoal(n,choices);
 field.value='';
};
