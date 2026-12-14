"use strict";
const fs=require("node:fs"),path=require("node:path"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro2-design.js"),n=load("rail-network.js","RailNetwork"),tr=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),M=require("../js/metro2-operation.js"),e=M.create(d,tr),dispatch=Object.fromEntries([["delay3",180],["delay5",300]].map(([k,seconds])=>[k,M.create(d,tr,{incident:{tripId:"metro2-down-420",station:"M2-0",seconds}})]));
function testDispatchView(engine,dispatch,source,html){
 class El{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.value="";this.textContent="";this.hidden=false;this.parent=null;this.style={}}setAttribute(k,v){if(/NaN|Infinity/.test(String(v)))throw Error("Non-finite "+k);this.attrs[k]=String(v)}append(...a){for(const n of a){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=this;this.children.push(n)}}replaceChildren(...a){for(const n of this.children)n.parent=null;this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}getBoundingClientRect(){return {width:390}}}
 const keys=["panel","day","open","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","scenario","authority","energy"],els=Object.fromEntries(keys.map(k=>[k,new El(k)])),doc={createElementNS:(_,t)=>new El(t),createElement:t=>new El(t),activeElement:null},view=new Function("document",source+";return Metro2View")(doc);els.zoom.value="1";els.scenario.value="normal";
 // A disabled transfer option is sufficient to install the shared selector.
 const dummyTransfer={};let ui,selected=false;ui=view.mount(engine,els,()=>{},()=>{},dummyTransfer,(_,delayed)=>{selected=delayed;ui.sync(0,25200,true,0)},dispatch);
 ui.sync(0,25200,true,0);let count=0;
 for(const key of ["delay3","delay5"]){els.scenario.value=key;els.scenario.handlers.change();if(!selected||els.follow.value!=="M2-08"||!els.authority.textContent.includes("車両点検"))throw Error("Incident display");
  const d=dispatch[key];for(const q of [25200,25260,25379,25380,25499,25500,25600,26000,27000,28000,30000,34300,34500,36000]){ui.sync(0,q,true,0);const state=d.frame(0,q).find(s=>s.unit==="M2-08");if(Math.abs(+els.root.attrs["data-chainage"]-state.p[0])>1e-6)throw Error("Camera");if(els.rows.children.length!==11)throw Error("Fleet");count++}
 }
 els.scenario.value="normal";els.scenario.handlers.change();if(selected||!els.authority.hidden)throw Error("Normal reset");if(!html.includes('value="delay3"')||!html.includes('value="delay5"'))throw Error("Options");return {count,normalReset:true};
}
console.log(testDispatchView(e,dispatch,fs.readFileSync(path.join(__dirname,"../js/metro2-view.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../../realtimemap.html"),"utf8")));
