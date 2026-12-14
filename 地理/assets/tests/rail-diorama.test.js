"use strict";
const assertNode=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const data=require("../js/rail-operation-data.js");
const engine=require("../js/rail-dispatch.js").create(require("../js/rail-operation.js").create(data),data);
function assert(v,msg){assertNode.ok(v,msg)}
function test(engine,data,modelSource,viewSource,assert){
 class El{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent="";this.hidden=false;this.value="";this.handlers={}}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Non-finite attribute "+k);this.attrs[k]=String(v)}append(...a){assert(a.every(v=>v!==null&&v!==undefined),"DOM child");this.children.push(...a)}replaceChildren(...a){this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}}
 const ids=["railOperation","railOperationOpen","railOperationDay","railOperationDelay","railOperationStatus","railOperationRows","railOperationRoute","railOperationYardD","railOperationYardN","railDiorama","railDioramaScene","railDioramaZoom","railDioramaReadout","railDioramaCamera"];
 const els=new Map(ids.map(id=>[id,new El(id)]));els.get("railDioramaScene").value="71";els.get("railDioramaZoom").value="1";els.get("railDioramaCamera").value="oblique";
 const document={getElementById:id=>els.get(id),createElement:t=>new El(t),createElementNS:(_,t)=>new El(t)};
 let now=1000,rafId=0;const callbacks=new Map(),raf=f=>{callbacks.set(++rafId,f);return rafId},cancel=id=>callbacks.delete(id),perf={now:()=>now};
 const model=new Function("document","requestAnimationFrame","cancelAnimationFrame","performance",modelSource+"\nreturn RailDiorama;")(document,raf,cancel,perf);
 const view=new Function("document","RailOperationData","RailDiorama",viewSource+"\nreturn RailOperationView;")(document,data,model);
 const ui=view.mount(engine,()=>{},()=>{},()=>{});const find=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>find(c,tag))];let renders=0;
 for(const delay of [0,20]){engine.setDelay(delay);for(const code of ["0A","70","71","72","73","74","D","N"]){els.get("railDioramaScene").value=code;els.get("railDioramaScene").handlers.change();for(const [day,min] of [[0,0],[0,338],[0,358],[0,382],[0,398.5],[0,401],[0,408],[0,418],[0,435],[0,555],[0,615],[0,645],[0,1410],[3,1420]]){ui.reset();ui.render(day,min*60,true,true);renders++;assert(els.get("railDiorama").children.length===6,"Scene layers");assert(els.get("railDioramaReadout").textContent.length>0,"readout")}}}
 engine.setDelay(0);els.get("railDioramaScene").value="71";els.get("railDioramaScene").handlers.change();ui.reset();ui.render(0,400*60,true,true);const images=find(els.get("railDiorama"),"image");assert(images.length===16,"Two 2-car trains x four source textures; got "+images.length);
 for(const name of ["body","underframe","roof","front","rear"])assert(images.some(e=>e.attrs.href.endsWith("klv-ev1-"+name+".svg")),"Missing "+name);
 ui.render(0,400*60+.1,true,true);assert(find(els.get("railDiorama"),"image")[0]===images[0],"Stable vehicle artwork");
 const models=find(els.get("railDiorama"),"g").filter(e=>e.attrs["data-platform"]);assert(models.length===2,"Kirago physical platforms");for(const p of models){assert(Math.abs(Math.abs(+p.attrs["data-edge-m"]-+p.attrs["data-track-y"])-1.525)<1e-8,"Platform clearance");assert(+p.attrs["data-length-m"]===90&&+p.attrs["data-height-m"]===1.05,"Platform dimensions")}
 const route=els.get("railOperationRoute"),paths=find(route,"polyline").filter(e=>e.attrs.class==="op-track").map(e=>e.attrs.points.split(" ").map(p=>p.split(",").map(Number)));
 const platforms=find(route,"rect").filter(e=>e.attrs.class==="op-platform");assert(platforms.length===9,"Platform count");
 for(const p of platforms){const x=+p.attrs.x+25,y0=+p.attrs.y,ys=[y0-10,y0+16];for(const side of [-1,1])assert(paths.some(ps=>ps.slice(1).some((b,i)=>{const a=ps[i];return ys.includes(a[1])&&a[1]===b[1]&&Math.min(a[0],b[0])<=x+side*25&&Math.max(a[0],b[0])>=x+side*25})),"Platform end not parallel "+JSON.stringify(p.attrs))}
 els.get("railDioramaZoom").value="2.5";els.get("railDioramaZoom").handlers.change();assert(els.get("railDiorama").attrs.viewBox==="288 105 384 140","Zoom");
 els.get("railDioramaCamera").value="overhead";els.get("railDioramaCamera").handlers.change();assert(find(els.get("railDiorama"),"image").length===16,"Camera change");els.get("railDiorama").handlers.keydown({key:"ArrowRight",preventDefault(){}});assert(els.get("railDiorama").attrs.viewBox.startsWith("313 "),"Pan");
 ui.render(0,408*60+2,true,true,1);assert(callbacks.size===1,"Animation scheduled");const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);now+=45;fn(now);assert(callbacks.size===1,"Animation continues");ui.render(0,408*60+2,true,true,0);assert(callbacks.size===0,"Pause stops animation");ui.render(0,408*60+2,true,true,10);assert(callbacks.size===1,"Animation resumes");ui.render(0,408*60+2,false,false,0);assert(callbacks.size===0,"Hidden stops animation");
 return {renders,locations:8,scenarios:2,platforms:platforms.length,textureImages:images.length,zoom:true,animation:true,stableAssets:true};
}
console.log(test(engine,data,fs.readFileSync(path.join(__dirname,"../js/rail-diorama.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../js/rail-operation-view.js"),"utf8"),assert));
