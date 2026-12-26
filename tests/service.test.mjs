import test from 'node:test';
import assert from 'node:assert/strict';
import service from '../service/worker.js';
const get=(path,options)=>service.fetch(new Request('https://example.test'+path,options),{});
test('no account write without verification',async()=>{
 for(const path of ['/vote','/style','/reply','/remove','/idea'])assert.equal((await get(path,{method:'POST'})).status,401);
});
test('invalid OpenID assertion is rejected before use',async()=>{
 const page=await get('/verified?player=User&openid.mode=id_res');
 assert.match(await page.text(),/Verification failed/);
});
test('reaction URL serves a GIF and rejects path changes',async()=>{
 const gif=await get('/gif/2.gif');
 assert.equal(gif.headers.get('Content-Type'),'image/gif');
 assert.match(Buffer.from(await gif.arrayBuffer()).subarray(0,6).toString(),/^GIF8/);
 assert.equal((await get('/gif/999.gif')).status,404);
});
