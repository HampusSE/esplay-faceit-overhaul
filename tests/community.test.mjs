import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import worker from '../service/worker.js';

// Exercise the real SQL and Worker handlers with disposable data and no network.
function setup(t) {
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec('PRAGMA foreign_keys=ON');
  db.exec(readFileSync(new URL('../service/schema.sql',import.meta.url),'utf8'));
  const env={DB:{batch:stmts=>stmts.map(stmt=>stmt.run()),prepare(sql){
    const s=db.prepare(sql);
    function statement(...args) {
      return {
        bind:statement,first:()=>s.get(...args),
        all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})
      };
    }
    return statement();
  }}};
  const users=['Alpha','Bravo'].map((name,i)=>{
    const token=randomUUID()+randomUUID();
    db.prepare('INSERT INTO members(id,name,auth,expires) VALUES (?,?,?,unixepoch()+500)').run(i+1,name,createHash('sha256').update(token).digest('hex'));
    return token;
  });
  async function request(path,index,payload={}) {
    const body=JSON.stringify(payload);
    const options=index===undefined ? {} : {method:'POST',headers:{
      'Content-Length':String(Buffer.byteLength(body)),'Content-Type':'application/json',Authorization:'Bearer '+users[index]
    },body};
    return worker.fetch(new Request('https://example.test'+path,options),env);
  }
  async function call(...args) {
    const response=await request(...args);
    assert.equal(response.status,200,args[0]);
    return response.json();
  }
  return {call,request,db,env};
}
test('Steam consent pairs the initiating browser once and keeps the access key out of HTML',async t=>{
  const {env}=setup(t);
  const proof=randomUUID()+randomUUID();
  const challenge=createHash('sha256').update(proof).digest('hex');
  const call=(url,options)=>worker.fetch(new Request(url,options),env);
  const start=await call('https://example.test/login?player=Charlie&challenge='+challenge);
  const destination=new URL(start.headers.get('Location'));
  assert.equal(destination.origin,'https://steamcommunity.com');
  const url=new URL(destination.searchParams.get('openid.return_to'));
  const steamID='https://steamcommunity.com/openid/id/76561197960265729';
  const fields={ns:'http://specs.openid.net/auth/2.0',mode:'id_res',op_endpoint:'https://steamcommunity.com/openid/login',
    claimed_id:steamID,identity:steamID,return_to:url.href,assoc_handle:'sample',
    response_nonce:new Date().toISOString().slice(0,19)+'Z'+randomUUID(),signed:'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle'};
  for(const [k,v] of Object.entries(fields))url.searchParams.set('openid.'+k,v);
  let matched=false;
  t.mock.method(globalThis,'fetch',async target=>{
    if(target===fields.op_endpoint)return new Response('is_valid:true\n');
    assert.equal(new URL(target).origin,'https://esplay.com');
    return Response.json({id:3,username:'Charlie',steamid:matched?1:2});
  });
  assert.match(await (await call(url)).text(),/Verification failed/);
  matched=true;
  const html=await (await call(url)).text();
  const ticket=/data-ticket="([^"]+)"/.exec(html)?.[1];
  assert.ok(ticket);
  assert.match(await (await call(url)).text(),/Verification failed/);
  const redeem=proof=>call('https://example.test/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket,proof})});
  assert.equal((await redeem(randomUUID()+randomUUID())).status,401);
  const me=await (await redeem(proof)).json();
  assert.equal(me.name,'Charlie');
  assert.equal(me.key.length,72);
  assert.ok(!html.includes(me.key));
  assert.equal((await redeem(proof)).status,401);
  const res=await call('https://example.test/me',{method:'POST',headers:{Authorization:'Bearer '+me.key}});
  assert.equal((await res.json()).name,'Charlie');
});
test('style sharing is opt-in and unpublishing is reversible',async t=>{
  const {call,request,db}=setup(t);
  const style={banner:'ember',effect:'glow',publish:true};
  assert.deepEqual(await call('/styles'),[]);
  assert.equal((await request('/style',0,{...style,banner:'invalid'})).status,400);
  await call('/style',0,style);
  assert.deepEqual(await call('/styles'),[{name:'Alpha',banner:'ember',effect:'glow'}]);
  await call('/style',0,{...style,publish:false});
  assert.deepEqual(await call('/styles'),[]);
  db.exec('UPDATE members SET expires=0 WHERE id=1');
  assert.equal((await request('/style',0,style)).status,401);
});
test('board tracks one vote per person, replies, post cooldown and cascading deletion',async t=>{
  const {call,request}=setup(t);
  assert.equal((await request('/idea',0,{message:'https://example.com/'})).status,400);
  await call('/idea',0,{message:'Add a chart'});
  assert.equal((await request('/idea',0,{message:'Another chart'})).status,429);
  const idea=(await call('/board'))[0].id;
  await call('/reply',1,{idea,message:'Which chart?'});
  for(let i=0;i<2;i++)await call('/vote',1,{idea,vote:true});
  const [record]=await call('/board');
  assert.equal(record.votes,1);
  assert.equal(record.comments,1);
  assert.deepEqual((await call('/me',1)).votes,[idea]);
  assert.deepEqual((await call('/me',0)).votes,[]);
  assert.ok(!('owner' in record));
  assert.equal((await call('/replies/'+idea))[0].name,'Bravo');
  await call('/vote',1,{idea,vote:false});
  assert.deepEqual((await call('/me',1)).votes,[]);
  assert.equal((await call('/board'))[0].votes,0);
  await call('/remove',0);
  assert.deepEqual(await call('/board'),[]);
  assert.deepEqual(await call('/replies/'+idea),[]);
  assert.equal((await request('/me',0)).status,401);
  assert.equal((await call('/me',1)).name,'Bravo');
});
