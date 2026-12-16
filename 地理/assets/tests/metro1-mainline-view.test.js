"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),k=require("../railway/klv-9-design.js"),n=load("rail-network.js","RailNetwork"),trips=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro1-operation.js").create(d,trips),m=require("../js/metro1-mainline.js").create(e,k,trips);
function testView(engine,source,html,assert,mainline){
 class El{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.value="";this.textContent="";this.hidden=false;this.parent=null}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Non-finite "+k);this.attrs[k]=String(v)}append(...a){for(const n of a){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=this;this.children.push(n)}}replaceChildren(...a){for(const n of this.children)n.parent=null;this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}getBoundingClientRect(){return {width:390}}}
 const keys=["panel","day","open","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","mainline"],els=Object.fromEntries(keys.map(k=>[k,new El(k)]));
 for(const k of keys.filter(k=>k!=="open"))assert(html.includes('id="metro1'+k[0].toUpperCase()+k.slice(1)+'"'),"HTML ID "+k);
 els.zoom.value="1";const document={createElementNS:(_,t)=>new El(t),createElement:t=>new El(t),activeElement:null};
 let now=0,id=0;const callbacks=new Map(),raf=f=>{callbacks.set(++id,f);return id},cancel=id=>callbacks.delete(id);
 const view=new Function("document","requestAnimationFrame","cancelAnimationFrame","performance",source+";return Metro1View")(document,raf,cancel,{now:()=>now});let chosenDay=-1,opened=false;
 const ui=view.mount(engine,els,d=>chosenDay=d,()=>opened=true,mainline),find=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>find(c,tag))];
 ui.sync(0,0,true,0);assert(!els.panel.hidden&&els.rows.children.length===17,"Rows");assert(els.day.children.length===26,"Days");assert(els.follow.children.length===17,"Follow options");
 let cases=0;
 for(const k of ["M1-0","M1-1","M1-2","M1-3","M1-4","M1-5","M1-6","TP","DL","bridge","portal","reception","transfer","junction"]){els.place.value=k;els.place.handlers.change();for(const t of [0,292*60,300*60,306.5*60,365*60,600*60,1416*60]){ui.sync(0,t,true,0);assert(els.root.children.length===5,"Layer count");assert(els.location.textContent.length>0,"Location");cases++}}
 ui.startFollow("M1-01");let same=null,followCount=0;
 for(const t of [0,290*60,292*60,295*60,300*60,303*60,306*60,307*60,313*60,320*60,327*60,330*60,1380*60,1400*60,86399]){ui.sync(0,t,true,0);const s=engine.frame(0,t).find(s=>s.unit==="M1-01"),groups=find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith("M1-01-"));assert(groups.length===6,"Six cars visible "+t);assert(Math.abs(+els.root.attrs["data-chainage"]-s.p[0])<1e-6,"Follow centre "+t);if(same)assert(groups.includes(same),"Stable car nodes");same=groups[0];followCount++}
 ui.sync(0,21672,true,0);
 const a=mainline.frame(21672).find(s=>s.unit==="magase-down-360");assert(!!a,"Bridge train");const row=els.rows.children.find(r=>r.children[0].textContent==="KLV-9形 マガセ");assert(!!row,"Mainline row");row.handlers.click();
 assert(els.follow.value===a.unit,"Mainline follow");assert(Math.abs(+els.root.attrs["data-chainage"]-a.p[0])<1e-6,"Mainline follow centre");
 const cars=find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith(a.unit+"-"));assert(cars.length===4,"Mainline four cars");
 assert(find(els.root,"image").some(i=>i.attrs.href==="assets/railway/klv-9-mc-detail-body.svg"),"KLV9 image");
 assert(els.mainline.textContent.includes("マガセ"),"Actual time display");assert(find(els.blocks,"circle").length===60,"Signal count");els.zoom.value="2.5";els.zoom.handlers.change();assert(els.root.attrs.viewBox.split(" ").slice(2).join(" ")==="384.000 140.000","Zoom");
 els.position.value="4000";els.position.handlers.input();assert(els.follow.value===""&&+els.root.attrs["data-chainage"]===4000,"Manual");
 els.day.value="3";els.day.handlers.change();els.open.handlers.click();assert(chosenDay===3&&opened,"Callbacks");
 for(const [place,route,label] of [["M1-0","mainline","タネイ・トライポート駅（幹線）"],["M1-0","metro","タネイ・トライポート駅（地下鉄1号線）"],["yila","mainline","イラー中央駅（幹線）"],["M1-1","metro","ナラター駅（地下鉄1号線）"],["maridia","mainline","マリディア駅（幹線）"]]){ui.selectPlace(place,route);ui.sync(0,0,true,0);assert(els.location.textContent.startsWith(label),"Station identity "+label+" "+els.location.textContent)}
 const hasArt=prefix=>find(els.root,"image").some(i=>i.attrs.href.startsWith("assets/railway/"+prefix));
 const hasMainlineTracks=()=>find(els.root,"polyline").some(p=>p.attrs["data-mainline-track"]);
 ui.selectPlace("M1-0","mainline");ui.sync(0,21600,true,0);
 assert(els.root.attrs["data-scene-level"]==="surface"&&hasArt("klv-m1-"),"Surface Triport retains exposed metro stock");
 ui.selectPlace("M1-0","metro");ui.sync(0,21600,true,0);
 assert(els.root.attrs["data-scene-level"]==="metro"&&hasArt("klv-m1-")&&hasArt("klv-9-")&&hasMainlineTracks(),"Both railways are visible from Triport's metro platforms");
 ui.selectPlace("bridge");ui.sync(0,21665,true,0);
 assert(hasMainlineTracks()&&hasArt("klv-9-"),"Mainline tracks and actual train are visible from the metro side of the shared bridge");
 ui.manual(3949,0,"metro");
 assert(hasMainlineTracks(),"Mainline remains visible outside the tunnel");
 ui.manual(3950,0,"metro");
 assert(!hasMainlineTracks()&&!hasArt("klv-9-"),"Ground detail disappears when the camera passes the portal");
 ui.selectPlace("M1-1","metro");ui.sync(0,21600,true,0);
 assert(!hasMainlineTracks()&&!hasArt("klv-9-"),"Narata's underground scene has no surface detail");
 ui.selectPlace("yila","mainline");ui.sync(0,18000,true,0);
 assert(!hasArt("klv-m1-")&&!find(els.root,"g").some(g=>g.attrs["data-platform"]==="M1-1"),"Narata does not appear in the surface scene");
 ui.sync(0,18000,true,1);assert(callbacks.size===1,"Animation");const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);now+=40;fn(now);assert(callbacks.size===1,"Animation frame");ui.sync(0,18000,false,0);assert(els.panel.hidden&&callbacks.size===0,"Stop hidden");
 return {scenes:cases,followCount,signals:60,rows:17,zoom:true,animation:true};
}


console.log(testView(e,fs.readFileSync(path.join(__dirname,"../js/local-rail-scene.js"),"utf8")+"\n"+fs.readFileSync(path.join(__dirname,"../js/metro1-view.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../../realtimemap.html"),"utf8"),assert.ok,m));
