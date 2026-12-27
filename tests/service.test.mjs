import test from 'node:test';
import assert from 'node:assert/strict';
import service from '../service/worker.js';
const get=(path,options)=>service.fetch(new Request('https://example.test'+path,options),{});
test('the service exposes no account, sharing or suggestion endpoints',async()=>{
 for(const route of ['/login','/verified','/connect','/styles','/vote','/style','/reply','/board','/idea','/me','/remove']){
   assert.equal((await get(route)).status,404);
   assert.equal((await get(route,{method:'POST'})).status,405);
 }
 const policy=await (await get('/privacy')).text();
 assert.match(policy,/FACEIT/);
 assert.doesNotMatch(policy,/openid|\/login/i);
});
test('reaction URL serves a GIF and rejects path changes',async()=>{
 const gif=await get('/gif/2.gif');
 assert.equal(gif.headers.get('Content-Type'),'image/gif');
 assert.match(Buffer.from(await gif.arrayBuffer()).subarray(0,6).toString(),/^GIF8/);
 assert.equal((await get('/gif/999.gif')).status,404);
});
