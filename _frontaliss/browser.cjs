const {chromium}=require("playwright"),{createServer}=require("node:http"),fs=require("node:fs/promises"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),types={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".jpeg":"image/jpeg",".png":"image/png",".ttf":"font/ttf"};
const server=createServer(async(req,res)=>{try{let p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error();if((await fs.stat(p)).isDirectory())p=path.join(p,"index.html");res.writeHead(200,{"Content-Type":types[path.extname(p)]||"text/plain; charset=utf-8"});res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;let browser;try{
browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(base+"/frontaliss/");await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("変換完了"));const frame=page.frameLocator("#preview");assert.equal(await frame.locator("h2").textContent(),"VUISAL");assert.equal(await frame.locator("table tr").count(),3);assert.ok(await page.locator(".stage-art img").evaluate(i=>i.complete&&i.naturalWidth>0));console.log("PASS initial sample and original artwork");
const codeBefore=await page.locator("#frtx").inputValue(),styleBefore=await page.locator("#frss").inputValue();
const fontSelect=page.locator("#frontaliss-script");
await fontSelect.selectOption("ardia-standard");
for(const el of ["#frtx","#frss",".language pre code"]){
 assert.match(await page.locator(el).first().evaluate(e=>getComputedStyle(e).fontFamily),/^"?Ardian_030"?,/);
}
assert.ok(await page.evaluate(async()=>{const f=await document.fonts.load('16px "Ardian_030"',"gafláen");return f.length>0&&f.every(x=>x.status==="loaded")}));
await fontSelect.selectOption("ardia-segment");
assert.match(await page.locator("#frss").evaluate(e=>getComputedStyle(e).fontFamily),/Ardian_030_segment/);
assert.ok(await page.evaluate(async()=>{const f=await document.fonts.load('16px "Ardian_030_segment"',"swibun");return f.length>0&&f.every(x=>x.status==="loaded")}));
await fontSelect.selectOption("latin");
assert.doesNotMatch(await page.locator("#frtx").evaluate(e=>getComputedStyle(e).fontFamily),/Ardian_030/);
assert.equal(await page.locator("#frtx").inputValue(),codeBefore);
assert.equal(await page.locator("#frss").inputValue(),styleBefore);
assert.doesNotMatch(await frame.locator("h2").evaluate(e=>getComputedStyle(e).fontFamily),/Ardian_030/);
await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.codeScript==="latin");assert.equal(await fontSelect.inputValue(),"latin");
console.log("PASS both original Ardian fonts, Latin fallback, unchanged source and preview, persistence");
await page.locator("#round").evaluate(el=>{el.value="32";el.dispatchEvent(new Event("input",{bubbles:true}))});assert.match(await page.locator("#frss").inputValue(),/32 tēlum_souj/);assert.equal(await frame.locator("#ticket").evaluate(el=>getComputedStyle(el).borderRadius),"32px");console.log("PASS live FRSS adjustment");
await page.locator("#frtx").fill("plonie:\n    unknown");await page.click("#run");assert.match(await page.locator("#status").textContent(),/FRTX/);assert.equal(await frame.locator("h2").textContent(),"VUISAL");console.log("PASS invalid input retains preview");
await page.selectOption("#sample","document");await page.click("#load");await page.waitForFunction(()=>document.querySelector("#frtx").value.includes("ことばの標本"));assert.equal(await frame.locator("h2").textContent(),"ことばの標本");assert.equal(await frame.locator("ol li").count(),3);console.log("PASS sample switch");
await page.locator("#query").fill("warph");await page.locator("#search button").click();await page.waitForFunction(()=>document.querySelector("#results dt"));assert.ok(await page.locator("#results dt").count()>0);console.log("PASS dictionary");
const download=page.waitForEvent("download");await page.click("#save-html");assert.equal((await download).suggestedFilename(),"index.html");console.log("PASS HTML download");
const mascots=page.locator(".mascot");assert.equal(await mascots.count(),6);
assert.equal(await page.locator("#vuisal").count(),1);
assert.equal(await page.locator(".publicity-art").count(),0);
assert.ok(await page.locator("#campaign-title").isVisible());
assert.equal(await page.locator(".campaign-mark img").count(),2);
for(const view of [{width:1280,height:900},{width:390,height:844},{width:320,height:720}]){
 await page.setViewportSize(view);
 for(const mascot of await mascots.all()){
  await mascot.scrollIntoViewIfNeeded();
  await mascot.evaluate(async el=>{await el.decode();if(!el.naturalWidth)throw Error("image missing")});
  const result=await mascot.evaluate(el=>{const p=el.parentElement,cs=getComputedStyle(el),ps=getComputedStyle(p),r=el.getBoundingClientRect(),b=p.getBoundingClientRect();return {blend:cs.mixBlendMode,pointer:cs.pointerEvents,contained:r.left>=b.left-8&&r.right<=b.right+8,space:parseFloat(p.classList.contains("mascot-left")?ps.paddingLeft:ps.paddingRight)>=el.offsetWidth}});
  assert.equal(result.blend,"multiply");assert.equal(result.pointer,"none");assert.ok(result.contained&&result.space,JSON.stringify(result));
 }
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
console.log("PASS all six background illustrations, campaign and desktop/mobile widths");
await page.locator(".interview-feature").scrollIntoViewIfNeeded();
assert.equal(await page.locator(".interview-feature").getAttribute("href"),"vuisal/");
await page.locator(".interview-feature").click();
assert.match(page.url(),/\/frontaliss\/vuisal\/$/);
assert.equal(await page.locator(".member").count(),6);
assert.equal(await page.locator(".track").count(),6);
assert.equal(await page.locator(".turn").count(),89);
assert.ok(await page.locator(".cover-photo img").evaluate(async e=>{await e.decode();return e.naturalWidth===1536&&e.naturalHeight===864}));
for(const width of [320,390,1280]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
assert.equal(await page.locator('.closing-links a[href="../live/"]').count(),1);
console.log("PASS VUISAL interview, original cover, all six profiles and tracks, mobile and desktop");
assert.deepEqual(errors,[]);console.log("PASS no JavaScript page errors");
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
