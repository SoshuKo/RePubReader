"use strict";
// Flexible dispatch conditions (arbitrary/multiple trains, station-hold
// extension) and bidirectional cross-system delay coordination for the
// four branch lines.
const assert=require("node:assert");
const network=require("../js/rail-network.js"),timetable=require("../js/rail-timetable.js");
const trips=timetable.build(network.lines,network.ST,network.BT);
const klv=require("../railway/klv-9-design.js"),lrp=require("../railway/lrp-20000-design.js"),
 klv7=require("../railway/klv-7-design.js"),f12=require("../railway/klv-f12-design.js");
const metro1Design=require("../railway/metro1-design.js"),metro1=require("../js/metro1-operation.js"),
 mainline=require("../js/metro1-mainline.js"),fleetFactory=require("../js/havareiki-fleet.js");
const fleet=fleetFactory.create(trips,mainline.createCorridor(metro1.create(metro1Design,trips),klv,trips));
const kirt=require("../js/kirt-corridor.js").create(network,trips,fleet,klv,lrp);
const kirtDispatch=require("../js/kirt-dispatch.js").create(kirt,require("../js/kirt-control.js").create(kirt));
kirtDispatch.setScenario("normal");
const kmrt=require("../js/kmrt-corridor.js").create(network,trips,kirt,klv,f12);
const kmrtDispatch=require("../js/kmrt-dispatch.js").create(kmrt,require("../js/kmrt-control.js").create(kmrt),kirt);
const coast=require("../js/coast-corridor.js").create(network,trips,kirt,klv,klv7);
const coastDispatch=require("../js/coast-dispatch.js").create(coast,require("../js/coast-control.js").create(coast),kirt);
const seran=require("../js/seran-corridor.js").create(network,trips,klv);
const seranDispatch=require("../js/seran-dispatch.js").create(seran,require("../js/seran-control.js").create(seran));
const coordination=require("../js/rail-coordination.js").create({kirt,kmrt,coast,seran});
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};

// Custom delay: arbitrary train and minutes, multiple trains at once.
let plan=kirtDispatch.setScenario("custom",{delays:{"kirt-down-460":420,"duram-up-570":660}});
ok(kirt.delayOf("kirt-down-460")>=420,"kirt custom delay");
ok(kirt.delayOf("duram-up-570")>=660,"kirt custom second train");
ok(plan.label.includes("営業列車指定"),"custom label");
assert.throws(()=>kirtDispatch.setScenario("custom",{delays:{"nope":60}}));checks++;
assert.throws(()=>kirtDispatch.setScenario("custom",{delays:{"kirt-down-460":99999}}));checks++;

// Station hold extension shifts only running after that station.
plan=kirtDispatch.setScenario("stationHold",{holds:[{tripId:"kirt-down-460",code:"53",seconds:600}]});
const run460=kirt.runById.get("kirt-down-460");
ok(kirt.delayAt(run460,100000)===0,"hold does not shift before Bilaytsa");
ok(kirt.delayAt(run460,200000)>=600,"hold shifts after Bilaytsa");
const held=kirt.frame(run460.events.find(e=>e.code==="53").dep*60+300,0)
 .find(s=>s.tripId==="kirt-down-460");
ok(held&&held.speed===0&&Math.abs(held.p[0]-159110)<1,"held at Bilaytsa loop");
assert.throws(()=>kirtDispatch.setScenario("stationHold",
 {holds:[{tripId:"duram-down-360",code:"53",seconds:60}]}));checks++;

// KMRT custom + hold, coast custom + hold, seran custom + hold.
const kmTrip=kmrtDispatch.tripOptions()[0].id;
kmrtDispatch.setScenario("custom",{delays:{[kmTrip]:540}});
ok(kmrt.delayOf(kmTrip)>=540,"kmrt custom");
const kmHold=kmrtDispatch.stationOptions()[0];
kmrtDispatch.setScenario("stationHold",{holds:[{tripId:kmHold.tripId,code:kmHold.code,seconds:480}]});
ok(kmrt.delayOf(kmHold.tripId)>=480,"kmrt hold");
const coastTrip=coastDispatch.tripOptions().find(o=>o.id.startsWith("coast-")).id;
coastDispatch.setScenario("custom",{delays:{[coastTrip]:600}});
ok(coast.delayOf(coastTrip)>=600,"coast custom");
const seranTrip=seranDispatch.tripOptions()[0].id;
seranDispatch.setScenario("custom",{delays:{[seranTrip]:720}});
ok(seran.delayOf(seranTrip)>=720,"seran custom");
const srHold=seranDispatch.stationOptions().find(o=>o.code==="42");
seranDispatch.setScenario("stationHold",{holds:[{tripId:srHold.tripId,code:"42",seconds:900}]});
ok(seran.delayOf(srHold.tripId)>=900,"seran hold");

// Trip/station options cover every run for the UI selects.
for(const [name,dispatch,model] of [["kirt",kirtDispatch,kirt],["kmrt",kmrtDispatch,kmrt],
 ["coast",coastDispatch,coast],["seran",seranDispatch,seran]]){
 ok(dispatch.tripOptions().length>0,name+" trip options");
 ok(dispatch.stationOptions().length>0,name+" station options");
 ok(dispatch.throatConstraints.length>0,name+" throat constraints");
}

// Coordination: normal operation converges and does not ratchet.
let result=coordination.apply("kirt","normal");
ok(result.converged,"coordination converges on normal");
ok(kirtDispatch.summary.maxDelay<600,"kirt normal stays small "+kirtDispatch.summary.maxDelay);

// KIRT delay propagates into the coast southern leg of the same train.
result=coordination.apply("kirt","delay20");
ok(kirt.delayOf("kirt-down-340")>=1200,"kirt delay20 seed");
result=coordination.apply("kirt","custom",{delays:{"duram-down-360":900}});
ok(coast.delayOf("duram-down-360")>=900,"kirt -> coast propagation "+coast.delayOf("duram-down-360"));

// Coast delay on an up through train propagates back into KIRT.
coordination.apply("kirt","normal");
result=coordination.apply("coast","custom",{delays:{"duram-up-570":900}});
ok(coast.delayOf("duram-up-570")>=900,"coast custom duram up");
ok(kirt.delayOf("duram-up-570")>=900,"coast -> kirt propagation "+kirt.delayOf("duram-up-570"));

// Returning to normal clears propagated delays (no ratchet).
coordination.apply("coast","normal");
ok(kirt.delayOf("duram-up-570")<600,"no ratchet after normal "+kirt.delayOf("duram-up-570"));

// KMRT up express delayed beyond its coupling buffer delays Alinar.
const coupling=kmrt.couplings.find(c=>c.dir<0);
result=coordination.apply("kmrt","custom",{delays:{[coupling.runId]:7200}});
const excess=kmrtDispatch.summary.couplingDelays.find(c=>c.runId===coupling.runId);
ok(excess&&excess.alinarDelaySeconds>0,"coupling excess recorded");
ok(kirt.delayOf(coupling.alinarTripId)>=excess.alinarDelaySeconds,
 "kmrt coupling -> alinar propagation "+kirt.delayOf(coupling.alinarTripId));
coordination.apply("kmrt","normal");


// Stabled stock: no unit is drawn twice, Seran units are all present at
// night, and normal operation has no route-locking conflicts.
coordination.apply("kirt","normal");
for(const [name,model] of [["kirt",kirt],["kmrt",kmrt],["coast",coast],["seran",seran]]){
 for(const t of [10800,43200,72000]){
  const units=model.frame(t,0).map(q=>q.unit);
  ok(new Set(units).size===units.length,name+" no duplicated unit at "+t);
 }
 let routeConflicts=0;
 for(let t=0;t<86400;t+=600)routeConflicts+=model.control.snapshot(0,t).routeConflicts||0;
 ok(routeConflicts===0,name+" normal route conflicts "+routeConflicts);
}
ok(seran.frame(10800,0).length===seran.allUnits.length,"seran night stabling complete");
ok(coast.facilities.equipment.some(e=>e.kind==="crane"),"coast port cranes");
ok(coast.facilities.surfaces.some(e=>e.kind==="water"),"coast port water");
for(const model of [kirt,kmrt,coast,seran])
 ok(model.stationProfiles&&Object.keys(model.stationProfiles).length>=3,"station profiles");

// Block-view aspect aggregation passes block ids to liveAspect; the
// result must match the signal-id form and not collapse to all red.
coordination.apply("kirt","normal");
for(const [name,model] of [["kirt",kirt],["kmrt",kmrt],["coast",coast],["seran",seran]]){
 const states=model.frame(43200,0),counts={red:0,yellow:0,green:0};
 for(const signal of model.control.signals){
  const byBlock=model.control.liveAspect(signal.block,43200,states,0).aspect;
  const bySignal=model.control.liveAspect(signal.id,43200,states,0).aspect;
  ok(byBlock===bySignal,name+" aspect block/signal id "+signal.id);
  counts[byBlock]++;
 }
 ok(counts.green>0,name+" aspects not all red "+JSON.stringify(counts));
}

// Station hold: arrival at the held station stays on time, only the
// departure (and later events) shift.
for(const [name,model,dispatch,code,seconds] of [
 ["coast",coast,coastDispatch,null,600],
 ["seran",seran,seranDispatch,"42",900]]){
 const opt=dispatch.stationOptions().find(o=>code?o.code===code:o.id===undefined&&o.code!=="00");
 const hold=code?opt:dispatch.stationOptions()[10];
 dispatch.setScenario("stationHold",{holds:[{tripId:hold.tripId,code:hold.code,seconds}]});
 const trip=trips.find(t=>t.id===hold.tripId),actual=model.actualTrip(trip);
 const sched=trip.events.find(e=>e.code===hold.code),
  got=actual.events.find(e=>e.code===hold.code);
 ok(Math.abs(got.arr-sched.arr)<1e-9,name+" hold arrival on time "+got.arr+" vs "+sched.arr);
 ok(got.dep-sched.dep>=seconds/60-1e-9,name+" hold departure shifted "+(got.dep-sched.dep));
 const last=actual.events.at(-1),lastSched=trip.events.at(-1);
 ok(last.arr-lastSched.arr>=seconds/60-1e-9,name+" hold propagates to terminus");
 dispatch.setScenario("normal");
}

// Shared 468-day operating cycle: branch cycles close in 36 days and
// the Havareiki fleet in 26, so every formation assignment repeats at
// lcm(36,26)=468 and Alinar units match the fleet at day mod 26.
for(const [name,model] of [["kirt",kirt],["kmrt",kmrt],["coast",coast],["seran",seran]])
 for(const t of trips){
  const unit=model.unitFor(0,t.id);if(!unit)continue;
  ok(model.unitFor(468,t.id)===unit,name+" 468-day cycle "+t.id);
 }
for(const day of [0,1,13,25,26,37,100,467])
 for(const t of trips.filter(t=>t.service.startsWith("alinar")))
  ok(kirt.unitFor(day,t.id)===fleet.unitFor(day%26,t.id),
   "alinar fleet continuity day "+day+" "+t.id);


// --- Final QA (085): fuzz/boundary regressions ---
// Station-hold then normal must return exactly to the base plan
// (station-track grouping must not ratchet on the applied plan).
coordination.apply("coast","normal");
const baseMax={kirt:kirtDispatch.summary.maxDelay,coast:coastDispatch.summary.maxDelay};
result=coordination.apply("coast","stationHold",
 {holds:[{tripId:"coast-rapid-down-575",code:"0D",seconds:120}]});
ok(result.converged,"coast small hold converges");
coordination.apply("coast","normal");
ok(coastDispatch.summary.maxDelay===baseMax.coast,
 "coast hold->normal idempotent "+coastDispatch.summary.maxDelay+" vs "+baseMax.coast);
ok(kirtDispatch.summary.maxDelay===baseMax.kirt,"kirt idempotent after coast hold");
// A hold large enough to amplify beyond the 4-hour cap is rejected
// and the coordinated state rolls back to the previous plan.
assert.throws(()=>coordination.apply("coast","stationHold",
 {holds:[{tripId:"coast-rapid-down-455",code:"0D",seconds:1800}]}),
 /大きすぎて/);checks++;
ok(coastDispatch.summary.maxDelay===baseMax.coast,"rollback keeps coast plan");
ok(kirtDispatch.summary.maxDelay===baseMax.kirt,"rollback keeps kirt plan");
result=coordination.apply("coast","normal");
ok(result.converged,"recovery to normal after rejected hold");
// Type fuzz: strings/null/non-array requests never reach propagation.
for(const fn of [
 ()=>kirtDispatch.solve("custom",{delays:{"kirt-down-460":"600"}}),
 ()=>kirtDispatch.solve("stationHold",{holds:[{tripId:"kirt-down-460",code:"53",seconds:"600"}]}),
 ()=>kirtDispatch.solve("stationHold",{holds:[null]}),
 ()=>kirtDispatch.solve("stationHold",{holds:{}}),
 ()=>kirtDispatch.solve("custom","x"),
 ()=>kirtDispatch.solve("custom",{delays:{"kirt-down-460":{seconds:600,x:NaN}}}),
 ()=>kirtDispatch.solve("stationHold",{holds:[{tripId:"kirt-down-460",code:"05",seconds:600}]}),
]){assert.throws(fn);checks++;}
// Leg-boundary station hold shifts the departure leg (not a no-op).
coordination.apply("coast","stationHold",
 {holds:[{tripId:"duram-down-360",code:"05",seconds:600}]});
ok(coast.delayOf("duram-down-360")>=600,
 "boundary hold effective "+coast.delayOf("duram-down-360"));
coordination.apply("coast","normal");
// Snapshot reservations follow the requested operating day.
for(const [name,model] of [["coast",coast],["seran",seran]]){
 model.control.snapshot(0,43200);
 const snap=model.control.snapshot(1,43200);
 const day1=new Set(model.control.reservations(1)
  .filter(r=>43200>=r.reservedFrom&&43200<=r.reservedTo).map(r=>r.unit));
 const snapUnits=new Set(snap.rows.flatMap(r=>r.units));
 ok([...snapUnits].every(u=>day1.has(u)||
   model.frame(43200,1).some(s=>s.unit===u)),
  name+" snapshot uses day-1 reservations");
}

// liveAspect fast path must match snapshot-row aspect judgement for
// every block (performance optimisation must not change aspects).
for(const [name,model] of [["kirt",kirt],["kmrt",kmrt],["coast",coast],["seran",seran]]){
 for(const t of [28800+123,43200,64800+45]){
  const snap=model.control.snapshot(0,t),states=model.frame(t,0);
  for(const row of snap.rows){
   const next=snap.rows.find(r=>r.dir===row.dir&&r.index===row.index+row.dir);
   const approaching=states.filter(q=>q.tripId&&q.dir===row.dir&&
     (row.entry-q.p[0])*row.dir>=-100&&(row.entry-q.p[0])*row.dir<=800)
    .sort((a,b)=>Math.abs(row.entry-a.p[0])-Math.abs(row.entry-b.p[0]))[0];
   const reservedByOther=row.state==="reserved"&&
     row.units.some(u=>u!==approaching?.unit);
   const ref=row.state==="occupied"||row.state==="conflict"?"red":
     reservedByOther||next?.state==="occupied"||next?.state==="conflict"?"yellow":"green";
   ok(model.control.liveAspect(row.id,t,states,0).aspect===ref,
     name+" aspect equivalence "+row.id+" @"+t);
  }
 }
}

console.log({checks,rounds:result.rounds,converged:result.converged});
