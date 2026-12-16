"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert");
const read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8");
const network=require("../js/rail-network.js"),timetable=require("../js/rail-timetable.js");
const trips=timetable.build(network.lines,network.ST,network.BT);
const klv=require("../railway/klv-9-design.js"),lrp=require("../railway/lrp-20000-design.js"),
 klv7=require("../railway/klv-7-design.js");
const metro1Design=require("../railway/metro1-design.js"),metro1=require("../js/metro1-operation.js"),
 mainline=require("../js/metro1-mainline.js"),fleetFactory=require("../js/havareiki-fleet.js");
const fleet=fleetFactory.create(trips,mainline.createCorridor(metro1.create(metro1Design,trips),klv,trips));
const kirt=require("../js/kirt-corridor.js").create(network,trips,fleet,klv,lrp);
const kirtControl=require("../js/kirt-control.js").create(kirt);
const kirtDispatch=require("../js/kirt-dispatch.js").create(kirt,kirtControl);
kirtDispatch.setScenario("normal");
const model=require("../js/coast-corridor.js").create(network,trips,kirt,klv,klv7);
const control=require("../js/coast-control.js").create(model);
const dispatch=require("../js/coast-dispatch.js").create(model,control,kirt);
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};

// Stations, distances and source-map trace.
assert.deepStrictEqual(model.stations.map(s=>s.code),
 ["00","01","02","03","04","05","06","07","08","09","0A","0B","0C","0D","0E","0F","10","11"]);checks++;
assert.deepStrictEqual(model.stations.map(s=>s.x),
 [0,57700,81500,99900,123600,142300,176200,216100,237300,258900,311300,362300,398400,424900,452000,482800,528500,568800]);checks++;
for(const st of model.stations)assert.deepStrictEqual(model.alignment.stationMap[st.code],network.ST[st.code],st.code+" map coordinate");
checks+=model.stations.length;
ok(model.alignment.traces.length===17&&model.alignment.mainPixels>700,"source trace");
for(const st of model.stations){
 const p=model.alignment.mainMap(st.x);
 ok(Math.hypot(p[0]-network.ST[st.code][0],p[1]-network.ST[st.code][1])<1e-9,"trace station "+st.code);
}
// Tinaneiki (coast) is not Tinareiki (Havareiki line).
ok(model.stations.find(s=>s.code==="01").name==="ティナネイキ","Tinaneiki");
ok(!model.stations.some(s=>s.name==="ティナレイキ"),"no Tinareiki on coast");

// Current timetable: 153 trips, 163 coast legs, speed cap respected.
const counts={};for(const r of model.runs)counts[r.service]=(counts[r.service]||0)+1;
assert.deepStrictEqual(counts,{north:34,central:29,rush:10,south:34,rapid:14,duram:20,alinar:16,frikau:2,intl:4});checks++;
ok(model.tripLegs.size===153&&model.runs.length===163,"trip/leg counts");
for(const run of model.runs){
 ok(run.maxSpeed<=160.001,run.id+" line speed "+run.maxSpeed);
 ok(run.family.cars===4,run.id+" four cars");
 for(const node of run.nodes){
  const q=run.scheduledAt(node.stop?node.dep:node.arr);
  ok(Math.abs(q.x-node.x)<1e-6,run.id+" event position "+node.code);
 }
}
ok(klv7.cars_per_unit===4&&klv7.length_m===20,"KLV-7 formation");

// Through-unit continuity with the KIRT scene: same unit and car ids.
for(const tripId of ["duram-down-360","duram-up-390","intl-dulabay-out-540","alinar-down-305","alinar-up-350"]){
 ok(model.unitFor(0,tripId)===kirt.unitFor(0,tripId),tripId+" unit continuity");
}
{
 // Duram north leg (coast) and shortcut (KIRT) show the same cars.
 const coastState=model.frame(370*60,0).find(s=>s.tripId==="duram-down-360");
 const kirtState=kirt.frame(500*60,0).find(s=>s.tripId==="duram-down-360");
 ok(coastState&&kirtState,"duram states");
 assert.deepStrictEqual(coastState.cars.map(c=>c.id),kirtState.cars.map(c=>c.id));checks++;
 const alinarState=model.frame(465*60,0).find(s=>s.tripId==="alinar-down-305");
 ok(alinarState&&alinarState.unit===kirt.unitFor(0,"alinar-down-305"),"alinar south leg unit");
}
// Frikau is KLV-7 300-series, one unit both ways.
ok(model.unitFor(0,"intl-frikau-out-480")==="KI-03"&&model.unitFor(0,"intl-frikau-in-1070")==="KI-03","frikau unit");
{
 const s=model.frame(500*60,0).find(q=>q.tripId==="intl-frikau-out-480");
 ok(s&&s.cars.every(c=>c.family==="KLV-7-300"),"frikau family");
}

// Physical roles: minimum chain cover, turnaround, overnight continuity.
ok(model.coastUnitCount===34,"34 coast units: "+model.coastUnitCount);
ok(model.allUnits.length===49,"49 related units");
assert.deepStrictEqual(model.slotCount,{"00":6,"05":12,"0E":15,"11":2});checks++;
assert.deepStrictEqual(model.balancingLinks,[{from:"0E",to:"05",afterRole:model.balancingLinks[0].afterRole}]);checks++;
for(const role of model.roles)for(let i=1;i<role.runs.length;i++){
 const prev=role.runs[i-1],next=role.runs[i];
 ok(next.start-prev.end>=model.turnaround,role.id+" turnaround");
 ok(prev.events.at(-1).code===next.events[0].code,role.id+" same terminal");
}
for(let day=0;day<14;day++)for(const run of model.runs)ok(model.unitFor(day,run.id),run.id+" unit day "+day);
for(const unit of model.allUnits.filter(u=>u.startsWith("CW-")&&!u.includes("R"))){
 for(let day=0;day<14;day++){
  const a=model.roleForUnit(day,unit),b=model.roleForUnit(day+1,unit);
  ok(a.endTerminal===b.startTerminal||(a.endTerminal==="0E"&&b.startTerminal==="05"),
   unit+" overnight continuity day "+day);
 }
}
// Every coast job is covered exactly once by the roles.
{
 const covered=model.roles.filter(r=>r.pool==="coast").flatMap(r=>r.trips);
 ok(covered.length===121&&new Set(covered).size===121,"121 coast jobs covered once");
}

// Layout: platforms, loops at all stations, depots, locked boundaries.
const platform=id=>model.platforms.find(p=>p.id===id);
ok(platform("00-D").length===220&&platform("01-D").length===200&&platform("02-D").length===160,"platform lengths");
for(const st of model.stations)
 ok(model.tracks.some(t=>t.id==="CB-"+st.code+"-D-loop")&&model.tracks.some(t=>t.id==="CB-"+st.code+"-U-loop"),
  st.code+" passing loops");
ok(model.tracks.filter(t=>t.kind==="boundary"&&t.locked&&!t.otherLine).length===9,"locked connection boundaries");
ok(model.tracks.filter(t=>t.kind==="boundary"&&t.locked&&t.otherLine).length===20,"shared-station other lines: 5 premises x main pair + loop pair");
ok(model.tracks.filter(t=>t.kind==="boundary"&&!t.locked).length===2,"Seran connection in service");
ok(model.observations.length===8,"places");
for(const code of ["00","05","0E","11"])
 ok(model.depotRoads[code].count>=model.slotCount[code]+2,code+" depot capacity");

// All-day frame: unique cars, no same-lane body overlap.
dispatch.setScenario("normal");
let frameSamples=0,overlapChecks=0;
for(let t=0;t<86400;t+=60){
 const states=model.frame(t,0);frameSamples++;
 const carIds=states.flatMap(s=>s.cars.map(c=>c.id));
 ok(new Set(carIds).size===carIds.length,"unique cars "+t);
 for(let i=0;i<states.length;i++)for(let j=i+1;j<states.length;j++){
  const a=states[i],b=states[j];
  if(Math.abs(a.p[1]-b.p[1])>4)continue;overlapChecks++;
  const ah=a.cars.length*10,bh=b.cars.length*10;
  ok(Math.abs(a.p[0]-b.p[0])>=ah+bh-1e-6,"body overlap "+t+" "+a.unit+" "+b.unit);
 }
}
ok(frameSamples===1440,"all-day samples");

// Control, power and ATS.
ok(control.blocks.length===2276,"blocks "+control.blocks.length);
ok(Math.max(...control.blocks.map(b=>b.length))<=500,"block length");
ok(control.signals.length===2276,"signals");
ok(control.districts.length===57,"power districts");
const power=control.powerAudit(0,300);
ok(power.over===0&&power.minVoltage>=1200,"power audit "+JSON.stringify(power));
ok(control.brakingDistance(160,0)>1500&&control.allowedSpeedKmh(500,0)<100,"ATS limits");
ok(control.simulateStop(100,700,0).within,"ATS stop within 700 m");

// Dispatch scenarios and block conflicts.  Normal operation already needs
// passing-loop holds: the current timetable overtakes 63 times away from
// the source-designated overtaking stations.
const scenarioResults={};
for(const name of Object.keys(dispatch.scenarios)){
 const plan=dispatch.setScenario(name);let conflicts=0;
 for(let t=0;t<86400;t+=120)conflicts+=control.snapshot(0,t).conflicts;
 scenarioResults[name]={affected:plan.affected.length,maxDelay:Math.round(plan.maxDelay),conflicts};
 ok(conflicts===0,name+" block conflicts");
}
ok(scenarioResults.normal.maxDelay>0&&scenarioResults.normal.maxDelay<=1200,
 "normal passing holds bounded: "+scenarioResults.normal.maxDelay);
ok(scenarioResults.delay20.maxDelay===1200,"20 minute delay");
ok(model.delayOf("coast-central-down-310")>=0,"target delay recorded");
const stopPlan=dispatch.setScenario("signalStop");
ok(stopPlan.signalStop.stopEnd-stopPlan.signalStop.stopStart===120,"two minute signal stop");
const stopped=model.frame((stopPlan.signalStop.stopStart+stopPlan.signalStop.stopEnd)/2,0)
 .find(s=>s.tripId==="coast-rapid-up-595");
ok(stopped&&stopped.speed===0&&Math.abs(stopped.p[0]-200000)<1e-6,"signal stop position");
dispatch.setScenario("normal");
// KIRT delay inheritance into the south leg.
kirtDispatch.setScenario("delay20");
dispatch.setScenario("normal");
ok(model.delayOf("alinar-down-305")>=0,"alinar delay inheritance evaluated");
kirtDispatch.setScenario("normal");
dispatch.setScenario("normal");

// Map position uses the same physical unit and trace.
const rapid=trips.find(t=>t.id==="coast-rapid-up-595");
const mapPos=model.mapPosition(0,700*60,rapid);
ok(mapPos&&mapPos.unit===model.unitFor(0,rapid.id),"map position unit");

// Station-scene routing: normal display of a multi-line station uses
// the all-lines premises scene; route filters select their own scene.
const StationScene=require("../js/station-scene.js");
const avail={rail:true,metro1:true,metro2:true,border:true,kirt:true,kmrt:true,coast:true,
 central:true,urban:true,mountain:true,arkei:true,gij:true};
ok(StationScene.select("00","rail",avail).key==="coast","Gyurabei coast");
ok(StationScene.select("0B","rail",avail).key==="coast","Ganeiki coast");
ok(StationScene.select("05","rail",avail).key==="coast","Ira default all-lines coast premises");
ok(StationScene.select("05","rail",{...avail,trunkPreferred:true}).key!=="coast","Ira trunk filter not coast");
ok(StationScene.select("05","rail",{...avail,coastPreferred:true}).key==="coast","Ira coast preferred");
ok(StationScene.select("0A","rail",avail).key==="coast","Dariginasei default all-lines coast premises");
ok(StationScene.select("0A","rail",{...avail,tsapaPreferred:true}).key==="rail","Dariginasei Tsapa filter");
ok(StationScene.select("0A","rail",{...avail,coastPreferred:true}).key==="coast","Dariginasei coast preferred");
ok(StationScene.select("0E","rail",avail).key==="coast","Seran default all-lines coast premises");
ok(StationScene.select("0E","rail",{...avail,coastPreferred:true}).key==="coast","Seran coast preferred");

// Pseudo-DOM view: places, follow, km, overview, no scene text, node retention.
class El{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.handlers={};this.value="";this.textContent="";this.style={};this.parentNode=null}
 setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"finite "+k+" "+v);this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]}
 append(...a){for(const n of a)this.insertBefore(n,null)}
 insertBefore(n,at){if(n===at)return;if(n.parentNode)n.parentNode.removeChild(n);this.children.splice(at?this.children.indexOf(at):this.children.length,0,n);n.parentNode=this}
 removeChild(n){this.children.splice(this.children.indexOf(n),1);n.parentNode=null;return n}
 replaceChild(n,old){const i=this.children.indexOf(old);if(n.parentNode)n.parentNode.removeChild(n);this.children[i]=n;old.parentNode=null;n.parentNode=this;return old}
 replaceChildren(...a){for(const n of this.children.slice())this.removeChild(n);this.append(...a)}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f)}
 getBoundingClientRect(){return {left:0,top:0,width:960,height:350}}
 setPointerCapture(){}
 emit(k,p={}){for(const f of this.handlers[k]||[])f({pointerType:"touch",pointerId:1,button:0,clientX:480,clientY:175,preventDefault(){},stopImmediatePropagation(){},...p})}
}
const doc={createElement:t=>new El(t),createElementNS:(n,t)=>new El(t)};
const CoastView=new Function("document","SceneGestures","KLV9Design","KLV7Design","HavareikiScenery",
 read("local-rail-scene.js")+"\n"+read("coast-view.js")+";return CoastView")(
 doc,require("../js/scene-gestures.js"),klv,klv7,require("../js/havareiki-scenery.js"));
const els=Object.fromEntries(["root","panel","place","follow","rows","status","position","km","location","caption","camera","zoom","jump"]
 .map(k=>[k,new El(k)]));
els.camera.value="oblique";els.zoom.value="1";
const view=CoastView.mount(model,fleet,els);
const walk=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(c=>walk(c,tag))];
view.sync(0,500*60,true);
const rolling=els.root.children[4];
for(const st of model.stations){
 view.place(st.code);
 ok(Math.abs(+els.root.attrs["data-camera-x"]-st.x)<1e-6,"station camera "+st.code);
 ok(els.km.value===(st.x/1000).toFixed(3),"station km "+st.code);
 ok(!walk(els.root,"text").length,"no scene text "+st.code);
 ok(els.root.children[4]===rolling,"rolling retained "+st.code);
}
for(const id of ["CB-depot-00","CB-depot-05","CB-depot-0E","CB-depot-11","CB-seran-boundary","CB-04-D-loop"]){
 view.place(id);ok(els.place.value===id,"place "+id);ok(!walk(els.root,"text").length,"no scene text "+id);
}
view.seekMain(362300);ok(view.navState().main&&view.navState().maxMeters===568800,"seek Ganeiki");
els.km.value="452.000";els.km.emit("change");
ok(Math.abs(+els.root.attrs["data-camera-x"]-452000)<1e-6,"km input");
let followCases=0;
for(const unit of ["CW-01","CW-10","KI-03",model.unitFor(0,"duram-down-360")]){
 els.follow.value=unit;els.follow.emit("change");
 for(const t of [21600,500*60,700*60]){
  view.sync(0,t,true);
  const s=model.frame(t,0).find(q=>q.unit===unit);
  if(s){ok(Math.abs(+els.root.attrs["data-camera-x"]-s.p[0])<1e-6,"follow "+unit+" "+t);followCases++}
  ok(els.root.children[4]===rolling,"rolling retained follow");
 }
}
ok(followCases>=6,"follow cases "+followCases);
view.place("05");view.sync(0,700*60,true);
const beforeCars=new Map(walk(els.root,"g").filter(g=>g.attrs["data-car"]).map(g=>[g.attrs["data-car"],g]));
view.sync(0,700*60+1,true);
const afterCars=new Map(walk(els.root,"g").filter(g=>g.attrs["data-car"]).map(g=>[g.attrs["data-car"],g]));
let retained=0;for(const [id,node] of beforeCars)if(afterCars.get(id)===node)retained++;
ok(retained>0,"car nodes retained "+retained);
view.place("overview");
ok(+els.root.attrs.viewBox.split(" ")[2]>300000,"overview width");
ok(walk(rolling,"circle").length>0,"overview markers");
view.place("05");ok(Math.abs(+els.root.attrs.viewBox.split(" ")[2]-460/1.5)<1e-6,"return detail");
const beforeZoom=els.root.attrs.viewBox;
els.root.emit("wheel",{deltaY:-120,deltaMode:0});
ok(+els.root.attrs.viewBox.split(" ")[2]<+beforeZoom.split(" ")[2],"wheel zoom");
els.root.emit("pointerdown");els.root.emit("pointermove",{clientX:540});els.root.emit("pointerup");
ok(els.place.value==="free","drag free move");

console.log({checks,stations:model.stations.length,trips:model.tripLegs.size,legs:model.runs.length,counts,
 units:model.allUnits.length,coastUnits:model.coastUnitCount,blocks:control.blocks.length,
 districts:control.districts.length,
 power:{peakKw:Math.round(power.peakKw),minVoltage:Math.round(power.minVoltage),over:power.over},
 scenarioResults,frameSamples,overlapChecks,followCases,retainedCars:retained});
