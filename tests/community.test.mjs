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
  const env={DB:{prepare(sql){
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
  return {call,request,db};
}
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
  assert.equal((await call('/replies/'+idea))[0].name,'Bravo');
  await call('/vote',1,{idea,vote:false});
  assert.equal((await call('/board'))[0].votes,0);
  await call('/remove',0);
  assert.deepEqual(await call('/board'),[]);
  assert.deepEqual(await call('/replies/'+idea),[]);
  assert.equal((await request('/me',0)).status,401);
  assert.equal((await call('/me',1)).name,'Bravo');
});
