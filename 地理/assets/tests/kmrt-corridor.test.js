"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert");
const read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8");
const network=require("../js/rail-network.js"),timetable=require("../js/rail-timetable.js");
const trips=timetable.build(network.lines,network.ST,network.BT);
const klv=require("../railway/klv-9-design.js"),lrp=require("../railway/lrp-20000-design.js"),
 f12=require("../railway/klv-f12-design.js");
const metro1Design=require("../railway/metro1-design.js"),metro1=require("../js/metro1-operation.js"),
 mainline=require("../js/metro1-mainline.js"),fleetFactory=require("../js/havareiki-fleet.js");
const fleet=fleetFactory.create(trips,mainline.createCorridor(metro1.create(metro1Design,trips),klv,trips));
const kirt=require("../js/kirt-corridor.js").create(network,trips,fleet,klv,lrp);
const kirtControl=require("../js/kirt-control.js").create(kirt);
const kirtDispatch=require("../js/kirt-dispatch.js").create(kirt,kirtControl);
kirtDispatch.setScenario("normal");
const model=require("../js/kmrt-corridor.js").create(network,trips,kirt,klv,f12);
const control=require("../js/kmrt-control.js").create(model);
const dispatch=require("../js/kmrt-dispatch.js").create(model,control,kirt);
kirt.setCoupledProvider(model.coupledCarsForKirt);
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};

// Stations, distances and source-map trace.
assert.deepStrictEqual(model.stations.map(s=>s.code),["53","60","61","42","62","63","64"]);checks++;
assert.deepStrictEqual(model.stations.map(s=>s.x),[0,78960,140010,177100,225680,269920,341570]);checks++;
for(const st of model.stations)assert.deepStrictEqual(model.alignment.stationMap[st.code],network.ST[st.code],st.code+" map coordinate");
checks+=model.stations.length;
ok(model.alignment.traces.length===6&&model.alignment.mainPixels>240,"source trace");
for(const st of model.stations){
 const p=model.alignment.mainMap(st.x);
 ok(Math.hypot(p[0]-network.ST[st.code][0],p[1]-network.ST[st.code][1])<1e-9,"trace station "+st.code);
}

// Current timetable: 20 KMRT trains, no freight, speed cap respected.
const counts={};for(const r of model.runs)counts[r.service]=(counts[r.service]||0)+1;
assert.deepStrictEqual(counts,{local:10,express:10});checks++;
for(const run of model.runs){
 ok(run.events.length===7,run.id+" all stations");
 ok(run.maxSpeed<=120.001,run.id+" line speed "+run.maxSpeed);
 ok(run.family.cars===4,run.id+" four cars");
 for(const node of run.nodes){
  const q=run.scheduledAt(node.stop?node.dep:node.arr);
  ok(Math.abs(q.x-node.x)<1e-6,run.id+" event position "+node.code);
 }
}
ok(f12.line_speed_kmh===120&&f12.max_speed_kmh===130&&Math.abs(f12.accel_m_s2-4.5/3.6)<1e-9,"F12 source values");
ok(f12.cars_per_unit===4&&f12.length_m===20,"F12 formation");

// Coupling plan: split/couple continuity with the same physical cars.
ok(model.couplings.length===10,"ten couplings");
for(const c of model.couplings){
 const run=model.runById.get(c.runId);
 if(c.dir>0){
  ok(c.splitSeconds===360||c.splitSeconds===3960,c.runId+" split wait "+c.splitSeconds);
  ok(run.start-c.alinarArr===c.splitSeconds,c.runId+" split clock");
 }else{
  ok(c.alinarDep-(run.end+480)===c.bufferSeconds,c.runId+" brake-test buffer");
  ok(c.bufferSeconds>=2520,c.runId+" waiting buffer");
 }
}
// Down split: combined consist at Bilaytsa, then the same KM cars depart.
{
 const t=387*60,states=model.frame(t,0),s=states.find(q=>q.tripId==="km-express-down-390");
 ok(s&&s.status==="分割作業"&&s.cars.length===8,"split consist");
 ok(s.cars.filter(c=>c.family==="KLV-F12").length===4&&s.cars.filter(c=>c.family==="KLV-9").length===4,"split families");
 const unit=s.unit,carIds=s.cars.filter(c=>c.family==="KLV-F12").map(c=>c.id);
 const dep=model.frame(392*60,0).find(q=>q.tripId==="km-express-down-390");
 ok(dep&&dep.unit===unit,"split unit continuity");
 assert.deepStrictEqual(dep.cars.map(c=>c.id),carIds);checks++;
 // The same cars are appended to the Alinar state in the KIRT scene.
 const kirtState=kirt.frame(360*60,0).find(q=>q.tripId==="alinar-down-305");
 ok(kirtState&&kirtState.cars.length===8,"KIRT coupled consist");
 assert.deepStrictEqual(kirtState.cars.filter(c=>c.family==="KLV-F12").map(c=>c.id),carIds);checks++;
}
// Up couple: wait, brake test, combined departure with the same cars.
{
 const wait=model.frame(700*60,0).find(q=>q.tripId==="km-express-up-420");
 ok(wait&&wait.status==="併結待機"&&wait.cars.length===4,"couple wait");
 const test=model.frame(728*60,0).find(q=>q.tripId==="km-express-up-420");
 ok(test&&test.status==="ブレーキ試験"&&test.cars.length===8,"brake test consist");
 assert.deepStrictEqual(test.cars.filter(c=>c.family==="KLV-F12").map(c=>c.id),wait.cars.map(c=>c.id));checks++;
 const kirtState=kirt.frame(740*60,0).find(q=>q.tripId==="alinar-up-590");
 ok(kirtState&&kirtState.cars.length===8,"KIRT coupled departure");
 assert.deepStrictEqual(kirtState.cars.filter(c=>c.family==="KLV-F12").map(c=>c.id),wait.cars.map(c=>c.id));checks++;
}

// Physical roles, turnaround and day-boundary continuity.
for(const role of model.roles)for(let i=1;i<role.trips.length;i++){
 const prev=model.runById.get(role.trips[i-1]),next=model.runById.get(role.trips[i]);
 ok(model.effectiveStart(next)-model.effectiveEnd(prev)>=900,role.id+" turnaround");
 ok(model.endTerminal(prev)===model.startTerminal(next),role.id+" same terminal");
}
for(let day=0;day<26;day++)for(const run of model.runs)ok(model.unitFor(day,run.id),run.id+" unit day "+day);
ok(model.allUnits.length===10,"10 units: "+model.allUnits.join(","));
for(const unit of model.allUnits.filter(u=>u!=="KM-R01")){
 for(let day=0;day<8;day++){
  const a=model.roleForUnit(day,unit),b=model.roleForUnit(day+1,unit);
  ok(a.endTerminal===b.startTerminal,unit+" overnight continuity day "+day);
 }
}

// Layout: platforms, loops, depots, locked Seran boundary.
const platform=id=>model.platforms.find(p=>p.id===id);
ok(platform("53-D").length===300&&platform("64-D").length===220&&platform("60-D").length===160,"platform lengths");
ok(model.tracks.some(t=>t.id==="KM-53-D-loop")&&model.tracks.some(t=>t.id==="KM-53-U-loop"),"Bilaytsa loops");
ok(model.tracks.filter(t=>/^KM-G[1-6]$/.test(t.id)).length===6,"Goneiki depot roads");
ok(model.tracks.filter(t=>t.kind==="boundary"&&!t.locked).length===4,"Seran connection in service");
ok(model.observations.length===4,"places");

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
ok(control.blocks.length===1368,"blocks "+control.blocks.length);
ok(Math.max(...control.blocks.map(b=>b.length))<=500,"block length");
ok(control.signals.length===1368,"signals");
ok(control.districts.length===35,"power districts");
const power=control.powerAudit(0,300);
ok(power.over===0&&power.minVoltage>=1200,"power audit "+JSON.stringify(power));
ok(control.brakingDistance(120,0)>700&&control.allowedSpeedKmh(500,0)<100,"ATS limits");
ok(control.simulateStop(100,700,0).within,"ATS stop within 700 m");

// Dispatch scenarios and block conflicts.
const scenarioResults={};
for(const name of Object.keys(dispatch.scenarios)){
 const plan=dispatch.setScenario(name);let conflicts=0;
 for(let t=0;t<86400;t+=120)conflicts+=control.snapshot(0,t).conflicts;
 scenarioResults[name]={affected:plan.affected.length,maxDelay:Math.round(plan.maxDelay),conflicts};
 ok(conflicts===0,name+" block conflicts");
}
ok(scenarioResults.normal.maxDelay===0,"normal on time");
ok(scenarioResults.delay20.maxDelay===1200,"20 minute delay");
const stopPlan=dispatch.setScenario("signalStop");
ok(stopPlan.signalStop.stopEnd-stopPlan.signalStop.stopStart===120,"two minute signal stop");
const stopped=model.frame((stopPlan.signalStop.stopStart+stopPlan.signalStop.stopEnd)/2,0)
 .find(s=>s.tripId==="km-express-down-390");
ok(stopped&&stopped.speed===0&&Math.abs(stopped.p[0]-100000)<1e-6,"signal stop position");
ok(stopPlan.couplingDelays.every(c=>c.alinarDelaySeconds===0),"coupling buffer absorbs delay");
dispatch.setScenario("normal");

// Map position uses the same physical unit and trace.
const express=trips.find(t=>t.id==="km-express-down-390");
const mapPos=model.mapPosition(0,450*60,express);
ok(mapPos&&mapPos.unit===model.unitFor(0,express.id)&&mapPos.x>450&&mapPos.x<500,"map position");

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
const KmrtView=new Function("document","SceneGestures","KLV9Design","KLVF12Design",
 read("local-rail-scene.js")+"\n"+read("kmrt-view.js")+";return KmrtView")(
 doc,require("../js/scene-gestures.js"),klv,f12);
const els=Object.fromEntries(["root","panel","place","follow","rows","status","position","km","location","caption","camera","zoom","jump"]
 .map(k=>[k,new El(k)]));
els.camera.value="oblique";els.zoom.value="1";
const view=KmrtView.mount(model,fleet,els);
const walk=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(c=>walk(c,tag))];
view.sync(0,450*60,true);
const rolling=els.root.children[4];
for(const st of model.stations){
 view.place(st.code);
 ok(Math.abs(+els.root.attrs["data-camera-x"]-st.x)<1e-6,"station camera "+st.code);
 ok(els.km.value===(st.x/1000).toFixed(3),"station km "+st.code);
 ok(!walk(els.root,"text").length,"no scene text "+st.code);
 ok(els.root.children[4]===rolling,"rolling retained "+st.code);
}
for(const id of ["KM-goneiki-depot","KM-bilaytsa-depot","KM-seran-boundary","KM-kirati-brt","KM-G3","KM-53-U-loop"]){
 view.place(id);ok(els.place.value===id,"place "+id);ok(!walk(els.root,"text").length,"no scene text "+id);
}
view.seekMain(177100);ok(view.navState().main&&view.navState().maxMeters===341570,"seek Marianei");
els.km.value="269.920";els.km.emit("change");
ok(Math.abs(+els.root.attrs["data-camera-x"]-269920)<1e-6,"km input");
let followCases=0;
for(const unit of ["KM-01","KM-03","KM-06",model.unitFor(0,"km-express-up-420")]){
 els.follow.value=unit;els.follow.emit("change");
 for(const t of [21600,450*60,700*60]){
  view.sync(0,t,true);
  const s=model.frame(t,0).find(q=>q.unit===unit);
  if(s){ok(Math.abs(+els.root.attrs["data-camera-x"]-s.p[0])<1e-6,"follow "+unit+" "+t);followCases++}
  ok(els.root.children[4]===rolling,"rolling retained follow");
 }
}
ok(followCases>=6,"follow cases "+followCases);
// Car node identity is retained while the same car remains in view.
view.place("53");view.sync(0,387*60,true);
const beforeCars=new Map(walk(els.root,"g").filter(g=>g.attrs["data-car"]).map(g=>[g.attrs["data-car"],g]));
view.sync(0,387*60+1,true);
const afterCars=new Map(walk(els.root,"g").filter(g=>g.attrs["data-car"]).map(g=>[g.attrs["data-car"],g]));
let retained=0;for(const [id,node] of beforeCars)if(afterCars.get(id)===node)retained++;
ok(retained>0,"car nodes retained "+retained);
view.place("overview");
ok(+els.root.attrs.viewBox.split(" ")[2]>300000,"overview width");
ok(walk(rolling,"circle").length>0,"overview markers");
view.place("53");ok(Math.abs(+els.root.attrs.viewBox.split(" ")[2]-460/1.5)<1e-6,"return detail");
const beforeZoom=els.root.attrs.viewBox;
els.root.emit("wheel",{deltaY:-120,deltaMode:0});
ok(+els.root.attrs.viewBox.split(" ")[2]<+beforeZoom.split(" ")[2],"wheel zoom");
els.root.emit("pointerdown");els.root.emit("pointermove",{clientX:540});els.root.emit("pointerup");
ok(els.place.value==="free","drag free move");

// Depot entry/exit is a continuous 180 s movement, never a teleport:
// sample every unit at 10 s intervals and bound the position jump.
{
 let prevPos=new Map(),maxJump=0,depotMoves=0;
 for(let t=4*3600;t<=23*3600;t+=10){
  const cur=new Map();
  for(const s of model.frame(t,0)){
   cur.set(s.unit,s.p);
   if(s.status==="入庫回送"||s.status==="出庫回送")depotMoves++;
   const q=prevPos.get(s.unit);
   if(q)maxJump=Math.max(maxJump,Math.hypot(s.p[0]-q[0],s.p[1]-q[1]));
  }
  prevPos=cur;
 }
 ok(depotMoves>0,"depot movements modelled "+depotMoves);
 ok(maxJump<600,"no teleport, max 10s jump "+maxJump.toFixed(1)+" m");
}
// Pantographs exist only on equipped cars (KLV-F12 cars 2 and 3);
// non-equipped cars carry panUp === null so no lowered frame is drawn.
{
 const s=model.frame(450*60,0).find(q=>q.cars.length===4);
 ok(s,"sample formation");
 assert.deepStrictEqual(s.cars.map(c=>c.panUp===null),[true,false,false,true]);checks++;
}

console.log({checks,stations:model.stations.length,trips:model.runs.length,counts,
 units:model.allUnits.length,blocks:control.blocks.length,districts:control.districts.length,
 power:{peakKw:Math.round(power.peakKw),minVoltage:Math.round(power.minVoltage),over:power.over},
 scenarioResults,frameSamples,overlapChecks,followCases,retainedCars:retained});
