"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const d=require("../railway/metro2-design.js"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const n=load("rail-network.js","RailNetwork"),t=load("rail-timetable.js","RailTimetable"),e=require("../js/metro2-operation.js").create(d,t.build(n.lines,n.ST,n.BT));
function testView(engine,source,html,assert){
 class El{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.value="";this.textContent="";this.hidden=false;this.parent=null}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Non-finite "+k);this.attrs[k]=String(v)}append(...a){for(const n of a){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=this;this.children.push(n)}}replaceChildren(...a){for(const n of this.children)n.parent=null;this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}getBoundingClientRect(){return {width:390}}}
 const keys=["panel","day","open","place","follow","position","km","zoom","root","caption","location","blocks","rows","status"],els=Object.fromEntries(keys.map(k=>[k,new El(k)]));
 for(const k of keys.filter(k=>k!=="open"))assert(html.includes('id="metro2'+k[0].toUpperCase()+k.slice(1)+'"'),"HTML ID "+k);
 els.zoom.value="1";const document={createElementNS:(_,t)=>new El(t),createElement:t=>new El(t),activeElement:null};
 let now=0,id=0;const callbacks=new Map(),raf=f=>{callbacks.set(++id,f);return id},cancel=id=>callbacks.delete(id);
 const view=new Function("document","requestAnimationFrame","cancelAnimationFrame","performance",source+";return Metro2View")(document,raf,cancel,{now:()=>now});let chosenDay=-1,opened=false;
 const ui=view.mount(engine,els,d=>chosenDay=d,()=>opened=true),find=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>find(c,tag))];
 ui.sync(0,0,true,0);assert(!els.panel.hidden&&els.rows.children.length===11,"Rows");assert(els.day.children.length===7,"Days");assert(els.follow.children.length===11,"Follow options");
 let cases=0;
 for(const k of ["M2-0","M2-1","M2-2","M2-3","M2-4","MZ","IM","reception","transfer","junction"]){els.place.value=k;els.place.handlers.change();for(const t of [0,292*60,300*60,306.5*60,365*60,600*60,1416*60]){ui.sync(0,t,true,0);assert(els.root.children.length===5,"Layer count");assert(els.location.textContent.length>0,"Location");cases++}}
 ui.startFollow("M2-01");let same=null,followCount=0;
 for(const t of [0,290*60,292*60,295*60,300*60,303*60,306*60,307*60,313*60,320*60,327*60,330*60,1380*60,1400*60,86399]){ui.sync(0,t,true,0);const s=engine.frame(0,t).find(s=>s.unit==="M2-01"),groups=find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith("M2-01-"));assert(groups.length===6,"Six cars visible "+t);assert(Math.abs(+els.root.attrs["data-chainage"]-s.p[0])<1e-6,"Follow centre "+t);if(same)assert(groups.includes(same),"Stable car nodes");same=groups[0];followCount++}
 assert(find(els.blocks,"circle").length===32,"Signal count");els.zoom.value="2.5";els.zoom.handlers.change();assert(els.root.attrs.viewBox.split(" ").slice(2).join(" ")==="384.000 140.000","Zoom");
 els.position.value="4000";els.position.handlers.input();assert(els.follow.value===""&&+els.root.attrs["data-chainage"]===4000,"Manual");
 els.day.value="3";els.day.handlers.change();els.open.handlers.click();assert(chosenDay===3&&opened,"Callbacks");
 ui.sync(0,18000,true,1);assert(callbacks.size===1,"Animation");const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);now+=40;fn(now);assert(callbacks.size===1,"Animation frame");ui.sync(0,18000,false,0);assert(els.panel.hidden&&callbacks.size===0,"Stop hidden");
 return {scenes:cases,followCount,signals:32,rows:11,zoom:true,animation:true};
}
console.log(testView(e,fs.readFileSync(path.join(__dirname,"../js/metro2-view.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../../realtimemap.html"),"utf8"),assert.ok));
