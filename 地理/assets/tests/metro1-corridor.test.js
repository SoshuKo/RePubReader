"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),k=require("../railway/klv-9-design.js"),l=require("../railway/klv-l16-design.js"),n=load("rail-network.js","RailNetwork"),trips=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro1-operation.js").create(d,trips),m=require("../js/metro1-mainline.js").createCorridor(e,k,trips),x=require("../js/metro1-transfer.js").create(e,l,trips);
x.depot=require("../js/metro1-transfer.js").createDepot(e,l,trips);
function testView(engine,source,html,assert,mainline,transfer){
 class El{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.value="";this.textContent="";this.hidden=false;this.parent=null}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Non-finite "+k);this.attrs[k]=String(v)}append(...a){for(const n of a){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=this;this.children.push(n)}}replaceChildren(...a){for(const n of this.children)n.parent=null;this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}getBoundingClientRect(){return {width:390}}}
 const keys=["panel","day","open","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","mainline","scenario","transferStatus"],els=Object.fromEntries(keys.map(k=>[k,new El(k)]));
 for(const k of keys)assert(html.includes('id="metro1'+k[0].toUpperCase()+k.slice(1)+'"'),"HTML ID "+k);
 els.zoom.value="1";const document={createElementNS:(_,t)=>new El(t),createElement:t=>new El(t),activeElement:null};
 let now=0,id=0;const callbacks=new Map(),raf=f=>{callbacks.set(++id,f);return id},cancel=id=>callbacks.delete(id);
 const view=new Function("document","requestAnimationFrame","cancelAnimationFrame","performance",source+";return Metro1View")(document,raf,cancel,{now:()=>now});let chosenDay=-1,opened=false;
 const ui=view.mount(engine,els,d=>chosenDay=d,()=>opened=true,mainline,transfer),find=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>find(c,tag))];
 ui.sync(0,0,true,0);assert(!els.panel.hidden&&els.rows.children.length===17,"Rows");assert(els.day.children.length===26,"Days");assert(els.follow.children.length===18,"Follow options");
 let cases=0;
 for(const k of ["M1-0","M1-1","M1-2","M1-3","M1-4","M1-5","M1-6","TP","DL","bridge","portal","reception","transfer","junction","maridiaDepot","maridia"]){els.place.value=k;els.place.handlers.change();for(const t of [0,292*60,300*60,306.5*60,365*60,600*60,1416*60]){ui.sync(0,t,true,0);assert(els.root.children.length===5,"Layer count");assert(els.location.textContent.length>0,"Location");cases++}}
 ui.startFollow("M1-01");let same=null,followCount=0;
 for(const t of [0,290*60,292*60,295*60,300*60,303*60,306*60,307*60,313*60,320*60,327*60,330*60,1380*60,1400*60,86399]){ui.sync(0,t,true,0);const s=engine.frame(0,t).find(s=>s.unit==="M1-01"),groups=find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith("M1-01-"));assert(groups.length===6,"Six cars visible "+t);assert(Math.abs(+els.root.attrs["data-chainage"]-s.p[0])<1e-6,"Follow centre "+t);if(same)assert(groups.includes(same),"Stable car nodes");same=groups[0];followCount++}
 const g=mainline.groups.find(g=>g.id==="magase-down-360");const when=g.legs[0].start+72;ui.sync(0,when,true,0);
 const a=mainline.frame(when).find(s=>s.unit==="magase-down-360");assert(!!a,"Bridge train");const row=els.rows.children.find(r=>r.children[0].textContent==="KLV-9形 マガセ");assert(!!row,"Mainline row");row.handlers.click();
 assert(els.follow.value===a.unit,"Mainline follow");assert(Math.abs(+els.root.attrs["data-chainage"]-a.p[0])<1e-6,"Mainline follow centre");
 const cars=find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith(a.unit+"-"));assert(cars.length===4,"Mainline four cars");
 assert(find(els.root,"image").some(i=>i.attrs.href==="assets/railway/klv-9-mc-body.svg"),"KLV9 image");
 assert(els.mainline.textContent.includes("マガセ"),"Actual time display");assert(find(els.blocks,"circle").length===60,"Signal count");els.zoom.value="2.5";els.zoom.handlers.change();assert(els.root.attrs.viewBox.split(" ").slice(2).join(" ")==="384.000 144.000","Zoom");
 els.position.value="4000";els.position.handlers.input();assert(els.follow.value===""&&+els.root.attrs["data-chainage"]===4000,"Manual");
 els.day.value="3";els.day.handlers.change();els.open.handlers.click();assert(chosenDay===3&&opened,"Callbacks");
 ui.sync(0,18000,true,1);assert(callbacks.size===1,"Animation");const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);now+=40;fn(now);assert(callbacks.size===1,"Animation frame");ui.sync(0,18000,false,0);assert(els.panel.hidden&&callbacks.size===0,"Stop hidden");
 els.scenario.value="transfer";els.scenario.handlers.change();let transferCases=0;
 for(const t of [3600,4000,4500,5000,5640,5880,6400,7020,7260,8000,8400,9000,9780,10000,10620]){ui.sync(0,t,true,0);const s=transfer.frame(0,t).find(s=>s.unit==="L16-02");assert(Math.abs(+els.root.attrs["data-chainage"]-s.p[0])<1e-6,"L16 follow");assert(find(els.root,"image").some(i=>i.attrs.href==="assets/railway/klv-l16-body.svg"),"L16 body");assert(els.transferStatus.textContent.includes(s.transferStatus),"Transfer status");assert(els.rows.children.length===18,"Transfer count");transferCases++}
 els.scenario.value="normal";els.scenario.handlers.change();ui.sync(0,3600,true,0);assert(els.rows.children.length===17&&els.transferStatus.hidden,"Reset");
 els.scenario.value="depot";els.scenario.handlers.change();let depotCases=0;for(const t of [3600,4000,4800,5216,5500,6194,6500,7291,8000,9027,12144]){ui.sync(0,t,true,0);const s=transfer.depot.frame(0,t).find(s=>s.unit==="L16-02");assert(Math.abs(+els.root.attrs["data-chainage"]-s.p[0])<1e-6,"Depot follow");assert(find(els.root,"image").some(i=>i.attrs.href==="assets/railway/klv-l16-body.svg"),"Depot locomotive");assert(els.transferStatus.textContent.includes("蓄電池")&&els.transferStatus.textContent.includes(s.transferStatus),"SOC display");depotCases++}
 els.scenario.value="normal";els.scenario.handlers.change();ui.sync(0,3600,true,0);assert(els.rows.children.length===17&&els.transferStatus.hidden,"Depot reset");
 const through=mainline.groups.find(g=>g.id==="hav-local-down-310");ui.startFollow(through.id);let throughCases=0;for(const t of [through.legs[0].start+80,through.legs[0].end,through.legs[0].end+60,through.legs[1].start,through.legs[1].start+300,through.legs[1].start+900,through.legs[1].end-10]){ui.sync(0,t,true,0);const a=mainline.frame(t).find(s=>s.unit===through.id);assert(a&&Math.abs(+els.root.attrs["data-chainage"]-a.p[0])<1e-6,"Through tracking");assert(find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith(through.id+"-")).length===4,"Four cars through");throughCases++}
 for(const k of ["yila","mainland"]){els.place.value=k;els.place.handlers.change();assert(els.location.textContent.includes("イラー中央"),"New shortcut")}
 return {scenes:cases,followCount,transferCases,depotCases,throughCases,signals:60,rows:17};
}





function verify(e,m,assert){
 const phys=p=>[e.mainlineX(p[0]),p[1],p[2]],dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),by=new Map();
 for(const r of m.reservations){if(!by.has(r.key))by.set(r.key,[]);by.get(r.key).push(r)}for(const [key,a] of by){a.sort((a,b)=>a.start-b.start);for(let i=1;i<a.length;i++)assert(a[i].start>=a[i-1].end-1e-7,"Reservation "+key)}
 assert(m.groups.length===126&&m.jobs.length===236&&m.report.lastArrival<86400,"Timetable scope");
 assert(Math.abs(e.mainlineX(e.nodes.get("HV-DL-J")[0])-13000)<1e-7&&Math.abs(e.mainlineX(e.nodes.get("MD-station")[0])-38000)<1e-7,"Engineering chainage");
 let maxJump=0,boundaries=0;
 for(const g of m.groups){for(const j of g.legs){assert(Math.abs(j.end-j.start-(j.plannedEnd-j.plannedStart))<1e-7,"Run time");for(const t of [j.start,j.end]){const a=m.frame(t-.0001).find(s=>s.unit===g.id),b=m.frame(t).find(s=>s.unit===g.id);if(!a||!b)continue;for(let i=0;i<a.cars.length;i++){const gap=dist(phys(a.cars[i].p),phys(b.cars[i].p));maxJump=Math.max(maxJump,gap);assert(gap<.002,"Position jump "+g.id);boundaries++}}}if(g.legs.length===2){const [a,b]=g.legs;assert(Math.abs((b.start-a.end)-(b.plannedStart-a.plannedEnd))<1e-7,"Dwell time");const q=m.frame((a.end+b.start)/2).find(s=>s.unit===g.id);assert(q&&q.kind==="dwell"&&q.speed===0,"Yila dwell")}}
 let checks=0,maxUnits=0,simultaneous=0,example=null;
 const overlap=(a,b)=>{const norm=u=>{const n=Math.hypot(u[0],u[1]);return [u[0]/n,u[1]/n]},U=norm(a.u),V=norm(b.u),A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1];return [U,A,V,B].every(k=>Math.abs(dot(D,k))<10*(Math.abs(dot(U,k))+Math.abs(dot(V,k)))+1.45*(Math.abs(dot(A,k))+Math.abs(dot(B,k)))-1e-5)};
 for(let q=0;q<86400;q++){const s=m.frame(q),metro=e.frame(0,q);maxUnits=Math.max(maxUnits,s.length);const onBridge=u=>u.p[0]>=800&&u.p[0]<=2600;if(s.some(onBridge)&&metro.some(u=>u.kind==="run"&&onBridge(u))){simultaneous++;if(example===null)example=q}for(const a of s){assert(a.cars.length===4&&a.speed<=160.000001,"Formation");for(const b of [...s,...metro]){if(a.unit===b.unit||Math.abs(a.p[0]-b.p[0])>290||Math.abs(a.p[1]-b.p[1])>12||Math.abs(a.p[2]-b.p[2])>4)continue;for(const c of a.cars)for(const d of b.cars){const cp=phys(c.p),dp=phys(d.p);if(Math.abs(cp[0]-dp[0])>23||Math.abs(cp[1]-dp[1])>8||Math.abs(cp[2]-dp[2])>3)continue;checks++;assert(!overlap({p:cp,u:c.physicalU||c.u},{p:dp,u:d.physicalU||d.u}),"Collision "+q+" "+a.unit+" "+b.unit)}}}}
 return {samples:86400,checks,maxUnits,simultaneous,example,maxJump,boundaries,reservations:m.reservations.length,...m.report};
}
console.log(verify(e,m,assert.ok));
console.log(testView(e,fs.readFileSync(path.join(__dirname,"../js/metro1-view.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../../realtimemap.html"),"utf8"),assert.ok,m,x));
