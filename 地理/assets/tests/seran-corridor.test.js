"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert");
const read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8");
const network=require("../js/rail-network.js"),timetable=require("../js/rail-timetable.js");
const trips=timetable.build(network.lines,network.ST,network.BT);
const klv=require("../railway/klv-9-design.js");
const model=require("../js/seran-corridor.js").create(network,trips,klv);
const control=require("../js/seran-control.js").create(model);
const dispatch=require("../js/seran-dispatch.js").create(model,control);
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};

// Stations, distances and source-map trace.
assert.deepStrictEqual(model.stations.map(s=>s.code),
 ["0E","40","41","42","43","45","27"]);checks++;
assert.deepStrictEqual(model.stations.map(s=>s.x),
 [0,42400,63200,85000,116300,216620,237020]);checks++;
for(const st of model.stations){
 const expected=st.code==="27"?[647,424]:network.ST[st.code];
 assert.deepStrictEqual(model.alignment.stationMap[st.code],expected,st.code+" map coordinate");
}
checks+=model.stations.length;
ok(model.alignment.traces.length===6&&model.alignment.mainPixels>300,"source trace");
for(const st of model.stations){
 const p=model.alignment.mainMap(st.x);
 const expected=st.code==="27"?[647,424]:network.ST[st.code];
 ok(Math.hypot(p[0]-expected[0],p[1]-expected[1])<1e-9,"trace station "+st.code);
}
// The signal box is not a passenger station.
ok(model.signalBox.code==="44"&&model.signalBox.x===166460,"signal box chainage");
ok(!model.stations.some(s=>s.code==="44"),"signal box not a station");
ok(!model.platforms.some(p=>p.id.startsWith("44-")),"signal box has no platform");
ok(model.observations.some(o=>o.id==="SR-signalbox"),"signal box selectable as facility");

// Current timetable: 10 ordinary trains, 209 minutes, exact events.
ok(model.tripLegs.size===10&&model.runs.length===10,"trip counts");
for(const run of model.runs){
 ok(run.end-run.start===209*60,"209 minutes "+run.tripId);
 for(const part of run.parts){
  const corrected=[part.from,part.to].includes("43")&&[part.from,part.to].includes("45");
  ok(part.curve.max*3.6<=(corrected?115:100),"speed cap "+run.tripId+" "+part.from);
 }
 for(const node of run.nodes){
  const q=run.scheduledAt(node.arr);
  ok(Math.abs(q.x-node.x)<1e-6&&q.v===0,"arrival "+run.tripId+" "+node.code);
 }
 const dwell=Object.fromEntries(run.events.map(e=>[e.code,Math.round((e.dep-e.arr)*10)/10]));
 if(run.dir>0)ok(dwell["40"]===2&&dwell["45"]===2&&dwell["41"]===1,"dwell "+run.tripId);
 // Signal box is passed without stopping in the published timetable.
 const passT=run.scheduledTimeAt(model.signalBox.x);
 ok(run.scheduledAt(passT).v>0,"signal box passed "+run.tripId);
}

// Physical fleet: minimum chain cover, role cycles, day continuity.
ok(model.unitCount===4,"four operating units");
assert.deepStrictEqual(model.allUnits,["SR-01","SR-02","SR-03","SR-04","SR-R01"]);checks++;
{
 const covered=model.roles.flatMap(r=>r.trips);
 ok(covered.length===10&&new Set(covered).size===10,"10 jobs covered once");
 for(const role of model.roles)for(let i=1;i<role.runs.length;i++)
  ok(role.runs[i].start-role.runs[i-1].end>=model.turnaround,"turnaround "+role.id);
 // Overnight: two units at each terminal, successor starts there.
 ok(model.roles.filter(r=>r.endTerminal==="0E").length===2,"overnight Seran");
 ok(model.roles.filter(r=>r.endTerminal==="27").length===2,"overnight Arkei");
 for(const day of [0,1,2,3]){
  for(const run of model.runs){
   const unit=model.unitFor(day,run.tripId);
   ok(model.allUnits.includes(unit),"unit day "+day+" "+run.tripId);
   const role=model.roleForUnit(day,unit);
   ok(role.trips.includes(run.tripId),"role day "+day+" "+run.tripId);
  }
 }
 // The two-unit cycle rotates; the single-role cycles are stable.
 ok(model.unitFor(0,"seran-down-360")!==model.unitFor(1,"seran-down-360"),"cycle rotates");
 ok(model.unitFor(0,"seran-down-360")===model.unitFor(2,"seran-down-360"),"cycle period two");
}

// Layout: platforms, loops, depots, boundaries.
const platform=id=>model.platforms.find(p=>p.id===id);
ok(platform("0E-D").length===220&&platform("40-D").length===200&&platform("41-D").length===160,"platform lengths");
for(const code of ["0E","40","42","45","27","44"])
 ok(model.tracks.some(t=>t.id==="SR-"+code+"-D-loop")&&model.tracks.some(t=>t.id==="SR-"+code+"-U-loop"),
  code+" passing loops");
ok(!model.tracks.some(t=>t.id==="SR-41-D-loop"),"Kikaan main-line stop only");
ok(model.tracks.filter(t=>t.kind==="boundary"&&t.locked&&!t.otherLine).length===4,"locked connection boundaries");
ok(model.sharedPremises.length===4,"shared station route declarations");
ok(model.tracks.filter(t=>t.kind==="boundary"&&!t.locked).length===6,"coast/KMRT connections in service");
ok(model.observations.length===6,"places");
for(const code of ["0E","27"])
 ok(model.depotRoads[code].count>=model.slotRoadsNeeded[code]+2,code+" depot capacity");

// All-day frame: unique cars, no same-lane body overlap.
dispatch.setScenario("normal");
let frameSamples=0;
for(let t=0;t<86400;t+=60){
 const states=model.frame(t,0);frameSamples++;
 ok(states.length===5,"five units placed "+t);
 const carIds=states.flatMap(s=>s.cars.map(c=>c.id));
 ok(new Set(carIds).size===carIds.length,"unique cars "+t);
 for(let i=0;i<states.length;i++)for(let j=i+1;j<states.length;j++){
  const a=states[i],b=states[j];
  if(Math.abs(a.p[1]-b.p[1])>4)continue;
  const ah=a.cars.length*10,bh=b.cars.length*10;
  ok(Math.abs(a.p[0]-b.p[0])>=ah+bh-1e-6,"body overlap "+t+" "+a.unit+" "+b.unit);
 }
}
ok(frameSamples===1440,"all-day samples");

// Control, power and ATS.
ok(control.blocks.length===950,"blocks "+control.blocks.length);
ok(Math.max(...control.blocks.map(b=>b.length))<=500,"block length");
ok(control.signals.length===950,"signals");
ok(control.districts.length===24,"power districts");
const power=control.powerAudit(0,300);
ok(power.over===0&&power.minVoltage>=1200,"power audit "+JSON.stringify(power));
ok(control.brakingDistance(100,0)>600&&control.allowedSpeedKmh(500,0)<100,"ATS limits");
ok(control.simulateStop(60,300,0).within,"ATS stop within 300 m");

// Dispatch scenarios and block conflicts.  Ordinary trains only, three
// hours apart, so normal operation is on time and a 20 minute initial
// delay is absorbed by the terminal turnaround.
const scenarioResults={};
for(const name of Object.keys(dispatch.scenarios)){
 const plan=dispatch.setScenario(name);let conflicts=0;
 for(let t=0;t<86400;t+=120)conflicts+=control.snapshot(0,t).conflicts;
 scenarioResults[name]={affected:plan.affected.length,maxDelay:Math.round(plan.maxDelay),conflicts};
 ok(conflicts===0,name+" block conflicts");
}
ok(scenarioResults.normal.maxDelay===0,"normal on time");
ok(scenarioResults.delay5.maxDelay===300&&scenarioResults.delay10.maxDelay===600,"delay scenarios");
ok(scenarioResults.delay20.maxDelay===1200&&scenarioResults.delay20.affected===1,"20 minute delay absorbed");
const stopPlan=dispatch.setScenario("signalStop");
ok(stopPlan.signalStop.stopEnd-stopPlan.signalStop.stopStart===120,"two minute signal stop");
const stopped=model.frame((stopPlan.signalStop.stopStart+stopPlan.signalStop.stopEnd)/2,0)
 .find(s=>s.tripId==="seran-down-720");
ok(stopped&&stopped.speed===0&&Math.abs(stopped.p[0]-166460)<1e-6,"signal stop at signal box");
dispatch.setScenario("normal");

// Map position uses the same physical unit and trace.
const down=trips.find(t=>t.id==="seran-down-720");
const kinonoStart=down.events.find(e=>e.code==="43").dep;
const kinonoEnd=down.events.find(e=>e.code==="45").arr;
const mapPos=model.mapPosition(0,(kinonoStart+kinonoEnd)*30,down);
ok(mapPos&&mapPos.unit===model.unitFor(0,down.id),"map position unit");
ok(mapPos.from==="ハリアネイ"&&mapPos.to==="ギリディウネイ","map position section");

// Station-scene routing: Seran-only stations unconditional, shared
// stations only when the Seran line is preferred.
const StationScene=require("../js/station-scene.js");
const avail={rail:true,metro1:true,metro2:true,border:true,kirt:true,kmrt:true,coast:true,seran:true,
 central:true,urban:true,mountain:true,arkei:true,gij:true};
for(const code of ["40","41","43","45"])
 ok(StationScene.select(code,"rail",avail).key==="seran",code+" seran");
ok(StationScene.select("0E","rail",avail).key==="coast","Seran default all-lines coast premises");
ok(StationScene.select("0E","rail",{...avail,seranPreferred:true}).key==="seran","Seran preferred");
ok(StationScene.select("0E","rail",{...avail,coastPreferred:true}).key==="coast","Seran coast preferred");
ok(StationScene.select("42","rail",avail).key==="kmrt","Marianei KMRT default");
ok(StationScene.select("42","rail",{...avail,seranPreferred:true}).key==="seran","Marianei seran preferred");
ok(StationScene.select("27","rail",avail).key==="seran","Arkei default all-lines seran premises");
ok(StationScene.select("27","rail",{...avail,trunkPreferred:true}).key==="metro2","Arkei trunk filter metro2 shared");
ok(StationScene.select("27","rail",{...avail,seranPreferred:true}).key==="seran","Arkei seran preferred");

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
const SeranView=new Function("document","SceneGestures","KLV9Design","HavareikiScenery",
 read("local-rail-scene.js")+"\n"+read("seran-view.js")+";return SeranView")(
 doc,require("../js/scene-gestures.js"),klv,require("../js/havareiki-scenery.js"));
const fleet={units:[],reserves:[]};
const els=Object.fromEntries(["root","panel","place","follow","rows","status","position","km","location","caption","camera","zoom","jump"]
 .map(k=>[k,new El(k)]));
els.camera.value="oblique";els.zoom.value="1";
const view=SeranView.mount(model,fleet,els);
const walk=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(c=>walk(c,tag))];
view.sync(0,800*60,true);
const rolling=els.root.children[4];
for(const st of model.stations){
 view.place(st.code);
 ok(Math.abs(+els.root.attrs["data-camera-x"]-st.x)<1e-6,"station camera "+st.code);
 ok(els.km.value===(st.x/1000).toFixed(3),"station km "+st.code);
 ok(!walk(els.root,"text").length,"no scene text "+st.code);
 ok(els.root.children[4]===rolling,"rolling retained "+st.code);
}
for(const id of ["SR-depot-0E","SR-depot-27","SR-signalbox","SR-maria-boundary","SR-44-D-loop"]){
 view.place(id);ok(els.place.value===id,"place "+id);ok(!walk(els.root,"text").length,"no scene text "+id);
}
view.seekMain(166460);ok(view.navState().main&&view.navState().maxMeters===237020,"seek signal box");
els.km.value="85.000";els.km.emit("change");
ok(Math.abs(+els.root.attrs["data-camera-x"]-85000)<1e-6,"km input");
let followCases=0;
for(const unit of ["SR-01","SR-03","SR-R01"]){
 els.follow.value=unit;els.follow.emit("change");
 for(const t of [400*60,800*60,1200*60]){
  view.sync(0,t,true);
  const s=model.frame(t,0).find(q=>q.unit===unit);
  if(s){ok(Math.abs(+els.root.attrs["data-camera-x"]-s.p[0])<1e-6,"follow "+unit+" "+t);followCases++}
  ok(els.root.children[4]===rolling,"rolling retained follow");
 }
}
ok(followCases>=6,"follow cases "+followCases);
const marianeiDwell=down.events.find(e=>e.code==="42").arr*60+10;
view.place("42");view.sync(0,marianeiDwell,true);
const beforeCars=new Map(walk(els.root,"g").filter(g=>g.attrs["data-car"]).map(g=>[g.attrs["data-car"],g]));
view.sync(0,marianeiDwell+1,true);
const afterCars=new Map(walk(els.root,"g").filter(g=>g.attrs["data-car"]).map(g=>[g.attrs["data-car"],g]));
let retained=0;for(const [id,node] of beforeCars)if(afterCars.get(id)===node)retained++;
ok(retained>0,"car nodes retained "+retained);
view.place("overview");
ok(+els.root.attrs.viewBox.split(" ")[2]>100000,"overview width");
ok(walk(rolling,"circle").length>0,"overview markers");
view.place("42");ok(Math.abs(+els.root.attrs.viewBox.split(" ")[2]-460/1.5)<1e-6,"return detail");
const beforeZoom=els.root.attrs.viewBox;
els.root.emit("wheel",{deltaY:-120,deltaMode:0});
ok(+els.root.attrs.viewBox.split(" ")[2]<+beforeZoom.split(" ")[2],"wheel zoom");
els.root.emit("pointerdown");els.root.emit("pointermove",{clientX:540});els.root.emit("pointerup");
ok(els.place.value==="free","drag free move");

console.log({checks,stations:model.stations.length,trips:model.tripLegs.size,
 units:model.allUnits.length,blocks:control.blocks.length,
 districts:control.districts.length,
 power:{peakKw:Math.round(power.peakKw),minVoltage:Math.round(power.minVoltage),over:power.over},
 scenarios:scenarioResults});
