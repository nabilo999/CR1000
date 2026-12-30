'use strict';
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const ssh=['-o','BatchMode=yes','-o','ConnectTimeout=12','-o','StrictHostKeyChecking=yes',
 '-o','UserKnownHostsFile=.tools/oci_known_hosts','-F','.tools/analytics-ssh.conf','cr1000-analytics'];
const data=JSON.parse(execFileSync('ssh',[...ssh,
 'sudo -u cr1000stats python3 -B /opt/cr1000-stats/report.py'],
 {cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}));
if(!data.periods?.[30]?.tabs||!data.generated)throw Error('Missing analytics snapshot');
const dir=path.join(root,'work','analytics');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'CR1000.html'),
 fs.readFileSync(path.join(__dirname,'report.html'),'utf8').replace('/*SNAPSHOT*/null',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
console.log('Saved private CR1000 report at '+new Date(data.generated*1000).toISOString());
