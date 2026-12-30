'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const readJSON = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

// Only the files that serve.cjs exposes, plus the font licences.
function build(mediaOrigin='') {
  if(mediaOrigin && (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/.test(mediaOrigin) || new URL(mediaOrigin).origin!==mediaOrigin))
    throw Error('Use a bare HTTPS media origin.');
  const output=path.join(root,mediaOrigin?'pages-dist':'dist');
  execFileSync(process.execPath, ['scripts/build.cjs',...(mediaOrigin?['--frontend-only']:[])], {cwd: root, stdio: 'inherit'});
  const files = new Map();
  const add = (dest, src = dest) => files.set(dest, src);
  for (const file of ['index.html','archive.css','archive.js','cover.png',
    'anton.woff2','inter.woff2','chakra-petch.woff2','roboto-condensed.woff2',
    'Anton-LICENSE.txt','Inter-LICENSE.txt','chakra-petch-LICENSE.txt','roboto-condensed-LICENSE.txt']) add(file);
  for (let i = 0; i < 10; i++) add('digits/' + i + '.png');
  for(const name of ['stats','arcade','about','trophies']) add('features/'+name+'.js');
  for(const [dir,pattern] of [['crests',/^[a-z0-9]+\.png$/],['trophies',/^[\w-]+\.webp$/]]) {
    for(const file of fs.readdirSync(path.join(root,'assets',dir)))
      if(pattern.test(file)) add(dir+'/'+file,'assets/'+dir+'/'+file);
  }
  add('fixtures.json', 'src/fixtures.json');
  for (const {badge} of readJSON('src/fixtures.json').games) {
    if (!/^\d+$/.test(badge)) throw Error('Invalid badge ID');
    add('badges/' + badge + '.png', 'assets/fixtures/' + badge + '.png');
  }
  const clips = mediaOrigin ? [] : readJSON('clips.json');
  for (const {file} of clips) {
    if (!/^clips\/\d{4}\.mp4$/.test(file)) throw Error('Unexpected clip path');
    add(file);
  }
  const bundle = fs.readFileSync(path.join(root, 'archive.js'), 'utf8');
  if (!bundle.includes('const archivePreview=false;')) throw Error('Disable the full preview before release.');
  const player = bundle.replace('const mediaOrigin="";','const mediaOrigin='+JSON.stringify(mediaOrigin)+';');
  const version = require('node:crypto').createHash('sha256').update(player).digest('hex').slice(0,16);
  // Refuse to follow links or publish extra files left over from a prior build.
  const dirs=['badges','digits','features','crests','trophies'];
  if(!mediaOrigin)dirs.push('clips');
  for (const dir of ['', ...dirs]) {
    const folder = path.join(output, dir);
    if (!fs.existsSync(folder)) fs.mkdirSync(folder);
    if (!fs.lstatSync(folder).isDirectory()) throw Error('Expected a real directory: ' + folder);
    for (const item of fs.readdirSync(folder, {withFileTypes:true})) {
      if (!dir && item.isDirectory() && dirs.includes(item.name)) continue;
      const dest = path.posix.join(dir,item.name);
      if (!dir && mediaOrigin && item.isFile() && ['_headers','404.html'].includes(dest)) continue;
      if (!item.isFile() || !files.has(dest)) throw Error('Unexpected release file. Review ' + path.join(output,dest));
    }
  }
  let bytes = 0;
  for (const [dest,src] of files) {
    const from = path.join(root,src), to = path.join(output,dest);
    const stat = fs.lstatSync(from);
    if (!stat.isFile() || !stat.size || stat.size >= 2e9) throw Error('Invalid Hosting asset: ' + src);
    bytes += stat.size;
    // Never write through an existing link. Hard links avoid a second 3.5 GB copy.
    if (fs.existsSync(to)) fs.unlinkSync(to);
    if(mediaOrigin && dest==='archive.js'){
      if(!bundle.includes('const mediaOrigin="";')) throw Error('Missing player configuration');
      fs.writeFileSync(to,player,{flag:'wx'});
    }else if(mediaOrigin && dest==='index.html'){
      const html=fs.readFileSync(from,'utf8');
      if(!html.includes('src="/archive.js"')) throw Error('Missing player script');
      fs.writeFileSync(to,html.replace('src="/archive.js"','src="/archive.js?v='+version+'"'),{flag:'wx'});
    }else if (dest.startsWith('clips/')) fs.linkSync(from,to);
    else fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);
  }
  if (bytes >= 10e9) throw Error('This release alone reaches the free Hosting storage limit.');
  if(mediaOrigin){
    const headers=securityHeaders(mediaOrigin);
    const rules=['/*',...headers.map(h=>'  '+h.key+': '+h.value)];
    for(const dir of ['crests','trophies','digits','badges'])rules.push('/'+dir+'/*','  Cache-Control: public, max-age=604800');
    rules.push('/fixtures.json','  Cache-Control: no-cache');
    fs.writeFileSync(path.join(output,'_headers'),rules.join('\n')+'\n');
    fs.writeFileSync(path.join(output,'404.html'),'<!doctype html><a href="/">Return to CR1000</a>');
  }
  console.log('Ready in '+path.basename(output)+'/ — ' + files.size + ' assets, ' + clips.length + ' local clips, ' + bytes + ' bytes.');
}
function securityHeaders(origin=''){
  return [
    {key:'X-Content-Type-Options',value:'nosniff'},
    {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
    {key:'Content-Security-Policy',value:"default-src 'self'; media-src 'self'"+(origin?' '+origin:'')+(origin==='https://media.cr1000.me'?"; connect-src 'self' https://media.cr1000.me/usage":"")+"; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"}
  ];
}

function validateProject(id) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(id))
    throw Error('Provide a Firebase project ID, for example npm run check-plan -- my-project-id');
}

function requireUnbilled(id, info) {
  if (info?.projectId !== id || info.name !== 'projects/' + id + '/billingInfo' ||
      info.billingEnabled !== false || (info.billingAccountName !== undefined && info.billingAccountName !== '')) {
    throw Error('Deployment blocked. Expected a verified Spark project with no linked billing account.');
  }
}

async function billingInfo(id) {
  // Use the pinned CLI's local sign-in for a read-only Cloud Billing request.
  // Do not call its billing setup helper, which can enable services.
  const auth = require('firebase-tools/lib/auth');
  const {requireAuth} = require('firebase-tools/lib/requireAuth');
  const {Client} = require('firebase-tools/lib/apiv2');
  const account = auth.selectAccount(undefined,root);
  if (!account || process.env.FIREBASE_TOKEN) throw Error('Use npm run login with a local Firebase account and no FIREBASE_TOKEN.');
  const options = {project:id,projectRoot:root};
  auth.setActiveAccount(options,account);
  await requireAuth(options);
  const client = new Client({urlPrefix:'https://cloudbilling.googleapis.com',apiVersion:'v1'});
  // Use the signed-in CLI's API quota. The target Spark project need not
  // enable Cloud Billing API just to verify its own billing status.
  const res = await client.get('/projects/' + id + '/billingInfo', {timeout:20000});
  return res.body;
}

function publish(id) {
  // No default deploy target or firebase.json left behind for an accidental push.
  const config = path.join(root,'.cr1000-hosting.json');
  const hosting = {
    site:id, public:'dist',
    headers:[
      {source:'**',headers:securityHeaders()},
      {source:'/@(crests|trophies|digits|badges)/**',headers:[{key:'Cache-Control',value:'public, max-age=604800'}]},
      {source:'/clips/**',headers:[
        {key:'Cache-Control',value:'public, max-age=2592000'},
        {key:'Cross-Origin-Resource-Policy',value:'same-origin'}
      ]},
      {source:'**/*.@(js|css|html|json)',headers:[{key:'Cache-Control',value:'no-cache'}]}
    ]
  };
  fs.writeFileSync(config,JSON.stringify({hosting}),{flag:'wx'});
  try {
    execFileSync(process.execPath,['--use-system-ca',require.resolve('firebase-tools/lib/bin/firebase.js'),
      'deploy','--config',config,'--project',id,'--only','hosting','--non-interactive'],
      {cwd:root,stdio:'inherit'});
  } finally {
    fs.unlinkSync(config);
  }
}

async function run(action,id,ops={build,billingInfo,publish}) {
  if (action === 'build') return ops.build();
  if (!['check','deploy'].includes(action)) throw Error('Use build, check or deploy.');
  validateProject(id);
  if (action === 'deploy') ops.build();
  requireUnbilled(id, await ops.billingInfo(id));
  console.log('Verified ' + id + ' has no linked billing account.');
  if (action === 'deploy') return ops.publish(id);
}

module.exports = {run,build};
if (require.main === module) run(process.argv[2],process.argv[3]).catch(error => {
  console.error('Stopped: ' + error.message);
  process.exitCode = 1;
});
