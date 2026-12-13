"use strict";
const base = new URL("../../playground/runtime/", self.location.href);
importScripts(new URL("engine.js?v=89653b91a812",base).href);
let initialization, busy=false;
async function initialize(){
  const [pyodide,fixture]=await Promise.all([
    loadAlpessRuntime(base,{"host3.py":new URL("./host3.py?v=300-13",self.location.href),"modules3.py":new URL("./modules3.py?v=300-13",self.location.href),"records3.py":new URL("./records3.py?v=300-13",self.location.href),"async3.py":new URL("./async3.py?v=300-13",self.location.href),"network3.py":new URL("./network3.py?v=300-13",self.location.href)}),
    fetchAlpessText(new URL("../../examples/welcome.txt",base))
  ]);
  pyodide.runPython("from host3 import run3_json");
  return {run:pyodide.globals.get("run3_json"),fixture};
}
self.addEventListener("message",async ({data})=>{
  if(!data||data.type!=="run"||busy)return;
  busy=true;
  let instance;
  try{
    initialization??=initialize(); instance=await initialization;
    self.postMessage({type:"running"});
    const result=JSON.parse(instance.run(data.source,data.allowFiles,instance.fixture,JSON.stringify(data.request)));
    self.postMessage({type:"result",result});
  }catch(error){console.error("Alpess runtime:",String(error).slice(0,2000));self.postMessage({type:"failure",initializing:!instance});}
  finally{busy=false;}
});
