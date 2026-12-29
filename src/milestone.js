// Keep the full mock archive separate from the local counter demo.
const archivePreview=false;
const counterDemo=['localhost','127.0.0.1'].includes(location.hostname)
 &&new URLSearchParams(location.search).get('preview')==='counter';
const previewCounter=archivePreview||counterDemo;
const previewKey='cr1000.preview.'+goalIndex.length;
const milestoneTarget=1000;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let displayCount=goalIndex.length,renderedCount=0,sparkFrame=0;
// A browser back/forward cache restore skips the normal archive initialization.
window.addEventListener('pageshow',event=>{
 if(event.persisted&&!$('archive').hidden)showMilestone();
});
function initCounter(){
 const plus=$('previewPlus'),reset=$('resetPreview'),replay=$('replayMilestone');
 if(previewCounter&&displayCount<milestoneTarget){
  $('previewControls').hidden=false;
  if(archivePreview)try{
   const saved=Number(sessionStorage.getItem(previewKey));
   if(Number.isInteger(saved)&&saved>displayCount&&saved<=milestoneTarget)displayCount=saved;
  }catch{}
  if(archivePreview)for(let n=goalIndex.length+1;n<=milestoneTarget;n++){
   const tile=element('button','goal future',n);
   tile.value=n;tile.disabled=true;
   tile.title='Goal '+n+' · Preview only';
   tile.setAttribute('aria-label',tile.title);
   if(n===milestoneTarget){
    const mark=element('span','marks');
    mark.innerHTML='<svg aria-hidden="true"><use href="#starIcon"/></svg>';
    tile.append(mark);
   }
   grid.append(tile);
  }
  plus.onclick=()=>{
   if(displayCount>=milestoneTarget)return;
   displayCount++;
   drawCount();
   if(displayCount===milestoneTarget){
    replay.focus({preventScroll:true});
    showMilestone();
   }
  };
  reset.onclick=()=>{
   stopMilestone();
   displayCount=goalIndex.length;
   drawCount();
   plus.focus({preventScroll:true});
  };
  replay.onclick=showMilestone;
 }
 // On a return visit roll from the last real total, never a simulated score.
 if(!previewCounter)try{
  const last=Number(localStorage.getItem('cr1000.lastCount'));
  if(Number.isInteger(last)&&last>0&&last<displayCount&&!reducedMotion.matches)renderDigits(last);
 }catch{}
 drawCount();
}
function rollDigit(outgoing,incoming,delay){
 const timing={duration:820,delay,fill:'backwards'};
 if(outgoing){
  const exit=outgoing.animate([
   {transform:'none',easing:'ease-out'},
   {transform:'translateY(-2%)',offset:.11,easing:'ease-in'},
   {transform:'translateY(42%) rotateX(-16deg)',opacity:.85,offset:.43,easing:'ease-out'},
   {transform:'translateY(105%) rotateX(-54deg)',opacity:0,offset:.76},
   {transform:'translateY(105%)',opacity:0}
  ],timing);
  exit.onfinish=()=>outgoing.remove();
 }
 incoming.animate([
  {transform:'translateY(-105%) rotateX(54deg)',opacity:0},
  {transform:'translateY(-105%) rotateX(54deg)',opacity:0,offset:.11,easing:'ease-in'},
  {transform:'translateY(-58%) rotateX(16deg)',opacity:.9,offset:.43,easing:'cubic-bezier(.18,.72,.32,1)'},
  {transform:'translateY(2%) rotateX(0deg)',opacity:1,offset:.8,easing:'ease-in-out'},
  {transform:'none'}
 ],timing);
}
function renderDigits(count){
 const total=$('total'),digits=String(count);
 const roll=renderedCount>0&&count>renderedCount&&!reducedMotion.matches;
 // Align places from the right so all three nines turn into zeros at 1,000.
 const previous=String(renderedCount).padStart(digits.length,' ');
 const growing=roll&&digits.length>total.childElementCount;
 const oldRects=growing?Array.from(total.children,slot=>slot.getBoundingClientRect()):[];
 if(!roll)total.replaceChildren();
 total.parentElement.classList.toggle('thousand',count===milestoneTarget);
 total.classList.toggle('four',digits.length===4);
 while(total.childElementCount<digits.length)total.prepend(element('span','digit'));
 Array.from(total.children).forEach((slot,i)=>{
  if(roll&&previous[i]===digits[i])return;
  const outgoing=slot.lastElementChild;
  const incoming=new Image(900,768);
  incoming.alt='';incoming.src='/digits/'+digits[i]+'.png';
  // A second increment can arrive before the previous roll has settled.
  if(outgoing){
   for(const a of outgoing.getAnimations())a.cancel();
   slot.replaceChildren(outgoing);
  }
  slot.append(incoming);
  if(roll)rollDigit(outgoing,incoming,(digits.length-1-i)*65);
 });
 // Ease the existing reels into the smaller four-digit layout.
 oldRects.forEach((before,i)=>{
  const slot=total.children[digits.length-oldRects.length+i];
  const after=slot.getBoundingClientRect();
  if(!after.width)return;
  const x=before.left-after.left+(before.width-after.width)/2;
  const y=before.top-after.top+(before.height-after.height)/2;
  slot.animate([{transform:`translate(${x}px,${y}px) scale(${before.width/after.width})`},{transform:'none'}],
   {duration:440,easing:'cubic-bezier(.3,0,.2,1)'});
 });
 renderedCount=count;
}
function drawCount(){
 const total=$('total'),digits=String(displayCount);
 const reached=displayCount===milestoneTarget;
 total.setAttribute('aria-label',digits+(displayCount!==goalIndex.length?' preview goals':' career goals'));
 renderDigits(displayCount);
 if(!previewCounter){
  try{localStorage.setItem('cr1000.lastCount',digits)}catch{}
  return;
 }
 if(archivePreview)try{sessionStorage.setItem(previewKey,digits)}catch{}
 $('previewPlus').hidden=reached;
 $('replayMilestone').hidden=!reached||reducedMotion.matches;
 $('resetPreview').hidden=displayCount===goalIndex.length;
 for(const tile of grid.querySelectorAll('.future')){
  tile.classList.toggle('previewed',Number(tile.value)<=displayCount);
 }
}
function stopMilestone(){
 cancelAnimationFrame(sparkFrame);
 $('goalSparks')?.remove();
 for(const animation of $('milestoneCrown').getAnimations())animation.cancel();
}
function showMilestone(){
 if(displayCount!==milestoneTarget)return;
 stopMilestone();
 if(reducedMotion.matches)return;
 const crown=$('milestoneCrown');
 crown.animate([
  {transform:'translateY(-240%) rotate(-14deg) scale(1.28)',opacity:0,offset:0},
  {transform:'translateY(-155%) rotate(-9deg) scale(1.14)',opacity:1,offset:.34,easing:'ease-in'},
  {transform:'translateY(0) rotate(0deg) scale(1.08,.87)',offset:.64,easing:'ease-out'},
  {transform:'translateY(-20%) rotate(3deg) scale(.98,1.04)',offset:.79,easing:'ease-in'},
  {transform:'translateY(0) rotate(-1deg)',offset:.92},
  {transform:'none'}
 ],{duration:1250});
 const canvas=element('canvas');
 canvas.id='goalSparks';canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 // Use the browser's top layer without taking focus or intercepting clicks.
 if(canvas.showPopover)canvas.popover='manual';
 document.body.append(canvas);
 canvas.showPopover?.();
 const width=canvas.clientWidth,height=canvas.clientHeight;
 const scale=Math.min(2,devicePixelRatio);
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 ctx.scale(scale,scale);
 const particles=[],rect=$('total').getBoundingClientRect();
 const start=performance.now(),size=rect.height/180;
 // Cache the hot centre and amber falloff instead of blurring every spark.
 const flare=element('canvas');
 flare.width=flare.height=64;
 const light=flare.getContext('2d');
 const glow=light.createRadialGradient(32,32,0,32,32,32);
 for(const [stop,color] of [[0,'#fff'],[.12,'#fffde8'],[.24,'#ffdd74ba'],[.48,'#ff9e134d'],[1,'#ff7a0000']])
  glow.addColorStop(stop,color);
 light.fillStyle=glow;light.fillRect(0,0,64,64);
 function glowAt(x,y,r){
  ctx.drawImage(flare,x-r,y-r,r*2,r*2);
 }
 let end=0;
 function burst(x,y,side,count,distance,spread,delay){
  for(let i=0;i<count;i++){
   const angle=((i+Math.random())/count-.58)*spread;
   const energy=Math.random(),reach=distance*(.28+.72*energy);
   const born=delay+Math.random()*.16,life=.82+.38*energy+.18*Math.random();
   end=Math.max(end,born+life);
   const dx=side*Math.cos(angle)*reach,dy=Math.sin(angle)*reach;
   // Shorten steep rays before they would fly off the top or sides.
   const margin=.66+.31*Math.random();
   const fit=Math.min(1,(dx<0?x:width-x)*margin/Math.abs(dx),dy<0?y*margin/-dy:1);
   particles.push({x,y:y+(Math.random()-.5)*14*size,
    dx:dx*fit,dy:dy*fit,
    born,life,drop:Math.min(175*size*life*life,height*.38),lag:.2+.14*Math.random(),
    size:.85+Math.random()*1.35,
    color:['#fffbe2','#ffe338','#ffb62b','#ffdb76'][i%4]});
  }
 }
 // Both ends run along the same arc. The tail starts late, then closes the gap.
 function drawSpark(p,t){
  const tail=t<=p.lag?0:(t-p.lag)/(1-p.lag);
  const opacity=1-t**3;
  ctx.strokeStyle=p.color;
  ctx.beginPath();
  const steps=p.shell?5:10;
  for(let i=0;i<=steps;i++){
   const s=i/steps,u=tail+(t-tail)*s;
   const travel=u*(1.75-.75*u);
   const x=p.x+p.dx*travel,y=p.y+p.dy*travel+p.drop*u*u;
   if(i){
    ctx.lineTo(x,y);
    ctx.globalAlpha=opacity*s*s;
    ctx.lineWidth=p.size*(.25+.75*s)*(1-.6*t);
    ctx.stroke();
    ctx.beginPath();
   }
   ctx.moveTo(x,y);
   if(i===steps)glowAt(x,y,p.size*(p.shell?2.8:3.6)*(1-.45*t));
  }
 }
 // Stagger launches so the first shell opens as the crown lands.
 const compact=width<700;
 const radius=Math.min(width*.135,height*.19,200);
 const rockets=[];
 function launch(from,to,altitude,delay,flight,r,finale=false){
  const x=width*to,y=height*altitude,born=delay+flight;
  rockets.push({from:width*from,x,y,delay,flight,r});
  const count=(compact?48:72)+(finale?24:0);
  for(let i=0;i<count;i++){
   const angle=(i+Math.random()*.65)*2*Math.PI/count;
   const outer=i%3!==0;
   const reach=r*((outer ? .78 : .35)+Math.random()*.24);
   const life=.76+.33*Math.random()+(outer ? .16 : 0)+(finale ? .24 : 0);
   particles.push({x,y,dx:Math.cos(angle)*reach,dy:Math.sin(angle)*reach,
    born,life,lag:finale ? .34 : .27,drop:r*.45*life*life,shell:true,
    size:.95+Math.random()*1.15,color:outer?(i%2?'#ffcb42':'#ffec94'):'#fffbe7'});
   end=Math.max(end,born+life);
  }
 }
 launch(.07,.18,.25,0,.8,radius);
 launch(.93,.82,.23,.13,.86,radius);
 if(!compact){
  launch(.22,.115,.43,.72,.63,radius*.67);
  launch(.78,.885,.39,.86,.68,radius*.72);
 }
 // A second pair climbs inward, followed by a wider four-shell finale.
 launch(.93,.71,.2,1.17,.94,radius*.83);
 launch(.07,.29,.22,1.46,.88,radius*.91);
 launch(.28,.12,.35,2.08,.72,radius*.71);
 launch(.72,.88,.32,2.22,.76,radius*.76);
 launch(.065,.235,.26,2.49,.93,radius*1.18,true);
 launch(.935,.765,.25,2.62,.92,radius*1.22,true);
 function drawRocket(rocket,elapsed){
  const {from,x,y,delay,flight,r}=rocket;
  const t=(elapsed-delay)/flight;
  if(t<0)return;
  if(t>=1){
   const fade=1-(t-1)*flight/.2;
   if(fade>0){ctx.globalAlpha=fade*fade;glowAt(x,y,r*.54)}
   return;
  }
  // The comet slows as it climbs. Its trail follows the same curved path.
  ctx.strokeStyle='#ffda69';
  for(let i=0;i<=16;i++){
   const s=i/16,u=Math.max(0,t-.2*(1-s));
   const px=from+(x-from)*u,py=height+8+(y-height-8)*u*(1.6-.6*u);
   if(i){
    ctx.globalAlpha=s*s;
    ctx.lineWidth=.3+2.1*s;
    ctx.lineTo(px,py);ctx.stroke();
   }
   ctx.beginPath();ctx.moveTo(px,py);
   if(i===16)glowAt(px,py,15);
  }
 }
 let landed=false;
 const reach=Math.min(width*.39,rect.width*.76);
 // Shift the origin and alternate the leading side between waves.
 function counterWave(delay,offset,level,count,power,stagger){
  for(const dir of [-1,1]){
   const x=rect.left+rect.width*(.5+offset*dir);
   const y=rect.top+rect.height*level;
   burst(x,y,dir,compact?Math.round(count*.75):count,reach*power,3.3,delay+Math.max(0,dir*stagger));
  }
 }
 counterWave(0,.31,.51,50,1,0);
 counterWave(1.21,.39,.68,38,.82,.16);
 counterWave(2.06,.26,.35,45,1.08,-.17);
 counterWave(3.05,.34,.57,58,1.15,.07);
 function frame(now){
  const elapsed=(now-start)/1000;
  if(reducedMotion.matches||elapsed>end){canvas.remove();return}
  ctx.clearRect(0,0,width,height);
  if(!landed&&elapsed>=.8){
   landed=true;
   const r=crown.getBoundingClientRect();
   for(const dir of [-1,1])burst(r.left+r.width*(.5+.35*dir),r.bottom,dir,compact?32:42,reach*.86,2.4,.8);
   crown.animate([{filter:'drop-shadow(0 0 20px #fff0a0) brightness(1.8)'},{filter:'drop-shadow(0 0 8px #ffc40066)'}],{duration:600});
  }
  ctx.lineCap='round';
  for(const rocket of rockets)drawRocket(rocket,elapsed);
  for(const p of particles){
   const t=(elapsed-p.born)/p.life;
   if(t<0||t>=1)continue;
   drawSpark(p,t);
  }
  sparkFrame=requestAnimationFrame(frame);
 }
 sparkFrame=requestAnimationFrame(frame);
}
