const test=require('node:test');
const assert=require('node:assert/strict');
require('../extension/results.js');
const {summarize,encounters,percent}=MatchForm;
const sample=(id,team=1,score_1=13,score_2=7)=>({id,team,score_1,score_2,kills:20,deaths:10,map_id:1});
test('recent form deduplicates results and caps at 30',()=>{
  const results=summarize([sample('a'),sample('a'),...Array.from({length:34},(_,i)=>sample('m'+i))]);
  assert.equal(results.n,30);
  assert.equal(results.kills,'20.0');
  assert.equal(results.win,'100%');
  assert.equal(results.kd,'2.00');
  assert.equal(results.kr,'1.00');
  assert.equal(results.streak,30);
  assert.equal(results.best,'1');
});
test('team perspective, streak, draws and incomplete games',()=>{
  const r=summarize([sample(1,2),sample(2,2),sample(3,1,12,12),sample(4,1,0,0),sample(5)]);
  assert.deepEqual(r.history,['L','L','D','W']);
  assert.equal(r.streak,2);
  assert.equal(r.win,'25%');
});
test('encounters use actual teams and the viewer’s score',()=>{
  const list=encounters([sample('a'),sample('b',2),sample('c')],[sample('a'),sample('b'),sample('d')]);
  assert.deepEqual(list.map(m=>[m.same,m.result]),[[true,'W'],[false,'L']]);
});
test('per-map rates weight observations and distinguish missing data',()=>{
  const a=summarize([sample(1),sample(2),sample(3)]),b=summarize([sample(4,2)]);
  assert.deepEqual(percent([a,b],1),{value:75,n:4});
  assert.deepEqual(percent([b],1),{value:0,n:1});
  assert.deepEqual(percent([a],2),{value:null,n:0});
  assert.equal(summarize([]).kd,'—');
});
