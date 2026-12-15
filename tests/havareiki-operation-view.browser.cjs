'use strict';
// Browser regression for the actual RePubReader page. Run with Playwright
// installed and, if needed, set CHROMIUM_EXECUTABLE to the Chromium binary.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='https://soshuko.github.io/RePubReader/';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-gpu']});
 try{
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:910}}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('console',m=>{if(m.type()==='error'&&/情景|TypeError|ハヴァレイキ|Uncaught/.test(m.text()))errors.push(m.text());});
   await ctx.route('**/*',async r=>{
    const u=r.request().url();if(!u.startsWith(base))return r.fulfill({status:204});
    const p=path.resolve(root,decodeURIComponent(new URL(u).pathname.slice(new URL(base).pathname.length)));
    if(!p.startsWith(root+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile())return r.fulfill({status:404});
    return r.fulfill({path:p,contentType:mime[path.extname(p)]});
   });
   assert.equal((await page.goto(base+'%E5%9C%B0%E7%90%86/realtimemap.html#rail',{timeout:35000})).status(),200);
   const openRoute=page.locator('#havareikiOpenRoute'),openBlocks=page.locator('#havareikiOpenBlocks');
   assert.equal(await page.locator('.tools #havareikiOpenRoute, .tools #havareikiOpenBlocks').count(),0);
   const station=page.locator('.map-station[aria-label="タネイ・トライポート"]');
   await station.waitFor({state:'visible',timeout:16000});
   const viewport=await page.evaluate(()=>({y:window.scrollY,view:document.querySelector('#map').getAttribute('viewBox')}));
   await station.evaluate(n=>n.dispatchEvent(new MouseEvent('click',{bubbles:true})));
   await page.locator('#borderPanel').waitFor({state:'visible'});
   assert.deepEqual(await page.evaluate(()=>({y:window.scrollY,view:document.querySelector('#map').getAttribute('viewBox')})),viewport);
   await openRoute.click();
   assert.equal(await page.locator('#havareikiRoutePanel .hv-station-hit').count(),22);
   const passing=await page.evaluate(()=>havOps.get(metro1Day,minute*60).stations.filter(s=>s.passing).length);
   assert(passing>=4);assert.equal(await page.locator('#havareikiRoutePanel .hv-passing').count(),2*passing);
   assert.equal(await page.locator('#havareikiBlockRange option').count(),22);
   await openBlocks.click();
   await page.locator('#havareikiBlockPanel').waitFor({state:'visible'});
   assert.equal(await page.locator('#havareikiBlockPanel[data-scope="all"] g[role="button"]').count(),42);
   const range=page.locator('#havareikiBlockRange'),dir=page.locator('#havareikiBlockDirection'),pick=page.locator('#havareikiBlockInspect');
   await page.locator('#havareikiRoutePanel').getByRole('button',{name:'タネイ・トライポート ～ イラー中央の閉塞を見る'}).click();
   assert.equal(await range.inputValue(),'20-05');
   assert.match(await page.locator('#havareikiSectionReadout').textContent(),/タネイ・トライポート ～ イラー中央/);
   await dir.selectOption('up');
   const values=await pick.locator('option').evaluateAll(xs=>xs.slice(1).map(x=>[x.value,x.textContent]));
   assert(values.length>0);assert(values.every(([,x])=>x.startsWith('上り')));
   // Move through dense signals using the keyboard, without making 1,176 Tab stops.
   const groups=page.locator('#havareikiBlockPanel g[role="button"]');
   const first=groups.first();
   await first.focus();
   await page.keyboard.press('ArrowLeft');
   await page.keyboard.press('Enter');
   assert.equal(await pick.inputValue(),values[1][0]);
   assert.match(await page.locator('#havareikiBlockDetail').textContent(),/停止|注意|進行/);
   await pick.selectOption(values[0][0]);
   assert((await page.locator('#havareikiBlockDetail').textContent()).includes(values[0][0]));
   await page.locator('#havareikiNextSection').click();
   assert.equal(await range.inputValue(),'05-22');
   await page.locator('#havareikiPrevSection').click();
   assert.equal(await range.inputValue(),'20-05');
   await page.locator('#havareikiFindHold').click();
   assert.match(await page.locator('#havareikiDispatchStatus').textContent(),/待ち [1-9]/);
   assert.match(await page.locator('#havareikiTrainDetail').textContent(),/0 km\/h/);
   const authority=await page.evaluate(()=>{
    const held=havOps.get(metro1Day,minute*60).trains.find(t=>t.id===document.querySelector('#havareikiTrainInspect').value);
    if(!held)return null;
    const stock=havOps.frame(minute*60,metro1Day).find(t=>t.tripId===held.tripId);
    return {speed:held.speed,diorama:stock?.speed,phase:held.phase};
   });
   assert.deepEqual(authority,{speed:0,diorama:0,phase:'held'});
   await page.goto(base+'%E5%9C%B0%E7%90%86/realtimemap.html#rail/havareiki/20');
   assert.equal(await page.locator('#tableLine').inputValue(),'ハヴァレイキ線');
   assert(!await page.locator('#borderPlace option').filter({hasText:/^全体$/}).count());
   const shared=page.getByRole('button',{name:'地下鉄1号線・共用駅と連絡橋を見る'});
   await shared.waitFor({state:'visible'});await shared.click();
   assert.match(page.url(),/#metro\/triport$/);
   assert.equal(await page.locator('#line').inputValue(),'地下鉄1号線');
   assert.equal(await page.locator('#metro1Root').getAttribute('data-chainage'),'0');
   await page.locator('#metro1Panel').waitFor({state:'visible'});
   await page.getByRole('button',{name:'ハヴァレイキ線の駅・貨物ターミナルを見る'}).click();
   assert.match(page.url(),/#rail\/havareiki\/20$/);
   assert.equal(await page.locator('#line').inputValue(),'ハヴァレイキ線');
   await page.locator('#borderPanel').waitFor({state:'visible'});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'route entry points, 22 stations · replay-defined passing stations, 21-section block diagram, keyboard, actual stopped train');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
