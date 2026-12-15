"use strict";
const fs=require("node:fs"),path=require("node:path"),read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8"),n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),H=require("../js/havareiki-depot.js"),G=require("../js/havareiki-geometry.js"),A=require("../js/havareiki-approaches.js"),D=require("../js/darfley-depot.js"),Y=require("../js/yashaan-depot.js"),B=require("../js/border-corridor.js"),tr=t.build(n.lines,n.ST,n.BT),engine=e.create(d,tr),mainline=m.createCorridor(engine,k,tr),fleet=F.create(tr,mainline),plan=H.create(tr,fleet,k),ret=plan.returnRun,locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),"D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)},east=B.create(n,tr,fleet,k,locals,ret),R=require("../js/radeiki-depot.js"),RA=require("../js/radeiki-approaches.js"),W=require("../js/mountain-corridor.js"),M=require("../js/mountain-control.js"),rd=RA.extend(R.create(tr,fleet,k),fleet,k),mountain=W.extend(east,rd,n,tr,fleet,k);
mainline.depotService=require("../js/maridia-depot-service.js").create(engine,mainline,fleet,k);
mountain.control=M.extend(require("../js/east-control.js").create(east,k),mountain,k);
mainline.triportService=require("../js/triport-depot-service.js").create(engine,mainline,fleet,k);
const central=require("../js/central-corridor.js").extend(mountain,rd,n,tr,fleet,k,F.attach(mainline,fleet),engine);
central.control=require("../js/central-control.js").extend(mountain.control,central,k);
const old=require("../js/urban-corridor.js").extend(central,n,tr,fleet,F.attach(mainline,fleet),engine);
old.control=require("../js/urban-control.js").extend(old.control,old,F.attach(mainline,fleet),engine,k);
const model=require("../js/havareiki-support.js").extend(old,require("../railway/klv-l16-design.js"));
function verifySupport(model,old){
 const ok=(v,m)=>{if(!v)throw Error(m)},q=model.support,u=model.control.urban;let checks=0,conflicts=0,red=0,voltageChecks=0,peak=0,min=Infinity;
 ok(model.frame===old.frame&&model.mapPosition===old.mapPosition,"Operation changed");ok(q.sites.length===3&&q.stock.length===6&&q.signals.length===18,"Support inventory");ok(q.sites.every(s=>s.switches.every(w=>w.locked))&&!q.routeState().permitted,"Yard locked");
 const ids=q.stock.flatMap(s=>s.cars.map(c=>c.id));ok(ids.length===27&&new Set(ids).size===ids.length&&q.stock.every(s=>s.speed===0&&!s.tripId),"Parked only");
 for(const b of u.blocks){for(let i=1;i<b.reservations.length;i++)ok(b.reservations[i-1].end<=b.reservations[i].start+1e-6,"Reservation conflict "+b.id);for(const r of b.reservations){ok(model.control.aspect(b.id,r.start+.0001).aspect==="red","Occupied signal");red++}}
 for(let t=0;t<86400;t+=15){const states=model.frame(t);for(const r of q.stock){ok(!states.some(s=>s.unit===r.unit),"Duplicate");for(const s of states)if(Math.abs(s.p[0]-r.p[0])<160)for(const a of s.cars)for(const b of r.cars){checks++;if(Math.abs(a.p[0]-b.p[0])<(20+b.design.length)/2&&Math.abs(a.p[1]-b.p[1])<(2.9+b.design.width)/2)conflicts++}}for(const s of q.signals)ok(model.control.liveAspect(s.id,t,states).aspect==="red","Yard unlocked")}
 for(let t=0;t<86400;t++)for(const d of u.districts){const p=model.control.liveSupply(t,0,d.center,0);ok(p.ok,"Voltage");ok(p.kw<=d.peakKw+1e-6,"Urban power audit");peak=Math.max(peak,p.kw);min=Math.min(min,p.voltage);voltageChecks++}
 ok(!conflicts,"Stock collision");return {checks,conflicts,red,voltageChecks,peak,min,sites:q.sites.length,vehicles:ids.length,urbanBlocks:u.blocks.length,districts:u.districts.length};
}
console.log(verifySupport(model,old));
