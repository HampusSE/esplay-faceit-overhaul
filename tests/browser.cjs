// Run manually against the public site using an isolated, temporary browser context.
// Requires Playwright and its full Chromium executable. Never joins a queue or posts.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');

async function smoke() {
  const dir=path.resolve(__dirname,'../extension');
  const browser=await chromium.launchPersistentContext('',{
    executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),
    headless:true,
    args:['--disable-extensions-except='+dir,'--load-extension='+dir],
    viewport:{width:1660,height:940}
  });
  try {
    const worker=browser.serviceWorkers()[0]||await browser.waitForEvent('serviceworker');
    const p=await browser.newPage(),pop=await browser.newPage();
    p.setDefaultTimeout(25000);
    pop.setDefaultTimeout(6000);
    const errors=[];
    for(const page of [p,pop])page.on('pageerror',err=>{
      if(err.stack?.includes('chrome-extension://'))errors.push(err.message);
    });
    const load=async path=>{
      await p.goto('https://esplay.com'+path,{waitUntil:'domcontentloaded'});
      // Acknowledge no cookie choices in this disposable context.
      await p.addStyleTag({content:'.root>.fixed.left-0:has(.slide-in-from-bottom-4){display:none!important}'});
    };
    await load('/');
    await p.waitForSelector('.fo-card');
    assert.equal(await p.locator('.fo-card').count(),3);
    await pop.setViewportSize({width:386,height:600});
    await pop.goto(new URL('/popup.html',worker.url()).href);
    const layout=pop.locator('#enabled');
    await pop.locator('#gifs').waitFor();
    assert.equal(await pop.locator('[aria-label="Community"]').count(),0);
    await layout.click();
    await p.waitForSelector('#fo-sidebar',{state:'detached'});
    await layout.click();
    await p.waitForSelector('#fo-sidebar');
    await p.bringToFront();
    await p.keyboard.press('Alt+j');
    await p.locator('#fo-jump input').fill('ladder');
    assert.equal(await p.locator('#fo-jump a').count(),1);
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Escape');
    await p.locator('#fo-jump').waitFor({state:'detached'});
    await p.locator('[data-drawer=events]').click();
    await p.waitForSelector('[data-fo-role=events]',{state:'visible'});
    await p.keyboard.press('Escape');
    await p.locator('a.fo-card').first().click();
    await p.waitForSelector('[data-fo-role=deck]');
    await p.locator('#fo-sidebar [href="/tournaments"]').click();
    await p.waitForURL(/tournaments/);
    await p.locator('#fo-sidebar [href="/#gathers"]').click();
    await p.waitForSelector('[data-fo-role=gathers]');
    await p.setViewportSize({width:920,height:860});
    await p.waitForSelector('#fo-sidebar',{state:'detached'});
    await p.setViewportSize({width:1536,height:900});
    await p.waitForSelector('#fo-sidebar');
    const search=p.locator('[data-fo-role=search] button').first();
    const field=p.locator('[data-fo-role=search] input');
    await search.click();
    await field.press('Escape');
    await field.waitFor({state:'detached'});
    await search.click();
    await p.mouse.click(1400,300);
    await field.waitFor({state:'detached'});
    for (const lang of ['sv','en','fi','no','da']){
      await pop.locator('#lang').selectOption(lang);
      assert.equal(await pop.locator('nav button').count(),3);
      assert.ok(await pop.locator('nav').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    }
    await pop.locator('#lang').selectOption('auto');
    await pop.locator('nav button').nth(2).click();
    await pop.locator('main select').first().selectOption('ice');
    await pop.locator('nav button').first().click();
    console.log('Navigation, appearance and responsive fallback passed');
    await p.bringToFront();
    await load('/m/JpNcFVqnFfkm');
    await p.waitForFunction(()=>document.querySelectorAll('.hs-stat:has(b)').length===10);
    assert.doesNotMatch((await p.locator('.hs-stat').allTextContents()).join(' '),/undefined|NaN/);
    const checkRows=async()=>{
      await p.waitForFunction(()=>document.querySelectorAll('.hs-stat:has(b)').length===10);
      assert.ok(await p.locator('.hs-stat').evaluateAll(nodes=>nodes.every(n=>{
        const grid=n.closest('.grid.tabular-nums');
        if(!grid || n.scrollWidth>n.clientWidth+1)return false;
        const a=n.getBoundingClientRect(),b=grid.getBoundingClientRect();
        return a.left>=b.left && a.right<=b.right+1 && a.width>b.width*.90;
      })));
    };
    await p.setViewportSize({width:1280,height:850});
    await checkRows();
    await p.locator('.hs-stat').first().click();
    await p.waitForSelector('.hs-panel .hs-metrics');
    await p.locator('[data-period="5"]').click();
    assert.equal(await p.locator('.hs-games a').count(),5);
    await p.locator('[data-period="10"]').click();
    assert.equal(await p.locator('.hs-games a').count(),10);
    await p.keyboard.press('Escape');
    await p.locator('#hs-overview .hs-compare').click();
    await p.locator('.hs-sides .hs-side').nth(1).waitFor();
    await p.keyboard.press('Escape');
    await p.locator('#hs-radar').click();
    await p.waitForSelector('.hs-panel canvas');
    await search.click();
    await field.waitFor();
    await p.locator('.hs-panel').waitFor({state:'hidden'});
    await field.press('Escape');
    await field.waitFor({state:'detached'});
    await p.keyboard.press('Escape');
    await pop.locator('nav button').nth(1).click();
    await pop.locator('#form').uncheck();
    await p.waitForSelector('.hs-stat',{state:'detached'});
    await p.waitForSelector('#hs-radar');
    await pop.locator('#maps').uncheck();
    await p.waitForSelector('#hs-radar',{state:'detached'});
    await pop.locator('#form').check();
    await p.waitForSelector('.hs-stat b');
    await pop.locator('#maps').check();
    await pop.locator('nav button').nth(0).click();
    await layout.click();
    await p.waitForSelector('#fo-sidebar',{state:'detached'});
    await p.waitForSelector('.hs-stat b');
    await p.waitForSelector('#hs-overview #hs-radar.hs-inline');
    assert.equal(await p.locator('#hs-overview button').count(),1);
    await checkRows();
    await p.locator('#hs-radar').click();
    await p.waitForSelector('.hs-panel canvas');
    await p.keyboard.press('Escape');
    console.log('Completed match, player details, map radar and original layout passed');
    // Keep this draft test separate from the site's real composer.
    await pop.locator('#gifs').click();
    await p.evaluate(()=>{
      const sample=document.createElement('form');
      sample.id='sample-chat';
      sample.className='flex bg-gray-850';
      sample.style='position:fixed;top:50px;left:300px;z-index:9000';
      sample.innerHTML='<div style="position:relative"><textarea class="min-h-9" placeholder="Type a message"></textarea><button type="button" class="absolute">:)</button></div>';
      sample.addEventListener('submit',e=>{e.preventDefault();sample.dataset.submitted='1'});
      document.body.append(sample);
    });
    await p.locator('#sample-chat .hs-gif-add').click();
    await p.locator('.hs-gallery button').first().click();
    assert.match(await p.locator('#sample-chat textarea').inputValue(),/\/gif\/0\.gif$/);
    assert.equal(await p.locator('#sample-chat').getAttribute('data-submitted'),null);
    assert.deepEqual(errors,[]);
    console.log('GIF insertion passed without form submission');
  } finally { await browser.close(); }
}
smoke().catch(err=>{console.error(err);process.exitCode=1});
