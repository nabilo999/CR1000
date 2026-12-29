'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const readJSON = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

// Only the files that serve.cjs exposes, plus the font licences.
function build() {
  execFileSync(process.execPath, ['scripts/build.cjs'], {cwd: root, stdio: 'inherit'});
  const files = new Map();
  const add = (dest, src = dest) => files.set(dest, src);
  for (const file of ['index.html','archive.css','archive.js','cover.png',
    'anton.woff2','inter.woff2','chakra-petch.woff2','roboto-condensed.woff2',
    'Anton-LICENSE.txt','Inter-LICENSE.txt','chakra-petch-LICENSE.txt','roboto-condensed-LICENSE.txt']) add(file);
  for (let i = 0; i < 10; i++) add('digits/' + i + '.png');
  add('fixtures.json', 'src/fixtures.json');
  for (const {badge} of readJSON('src/fixtures.json').games) {
    if (!/^\d+$/.test(badge)) throw Error('Invalid badge ID');
    add('badges/' + badge + '.png', 'assets/fixtures/' + badge + '.png');
  }
  const clips = readJSON('clips.json');
  for (const {file} of clips) {
    if (!/^clips\/\d{4}\.mp4$/.test(file)) throw Error('Unexpected clip path');
    add(file);
  }
  const bundle = fs.readFileSync(path.join(root, 'archive.js'), 'utf8');
  if (!bundle.includes('const archivePreview=false;')) throw Error('Disable the full preview before release.');
  // Refuse to follow links or publish extra files left over from a prior build.
  for (const dir of ['', 'badges', 'digits', 'clips']) {
    const folder = path.join(output, dir);
    if (!fs.existsSync(folder)) fs.mkdirSync(folder);
    if (!fs.lstatSync(folder).isDirectory()) throw Error('Expected a real directory: ' + folder);
    for (const item of fs.readdirSync(folder, {withFileTypes:true})) {
      if (!dir && item.isDirectory() && ['badges','digits','clips'].includes(item.name)) continue;
      const dest = path.posix.join(dir,item.name);
      if (!item.isFile() || !files.has(dest)) throw Error('Unexpected release file. Review dist/' + dest);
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
    if (dest.startsWith('clips/')) fs.linkSync(from,to);
    else fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);
  }
  if (bytes >= 10e9) throw Error('This release alone reaches the free Hosting storage limit.');
  console.log('Ready in dist/ — ' + files.size + ' files, ' + clips.length + ' clips, ' + bytes + ' bytes.');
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
  const res = await client.get('/projects/' + id + '/billingInfo', {
    headers:{'x-goog-user-project':id}, timeout:20000
  });
  return res.body;
}

function publish(id) {
  // No default deploy target or firebase.json left behind for an accidental push.
  const config = path.join(root,'.cr1000-hosting.json');
  const hosting = {
    site:id, public:'dist',
    headers:[
      {source:'**',headers:[
        {key:'X-Content-Type-Options',value:'nosniff'},
        {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
        {key:'Content-Security-Policy',value:"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"}
      ]},
      {source:'/clips/**',headers:[{key:'Cache-Control',value:'public, max-age=604800'}]},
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

module.exports = {run};
if (require.main === module) run(process.argv[2],process.argv[3]).catch(error => {
  console.error('Stopped: ' + error.message);
  process.exitCode = 1;
});
