"use strict";
const runtime=new URL("../../alpess/playground/runtime/",self.location.href);
const v3=new URL("../../alpess/v3/playground/",self.location.href);
importScripts(new URL("engine.js",runtime).href);
let initialization,busy=false;
async function init(){
 const extra=Object.fromEntries(["host3.py","modules3.py","records3.py","async3.py","network3.py","session3.py"].map(name=>[name,new URL(name+"?v=frontaliss01",v3)]));
 extra["bridge.py"]=new URL("bridge.py?v=1",self.location.href);
 const p=await loadAlpessRuntime(runtime,extra);
 p.runPython("from bridge import run_live");
 return p.globals.get("run_live");
}
self.addEventListener("message",async ({data})=>{
 if(busy||!data||!Number.isSafeInteger(data.id))return;
 busy=true;
 try{
  initialization??=init();const run=await initialization;
  const reply=JSON.parse(run(JSON.stringify(data.request)));
  self.postMessage({id:data.id,reply});
 }catch(e){console.error("Frontaliss runtime:",String(e).slice(0,1000));self.postMessage({id:data.id,failure:true})}
 finally{busy=false}
});
