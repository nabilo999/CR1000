// First party, opt-in. Never block a navigation, video, or the rest of the bundle.
const usage=(()=>{
 const off={tab(){},clip(){}};
 if(mediaOrigin!=='https://media.cr1000.me'||!['https://cr1000.me','https://www.cr1000.me'].includes(location.origin))return off;
 try{
  const el=id=>document.getElementById(id);
  const key='cr1000.usage.v1', lifetime=90*86400000;
  if(navigator.webdriver||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return off;
  if(new URLSearchParams(location.search).get('analytics')==='off')localStorage.setItem(key,'off');
  const clock=()=>performance.now();
  let id='',expires=0,tab='',last=clock(),activeUntil=last+30000,ms=0,engaged=false,dirty=false;
  let visible=!document.hidden;
  const playing=new Set(),loads=new WeakMap();
  function sync(){
   const saved=localStorage.getItem(key)||'';
   const [token,until]=saved.split('.');
   expires=Number(until);
   id=/^[a-f0-9]{32}$/.test(token)&&expires>Date.now()?token:'';
   if(!id&&saved&&saved!=='off')localStorage.removeItem(key);
   el('usageChoice').hidden=!!id||saved==='off';
   el('usageInfo').hidden=false;
   el('usageToggle').textContent=id?'Turn analytics off':'Allow analytics';
   ms=0;last=clock();activeUntil=last+30000;engaged=false;dirty=!!id;
  }
  function choose(yes){
   try{
    localStorage.setItem(key,yes?crypto.randomUUID().replaceAll('-','')+'.'+(Date.now()+lifetime):'off');
    sync();flush();
   }catch{ id=''; }
  }
  function tick(){
   const now=clock();
   for(const p of playing)if(!p.isConnected||p.paused||p.ended)playing.delete(p);
   const end=playing.size?now:Math.min(now,activeUntil);
   if(visible&&id)ms+=Math.max(0,Math.min(30000,end-last));
   last=now;
  }
  function flush(extra={}){
   tick();
   if(!id||!tab||!visible||(!dirty&&ms<1&&!extra.outcome))return;
   if(Date.now()>=expires){id='';choose(false);return}
   const body=JSON.stringify({id,tab,ms:Math.min(60000,Math.floor(ms)),engaged,...extra});
   ms=0;dirty=false;
   try{
    fetch(mediaOrigin+'/usage',{method:'POST',body,keepalive:true,credentials:'omit',
     referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'}).catch(()=>{});
   }catch{}
  }
  function visibility(show){
   if(show===visible)return;
   if(!show)flush();
   visible=show;last=clock();
   if(show){activeUntil=last+30000;dirty=true;flush()}
  }
  function activity(e){
   if(!visible||!id||!e.isTrusted||e.target?.closest?.('#usageChoice,#usageInfo,.tabs,.brand'))return;
   tick();activeUntil=last+30000;
   if(!engaged){engaged=true;dirty=true}
  }
  sync();
  el('usageYes').onclick=()=>choose(true);
  el('usageNo').onclick=()=>choose(false);
  el('usageToggle').onclick=()=>choose(!id);
  window.addEventListener('storage',e=>{if(!e.key||e.key===key)sync()});
  for(const event of ['pointerdown','keydown','wheel','touchmove'])document.addEventListener(event,activity,{passive:true,capture:true});
  document.addEventListener('visibilitychange',()=>visibility(!document.hidden));
  window.addEventListener('pagehide',()=>visibility(false));
  window.addEventListener('pageshow',e=>{if(e.persisted){sync();visibility(!document.hidden)}});
  for(const type of ['playing','pause','waiting','ended','emptied','error']){
   document.addEventListener(type,e=>{
    const p=e.target,load=loads.get(p);
    if(!load)return;
    tick();
    if(type==='playing')playing.add(p);else playing.delete(p);
    if(load.done||!p.hasAttribute('src')||(type!=='playing'&&!(type==='error'&&p.error)))return;
    load.done=true;
    if(!visible||!id)return;
    engaged=true;
    flush({outcome:type==='playing'?'play':'fail',goal:load.goal});
   },true);
  }
  setInterval(()=>{if(visible&&id)flush()},20000);
  return {
   tab(next){
    if(tab===next)return;
    flush();tab=next;ms=0;engaged=false;dirty=true;activeUntil=clock()+30000;
    flush();
   },
   clip(p,goal){tick();playing.delete(p);loads.set(p,{goal,done:false})}
  };
 }catch{return off}
})();
