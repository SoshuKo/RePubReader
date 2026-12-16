"use strict";
// Alinar delay integration between the Havareiki trunk and the four
// branch lines, through Ira Central in both directions of travel.
const assert=require("node:assert");
const B=__dirname+"/..";
const n=require(B+"/js/rail-network.js"),t=require(B+"/js/rail-timetable.js"),
 k=require(B+"/railway/klv-9-design.js"),d=require(B+"/railway/metro1-design.js"),
 e=require(B+"/js/metro1-operation.js"),m=require(B+"/js/metro1-mainline.js"),
 F=require(B+"/js/havareiki-fleet.js"),H=require(B+"/js/havareiki-depot.js"),
 G=require(B+"/js/havareiki-geometry.js"),A=require(B+"/js/havareiki-approaches.js"),
 D=require(B+"/js/darfley-depot.js"),Y=require(B+"/js/yashaan-depot.js"),
 BC=require(B+"/js/border-corridor.js");
const tr=t.build(n.lines,n.ST,n.BT),engine=e.create(d,tr),
 mainline=m.createCorridor(engine,k,tr),fleet=F.create(tr,mainline),
 plan=H.create(tr,fleet,k),ret=plan.returnRun;
const locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),
 "D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)};
const east=BC.create(n,tr,fleet,k,locals,ret),
 R=require(B+"/js/radeiki-depot.js"),RA=require(B+"/js/radeiki-approaches.js"),
 W=require(B+"/js/mountain-corridor.js"),M=require(B+"/js/mountain-control.js"),
 rd=RA.extend(R.create(tr,fleet,k),fleet,k),mountain=W.extend(east,rd,n,tr,fleet,k);
mainline.depotService=require(B+"/js/maridia-depot-service.js").create(engine,mainline,fleet,k);
mountain.control=M.extend(require(B+"/js/east-control.js").create(east,k),mountain,k);
mainline.triportService=require(B+"/js/triport-depot-service.js").create(engine,mainline,fleet,k);
const central=require(B+"/js/central-corridor.js").extend(mountain,rd,n,tr,fleet,k,F.attach(mainline,fleet),engine);
central.control=require(B+"/js/central-control.js").extend(mountain.control,central,k);
const old=require(B+"/js/urban-corridor.js").extend(central,n,tr,fleet,F.attach(mainline,fleet),engine);
const freight=require(B+"/js/havareiki-freight.js"),loco=require(B+"/railway/klv-l16-design.js"),
 model=freight.extend(old,loco);
const S=require(B+"/js/havareiki-scenery.js"),C=require(B+"/js/havareiki-control.js");
const before=require(B+"/js/havareiki-maintenance.js").extend(model,loco),
 after=S.extend(C.extend(before,F.attach(mainline,fleet),engine,k));
const power=require(B+"/js/havareiki-power.js").extend(after,k),
 incident=require(B+"/js/havareiki-dispatch.js").extend(power,fleet,k),
 trunk=require(B+"/js/havareiki-timetable-dispatch.js").extend(incident,fleet,k,tr);

const lrp=require(B+"/railway/lrp-20000-design.js"),klv7=require(B+"/railway/klv-7-design.js"),
 f12=require(B+"/railway/klv-f12-design.js");
const kirt=require(B+"/js/kirt-corridor.js").create(n,tr,fleet,k,lrp);
const kirtDispatch=require(B+"/js/kirt-dispatch.js").create(kirt,require(B+"/js/kirt-control.js").create(kirt));
const kmrt=require(B+"/js/kmrt-corridor.js").create(n,tr,kirt,k,f12);
const kmrtDispatch=require(B+"/js/kmrt-dispatch.js").create(kmrt,require(B+"/js/kmrt-control.js").create(kmrt),kirt);
const coast=require(B+"/js/coast-corridor.js").create(n,tr,kirt,k,klv7);
const coastDispatch=require(B+"/js/coast-dispatch.js").create(coast,require(B+"/js/coast-control.js").create(coast),kirt);
const seran=require(B+"/js/seran-corridor.js").create(n,tr,k);
const seranDispatch=require(B+"/js/seran-dispatch.js").create(seran,require(B+"/js/seran-control.js").create(seran));
for(const dispatch of [kirtDispatch,kmrtDispatch,coastDispatch,seranDispatch])
 dispatch.setScenario("normal");
const coordination=require(B+"/js/rail-coordination.js")
 .create({kirt,kmrt,coast,seran,trunk});
let checks=0;const ok=(v,msg)=>{assert(v,msg);checks++};
const trip=id=>tr.find(x=>x.id===id);
const ev=(actual,code)=>actual.events.find(x=>x.code===code);

// Normal operation: no entry seeds, trunk untouched.
let result=coordination.apply("kirt","normal");
ok(result.converged,"normal converges");
ok(trunk.dispatch.entryDelays().length===0,"normal has no entry delays");
ok(trunk.dispatch.summary()===null,"normal trunk summary empty");

// Branch delay on an up Alinar reaches the trunk section Ira-Triport
// without shifting the Dulabay departure.
result=coordination.apply("kirt","custom",{delays:{"alinar-up-350":600}});
ok(result.converged,"branch delay converges");
ok(kirt.delayOf("alinar-up-350")>=600,"kirt up delay");
const entries=trunk.dispatch.entryDelays();
ok(entries.some(x=>x.id==="alinar-up-350"&&x.seconds>=600),
 "trunk entry seeded "+JSON.stringify(entries));
const upActual=coordination.assembleAlinar(trip("alinar-up-350"));
ok(ev(upActual,"11").dep===350,"Dulabay departure not shifted");
ok(ev(upActual,"05").arr>=567,"Ira arrival delayed "+ev(upActual,"05").arr);
ok(ev(upActual,"05").dep>=570,"Ira departure delayed "+ev(upActual,"05").dep);
ok(ev(upActual,"20").arr>=580,"Triport arrival delayed "+ev(upActual,"20").arr);
const trunkUp=trunk.actualTrip(trip("alinar-up-350"));
ok(ev(trunkUp,"11").dep===350,"trunk actual Dulabay departure not shifted");
ok(ev(trunkUp,"20").arr>=580,"trunk actual Triport delayed");
const frameAt=trunk.frame(565*60,0).find(s=>s.tripId==="alinar-up-350");
ok(!frameAt,"up Alinar not yet in trunk scene at scheduled Ira dwell");
const frameLate=trunk.frame(572*60,0).find(s=>s.tripId==="alinar-up-350");
ok(frameLate&&frameLate.delaySeconds>=540,"trunk frame shows delayed Alinar");

// Returning to normal clears the entry seed (no ratchet).
result=coordination.apply("kirt","normal");
ok(trunk.dispatch.entryDelays().length===0,"entry cleared on normal");
ok(ev(coordination.assembleAlinar(trip("alinar-up-350")),"20").arr===570,
 "Triport back on schedule");

// Trunk delay on a down Alinar seeds KIRT at Ira and reaches coast,
// without shifting the Triport departure of an unaffected train.
result=coordination.applyTrunk("custom",{"alinar-down-305":900});
ok(result.converged,"trunk delay converges");
ok(trunk.dispatch.delayAtStation("alinar-down-305","05")>=900,"trunk Ira departure delay");
ok(kirt.delayOf("alinar-down-305")>=900,"kirt seeded from trunk "+kirt.delayOf("alinar-down-305"));
ok(coast.delayOf("alinar-down-305")>=900,"coast seeded from trunk "+coast.delayOf("alinar-down-305"));
const downActual=coordination.assembleAlinar(trip("alinar-down-305"));
ok(ev(downActual,"05").dep>=333,"down Ira departure delayed "+ev(downActual,"05").dep);
ok(ev(downActual,"11").arr>=540,"down Dulabay arrival delayed "+ev(downActual,"11").arr);
ok(ev(coordination.assembleAlinar(trip("alinar-down-425")),"20").dep===425,
 "unaffected down departure not shifted");

// Trunk scenario change keeps a branch entry delay applied.
coordination.applyTrunk("normal");
result=coordination.apply("coast","custom",{delays:{"alinar-up-470":720}});
ok(trunk.dispatch.entryDelays().some(x=>x.id==="alinar-up-470"),
 "coast delay seeds trunk entry");
const depBefore=ev(coordination.assembleAlinar(trip("alinar-up-470")),"11").dep;
result=coordination.applyTrunk("delay10");
ok(trunk.dispatch.entryDelays().some(x=>x.id==="alinar-up-470"),
 "entry survives trunk scenario change");
ok(ev(coordination.assembleAlinar(trip("alinar-up-470")),"11").dep===depBefore,
 "trunk scenario adds no shift to Dulabay departure");
coordination.applyTrunk("normal");
coordination.apply("coast","normal");
ok(trunk.dispatch.entryDelays().length===0,"all cleared");
ok(trunk.dispatch.summary()===null,"trunk back to normal");

console.log("alinar-trunk-coordination checks",checks);
