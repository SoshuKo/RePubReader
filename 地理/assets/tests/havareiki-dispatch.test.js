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
const base=require("../js/havareiki-power.js").extend(after,k),result=require("../js/havareiki-dispatch.js").extend(base,fleet,k),dispatch=result.dispatch;
ok(dispatch&&!dispatch.enabled(),"Opt-in only");
const original=JSON.stringify(base.frame(3700,0));
ok(JSON.stringify(result.frame(3700,0))===original,"Normal frame unchanged");
const p=dispatch.setEnabled(true),c=result.control;
ok(p.fault==="33-32-U-035"&&p.delay>160&&p.delay<170,"Actual incident alignment and delay");
const half=k.cars_per_unit*k.length_m/2,margin=p.stopX-half-p.faultX;
ok(margin>12&&margin<25,"Physical stop before block");
let checks=0,conflicts=0,powerChecks=0,minV=Infinity,maxKw=0;
for(let i=1;i<p.points.length;i++){
 const a=p.points[i-1],b=p.points[i],speed=(a.v+b.v)/2;
 ok(b.x<=a.x+1e-9&&b.v>=0&&b.tau>=a.tau-1e-9,"Continuous forward motion");
 ok(Math.abs((a.x-b.x)/(b.t-a.t)-speed)<.06,"Integrated movement");
 if(b.t<=dispatch.clear)ok(b.x-half>=p.faultX,"No red signal overrun");
}
for(let t=dispatch.onset;t<=dispatch.recover;t+=10){
 const snap=c.snapshot(0,t),states=result.frame(t,0),unit=dispatch.unit(0),s=states.find(s=>s.unit===unit);
 ok(s&&states.filter(s=>s.unit===unit).length===1,"Single physical unit");
 ok(states.length===base.frame(t,0).length,"Fleet cardinality");
 const others=base.frame(t,0).filter(v=>v.unit!==unit);
 ok(JSON.stringify(states.filter(v=>v.unit!==unit))===JSON.stringify(others),"Other physical units unchanged");
 for(const r of snap.rows){checks++;if(r.state==="conflict")conflicts++;if(r.id===p.fault&&dispatch.closed(r.id,t))ok(r.locked&&c.liveAspect(r.id,t,snap.states,0).aspect==="red","Fault is locked and red");}
 if(t>=p.stoppedAt&&t<dispatch.clear)ok(s.speed<1e-6,"Hold at red");
 for(const o of others)for(const a of s.cars)for(const b of o.cars)ok(Math.abs(a.p[1]-b.p[1])>=2.9||Math.abs(a.p[0]-b.p[0])>=k.length_m-1e-5,"Target car clearance");
 const map=result.mapReturn(t,0);if(map){ok(Math.abs(map.speed-s.speed)<1e-7,"Map and scene agree");ok(Number.isFinite(map.x)&&Number.isFinite(map.y),"Finite map");}
 for(const district of c.districts.filter(v=>/^HV-\d+$/.test(v.id))){const load=c.liveSupply(t,0,district.center,2.1);ok(Number.isFinite(load.kw)&&load.ok,"Supply adequacy "+district.id+" "+t);powerChecks++;minV=Math.min(minV,load.voltage);maxKw=Math.max(maxKw,load.kw);}
}
ok(conflicts===0,"No occupied/reserved conflicts");
for(let day=0;day<26;day++)for(const t of [3600,3652,3779,3781,p.end,11590,11760,14399.999,14400]){const u=dispatch.unit(day),s=result.frame(t,day).filter(s=>s.unit===u);ok(s.length===1&&s[0].cars.length===k.cars_per_unit,"26-day physical cycle");if(t===14400)ok(JSON.stringify(s[0])===JSON.stringify(base.frame(t,day).find(v=>v.unit===u)),"Return to unchanged cycle");}
for(const t of [3600,3651.25,3780,p.end,14400]){const a=result.frame(t-.001,0).find(s=>s.unit===dispatch.unit(0)),b=result.frame(t+.001,0).find(s=>s.unit===dispatch.unit(0));ok(Math.abs(a.p[0]-b.p[0])<.1&&Math.abs(a.speed-b.speed)<.1,"Boundary continuity");}
dispatch.setEnabled(false);ok(JSON.stringify(result.frame(3700,0))===original,"Reversible");
console.log({checks,conflicts,powerChecks,minV,maxKw,margin,delay:p.delay,stop:p.stoppedAt,restart:p.resumedAt,points:p.points.length});
