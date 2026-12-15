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
const before=require("../js/havareiki-maintenance.js").extend(model,loco),after=S.extend(C.extend(before,F.attach(mainline,fleet),engine,k,rd)),ok=(v,m)=>{if(!v)throw Error(m)};
const power=require("../js/havareiki-power.js").extend(after,k),incident=require("../js/havareiki-dispatch.js").extend(power,fleet,k),hv=require("../js/havareiki-timetable-dispatch.js").extend(incident,fleet,k,tr),dispatch=hv.dispatch;
const normal=JSON.stringify(hv.frame(22060,0)),reports=[];
ok(hv.control.yardRoutes.length===214,"All six depots and daytime Triport");
ok(mainline.triportService.dayParking.length===45,"All Triport midday turnbacks");
ok(mainline.depotService.dayParking.length===22&&mainline.depotService.unserved.length===0,"All Maridia turnbacks have a physical route");
for(const [id,seconds] of mainline.maridiaRecovery){
 const scheduled=tr.find(t=>t.id===id),actual=hv.actualTrip(scheduled);
 ok(scheduled!==actual&&actual.events[0]===scheduled.events[0],"Published departure retained");
 ok(Math.abs((scheduled.events.at(-1).arr-actual.events.at(-1).arr)*60-seconds)<1e-6,"Simulated terminal arrival");
}
const reserve=dispatch.roster(0,0).find(q=>q.unit==="KLV9-MD01");
ok(reserve?.track.endsWith("MD-S3")&&reserve.speed===0,"Reserve in the physical roster");
const options=dispatch.stationOptions();ok(options.length>=600,"Verified station dwell candidates");
const tests=[["normal"],["delay5"],["delay10"],["delay20"],["passengerStop"],["stationHold",{id:"border-down-360",code:"D0",seconds:120}],["stationHold",{id:"hav-local-down-310",code:"05",seconds:300}],["custom",{"hav-local-down-310":1200,"border-down-360":600}]];
for(const [scenario,request] of tests){
 const p=dispatch.setScenario(scenario,request),c=hv.control,e=dispatch.summary()?.exercise;
 if(p)ok(p.verifiedIntervals===577980,"Reservation ordering");
 if(scenario==="stationHold"){const h=p.stationHold,trip=tr.find(t=>t.id===h.id),actual=hv.actualTrip(trip),i=trip.events.findIndex(e=>e.code===h.code),j=fleet.jobs.find(j=>j.id===h.id);ok(Math.abs(actual.events[i].arr*60-trip.events[i].arr*60-j.delay)<1e-5,"Station arrival unchanged");ok(Math.abs(actual.events[i].dep*60-trip.events[i].dep*60-j.delay-h.seconds)<1e-5,"Station hold applied");const held=hv.frame(h.dep+h.seconds-1,0).find(s=>s.tripId===h.id);ok(held&&held.speed<1e-6,"Physically held");}
 if(scenario==="custom")ok(p.affected>=3,"Multi-train delay propagation");
 if(e){
  ok(e.clear-e.stop===120&&e.dir*(e.faultX-e.stopX)-e.half>0,"Physical stop before signal");
  for(let day=0;day<26;day++){
   for(const t of [e.onset,e.stop+.5,e.clear-1,e.clear+1,e.end+1]){
    const s=hv.frame(t,day).find(s=>s.tripId===e.id),map=hv.mapPosition(day,t,tr.find(t=>t.id===e.id));
    ok(s&&s.unit===fleet.unitFor(day,e.id)&&map?.unit===s.unit&&Math.abs(map.speed-s.speed)<1e-6,"Scene/map/roster");
    if(t>=e.stop&&t<e.clear){ok(s.speed<1e-6,"Held");ok(c.liveAspect(e.fault,t,hv.frame(t,day),day).aspect==="red","Signal red");}
   }
  }
  for(let i=1;i<e.points.length;i++){const a=e.points[i-1],b=e.points[i];ok(e.dir*(b.x-a.x)>=-1e-8&&Math.abs(b.x-a.x-(a.v+b.v)/2*(b.t-a.t)*e.dir)<.12,"Physical integration");}
 }
 let blocks=0,locks=0,powerChecks=0,minV=Infinity;
 for(let t=0;t<86400;t+=120){
  const snap=c.snapshot(0,t);const ids=hv.frame(t,0).map(s=>s.unit);ok(ids.length===new Set(ids).size,"No duplicate unit");ok(dispatch.roster(0,t).length===46,"Full physical roster accounting");for(const r of snap.rows){blocks++;ok(r.state!=="conflict","Block conflict "+scenario+" "+t+" "+r.id)}
  for(const q of snap.yardLocks){locks++;ok(q.locked&&!q.conflict,"Yard route conflict "+scenario+" "+t+" "+q.id)}
  if(p)for(const d of c.districts.filter(d=>!["DT","JH"].includes(d.line))){const q=c.liveSupply(t,0,d.center,0);ok(q.ok,"Supply "+t+" "+d.id);minV=Math.min(minV,q.voltage);powerChecks++}
 }
 reports.push({scenario,request,affected:p?.affected,intervals:p?.verifiedIntervals,blocks,locks,powerChecks,minV});
}
dispatch.setScenario("hvR01");ok(dispatch.state(3652,0).speed===0,"Old incident retained");
dispatch.setScenario("normal");ok(JSON.stringify(hv.frame(22060,0))===normal,"Normal unchanged");
try{dispatch.setScenario("custom",{"not-a-trip":300});throw Error("Invalid request accepted")}catch(e){ok(dispatch.mode()==="normal"&&dispatch.plan()===null,"Invalid request fails closed")}
const battery=require("../js/havareiki-battery.js").create(hv,loco);ok(battery.report(0).rows.every(r=>r.soc===null),"No invented normal SOC");battery.setEnabled(true);
const a=battery.report(0),b=battery.report(9000);ok(a.rows.length===36&&a.eligible===3&&a.charging===3,"Real standalone chargers");
ok(Math.abs(a.gridKw-3*(60/.92+1))<1e-8&&b.charging===0&&b.gridKw===3,"Charger load and standby");
for(const r of b.rows)ok(Math.abs(r.soc-(r.chargeEligible?.9:.4))<1e-9,"SOC limits and disconnected states");
console.log(reports);
