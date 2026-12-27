// A network-isolated room fixture. No Esplay data, sessions or account actions.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');

async function rooms(){
 const dir=path.resolve(__dirname,'../extension');
 const context=await chromium.launchPersistentContext('',{
  executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),
  headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir],viewport:{width:1366,height:850}
 });
 try{
  const users=Array.from({length:10},(_,i)=>({id:i+1,username:'Test'+(i+1),team:i<5?1:2}));
  const room='<main id="main"><div class="root-outlet">'+users.map(u=>
    '<div class="contents"><div class="group bg-center h-[46px]" style="width:430px"><a href="/u/'+u.username+'"><div class="bg-cover"></div></a><a href="/u/'+u.username+'">'+u.username+'</a></div></div>'
  ).join('')+'</div></main>';
  let updates=0,transient=true;
  await context.route(/^https?:/,async r=>{
    const url=new URL(r.request().url()),q=url.searchParams;
    if(url.origin!=='https://esplay.com')return r.abort();
    if(url.pathname.startsWith('/m/')||url.pathname.startsWith('/g/'))return r.fulfill({contentType:'text/html',body:room});
    if(url.pathname==='/api/match/get')return r.fulfill({json:{users,map_id:0,map_pool:[1,2,3],map_bans:++updates===1?[]:[{map_id:2}]}});
    if(url.pathname==='/api/profile/get' && q.get('username')==='Test10' && transient){
      transient=false;
      return r.fulfill({status:503,json:{}});
    }
    if(url.pathname==='/api/profile/get')return r.fulfill({json:users.find(u=>u.username===q.get('username'))});
    if(url.pathname==='/api/profile/matches/list')return r.fulfill({json:[
      {id:'sample1',team:+q.get('id')>5?2:1,score_1:13,score_2:9,kills:18,deaths:15,map_id:1},
      {id:'sample2',team:1,score_1:12,score_2:12,kills:15,deaths:11,map_id:2}
    ]});
    if(url.pathname==='/api/stats/user/entry_success')return r.fulfill({json:{opening_kills:41,opening_deaths:20}});
    return r.abort();
  });
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  const pop=await context.newPage();
  await pop.goto(new URL('/popup.html',worker.url()).href);
  await pop.locator('nav button').nth(1).click();
  const name=pop.locator('main input[type=text]');
  await name.fill('Test1');await name.blur();
  const p=await context.newPage();p.setDefaultTimeout(16000);
  await p.goto('https://esplay.com/m/Testroom');
  await p.waitForFunction(()=>document.querySelectorAll('.hs-stat .hs-met').length===8);
  await p.locator('#hs-radar').click();
  await p.locator('.hs-retry').click();
  await p.waitForFunction(()=>document.querySelectorAll('.hs-stat .hs-met').length===9);
  await p.keyboard.press('Escape');
  await p.locator('[data-player="test10"]').click();
  await p.locator('.hs-panel .hs-games').waitFor({timeout:2600});
  await p.keyboard.press('Escape');
  await p.locator('#hs-radar').click();
  await p.waitForSelector('.hs-body canvas');
  await p.waitForSelector('.hs-banned');
  assert.match(await p.locator('.hs-banned').innerText(),/Anubis/);
  await p.locator('[data-period="5"]').click();
  await p.evaluate(()=>history.replaceState(null,'','/m/Testroom/test-a-vs-b'));
  await p.waitForFunction(()=>document.querySelector('[data-period="5"]')?.getAttribute('aria-pressed')==='true');
  await p.evaluate(()=>history.pushState(null,'','/m/Testroom/test-a-vs-b/replay'));
  await p.waitForSelector('#hs-radar,.hs-panel,.hs-stat',{state:'detached'});
  console.log('Veto update, encounter badges and replay navigation passed');
  await p.goto('https://esplay.com/g/Testpool');
  await p.waitForFunction(()=>document.querySelectorAll('.hs-compact .hs-stat b').length===40);
  await pop.locator('#gathers').uncheck();
  await p.waitForSelector('.hs-stat',{state:'detached'});
  await pop.locator('#gathers').check();
  await p.waitForSelector('.hs-stat b');
  await pop.locator('#kd').uncheck();
  await p.waitForFunction(()=>document.querySelectorAll('.hs-stat b').length===30);
  assert.doesNotMatch(await p.locator('.hs-stat').first().innerText(),/K\/D/);
  await p.locator('.hs-stat').nth(6).click();
  await p.waitForSelector('.hs-panel .hs-row');
  assert.equal(await p.locator('.hs-games a').count(),2);
  console.log('Gather switches, per-stat controls, form and player panel passed');
 }finally{await context.close()}
}
rooms().catch(e=>{console.error(e);process.exitCode=1});
