"use strict";
const {chromium}=require("playwright");
const {createServer}=require("node:http");
const fs=require("node:fs/promises");
const path=require("node:path");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".wasm":"application/wasm",".ttf":"font/ttf",".png":"image/png",".zip":"application/zip"};
const server=createServer(async(req,res)=>{
  try{
    let p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
    if(p!==root&&!p.startsWith(root+path.sep))throw Error("outside root");
    if((await fs.stat(p)).isDirectory())p=path.join(p,"index.html");
    const body=await fs.readFile(p);
    res.writeHead(200,{"Content-Type":types[path.extname(p)]||"text/plain; charset=utf-8","Cache-Control":"no-store"});
    res.end(body);
  }catch{res.writeHead(404);res.end();}
});
let cases=0;
function pass(name){cases++;console.log("PASS "+name);}
async function run(page,button="#run"){
  await page.locator(button).click();
  await page.waitForFunction(()=>!document.querySelector("#run").disabled&&
    /実行が完了|エラーが発生|読み込めません|起動できません|上限|停止しました/.test(document.querySelector("#run-status").textContent),
    {},{timeout:60000});
  const status=await page.locator("#run-status").textContent();
  assert.match(status,/実行が完了/,status+" "+await page.locator("#diagnostic-text").textContent());
}
async function sample(page,name,fragment){
  await page.selectOption("#sample",name);
  await page.click("#load-sample");
  await page.waitForFunction(part=>document.querySelector("#source").value.includes(part)&&
       document.querySelector("#file-status").textContent.includes("読み込みました"),fragment);
}
async function state(page){return JSON.parse(await page.locator("#host-state").textContent());}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const origin="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({headless:true});
  try{
    const context=await browser.newContext();
    await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",msg=>{if(msg.type()==="error"&&msg.text().includes("Alpess runtime:"))console.error(msg.text());});
    await page.goto(origin+"/alpess/playground/");
    await run(page);
    assert.equal(await page.locator("#stdout").textContent(),"spetámp\n42\n");
    pass("2.1 existing playground");
    await page.goto(origin+"/alpess/v3/playground/");
    await run(page);
    assert.equal(await page.locator("#stdout").textContent(),"spetámp\n42\n");
    pass("3.0 compatibility through real Worker/Pyodide");
    await sample(page,"project","nēen sēlipa");
    await run(page);
    assert.equal(await page.locator("#stdout").textContent(),"42\n");
    pass("module project");
    await sample(page,"async","støfena[pølvate]");
    await run(page);
    assert.equal(await page.locator("#stdout").textContent(),"42\n");
    pass("asynchronous task");
    await sample(page,"exceptions","fafaen viezoba");
    await run(page);
    assert.equal(await page.locator("#stdout").textContent(),"例外\ncekt\n");
    pass("exception and cleanup");
    await sample(page,"rows","rēvuma Souj");
    await run(page);
    let s=await state(page);
    assert.equal(s.népta.zēden_jubē.népta.length,1);
    pass("public record array");
    await sample(page,"application","rēvuma Népta");
    await page.fill("#host-edits",JSON.stringify({ema:"第一の投稿"}));
    await run(page,"#host-edit");
    await run(page);
    s=await state(page);
    assert.equal(s.gensen,2);
    assert.equal(s.népta.gensen.népta,"1");
    assert.equal(s.népta.ema.népta,"");
    assert.deepEqual(s.népta.zēden_jubē.népta,[{ema:"1",vel:"第一の投稿"}]);
    pass("atomic multi-state operation");
    await page.fill("#host-edits",JSON.stringify({ema:"第二の投稿"}));
    await run(page,"#host-edit");
    await run(page);
    s=await state(page);
    assert.equal(s.népta.gensen.népta,"2");
    assert.equal(s.népta.zēden_jubē.népta.length,2);
    pass("second operation and preserved state");
    assert.deepEqual(errors,[]);
    pass("no uncaught page errors");
    await context.close();
    console.log("Browser cases: "+cases);
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
