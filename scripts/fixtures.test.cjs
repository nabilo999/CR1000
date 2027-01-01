const test=require('node:test');
const assert=require('node:assert/strict');
const {parse}=require('./fixture-feed.cjs');
const source=require('node:fs').readFileSync(require.resolve('../src/fixtures.js'),'utf8');
const state=require('node:vm').runInNewContext(source+'\nfixtureState');
const kickoff='2027-01-07T16:30:00.000Z',start=Date.parse(kickoff);

test('scheduled kickoff works offline without preview mode or a Google link',()=>{
 const g={kickoff};
 assert.equal(state(g,0,start-1),'upcoming');
 assert.equal(state(g,0,start),'live');
 assert.equal(state(g,0,start+120*60000),'ended');
 assert.equal(state({date:'2027-01-07',kickoff:null},0,start),'upcoming');
});

test('feed respects delays, extra time and full time',()=>{
 const now=start+130*60000;
 const game={id:123,opponent:{id:1,name:'Test'},home:{id:101918},away:{id:1},
  tournament:{name:'Cup'},notStarted:true,status:{utcTime:kickoff,started:false}};
 function read(){
  const fixtures={allFixtures:{fixtures:[game]}};
  const props={pageProps:{fallback:{'team-101918':{fixtures}}}};
  return parse('<script id="__NEXT_DATA__">'+JSON.stringify({props})+'</script>');
 }
 assert.equal(state(read()[0],start+1000,start+2000),'upcoming');
 game.status.started=true;
 assert.equal(state(read()[0],now,now),'live');
 game.status.finished=true;
 assert.deepEqual(read(),[]);
});
