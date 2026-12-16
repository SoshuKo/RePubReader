"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),R=require("../js/station-scene.js"),D=require("../railway/metro2-design.js"),K=require("../railway/klv-9-design.js"),N=require("../js/rail-network.js"),T=require("../js/rail-timetable.js"),trips=T.build(N.lines,N.ST,N.BT),e=require("../js/metro2-operation.js").create(D,trips);
const read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8");
function testArkei(R,e,K,source,transport,assert){
 const base=514300,station=232200-base,junction=229700-base,lo=junction-650,hi=station+600;
 const stock=(day,x,y)=>({unit:"HV-"+String(day+1).padStart(2,"0"),p:[x,y],speed:0,status:"途中停車",tripId:"sample",track:"アーケイ中央",cars:Array.from({length:4},(_,i)=>({id:"HV-"+String(day+1).padStart(2,"0")+"-"+(i+1),p:[x+(i-1.5)*20,y],u:[1,0]}))});
 let pos=station,calledDay=-1,aspectCalls=0;
 const w={stations:[{code:"26",name:"ナーキ",x:199900},{code:"27",name:"アーケイ中央",x:232200}],laneY:(x,d,l)=>d===1?(l?-8:0):(l?12.2:4.2),frame(t,day){calledDay=day;return [stock(day,pos,0)]}};
 const control={nearbySignals:(a,b)=>station>=a&&station<=b?[{id:"CE-D-0-001",x:station,y:-2.4}]:[],liveAspect(id,t,states){aspectCalls++;assert(states.length===1);return {aspect:"green"}},districtAt:()=>({id:"CE-test"}),liveSupply:()=>({voltage:1490,kw:120})};
 const model={spec:{chainageKm:514.3},central:w,platforms:[...[[1,0,0,-1],[1,1,-8,-1],[-1,0,4.2,1],[-1,1,12.2,1]].map(([d,l,y,side])=>({id:"27-"+d+"-"+l,x:station,y,edgeSide:side}))],elevation:()=>150,frame:(t,day)=>w.frame(t,day),control};
 const a=R.sharedArkei(e,model,K),avail={border:true,central:true,urban:true,metro2:true,arkei:true,metro1:true};
 assert.deepEqual(R.select("27","rail",{...avail,shared:true}),{key:"metro2",place:"arkei"});
 assert.deepEqual(R.select("27","rail",{...avail,seran:true}),{key:"seran",place:"27"});assert.deepEqual(R.select("27","rail",{...avail,seran:true,trunkPreferred:true}),{key:"metro2",place:"arkei"});assert.deepEqual(R.select("M2-0","metro",avail),{key:"metro2",place:"M2-0"});assert.deepEqual(R.select("27","rail",{...avail,arkei:false,trunkPreferred:true}),{key:"border",place:"27"});
 assert.equal(a.station-junction,2500);assert.equal(a.lo,lo);assert.equal(a.hi,hi);assert.equal(a.platforms.length,4);assert.equal(a.tracks.length,6);
 let points=0;for(const t of e.tracks.filter(t=>["HV-D","HV-U"].includes(t.id)))for(const p of t.points){const q=a.toDetail(a.toCommon(...p)[0],t.id==="HV-D"?0:4.2);assert(Math.hypot(...q.map((v,i)=>v-p[i]))<1e-8);points++}
 for(const x of [lo,junction,station,hi]){
  const lanes=[-8,0,4.2,12.2];
  const projected=lanes.map(y=>a.toDetail(x,y));
  for(const [i,p] of projected.entries()){
   const q=a.toCommon(...p);
   assert(Math.hypot(q[0]-x,q[1]-lanes[i])<1e-8);
   if(i)assert(p[1]>projected[i-1][1],"Down and up tracks keep their left-hand order");
  }
  assert(Math.abs(a.centerY(projected[0][0])-(projected[1][1]+projected[2][1])/2)<1e-8);
 }
 const track=id=>e.tracks.find(t=>t.id===id).points;
 assert.deepEqual(e.nodes.get("HV-U"),e.nodes.get("HV-MZ-J"),"Existing receiving junction on the up track");
 assert.deepEqual(track("HV-reception").at(-1),e.nodes.get("HV-U"));
 assert.deepEqual(track("HV-crossover").at(-1),e.nodes.get("HV-U"));
 const [signalPosition]=a.signalSource(a.stationX-50,a.stationX+50);
 assert(signalPosition.p[1]<a.toDetail(station,0)[1],"Down signal stays to the left of the down track");
 for(const p of a.platforms){
  const original=model.platforms.find(q=>q.id===p.id);
  assert.equal(p.edgeSide,original.edgeSide,"Platform remains on the original side of its track");
 }
 for(const direction of [1,-1]){
  const y=w.laneY(station,direction,0),car=stock(13,station,y);
  const frame=w.frame;
  w.frame=()=>[car];
  const projected=a.frame(13,direction===1?22213:22214)[0];
  assert(direction*(projected.p[1]-a.centerY(a.stationX))<0,"Train runs on its left in the shared scene");
  for(const c of projected.cars)assert(direction*(c.p[1]-a.centerY(c.p[0]))<0,"Every car remains on its track");
  w.frame=frame;
 }
 class El{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.handlers={};this.value="";this.textContent="";this.hidden=false;this.style={};this.parentNode=null}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Finite "+k);this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]}append(...a){for(const n of a)this.insertBefore(n,null)}insertBefore(n,at){if(n===at)return;if(n.parentNode)n.parentNode.removeChild(n);this.children.splice(at?this.children.indexOf(at):this.children.length,0,n);n.parentNode=this}removeChild(n){this.children.splice(this.children.indexOf(n),1);n.parentNode=null;return n}replaceChildren(...a){for(const n of this.children.slice())this.removeChild(n);this.append(...a)}addEventListener(k,f){(this.handlers[k]??=[]).push(f)}getBoundingClientRect(){return {left:0,top:0,width:960,height:350}}}
 const doc={createElement:t=>new El(t),createElementNS:(_,t)=>new El(t),activeElement:null},V=new Function("document","performance",source+";return Metro2View")(doc,{now:()=>0}),els=Object.fromEntries(["panel","day","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","camera","scenario"].map(k=>[k,new El(k)]));els.zoom.value="1";els.scenario.value="normal";const ui=V.mount(e,els,()=>{},()=>{}),leaves=[],opens=[];
 ui.setShared({...a,leave:q=>{leaves.push(q);return true},openLine:q=>opens.push(q)},[{code:"27",name:"アーケイ中央"},{code:"28",name:"ティレリウレイ"}]);
 ui.selectPlace("arkei");ui.sync(2,22215,true,0,0,false,13);assert.equal(calledDay,13);assert(els.location.textContent.startsWith("アーケイ中央駅（幹線）")&&els.location.textContent.includes("232.200"));
 const walk=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(c=>walk(c,tag))],cars=()=>walk(els.root,"g").filter(g=>g.attrs["data-car"]?.startsWith("HV-14-"));
 assert.equal(cars().length,4);assert.equal(walk(els.root,"g").filter(g=>g.attrs["data-mainline-platform"]).length,4);assert(walk(els.root,"image").some(i=>i.attrs.href==="assets/railway/klv-9-mc-detail-body.svg"));assert.equal(els.rows.children.length,12);assert(els.status.textContent.includes("1490 V"));
 const signal=walk(els.root,"g").find(g=>g.attrs["data-mainline-signal"]);assert(signal);assert(walk(signal,"circle").some(l=>l.attrs.fill==="#4cb86c"));const before=cars()[0],calls=aspectCalls;ui.sync(2,22215.5,true,0,0,false,13);assert.equal(aspectCalls,calls);assert(cars().includes(before));
 ui.startFollow("HV-14");pos=station+10;ui.sync(2,22216,true,0,0,false,13);assert.equal(+els.root.attrs["data-chainage"],a.stationX+10);pos=hi+1;ui.sync(2,22217,true,0,0,false,13);assert.equal(leaves.at(-1).unit,"HV-14");assert.equal(leaves.at(-1).x,hi+1);
 pos=station;ui.selectPlace("M2-0");ui.sync(2,22218,true,0,0,false,13);assert.equal(+els.root.attrs["data-chainage"],0);assert(els.location.textContent.startsWith("マラゼイ駅（地下鉄2号線）"));
 assert.equal(els.root.attrs["data-scene-level"],"metro");
 assert(!walk(els.root,"g").some(g=>g.attrs["data-mainline-platform"]||g.attrs["data-mainline-signal"]||g.attrs["data-charger"]));
 assert(!walk(els.root,"image").some(i=>i.attrs.href?.includes("klv-9-")));
 ui.selectPlace("junction");ui.sync(2,22218,true,0,0,false,13);assert.equal(+els.root.attrs["data-chainage"],e.nodes.get("HV-MZ-J")[0]);ui.selectPlace("line:28");assert.equal(opens[0],"28");
 assert(transport.includes('StationScene.sharedArkei(metroEngine,borderModel,KLV9Design)')&&transport.includes('selectedDetail==="metro2",paused?0:+$("speed").value,t,advance,metro1Day'));
 return {originalTrackPoints:points,coordinateRoundTrips:16,platforms:4,mainlineCars:4,signals:1,daySeparation:true,followBoundary:true,metroStationAndJunction:true};
}
console.log(testArkei(R,e,K,read("local-rail-scene.js")+"\n"+read("metro2-view.js"),read("transport.js"),assert));
