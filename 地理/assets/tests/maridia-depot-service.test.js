"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),k=require("../railway/klv-9-design.js"),l=require("../railway/klv-l16-design.js"),n=load("rail-network.js","RailNetwork"),tr=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro1-operation.js").create(d,tr),m=require("../js/metro1-mainline.js").createCorridor(e,k,tr),F=require("../js/havareiki-fleet.js"),fleet=F.create(tr,m),mf=F.attach(m,fleet),x=require("../js/metro1-transfer.js").create(e,l,tr);x.depot=require("../js/metro1-transfer.js").createDepot(e,l,tr);x.workshop=require("../js/metro1-workshop.js").create(e,k,l,tr);
const dep=require("../js/maridia-depot-service.js").create(e,m,fleet,k);
function verifyDepotService(e,m,mf,fleet,dep,workshop,assert){
 assert(dep.dayParking.length===22&&dep.unserved.length===0,"Maridia turnback coverage");
 for(const {incoming,outgoing} of dep.dayParking){
  const unit=fleet.unitFor(0,incoming.trip),parked=dep.frame((incoming.end+outgoing.start)/2,0).find(s=>s.unit===unit);
  assert(unit===fleet.unitFor(0,outgoing.trip)&&parked?.track===incoming.id&&parked.speed===0,"Same stock during turnback");
 }
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),N=4,L=20;
 const overlap=(a,b)=>{const norm=u=>{const z=Math.hypot(u[0],u[1]);return [u[0]/z,u[1]/z]},U=norm(a.u),V=norm(b.u),A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1],len=c=>c.type==="L16"?8:10,width=c=>c.type==="L16"?1.4:1.45;return [U,A,V,B].every(q=>Math.abs(dot(D,q))<len(a)*Math.abs(dot(U,q))+len(b)*Math.abs(dot(V,q))+width(a)*Math.abs(dot(A,q))+width(b)*Math.abs(dot(B,q))-1e-5)};
 let checks=0,maxSpeed=0,handovers=0,maxJump=0,nightPairs=0,workshopChecks=0;
 for(let t=0;t<86400;t++){const a=dep.frame(t,0),b=mf.frame(t,0).filter(s=>s.p[0]>42000);assert(new Set([...a,...b].map(s=>s.unit)).size===a.length+b.length,"Duplicate unit "+t);maxSpeed=Math.max(maxSpeed,...a.map(s=>s.speed));for(let i=0;i<a.length;i++)for(const s of [...a.slice(i+1),...b])for(const c of a[i].cars)for(const q of s.cars){if(dist(c.p,q.p)>25)continue;checks++;assert(!overlap(c,q),"Collision "+t)}
 if(t>=3600&&t<=workshop.completion){for(const s of a)for(const q of workshop.frame(0,t).filter(q=>q.workshop&&q.unit!==s.unit))for(const c of s.cars)for(const j of q.cars){if(dist(c.p,j.p)>25)continue;workshopChecks++;assert(!overlap(c,j),"Workshop collision "+t)}}
 }
 for(let day=0;day<26;day++){for(const q of dep.moves){const unit=fleet.unitFor(day,q.trip),a=(q.kind==="out"?dep.frame(q.handoff-.0001,day):mf.frame(q.handoff-.0001,day)).find(s=>s.unit===unit),b=(q.kind==="out"?mf.frame(q.handoff,day):dep.frame(q.handoff,day)).find(s=>s.unit===unit);assert(a&&b,"Missing handoff");for(let i=0;i<N;i++){assert(a.cars[i].id===b.cars[i].id,"Car ID");const jump=dist(a.cars[i].p,b.cars[i].p);maxJump=Math.max(maxJump,jump);assert(jump<.001,"Handoff jump");handovers++}}const a=dep.frame(86399.999,day),b=dep.frame(0,day+1);assert(a.length===3&&b.length===3,"Night count");for(const s of a){const q=b.find(q=>q.unit===s.unit&&q.track===s.track);assert(q&&dist(q.p,s.p)<1e-7,"Night continuity");nightPairs++}}
 const moves=dep.moves.slice().sort((a,b)=>a.start-b.start);for(let i=1;i<moves.length;i++)assert(moves[i-1].end+30<=moves[i].start,"East lead conflict");assert(maxSpeed<=25,"Speed");return {samples:86400,checks,workshopChecks,maxSpeed,handovers,maxJump,nightPairs,moves:moves.map(q=>({kind:q.kind,trip:q.trip,track:q.id,start:q.start,end:q.end,handoff:q.handoff,approach:q.reservation,length:q.p.length}))};
}
function testDepotView(engine,source,html,assert,mainline,transfer,depot){
 class El{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.value="";this.textContent="";this.hidden=false;this.parent=null}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Non-finite "+k);this.attrs[k]=String(v)}append(...a){for(const n of a){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=this;this.children.push(n)}}replaceChildren(...a){for(const n of this.children)n.parent=null;this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}getBoundingClientRect(){return {width:390}}}
 const keys=["panel","day","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","mainline","scenario","transferStatus","fleetRows"],els=Object.fromEntries(keys.map(k=>[k,new El(k)]));
 for(const k of keys)assert(html.includes('id="metro1'+k[0].toUpperCase()+k.slice(1)+'"'),"HTML ID "+k);
 els.zoom.value="1";const document={createElementNS:(_,t)=>new El(t),createElement:t=>new El(t),activeElement:null};
 let now=0,id=0;const callbacks=new Map(),raf=f=>{callbacks.set(++id,f);return id},cancel=id=>callbacks.delete(id);
 const view=new Function("document","requestAnimationFrame","cancelAnimationFrame","performance",source+";return Metro1View")(document,raf,cancel,{now:()=>now});let chosenDay=-1,opened=false;
 const ui=view.mount(engine,els,d=>chosenDay=d,()=>opened=true,mainline,transfer),find=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>find(c,tag))];

 mainline.depotService=depot;
 let cases=0;
 for(const q of depot.moves){const unit=mainline.fleet.unitFor(0,q.trip);ui.startFollow(unit);for(const t of [q.start,q.start+120,q.end-1,q.handoff-.001,q.handoff,q.kind==="in"?q.end+10:q.handoff+40]){ui.sync(0,t,true,0);const a=depot.frame(t,0).concat(mainline.frame(t,0)).find(s=>s.unit===unit);assert(a,"Expected unit "+t);assert(Math.abs(+els.root.attrs["data-chainage"]-a.p[0])<1e-6,"Depot follow");assert(find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith(unit+"-")).length===4,"Four cars");cases++}}
 ui.sync(0,0,true,0);assert(els.rows.children.length===20,"Night stock");
 ui.startFollow("KLV9-MD01");
 assert(find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith("KLV9-MD01-")).length===4,"Reserve in normal operation");assert(els.fleetRows.children.length===46,"Fleet count");
 for(const key of ["MD-S1","MD-S2","MD-T1","MD-S3","MD-S4","MD-east-split"]){els.place.value=key;els.place.handlers.change();assert(Math.abs(+els.root.attrs["data-chainage"]-engine.nodes.get(key)[0])<1e-6,"Shortcut "+key)}
 els.scenario.value="workshop";els.scenario.handlers.change();ui.sync(0,9000,true,0);assert(els.rows.children.length===21,"Workshop with stock");
 assert(find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith("KLV9-MD01-")).length===4,"Workshop reuses the same reserve");els.scenario.value="normal";els.scenario.handlers.change();ui.sync(0,3600,true,0);assert(els.rows.children.length===20,"Normal return");
 return {cases,nightRows:20,fleetRows:46,workshopRows:21};
}
console.log(verifyDepotService(e,m,mf,fleet,dep,x.workshop,assert.ok));
console.log(testDepotView(e,fs.readFileSync(path.join(__dirname,"../js/metro1-view.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../../realtimemap.html"),"utf8"),assert.ok,mf,x,dep));
