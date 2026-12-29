'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {run} = require('./hosting.cjs');

const id = 'cr1000-test';
const free = {projectId:id,name:'projects/'+id+'/billingInfo',billingEnabled:false};
function mock(info) {
  const calls = [];
  return {
    calls,
    build:()=>calls.push('build'),
    billingInfo:async project=>{
      calls.push('check '+project);
      if (info instanceof Error) throw info;
      return info;
    },
    publish:project=>calls.push('deploy '+project)
  };
}
for (const [label,info] of Object.entries({
  'paid project': {...free,billingEnabled:true,billingAccountName:'billingAccounts/test'},
  'linked but closed billing account': {...free,billingAccountName:'billingAccounts/test'},
  'missing status': {...free,billingEnabled:undefined},
  'non-boolean status': {...free,billingEnabled:'false'},
  'different project': {...free,projectId:'another-project'},
  'mismatched resource': {...free,name:'projects/another-project/billingInfo'},
  'empty response': null,
  'network failure': new Error('Unavailable')
})) {
  test('block deployment on '+label, async()=>{
    const ops = mock(info);
    await assert.rejects(run('deploy',id,ops));
    assert.deepEqual(ops.calls,['build','check '+id]);
  });
}
test('missing project never falls back to the last CLI project',async()=>{
  const ops = mock(free);
  await assert.rejects(run('deploy',undefined,ops));
  assert.deepEqual(ops.calls,[]);
});
test('plan check alone cannot upload',async()=>{
  const ops = mock(free);
  await run('check',id,ops);
  assert.deepEqual(ops.calls,['check '+id]);
});
test('only publish to the same verified unlinked project',async()=>{
  const ops = mock({...free,billingAccountName:''});
  await run('deploy',id,ops);
  assert.deepEqual(ops.calls,['build','check '+id,'deploy '+id]);
});
