"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert");
const read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8");
const network=require("../js/rail-network.js"),timetable=require("../js/rail-timetable.js");
const trips=timetable.build(network.lines,network.ST,network.BT);
const klv=require("../railway/klv-9-design.js"),lrp=require("../railway/lrp-20000-design.js");
const metro1Design=require("../railway/metro1-design.js"),metro1=require("../js/metro1-operation.js"),
 mainline=require("../js/metro1-mainline.js"),fleetFactory=require("../js/havareiki-fleet.js");
const fleet=fleetFactory.create(trips,mainline.createCorridor(metro1.create(metro1Design,trips),klv,trips));
const model=require("../js/kirt-corridor.js").create(network,trips,fleet,klv,lrp);
const control=require("../js/kirt-control.js").create(model);
const dispatch=require("../js/kirt-dispatch.js").create(model,control);
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};

// Stations, distances and source-map trace.
assert.deepStrictEqual(model.stations.map(s=>s.code),["05","50","51","52","53","54","55","56","0E"]);checks++;
assert.deepStrictEqual(model.stations.map(s=>s.x),[0,39000,80110,119110,159110,198110,238220,277220,316220]);checks++;
for(const st of model.stations)assert.deepStrictEqual(model.alignment.stationMap[st.code],network.ST[st.code],st.code+" map coordinate");
checks+=model.stations.length;
ok(model.alignment.traces.length===8&&model.alignment.mainPixels>240,"source trace");
for(const st of model.stations){
 const p=model.alignment.mainMap(st.x);
 ok(Math.hypot(p[0]-network.ST[st.code][0],p[1]-network.ST[st.code][1])<1e-9,"trace station "+st.code);
}

// Current timetable: 46 passenger trains, freight excluded.
const counts={};for(const r of model.runs)counts[r.service]=(counts[r.service]||0)+1;
assert.deepStrictEqual(counts,{alinar:16,kirt:16,duram:10,intl:4});checks++;
ok(!model.runs.some(r=>r.trip.type==="freight"),"freight excluded");
ok(trips.filter(t=>t.type==="freight"&&t.line==="KIRT貨物短絡線").length===2,"two freight paths remain outside scope");
for(const run of model.runs){
 ok(run.events.length===9,run.id+" all stations");
 ok(run.maxSpeed<=160.001,run.id+" line speed "+run.maxSpeed);
 for(const node of run.nodes){
  const q=run.scheduledAt(node.stop?node.dep:node.arr);
  ok(Math.abs(q.x-node.x)<1e-6,run.id+" event position "+node.code);
 }
}
ok(lrp.cars_per_unit===6&&lrp.max_speed_kmh===200&&Math.abs(lrp.accel_m_s2-3.5/3.6)<1e-9,"LRP source values");
ok(model.runs.filter(r=>r.service==="kirt").every(r=>r.family.cars===6),"KIRT six cars");
ok(model.runs.filter(r=>r.service!=="kirt").every(r=>r.family.cars===4),"KLV-9 four cars");

// Physical roles, turnaround and day-boundary continuity.
for(const role of model.roles)for(let i=1;i<role.trips.length;i++){
 const prev=model.runById.get(role.trips[i-1]),next=model.runById.get(role.trips[i]);
 ok(next.start-prev.end>=900,role.id+" turnaround");
 ok(prev.events.at(-1).code===next.events[0].code,role.id+" same terminal");
}
for(let day=0;day<26;day++)for(const run of model.runs)ok(model.unitFor(day,run.id),run.id+" unit day "+day);
for(const unit of ["KT-01","KT-02","KT-03","KT-04","KD-01","KD-02","KD-03","KD-04","KI-01","KI-02"]){
 for(let day=0;day<8;day++){
  const a=model.roleForUnit(day,unit),b=model.roleForUnit(day+1,unit);
  const end=model.runById.get(a.trips.at(-1)).events.at(-1).code;
  const start=model.runById.get(b.trips[0]).events[0].code;
  // Duram roles start/end outside the shortcut; compare full trip terminals.
  const endFull=model.runById.get(a.trips.at(-1)).trip.events.at(-1).code;
  const startFull=model.runById.get(b.trips[0]).trip.events[0].code;
  ok(endFull===startFull||end===start,unit+" overnight continuity day "+day);
 }
}
ok(model.allUnits.length===18,"18 related units: "+model.allUnits.join(","));

// Layout: platforms, Bilaytsa loops/depot/KMRT boundary, locked freight lead.
const platform=id=>model.platforms.find(p=>p.id===id);
ok(platform("51-D").length===160&&platform("05-D").length===220&&platform("53-D").length===300,"platform lengths");
ok(model.tracks.some(t=>t.id==="KI-53-D-loop")&&model.tracks.some(t=>t.id==="KI-53-U-loop"),"Bilaytsa loops");
ok(model.tracks.filter(t=>/^KI-D[1-6]$/.test(t.id)).length===6,"depot roads");
ok(model.tracks.filter(t=>t.kind==="boundary"&&!t.locked).length===2,"KMRT connection in service");
ok(model.tracks.filter(t=>t.kind==="freight"&&t.locked).length===2,"freight lead locked");
ok(model.roads.length>=12&&model.observations.length===3,"places");

// All-day frame: unique cars, no same-lane body overlap.
dispatch.setScenario("normal");
let frameSamples=0,overlapChecks=0;
for(let t=0;t<86400;t+=60){
 const states=model.frame(t,0);frameSamples++;
 const carIds=states.flatMap(s=>s.cars.map(c=>c.id));
 ok(new Set(carIds).size===carIds.length,"unique cars "+t);
 for(let i=0;i<states.length;i++)for(let j=i+1;j<states.length;j++){
  const a=states[i],b=states[j];if(!a.tripId||!b.tripId)continue;
  if(Math.abs(a.p[1]-b.p[1])>4)continue;overlapChecks++;
  const ah=a.cars.length*10,bh=b.cars.length*10;
  ok(Math.abs(a.p[0]-b.p[0])>=ah+bh-1e-6,"body overlap "+t+" "+a.unit+" "+b.unit);
 }
}
ok(frameSamples===1440,"all-day samples");

// Control, power and ATS.
ok(control.blocks.length===1266,"blocks "+control.blocks.length);
ok(Math.max(...control.blocks.map(b=>b.length))<=500,"block length");
ok(control.signals.length===1266,"signals");
ok(control.districts.length===32,"power districts");
const power=control.powerAudit(0,300);
ok(power.over===0&&power.minVoltage>=1200,"power audit "+JSON.stringify(power));
ok(control.brakingDistance(160,0)>1500&&control.allowedSpeedKmh(500,0)<90,"ATS limits");
ok(control.simulateStop(100,700,0).within,"ATS stop within 700 m");

// Dispatch scenarios and block conflicts.
const scenarioResults={};
for(const name of Object.keys(dispatch.scenarios)){
 const plan=dispatch.setScenario(name);let conflicts=0;
 for(let t=0;t<86400;t+=120)conflicts+=control.snapshot(0,t).conflicts;
 scenarioResults[name]={affected:plan.affected.length,maxDelay:Math.round(plan.maxDelay),conflicts};
 ok(conflicts===0,name+" block conflicts");
}
ok(scenarioResults.normal.maxDelay===47,"normal running keeps only small block holds");
ok(scenarioResults.delay20.maxDelay===1200,"20 minute delay");
const stopPlan=dispatch.setScenario("signalStop");
ok(stopPlan.signalStop.stopEnd-stopPlan.signalStop.stopStart===120,"two minute signal stop");
const stopped=model.frame((stopPlan.signalStop.stopStart+stopPlan.signalStop.stopEnd)/2,0)
 .find(s=>s.tripId==="duram-down-360");
ok(stopped&&stopped.speed===0&&Math.abs(stopped.p[0]-100000)<1e-6,"signal stop position");
dispatch.setScenario("normal");

// Map position uses the same physical unit and trace.
const duram=trips.find(t=>t.id==="duram-down-360");
const mapPos=model.mapPosition(0,30600,duram);
ok(mapPos&&mapPos.unit===model.unitFor(0,duram.id)&&mapPos.x>450&&mapPos.x<465,"map position");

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
const KirtView=new Function("document","SceneGestures","KLV9Design","LRP20000Design",
 read("local-rail-scene.js")+"\n"+read("kirt-view.js")+";return KirtView")(
 doc,require("../js/scene-gestures.js"),klv,lrp);
const els=Object.fromEntries(["root","panel","place","follow","rows","status","position","km","location","caption","camera","zoom","jump"]
 .map(k=>[k,new El(k)]));
els.camera.value="oblique";els.zoom.value="1";
const view=KirtView.mount(model,fleet,els);
const walk=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(c=>walk(c,tag))];
view.sync(0,36000,true);
const rolling=els.root.children[4];
for(const st of model.stations){
 view.place(st.code);
 ok(Math.abs(+els.root.attrs["data-camera-x"]-st.x)<1e-6,"station camera "+st.code);
 ok(els.km.value===(st.x/1000).toFixed(3),"station km "+st.code);
 ok(!walk(els.root,"text").length,"no scene text "+st.code);
 ok(els.root.children[4]===rolling,"rolling retained "+st.code);
}
for(const id of ["KI-depot","KI-kmrt-boundary","KI-freight","KI-D3","KI-53-D-loop"]){
 view.place(id);ok(els.place.value===id,"place "+id);ok(!walk(els.root,"text").length,"no scene text "+id);
}
view.seekMain(159110);ok(view.navState().main&&view.navState().maxMeters===316220,"seek Bilaytsa");
els.km.value="238.220";els.km.emit("change");
ok(Math.abs(+els.root.attrs["data-camera-x"]-238220)<1e-6,"km input");
let followCases=0;
for(const unit of ["KT-01","KD-03","KI-01",model.unitFor(0,"alinar-down-425")]){
 els.follow.value=unit;els.follow.emit("change");
 for(const t of [21600,36000,50400]){
  view.sync(0,t,true);
  const s=model.frame(t,0).find(q=>q.unit===unit);
  if(s){ok(Math.abs(+els.root.attrs["data-camera-x"]-s.p[0])<1e-6,"follow "+unit+" "+t);followCases++}
  ok(els.root.children[4]===rolling,"rolling retained follow");
 }
}
ok(followCases>=6,"follow cases "+followCases);
// Car node identity is retained while the same car remains in view.
view.place("53");view.sync(0,30240,true);
const beforeCars=new Map(walk(els.root,"g").filter(g=>g.attrs["data-car"]).map(g=>[g.attrs["data-car"],g]));
view.sync(0,30241,true);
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

console.log({checks,stations:model.stations.length,trips:model.runs.length,counts,
 units:model.allUnits.length,blocks:control.blocks.length,districts:control.districts.length,
 power:{peakKw:Math.round(power.peakKw),minVoltage:Math.round(power.minVoltage),over:power.over},
 scenarioResults,frameSamples,overlapChecks,followCases,retainedCars:retained});
