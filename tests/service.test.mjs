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

test('the public homepage links to the correct store item without scripts', async () => {
  const response = await get('/');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Content-Type'), /^text\/html/);
  assert.doesNotMatch(response.headers.get('X-Robots-Tag') || '', /noindex/i);
  const html = await response.text();
  assert.match(html, /<title>[^<]*Esplay[^<]*Overtime/i);
  assert.ok(html.includes('href="https://chromewebstore.google.com/detail/pphgkhnfckbojdlagldclglaokjhhmlg"'));
  assert.ok(html.includes('rel="canonical" href="https://overtime-esplay.seeberghampus.workers.dev/"'));
  assert.doesNotMatch(html, /noindex|<script/i);
});

test('the sitemap lists just the canonical Overtime homepage', async () => {
  const response = await get('/sitemap.xml');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Content-Type'), /^application\/xml/);
  const xml = await response.text();
  assert.deepEqual(xml.match(/<loc>[^<]+<\/loc>/g), ['<loc>https://overtime-esplay.seeberghampus.workers.dev/</loc>']);
  const head = await get('/sitemap.xml', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.body, null);
  assert.equal((await get('/sitemap.xml', { method: 'POST' })).status, 405);
});
