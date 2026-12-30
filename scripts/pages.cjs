'use strict';
const {build}=require('./hosting.cjs');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const clips=require('../clips.json');
const root=path.resolve(__dirname,'..');
async function main(args){
  const publish=args[0]==='--deploy';
  const [media,project,site]=args.slice(publish?1:0);
  if(!media)throw Error('Supply the HTTPS clip origin.');
  build(media);
  if(!publish)return;
  if(!/^[a-z0-9][a-z0-9-]{0,56}$/.test(project||'')||!/^https:\/\/[a-z0-9.-]+$/.test(site||'')||new URL(site).origin!==site)
    throw Error('Supply the Pages project name and actual destination origin.');
  // Check real cross-origin requests before replacing production.
  for(const origin of new Set([site,'https://'+project+'.pages.dev'])){
    for(const clip of [clips[0],clips.at(-1)]){
      const response=await fetch(media+'/'+clip.file,{
        headers:{Origin:origin,Range:'bytes=0-31'},redirect:'error',signal:AbortSignal.timeout(15000)
      });
      if(response.status!==206||response.headers.get('access-control-allow-origin')!==origin||
        response.headers.get('content-type')!=='video/mp4'||!/^bytes 0-31\/\d+$/.test(response.headers.get('content-range'))||
        (await response.arrayBuffer()).byteLength!==32)throw Error('Media check failed for '+clip.file+' from '+origin);
    }
  }
  execFileSync(process.execPath,['--use-system-ca',path.join(root,'node_modules/wrangler/bin/wrangler.js'),
    'pages','deploy','pages-dist','--project-name',project,'--branch','main'],{cwd:root,stdio:'inherit'});
}
main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
