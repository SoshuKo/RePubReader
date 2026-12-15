"use strict";
const fs=require("node:fs"),path=require("node:path"),read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8"),n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),H=require("../js/havareiki-depot.js"),G=require("../js/havareiki-geometry.js"),A=require("../js/havareiki-approaches.js"),D=require("../js/darfley-depot.js"),Y=require("../js/yashaan-depot.js"),B=require("../js/border-corridor.js"),tr=t.build(n.lines,n.ST,n.BT),engine=e.create(d,tr),mainline=m.createCorridor(engine,k,tr),fleet=F.create(tr,mainline),plan=H.create(tr,fleet,k),ret=plan.returnRun,locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),"D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)},east=B.create(n,tr,fleet,k,locals,ret),R=require("../js/radeiki-depot.js"),RA=require("../js/radeiki-approaches.js"),W=require("../js/mountain-corridor.js"),M=require("../js/mountain-control.js"),rd=RA.extend(R.create(tr,fleet,k),fleet,k),mountain=W.extend(east,rd,n,tr,fleet,k);
mainline.depotService=require("../js/maridia-depot-service.js").create(engine,mainline,fleet,k);
mountain.control=M.extend(require("../js/east-control.js").create(east,k),mountain,k);
mainline.triportService=require("../js/triport-depot-service.js").create(engine,mainline,fleet,k);
const central=require("../js/central-corridor.js").extend(mountain,rd,n,tr,fleet,k,F.attach(mainline,fleet),engine);
central.control=require("../js/central-control.js").extend(mountain.control,central,k);
const old=require("../js/urban-corridor.js").extend(central,n,tr,fleet,F.attach(mainline,fleet),engine);
const freight=require("../js/havareiki-freight.js"),loco=require("../railway/klv-l16-design.js"),model=freight.extend(old,loco);

const S=require("../js/havareiki-scenery.js"),C=require("../js/havareiki-control.js"),BV=require("../js/havareiki-block-view.js"),RV=require("../js/havareiki-route-view.js");
const before=require("../js/havareiki-maintenance.js").extend(model,loco),after=S.extend(C.extend(before,F.attach(mainline,fleet),engine,k)),ok=(v,m)=>{if(!v)throw Error(m)};
const power=require("../js/havareiki-power.js").extend(after,k),incident=require("../js/havareiki-dispatch.js").extend(power,fleet,k),hv=require("../js/havareiki-timetable-dispatch.js").extend(incident,fleet,k,tr),dispatch=hv.dispatch,source=(sec,day)=>F.attach(mainline,fleet).frame(sec,day).concat(mainline.depotService.frame(sec,day),mainline.triportService.frame(sec,day));
const first=tr.find(t=>t.id==="hav-local-down-310"),normal=JSON.stringify(hv.frame(18750,0)),reports=[];
for(const [scenario,seconds] of [["delay5",300],["delay10",600],["delay20",1200]]){
 const p=dispatch.setScenario(scenario),c=hv.control,role=fleet.byTrip.get(first.id);
 ok(p.delay.get(first.id)===seconds,"Requested departure delay");
 ok(p.affected>=(seconds===1200?2:1),"Automatic propagation");
 const actual=hv.actualTrip(first),nominalDelay=after.operatingDelay(first)||fleet.jobs.find(j=>j.id===first.id).delay;
 ok(Math.abs(actual.events[0].dep*60-first.events[0].dep*60-nominalDelay-seconds)<1e-5,"Actual timetable");
 let blocks=0,powerChecks=0,minV=Infinity,near=0,frames=0,detailChecks=0;
 for(let t=0;t<86400;t+=120){
  const snap=c.snapshot(0,t),states=snap.states,seen=new Set();
  for(const r of snap.rows){blocks++;ok(r.state!=="conflict","Block conflict "+scenario+" "+t+" "+r.id);if(t%600===0&&(r.units.length||r.locked))ok(c.liveAspect(r.id,t,states,0).aspect==="red","Occupied/locked red")}
  for(const s of states){ok(!seen.has(s.unit),"Unique physical unit "+s.unit);seen.add(s.unit);if(s.delaySeconds>1e-6)for(const b of states){if(s.unit===b.unit||Math.abs(s.p[0]-b.p[0])>120)continue;for(const a of s.cars)for(const q of b.cars){near++;ok(Math.abs(a.p[0]-q.p[0])>=19||Math.abs(a.p[1]-q.p[1])>=2.9,"Vehicle interference "+t+" "+s.unit+" "+b.unit)}}}
  for(const d of c.districts.filter(d=>!["DT","JH"].includes(d.line))){const q=c.liveSupply(t,0,d.center,0);ok(q.ok,"Supply limit "+d.id+" "+t);minV=Math.min(minV,q.voltage);powerChecks++}
  frames++;
 }
 for(let day=0;day<26;day++)for(const t of [0,18000,18750+seconds,22000+seconds,32000,34700+seconds,48000,86398]){
  const states=hv.frame(t,day),id=fleet.unitFor(day,first.id),s=states.find(s=>s.unit===id);
  ok(s&&states.filter(q=>q.unit===id).length===1,"Cycle physical identity");
  const u=states.find(q=>q.tripId===first.id);if(u){const map=hv.mapPosition(day,t,first);if(map)ok(map.unit===id&&Math.abs(map.speed-u.speed)<1e-6,"Map/scene speed and unit")}
  if(t===18750+seconds){const local=dispatch.replayDetail(day,t,source).find(q=>q.tripId===first.id);ok(local?.unit===id&&Math.abs(local.speed-s.speed)<1e-6,"Detailed scene identity and speed");detailChecks++}
  if(t===0||t===86398){const old=after.frame(t,day).find(q=>q.unit===id);ok(old&&Math.hypot(old.p[0]-s.p[0],old.p[1]-s.p[1])<1e-6,"Day boundary position")}
 }
 reports.push({scenario,seconds,affected:p.affected,frames,blocks,powerChecks,minV,near,detailChecks});
}
dispatch.setScenario("hvR01");ok(dispatch.state(3652,0).speed===0,"Prior incident retained");
dispatch.setScenario("normal");ok(JSON.stringify(hv.frame(18750,0))===normal,"Normal mode preserved");
console.log(reports);
