"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),k=require("../railway/klv-9-design.js"),l=require("../railway/klv-l16-design.js"),n=load("rail-network.js","RailNetwork"),tr=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro1-operation.js").create(d,tr),m=require("../js/metro1-mainline.js").createCorridor(e,k,tr),F=require("../js/havareiki-fleet.js"),fleet=F.create(tr,m),mf=F.attach(m,fleet),x=require("../js/metro1-transfer.js").create(e,l,tr);x.depot=require("../js/metro1-transfer.js").createDepot(e,l,tr);x.workshop=require("../js/metro1-workshop.js").create(e,k,l,tr);
const dep=require("../js/maridia-depot-service.js").create(e,m,fleet,k);
const tp=require("../js/triport-depot-service.js").create(e,m,fleet,k);
function verify(e,m,mf,fleet,tp,assert){
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),T=new Map(e.tracks.map(t=>[t.id,t.points])),roads=[...T.keys()].filter(id=>/^HTP-S\d+$/.test(id));assert(roads.length===20&&tp.moves.length===36,"Road capacity");
 function overlap(a,b){const norm=u=>{const n=Math.hypot(u[0],u[1]);return [u[0]/n,u[1]/n]},U=norm(a.u),V=norm(b.u),A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1];return [U,A,V,B].every(q=>Math.abs(dot(D,q))<10*(Math.abs(dot(U,q))+Math.abs(dot(V,q)))+1.45*(Math.abs(dot(A,q))+Math.abs(dot(B,q)))-1e-5)}
 let maxJump=0,checks=0,handovers=0,nightPairs=0,maxLat=0,maxSpeed=0,moveSamples=0,minTrackSpacing=Infinity;
 for(const id of roads){const a=T.get(id);assert(dist(a[0],a.at(-1))===180,"Storage length");for(const j of roads.filter(j=>j!==id))minTrackSpacing=Math.min(minTrackSpacing,Math.abs(a[0][1]-T.get(j)[0][1]));}
 assert(minTrackSpacing===6,"Track spacing");
 const moves=tp.moves.slice().sort((a,b)=>a.start-b.start);for(let i=1;i<moves.length;i++)assert(moves[i-1].end+tp.margin<=moves[i].start+1e-7,"Shared throat");assert(moves.at(-1).end<86400,"Midnight");
 for(let t=0;t<86400;t++){const s=tp.frame(t),b=mf.frame(t).filter(q=>q.p[0]<150);assert(new Set([...s,...b].map(q=>q.unit)).size===s.length+b.length,"Duplicate "+t);assert(s.length<=20,"Capacity");for(const a of s.filter(q=>q.kind==="shunt"||q.kind==="dwell")){moveSamples++;maxSpeed=Math.max(maxSpeed,a.speed);for(const z of [...s,...b,...e.frame(0,t).filter(q=>q.p[0]<100)]){if(z.unit===a.unit||Math.abs(z.p[0]-a.p[0])>110||Math.abs(z.p[1]-a.p[1])>14)continue;for(const c of a.cars)for(const q of z.cars){if(dist(c.p,q.p)>25)continue;checks++;assert(!overlap(c,q),"Interference "+t)}}}}
 for(const q of moves){for(let i=0;i<=q.p.duration*4;i++){const [d,v]=tp.motion(q.p,i/4),a=e.sample(q.p,d-2),b=e.sample(q.p,d+2),theta=Math.abs(Math.atan2(a.u[0]*b.u[1]-a.u[1]*b.u[0],a.u[0]*b.u[0]+a.u[1]*b.u[1]));maxLat=Math.max(maxLat,v*v*theta/4)}}
 for(let day=0;day<26;day++){for(const q of moves){const unit=fleet.unitFor(day,q.trip),a=(q.kind==="out"?tp.frame(q.handoff-.0001,day):mf.frame(q.handoff-.0001,day)).find(s=>s.unit===unit),b=(q.kind==="out"?mf.frame(q.handoff,day):tp.frame(q.handoff,day)).find(s=>s.unit===unit);assert(a&&b,"Handoff");for(let i=0;i<4;i++){assert(a.cars[i].id===b.cars[i].id,"Car identity");const j=dist(a.cars[i].p,b.cars[i].p);maxJump=Math.max(maxJump,j);assert(j<.001,"Jump");handovers++}}
 const a=tp.frame(86399.999,day),b=tp.frame(0,day+1);assert(a.length===20&&b.length===20,"Night capacity");for(const z of a){const q=b.find(q=>q.unit===z.unit&&q.track===z.track);assert(q&&dist(q.p,z.p)<1e-7,"Night continuity");nightPairs++}}
 assert(maxSpeed<=25&&maxLat<=1,"Performance");
 return {samples:86400,moveSamples,checks,maxJump,handovers,nightPairs,maxLat,maxSpeed,minTrackSpacing,latest:moves.at(-1).end,first:moves[0].start,waitMax:Math.max(...moves.map(q=>q.kind==="out"?q.handoff-q.end:q.start-q.handoff))};
}
function testTriportView(engine,source,html,assert,mainline,transfer,depot,tp){
 class El{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.value="";this.textContent="";this.hidden=false;this.parent=null}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Non-finite "+k);this.attrs[k]=String(v)}append(...a){for(const n of a){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=this;this.children.push(n)}}replaceChildren(...a){for(const n of this.children)n.parent=null;this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}getBoundingClientRect(){return {width:390}}}
 const keys=["panel","day","open","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","mainline","scenario","transferStatus","fleetRows"],els=Object.fromEntries(keys.map(k=>[k,new El(k)]));
 for(const k of keys)assert(html.includes('id="metro1'+k[0].toUpperCase()+k.slice(1)+'"'),"HTML ID "+k);
 els.zoom.value="1";const document={createElementNS:(_,t)=>new El(t),createElement:t=>new El(t),activeElement:null};
 let now=0,id=0;const callbacks=new Map(),raf=f=>{callbacks.set(++id,f);return id},cancel=id=>callbacks.delete(id);
 const view=new Function("document","requestAnimationFrame","cancelAnimationFrame","performance",source+";return Metro1View")(document,raf,cancel,{now:()=>now});let chosenDay=-1,opened=false;
 const ui=view.mount(engine,els,d=>chosenDay=d,()=>opened=true,mainline,transfer),find=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>find(c,tag))];


 mainline.depotService=depot;mainline.triportService=tp;
 ui.sync(0,0,true,0);assert(els.rows.children.length===39,"Night rows");assert(els.fleetRows.children.length===46,"Fleet rows");
 let cases=0;for(const q of tp.moves){const unit=mainline.fleet.unitFor(0,q.trip);ui.startFollow(unit);for(const t of [q.start,q.start+q.p.duration/2,q.end-1,q.handoff-.001,q.handoff,q.kind==="in"?q.end+1:q.handoff+1]){ui.sync(0,t,true,0);const a=tp.frame(t,0).concat(mainline.frame(t,0)).find(s=>s.unit===unit);assert(a,"Unit");assert(Math.abs(+els.root.attrs["data-chainage"]-a.p[0])<1e-6,"Follow x");assert(Math.abs(+els.root.attrs["data-camera-y"]-a.p[1])<1e-6,"Follow y");assert(find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith(unit+"-")).length===4,"Four cars");cases++}}
 ui.sync(0,0,true,0);for(const key of ["HTP","HTP-throat",...Array.from({length:20},(_,i)=>"HTP-S"+String(i+1).padStart(2,"0"))]){els.place.value=key;els.place.handlers.change();assert(Math.abs(+els.root.attrs["data-chainage"]-engine.nodes.get(key==="HTP"?"HTP-center":key)[0])<1e-6,"Shortcut "+key);assert(els.location.textContent.includes("幹線留置所"),"Location "+key)}
 ui.startFollow("AL-R01");ui.sync(0,0,true,0);assert(els.follow.value==="AL-R01","Reserve");assert(find(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith("AL-R01-")).length===4,"Reserve cars");return {cases,nightRows:39,fleetRows:46,shortcuts:22};
}
console.log(verify(e,m,mf,fleet,tp,assert.ok));
console.log(testTriportView(e,fs.readFileSync(path.join(__dirname,"../js/metro1-view.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../../realtimemap.html"),"utf8"),assert.ok,mf,x,dep,tp));
