const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');

function createWorker(profile){
  const calls=[];
  const cleared=[];
  let receive,install;
  const chrome={
    storage:{
      local:{remove:keys=>cleared.push(...keys)},
      session:{remove:key=>cleared.push(key)}
    },
    runtime:{
    onInstalled:{addListener:fn=>{install=fn}},id:'test',getURL:s=>'chrome-extension://test/'+s,
    onMessage:{addListener:fn=>{receive=fn}}
  }};
  const context=vm.createContext({
    AbortSignal,chrome,Overtime:{origin:'https://example.test'},importScripts:()=>{},
    fetch:async(url,params)=>{
      calls.push({url,params});
      return Response.json({payload:[profile]});
    }
  });
  vm.runInContext(readFileSync(join(__dirname,'../extension/background.js'),'utf8'),context);
  const send=message=>new Promise(resolve=>receive(message,{id:'test',url:'https://esplay.com/'},resolve));
  return {calls,send,install,cleared};
}
const id='76561197960265729';
const faceit={type:'faceit',id};
test('FACEIT only displays matched profiles with a rating',async()=>{
  for(const game of [{game_id:id},{game_id:id,skill_level:1},{game_id:id,faceit_elo:1234},{game_id:'other',skill_level:4,faceit_elo:1234}]){
    const worker=createWorker({nickname:'Example',games:{cs2:game}});
    assert.equal((await worker.send(faceit)).value,null);
  }
});
test('repeated FACEIT requests share one cookie-free lookup',async()=>{
  const worker=createWorker({nickname:'Example',games:{cs2:{game_id:id,skill_level:6,faceit_elo:1250}}});
  const [a,b]=await Promise.all([worker.send(faceit),worker.send(faceit)]);
  assert.equal(a.value.level,6);
  assert.equal(b.value.elo,1250);
  assert.equal(worker.calls.length,1);
  assert.equal(worker.calls[0].params.credentials,'omit');
  assert.equal(worker.calls[0].params.referrerPolicy,'no-referrer');
});
test('upgrade clears only retired account keys and never contacts the service',async()=>{
  const worker=createWorker();
  await worker.install();
  assert.deepEqual(worker.cleared.sort(),['community','member','pending','session','sessionExpiry','votes']);
  assert.equal(worker.calls.length,0);
});
test('retired posting commands never reach the network',async()=>{
  const worker=createWorker();
  const response=await worker.send({type:'write',route:'/idea',body:{message:'example'}});
  assert.ok(response.error);
  assert.equal(worker.calls.length,0);
});
