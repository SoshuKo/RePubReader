"use strict";
const R=require("../js/station-scene.js"),fs=require("node:fs"),path=require("node:path");
const ok=(v,m)=>{if(!v)throw Error(m)};
class El{
 constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.events=[];this.value="";this.hidden=false;this.disabled=false}
 append(...nodes){this.children.push(...nodes)}
 addEventListener(type,fn,capture=false){this.events.push({type,fn,capture})}
 change(value){this.value=value;let stopped=false;for(const h of this.events.slice().sort((a,b)=>Number(b.capture)-Number(a.capture))){if(h.type==="change"&&!stopped)h.fn({stopImmediatePropagation(){stopped=true}})}return stopped}
}
const doc={createElement:tag=>new El(tag,doc)},border=doc.createElement("select"),metro=doc.createElement("select"),events=[];
let originalBorder=0,originalMetro=0; border.addEventListener("change",()=>originalBorder++);metro.addEventListener("change",()=>originalMetro++);
const html=fs.readFileSync(path.join(__dirname,"../../realtimemap.html"),"utf8"),source=fs.readFileSync(path.join(__dirname,"../js/transport.js"),"utf8"),view=fs.readFileSync(path.join(__dirname,"../js/metro1-view.js"),"utf8");
const menu=html.match(/<select id="metro1Place">([\s\S]*?)<\/select>/)[1];
const actual=new Set([...menu.matchAll(/<option value="([^"]*)"/g)].map(m=>m[1]));
const route=R.bindLinkedDetails(border,metro,{hasPlace:p=>actual.has(p),open(e){events.push(["open",e.place]);route.sync("rail","metro1")},back(e){events.push(["back",e.station]);route.sync("rail","border")}});
ok(border.children[0].children.length===7,"All seven existing destinations exposed");
const back=metro.children[0];ok(back.hidden&&back.disabled,"Return starts hidden");
const avail={border:true,urban:true,central:true,mountain:true,metro1:true};
for(const e of R.linkedDetails){
 ok(actual.has(e.place),"Existing menu "+e.place);ok(R.select(e.station,"rail",avail).key==="border","Whole-line return "+e.station);
 route.sync("rail","border");ok(border.change(e.value),"Open event intercepted");ok(border.value==="free"&&!back.hidden&&!back.disabled,"Detail active");
 ok(metro.change(back.value),"Return event intercepted");ok(back.hidden&&back.disabled&&metro.value==="","Return reset");
 ok(events.at(-2)[1]===e.place&&events.at(-1)[1]===e.station,"Correct round trip");
}
ok(originalBorder===0&&originalMetro===0,"No duplicate original handler");
route.sync("rail","border");ok(!border.change("24")&&originalBorder===1,"Ordinary station selection preserved");
ok(!metro.change("M1-1")&&originalMetro===1,"Ordinary detail choice preserved");
border.change(R.linkedDetails[0].value);route.sync("metro","metro1");ok(back.hidden&&back.disabled&&!metro.change(back.value),"Metro tab cannot return to rail");
route.sync("rail","border");border.change(R.linkedDetails[1].value);route.sync("rail","border");ok(back.hidden&&back.disabled,"External station change invalidates return");
const filteredBorder=doc.createElement("select"),filteredMetro=doc.createElement("select");
R.bindLinkedDetails(filteredBorder,filteredMetro,{hasPlace:p=>p==="bridge",open(){},back(){}});ok(filteredBorder.children[0].children.length===1,"Unavailable destinations excluded");
ok(R.bindLinkedDetails(doc.createElement("select"),doc.createElement("select"),{hasPlace:()=>false})===null,"No empty link");
ok(view.includes("hasPlace(code){return shortcuts.has(code)}"),"Real view checks shortcut");
const linkSource=source.slice(source.indexOf("const urbanDetailLink="),source.indexOf("function showStation("));
ok(linkSource.includes('selectedDetail="metro1";tick(false);metro1View.selectPlace(entry.place)')&&linkSource.includes('selectedDetail="border";tick(false);borderView.place(entry.station)'),"Real view wiring");
ok(!/scrollIntoView|clearSelection|drawMap|minute\s*=|metro1Day\s*=|view\s*=/.test(linkSource),"No map, clock or selection reset");
console.log({destinations:7,roundTrips:7,existingHandlers:2,invalidations:2,availabilityChecks:2,wiring:true});