const assert=require("node:assert/strict"),test=require("node:test"),p="../地理/assets/";
const n=require(p+"js/rail-network.js"),t=require(p+"js/rail-timetable.js"),k=require(p+"railway/klv-9-design.js"),d=require(p+"railway/metro1-design.js"),e=require(p+"js/metro1-operation.js"),m=require(p+"js/metro1-mainline.js"),F=require(p+"js/havareiki-fleet.js"),H=require(p+"js/havareiki-depot.js"),G=require(p+"js/havareiki-geometry.js"),A=require(p+"js/havareiki-approaches.js"),D=require(p+"js/darfley-depot.js"),Y=require(p+"js/yashaan-depot.js"),B=require(p+"js/border-corridor.js"),E=require(p+"js/east-control.js");
const Freight=require(p+"js/havareiki-freight.js"),Maintenance=require(p+"js/havareiki-maintenance.js"),Signals=require(p+"js/havareiki-corridor-signals.js"),Scenery=require(p+"js/havareiki-corridor-scenery.js"),Full=require(p+"js/havareiki-full-line.js");
const tr=t.build(n.lines,n.ST,n.BT),fleet=F.create(tr,m.createCorridor(e.create(d,tr),k,tr)),plan=H.create(tr,fleet,k),ret=plan.returnRun,locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),"D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)},east=B.create(n,tr,fleet,k,locals,ret);
east.control=E.create(east,k);
const delta=new Map(fleet.jobs.map(x=>[x.id,(x.delay||0)/60]));
const actual=tr.map(t=>({...t,events:t.events.map(e=>({...e,arr:e.arr+(delta.get(t.id)||0),dep:e.dep+(delta.get(t.id)||0)}))}));
const returnTrip={id:"HV-R01",type:"deadhead",events:ret.events.map(e=>({...e,arr:e.arr/60,dep:e.dep/60}))};
const fr=Freight.create(n,actual.concat(returnTrip)),maint=Maintenance.create(n,{trips:tr,returnRun:ret,freightTrips:fr.trains,fleet}),signals=Signals.create(n,{trains:actual.concat(returnTrip,fr.trains),east:{control:east.control,corridor:east}}),full=Full.create(n,tr,fleet,k,east,fr,maint,signals,Scenery);
test("all 22 observation stations, unbroken meridian and unchanged native eastern geometry",()=>{
 assert.equal(full.stations.length,22);assert.equal(full.spec.lengthM,687200);
 for(const x of [514300,541100,600000,687200])for(const y of [0,4.2]){
  assert.deepEqual(full.alignment.world(x,y),east.alignment.world(x-514300,y));
  assert.deepEqual(full.alignment.mapPoint(x,y),east.alignment.mapPoint(x-514300,y));
 }
 assert(Math.hypot(...full.alignment.world(514299.999,0).map((c,i)=>c-full.alignment.world(514300,0)[i]))<.0011);
 for(const s of full.stations){const p=full.alignment.mapPoint(s.x,2.1),q=full.alignment.nearestMap(p);assert(Math.abs(q.x-s.x)<2);}
 assert.equal(full.observed.length,17);
 assert.equal(full.tracks.filter(s=>s.id.startsWith("HV-W-")).length,32);
 assert.equal(full.passengerFacilities.length,16);assert(full.elevation(315000)<200);assert(full.elevation(450000)<500);assert(full.elevation(500000)>500);
});
test("10 freight paths cover both directions and retain passenger headways",()=>{
 assert.equal(fr.trains.length,10);assert.deepEqual(fr.unscheduled,[]);
 const covered=new Set(fr.trains.flatMap(tr=>fr.records(tr).map(r=>r.a+":"+r.b)));
 assert.equal(covered.size,42);
 for(const trip of fr.trains){for(const q of fr.records(trip))for(const other of actual.concat(returnTrip,fr.trains).filter(t=>t.id!==trip.id)){
  const s=fr.records(other).find(s=>s.a===q.a&&s.b===q.b);if(!s)continue;
  const urban=[q.a,q.b].includes("20")&&[q.a,q.b].includes("05"),h=q.t0,gap=urban&&(h>=360&&h<540||h>=1020&&h<1200)?3:5;
  assert(Math.min(Math.abs(q.t0-s.t0),Math.abs(q.t1-s.t1))>=gap-1e-8);
  assert((q.t0-s.t0)*(q.t1-s.t1)>0);
 }}
 assert(fr.yards.filter(y=>y.locomotiveDepot).length===2);
 assert(fr.yards.every(y=>y.lengthM>=220));
});
test("whole-line signal frame is valid; active work protects both directions and lamps match",()=>{
 const j=maint.schedule[0],minute=(j.start+j.end)/2, s=full.control.refresh(minute*60,0);
 assert.deepEqual(s.issues,[]);assert.equal(s.blocks.length,1176);
 const occupied=s.blocks.filter(b=>b.possessionIds.length);
 assert(occupied.length>0);assert(occupied.every(b=>b.aspect==="red"));
 for(const b of occupied.slice(0,3))assert.equal(full.control.aspect(b.id,minute*60).aspect,"red");
 const av=full.frame(minute*60,0);assert(av.some(v=>v.unit===j.vehicle.id&&v.cars[0].design));
 const route=full.control.nearbySignals(0,250,false).find(s=>s.id==="HV-20-down");
 assert(route);assert.equal(full.control.aspect(route.id,minute*60).aspect,"red");
 assert(full.control.nearSubstations(0,20000,false).length>=1);
 assert(full.control.nearSubstations(514300,544300,false).length>=1);
});
