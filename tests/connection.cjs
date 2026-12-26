// Run the actual extension with a local fake OpenID return and no external network.
// The Worker side of the handshake is separately tested with SQLite in community.test.mjs.
const {chromium}=require('playwright');
const {randomUUID,createHash}=require('node:crypto');
const path=require('node:path');
const assert=require('node:assert/strict');

async function run(){
 const dir=path.resolve(__dirname,'../extension');
 const context=await chromium.launchPersistentContext('',{
  executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),
  headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir],viewport:{width:1366,height:850}
 });
 try {
  let challenge;
  const ticket=randomUUID(),key=randomUUID()+randomUUID();
  await context.route(/^https?:/,async route=>{
    const req=route.request();
    const url=new URL(req.url());
    if(url.origin!=='https://overtime-esplay.seeberghampus.workers.dev')return route.abort();
    if(url.pathname==='/board')return route.fulfill({json:[]});
    if(url.pathname==='/verified'){
      return route.fulfill({contentType:'text/html',body:'<h1>Steam verified</h1><p id="pair" data-ticket="'+ticket+'" data-challenge="'+challenge+'">Connecting…</p>'});
    }
    return route.abort();
  });
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  // The initial navigation from chrome.tabs.create can precede Playwright routing.
  await worker.evaluate(({ticket,key})=>{
    chrome.tabs.create=async({url})=>{globalThis.testUrl=url;return {id:123}};
    globalThis.fetch=async (url,opts)=>{
      if(url.endsWith('/board'))return Response.json([{id:7,name:'Another',message:'Map samples',votes:1,comments:0}]);
      if(url.endsWith('/me'))return Response.json({name:'Sample',votes:[7]});
      if(!url.endsWith('/connect'))throw Error('Unexpected request');
      const data=JSON.parse(opts.body);
      if(data.ticket!==ticket)throw Error('Unexpected ticket');
      globalThis.testProof=data.proof;
      return Response.json({name:'Sample',key});
    };
  },{ticket,key});
  const pop=await context.newPage(); pop.setDefaultTimeout(7500);
  await pop.goto(new URL('/popup.html',worker.url()).href);
  await pop.locator('#lang').selectOption('en');
  await pop.locator('nav button').last().click();
  const field=pop.locator('main input[type=text]');
  await field.fill('Sample'); await field.blur();
  await pop.locator('main .main').click();
  await pop.locator('main .main:enabled').waitFor();
  const start=new URL(await worker.evaluate(()=>globalThis.testUrl));
  assert.equal(start.pathname,'/login');
  challenge=start.searchParams.get('challenge');
  assert.match(challenge,/^[a-f0-9]{64}$/);
  const page=await context.newPage();page.setDefaultTimeout(8500);
  const url=new URL('/verified?state=test',start);
  await page.goto(url.href);
  await page.getByText('Verified as Sample',{exact:false}).waitFor();
  const proof=await worker.evaluate(()=>globalThis.testProof);
  assert.equal(createHash('sha256').update(proof).digest('hex'),challenge);
  assert.ok(!(await page.content()).includes(key));
  assert.equal(new URL(page.url()).search,'');
  await pop.reload();
  await pop.locator('nav button').last().click();
  await pop.getByText('Sample · Verified').waitFor();
  await pop.getByRole('button',{name:/Unvote/}).waitFor();
  await pop.getByText('Disconnect',{exact:true}).click();
  await pop.getByText('Verify with Steam',{exact:true}).waitFor();
  await pop.getByText('Map samples',{exact:true}).waitFor();
  assert.equal(await pop.locator('article button').count(),1);
  console.log('Connection, callback, session, popup refresh and disconnect passed in an isolated browser');
 } finally {await context.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
