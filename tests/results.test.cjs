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
  assert.equal(encounters([sample(12)],[sample('12')]).length,1);
  assert.deepEqual(list.map(m=>[m.same,m.result]),[[true,'W'],[false,'L']]);
});
test('per-map rates weight observations and distinguish missing data',()=>{
  const a=summarize([sample(1),sample(2),sample(3)]),b=summarize([sample(4,2)]);
  assert.deepEqual(percent([a,b],1),{value:75,n:4});
  assert.deepEqual(percent([b],1),{value:0,n:1});
  assert.deepEqual(percent([a],2),{value:null,n:0});
  assert.equal(summarize([]).kd,'–');
});

const teammate=(name,games)=>({name,...summarize(games)});
test('shared wins count once, conflicting sides drop out, pairs need three games',()=>{
 const games=[1,2,3].map(id=>sample(id));
 const roster=[teammate('Ada',[...games,sample(4)]),teammate('Bo',[...games,sample(4,2)])];
 const team=MatchForm.teamHistory(roster);
 assert.deepEqual(percent(roster,1),{value:100,n:3});
 assert.equal(team.played,3);
 assert.deepEqual(team.duo.ids,['1','2','3']);
 assert.equal(MatchForm.teamHistory(roster,2).duo,undefined);
});
test('map comparisons ignore vetoed maps, incomplete scores, thin samples and missing ratings',()=>{
 const games=(map,team,n)=>Array.from({length:n},(_,i)=>({...sample(map+'-'+i,team),map_id:map}));
 const side=team=>[teammate('One',[...games(1,team,6),...games(2,team,5),...games(3,team,3)])];
 const room={map_pool:[1,2,3,4],map_bans:[{map_id:1}]};
 const {best,rows,sides}=MatchForm.comparison(room,[side(1),side(2)]);
 assert.equal(best.id,2);
 assert.equal(rows[2].difference,null);
 assert.equal(rows[3].records[0].value,null);
 assert.equal(sides[1].elo,null);
 assert.equal(MatchForm.comparison(room,[side(1),side(2)],5).best,undefined);
 assert.equal(summarize([{...sample(5),score_1:null},null]).n,0);
 assert.equal(summarize([{...sample(7),kills:null}]).kd,'–');
 assert.equal(MatchForm.formChange([{elo_change:12},{elo_change:-9}]),3);
 assert.equal(MatchForm.formChange([{}]),null);
});
