import {source,parse} from '../scripts/fixture-feed.cjs';

// Only the calendar endpoint runs a Pages Function. Share one lookup per edge.
export async function onRequestGet({request,next,waitUntil}){
 const key=new URL('/_fixture-cache-v1',request.url).href;
 const cache=caches.default;
 try{
  const hit=await cache.match(key);
  if(hit)return hit;
  const res=await fetch(source,{signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error('Fixture source unavailable');
  const games=parse(await res.text());
  const now=Date.now();
  let ttl=6*3600;
  for(const g of games){
   const seconds=(Date.parse(g.kickoff)-now)/1000;
   if(g.started||seconds<=0)ttl=60;
   else if(g.kickoff)ttl=Math.min(ttl,Math.max(1,Math.floor(seconds)));
   else if(g.date===new Date(now+3*3600000).toISOString().slice(0,10))ttl=Math.min(ttl,900);
  }
  const response=Response.json({source,updated:new Date(now).toISOString(),games},
   {headers:{'Cache-Control':'public, max-age='+ttl}});
  waitUntil(cache.put(key,response.clone()));
  return response;
 }catch{
  // Fall through to the static schedule packaged with this deployment.
  return next();
 }
}
