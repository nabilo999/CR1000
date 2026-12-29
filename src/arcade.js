// Each run owns its deck and video. Leaving the view destroys both.
const arcadeView=(()=>{
 const root=$('games');
 const modes={
  guess:{name:'Ronaldo Guesser',summary:'Watch a clip and guess the career goal number.',rounds:5,max:25000},
  trivia:{name:'Trivia',summary:'Test your memory of the moments behind the goals.',rounds:10,max:10},
  higher:{name:'Higher or Lower',summary:'Is the real stat above or below the number shown?',rounds:10,max:10}
 };
 const fmt=n=>n.toLocaleString('en-US');
 const svg=name=>'<svg aria-hidden="true"><use href="#'+name+'Icon"/></svg>';
 const artwork=id=>'<div class="arc-cover"><svg aria-hidden="true" viewBox="0 0 48 48"><use href="#arc-'+id+'"/></svg></div>';
 let guidesOn=false,guideObserver;
 function shuffle(items){
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
 }
 const key=id=>'cr1000.arcade.best.'+id;
 function best(id){
  try{return Number(localStorage.getItem(key(id)))||0}catch{return 0}
 }
 function release(){
  guideObserver?.disconnect();
  const clip=root.querySelector('video');
  if(clip){clip.onerror=null;clip.pause();clip.removeAttribute('src');clip.load()}
  root.replaceChildren();
 }
 function top(){
  window.scrollTo(0,0);
  root.querySelector('h1').focus({preventScroll:true});
 }
 function menu(){
  release();
  root.innerHTML='<div class="arc-heading"><h1 tabindex="-1">Arcade</h1><p>Choose your game</p></div><div class="arc-shelf"></div>';
  const shelf=root.lastElementChild;
  for(const [id,mode] of Object.entries(modes)){
   const card=element('article','arc-card arc-'+id);
   const score=best(id);
   card.innerHTML=`${artwork(id)}
    <div class="arc-info"><h2>${mode.name}</h2><p>${mode.summary}</p>
    ${score?'<span class="arc-meta">Best '+fmt(score)+' / '+fmt(mode.max)+'</span>':''}
    <button class="arc-primary" aria-label="Play ${mode.name}">${svg('play')} Play</button></div>`;
   card.querySelector('button').onclick=()=>startRun(id);
   shelf.append(card);
  }
  if(Object.keys(modes).some(id=>best(id))){
   const reset=element('div','arc-reset');
   const prompt=action('','Reset personal bests',()=>{
    const clear=action('','Reset scores',()=>{
     try{
      for(const id of Object.keys(modes))localStorage.removeItem(key(id));
      home();
     }catch{reset.textContent='Unable to reset scores in this browser.'}
    });
    const cancel=action('','Cancel',()=>{reset.replaceChildren(prompt);prompt.focus()});
    reset.replaceChildren('Clear all three best scores on this device?',clear,cancel);
    cancel.focus();
   });
   reset.append(prompt);
   root.append(reset);
  }
 }
 function home(){menu();top()}
 function startRun(id){
  const mode=modes[id];
  const deck=id==='guess'?shuffle(allNumbers):id==='trivia'?quizDeck():comparisons();
  let index=0,score=0;
  function finish(){
   release();
   const record=score>best(id);
   if(record){try{localStorage.setItem(key(id),String(score))}catch{}}
   root.innerHTML=`<div class="arc-finish arc-${id}">${artwork(id)}
    <p class="arc-kicker">${mode.name}</p><h1 tabindex="-1">${score===mode.max?'Perfect game':record?'New personal best':'Game complete'}</h1>
    <div class="arc-total">${fmt(score)} <small>/ ${fmt(mode.max)}</small></div>
    <button class="arc-primary">${svg('replay')} Play again</button><button class="arc-home">Back to Arcade</button></div>`;
   root.querySelector('.arc-primary').onclick=()=>startRun(id);
   root.querySelector('.arc-home').onclick=home;
   top();
  }
  function round(){
   release();
   const isClip=id==='guess';
   root.innerHTML=`<div class="arc-run ${isClip?'arc-film':''}">
    <div class="arc-bar"><button class="arc-home">${svg('arrow')} Arcade</button><h1 tabindex="-1">${mode.name}</h1>
    <span class="arc-points">${svg('star')}<b>${fmt(score)}</b></span></div>
    <div class="arc-meter"><span>Round ${index+1} / ${mode.rounds}</span><div>${Array.from({length:mode.rounds},(_,i)=>'<i class="'+(i<=index?'lit':'')+'"></i>').join('')}</div></div>
    <div class="arc-body"></div><div class="arc-result" role="status"></div><div class="arc-foot"></div></div>`;
   root.querySelector('.arc-home').onclick=home;
   const body=root.querySelector('.arc-body'),foot=root.querySelector('.arc-foot');
   let locked=false;
   function answer(points,title,explanation,ref){
    if(locked)return;
    locked=true;
    score+=points;
    root.querySelector('.arc-points b').textContent=fmt(score);
    const result=root.querySelector('.arc-result');
    result.append(element('strong',points?'arc-right':'',title),element('p','',explanation));
    if(typeof ref==='number'&&available.has(ref)){
     result.append(action('arc-ref','Watch goal #'+ref,()=>openClip(ref,[ref])));
    }
    const next=action('arc-primary',index+1===mode.rounds?'See results':'Next round',()=>{
     if(++index===mode.rounds)finish();else round();
    });
    next.insertAdjacentHTML('beforeend',svg('arrow'));
    foot.replaceChildren(next);
    next.focus({preventScroll:true});
    if(next.getBoundingClientRect().bottom>innerHeight-10)next.scrollIntoView({block:'nearest'});
   }
   if(isClip){
    guess(body,foot,deck[index],answer,()=>{
     if(deck.length>mode.rounds){deck[index]=deck.pop();round()}else home();
    });
   }else if(id==='trivia')quiz(body,deck[index],answer);
   else higher(body,deck[index],answer);
   top();
  }
  round();
 }
 // Keep questions about the same match or milestone out of the same run.
 function quizDeck(){
  const refs=new Set();
  return shuffle(triviaBank.questions).filter(question=>{
   const ref=question[6];
   if(refs.has(ref))return false;
   refs.add(ref);
   return true;
  });
 }
 function quiz(body,[question,right,b,c,d,why,ref],answer){
  body.innerHTML='<p class="arc-kicker">Pick one answer</p><h2></h2><div class="arc-options"></div>';
  body.querySelector('h2').textContent=question;
  const options=body.lastElementChild;
  shuffle([right,b,c,d]).forEach((label,i)=>{
   const btn=action('',label,()=>{
    const correct=label===right;
    for(const option of options.children){
     option.disabled=true;
     if(option.dataset.answer===right)option.classList.add('is-good');
     else if(option===btn)option.classList.add('is-bad');
    }
    answer(+correct,correct?'Correct  ·  +1':'Answer  ·  '+right,why,ref);
   });
   btn.dataset.answer=label;
   btn.prepend(element('span','',String.fromCharCode(65+i)));
   options.append(btn);
  });
 }
 function higher(body,{label,value,mark},answer){
  body.innerHTML=`<p class="arc-kicker">Through goal #${goalIndex.length}</p><h2>${label}</h2>
   <div class="arc-mark">${fmt(mark)}</div><p>Is the actual number higher or lower?</p><div class="arc-options arc-pair"></div>`;
  const options=body.lastElementChild;
  for(const up of [true,false]){
   const btn=action('',up?'Higher':'Lower',()=>{
    const correct=(value>mark)===up;
    for(const option of options.children){
     option.disabled=true;
     option.classList.add((option===btn)===correct?'is-good':'is-bad');
    }
    body.querySelector('.arc-mark').textContent=fmt(value);
    body.querySelector('.arc-mark + p').textContent='Actual number';
    answer(+correct,correct?'Correct  ·  +1':'Missed it',fmt(value)+' is '+fmt(Math.abs(value-mark))+' '+(value>mark?'higher':'lower')+' than '+fmt(mark)+'.');
   });
   btn.insertAdjacentHTML('afterbegin',svg('arrow'));
   options.append(btn);
  }
 }
 // Five different kinds of evidence, two questions per group. All are computed
 // from the same snapshot as Stats, using UTC dates for calendar intervals.
 function comparisons(){
  const rows=goalIndex;
  const groups=[[],[],[],[],[]];
  const goals=(group,label,test)=>groups[group].push({label,value:rows.filter(test).length});
  const distinct=(label,test,key)=>groups[3].push({label,value:new Set(rows.filter(test).map(g=>g[key])).size});
  for(const year of ['2007','2008','2010','2011','2012','2013','2014','2015','2017','2018','2020','2023']){
   goals(0,'Club and country goals in '+year,g=>g.year===year);
  }
  for(const opponent of ['Barcelona','Sevilla','Atlético Madrid','Getafe','Valencia','Athletic Bilbao','Villarreal','Málaga','Real Sociedad','Espanyol']){
   goals(1,'Goals for Real Madrid against '+opponent,g=>g.team==='Real Madrid'&&g.opponent===opponent);
  }
  goals(2,'Goals in his first spell at Manchester United',g=>g.team==='Manchester United'&&g.year<='2009');
  goals(2,'Goals in his second spell at Manchester United',g=>g.team==='Manchester United'&&g.year>='2021');
  for(const competition of ['Serie A','La Liga','Premier League','UEFA Euro qualifying','FIFA World Cup qualification','UEFA Champions League','Saudi Pro League']){
   goals(2,'Goals in '+competition,g=>g.competition===competition);
  }
  for(const team of ['Manchester United','Portugal','Real Madrid','Juventus','Al-Nassr']){
   const test=g=>g.team===team;
   distinct('Different opponents he scored against for '+team,test,'opponent');
   distinct('Games in which he scored for '+team,test,'date');
   distinct('Games with at least two goals for '+team,g=>test(g)&&rows[g.number]?.date===g.date,'date');
  }
  for(const [a,b] of [[1,100],[100,200],[200,300],[300,400],[400,500],[500,600],[600,700],[700,800],[800,900],[900,950],[1,500],[1,900]]){
   if(rows[b-1])groups[4].push({label:'Days between career goals #'+a+' and #'+b,value:(Date.parse(rows[b-1].date)-Date.parse(rows[a-1].date))/86400000});
  }
  return shuffle(groups.flatMap(group=>shuffle(group).slice(0,2))).map(({label,value})=>{
   const gap=Math.max(1,Math.round(value*(.045+Math.random()*.085)));
   return {label,value,mark:value+(Math.random()<.5?gap:-gap)};
  });
 }
 // Year boundaries follow the goal numbers, so high-scoring years occupy more space.
 function yearGuides(body,slider){
  const toggle=body.querySelector('.arc-guide-toggle'),picker=body.querySelector('select');
  const ticks=body.querySelector('.arc-years');
  const years=goalIndex.filter((g,i)=>!i||g.year!==goalIndex[i-1].year);
  const guides=years.map(({year,number},i)=>{
   const end=(years[i+1]?.number??goalIndex.length+1)-1;
   const position=(number-1)/(goalIndex.length-1);
   const tick=element('span','',year);
   tick.style.left=position*100+'%';
   ticks.append(tick);
   const option=new Option(year,year);
   option.title=number===end?'Goal #'+number:'Goals #'+number+'–'+end;
   picker.add(option);
   return {tick,position,mid:Math.round((number+end)/2)};
  });
  function layout(){
   // Keep the end labels, thinning the rest as the track narrows.
   const width=ticks.clientWidth;
   const last=guides.at(-1).position*width;
   let previous=-Infinity;
   guides.forEach(({position,tick},i)=>{
    const x=width*position;
    const fits=i===guides.length-1||x-previous>=31&&last-x>=31;
    tick.classList.toggle('tick-only',!fits);
    if(fits)previous=x;
   });
  }
  function sync(){
   const v=slider.valueAsNumber,year=goalIndex[v-1].year;
   slider.setAttribute('aria-valuetext','Goal '+v+(guidesOn?', '+year:''));
   if(!guidesOn)return;
   picker.value=year;
   picker.title=picker.selectedOptions[0].title;
   guides.forEach(({tick},i)=>tick.classList.toggle('current-year',i===picker.selectedIndex));
  }
  function show(){
   toggle.setAttribute('aria-pressed',String(guidesOn));
   ticks.hidden=picker.hidden=!guidesOn;
   if(guidesOn)layout();
   sync();
  }
  picker.onchange=()=>{
   slider.value=guides[picker.selectedIndex].mid;
   slider.dispatchEvent(new Event('input'));
  };
  toggle.onclick=()=>{guidesOn=!guidesOn;show()};
  guideObserver=new ResizeObserver(layout);
  guideObserver.observe(ticks);
  show();
  return sync;
 }
 function guess(body,foot,n,answer,replaceClip){
  const max=goalIndex.length;
  const cover=n<=900?'arc-blur':n<950?'arc-block':'';
  body.innerHTML=`<div class="arc-screen">
   <video muted autoplay loop playsinline disablepictureinpicture disableremoteplayback aria-label="Mystery goal"></video>
   <div class="arc-mask ${cover}"></div><span class="arc-busy"></span>
   <div class="arc-video-buttons"><button>${svg('pause')}</button><button>${svg('replay')}</button><button>${svg('mute')}</button></div>
  </div>
  <div class="arc-picker">
   <div class="arc-help"><button class="arc-guide-toggle" aria-controls="arcYears">${svg('calendar')} Year guides</button>
   <select aria-label="Jump to year" hidden></select></div>
   <div class="arc-step"><button aria-label="One lower">−</button><output for="arcRange"></output><button aria-label="One higher">+</button></div>
  </div>
  <div class="arc-slider"><span>1</span><div class="arc-track">
   <input type="range" aria-label="Which goal was it?" id="arcRange" min="1" max="${max}" step="1">
   <div class="arc-years" id="arcYears" aria-hidden="true" hidden></div>
  </div><span>${fmt(max)}</span></div>`;
  const screen=body.firstElementChild,clip=screen.querySelector('video'),busy=screen.querySelector('.arc-busy');
  const [toggle,replay,sound]=screen.querySelectorAll('button');
  const play=()=>clip.play().catch(()=>{if(!clip.error)busy.hidden=true});
  toggle.onclick=clip.onclick=()=>clip.paused?play():clip.pause();
  replay.onclick=()=>{clip.currentTime=0;play()};
  sound.onclick=()=>{clip.muted=!clip.muted;icon(sound,clip.muted?'mute':'sound',clip.muted?'Unmute':'Mute')};
  icon(toggle,'play','Play clip');icon(replay,'replay','Replay clip');icon(sound,'mute','Unmute');
  clip.onplaying=()=>{busy.hidden=true;icon(toggle,'pause','Pause clip')};
  clip.onpause=()=>icon(toggle,'play','Play clip');
  clip.onwaiting=()=>busy.hidden=false;
  clip.onloadeddata=()=>{busy.hidden=true;submit.disabled=false};
  clip.onerror=()=>{
   const error=element('div','arc-error','This clip couldn’t play.');
   error.append(action('arc-primary','Try another clip',replaceClip));
   screen.append(error);
  };
  screen.oncontextmenu=e=>e.preventDefault();
  const slider=body.querySelector('input'),number=body.querySelector('output');
  const [less,more]=body.querySelectorAll('.arc-step button');
  const syncYear=yearGuides(body,slider);
  function update(){
   const v=slider.valueAsNumber;
   number.value='#'+v;
   syncYear();
   slider.style.setProperty('--fill',100*(v-1)/(max-1)+'%');
   less.disabled=v<=1;more.disabled=v>=max;
  }
  less.onclick=()=>{slider.stepDown();update()};
  more.onclick=()=>{slider.stepUp();update()};
  slider.oninput=update;
  update();
  const submit=action('arc-primary','Lock in guess',()=>{
   const pick=slider.valueAsNumber,distance=Math.abs(n-pick);
   const pts=Math.round(5000*Math.exp(-distance/110));
   const g=byNumber.get(n);
   guideObserver.disconnect();
   screen.querySelector('.arc-mask').remove();
   body.querySelector('.arc-picker').remove();
   body.querySelector('.arc-slider').remove();
   answer(pts,'Goal #'+n+'  ·  '+(distance?distance+' off':'Exact hit')+'  ·  +'+fmt(pts)+' pts',
    'You picked #'+pick+'  ·  '+g.team+' vs '+g.opponent+'  ·  '+g.when);
  });
  submit.disabled=true;
  foot.append(submit);
  clip.muted=true;
  clip.src='/clips/'+String(n).padStart(4,'0')+'.mp4'+(revisions[n]?'?v='+revisions[n]:'');
  play();
 }
 return show=>{
  root.hidden=!show;
  if(show)menu();else release();
 };
})();
