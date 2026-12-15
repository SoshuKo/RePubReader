"use strict";
const assert=require("node:assert/strict"),n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),X=require("../js/havareiki-signal-exercise.js"),P=require("../js/havareiki-urban-power.js"),C=require("../js/havareiki-control.js"),tr=t.build(n.lines,n.ST,n.BT),engine=e.create(d,tr),mainline=m.createCorridor(engine,k,tr,X),fleet=F.create(tr,mainline);
mainline.depotService=require("../js/maridia-depot-service.js").create(engine,mainline,fleet,k);
mainline.triportService=require("../js/triport-depot-service.js").create(engine,mainline,fleet,k);
const main=F.attach(mainline,fleet),base=514300,origin=engine.nodes.get("MD-station"),shift=p=>[engine.mainlineX(p[0])-base,p[1]-origin[1]],frame=(t,d)=>main.frame(t,d).concat(main.triportService.frame(t,d),main.depotService.frame(t,d)).map(s=>({...s,p:shift(s.p),cars:s.cars.map(c=>({...c,p:shift(c.p)}))}));
const old={urban:{start:-base,end:38000-base,seam:35000-base},central:{laneY:()=>0},west:{laneY:()=>0},spec:{chainageKm:514.3,vertical:{maxGradePermille:15}},control:{blocks:[],signals:[],districts:[],districtAt:()=>({id:"CE"}),liveSupply:()=>({district:"CE",voltage:1490,kw:100}),aspect:()=>({aspect:"green",permitted:100}),liveAspect:()=>({aspect:"green",permitted:100}),nearbySignals:()=>[]},frame},q=P.extend(C.extend(old,main,engine,k),main,engine,k),x=main.exercise,ctrl=q.control;
assert.deepEqual(x.options,[60,180,300]);assert.equal(ctrl.urban.blocks.length,162);
const power=ctrl.urbanPower,peak=power.audit(0);
for(const [i,b] of power.districts.entries()){assert(peak[i]<=b.peakKw);assert(b.worstVoltage.ok)}
const results=[];for(const sec of x.options){const p=x.set(sec);assert.equal(p.trip,"alinar-down-305");assert.equal(p.signal,"UR-05-20-down-006");assert.equal(p.release-p.holdStart,sec);assert(Math.abs(p.motion(p.end)[0]-main.paths[p.seg+":"+p.dir].length)<1e-7);
 let checks=0,holds=0,minV=1500;
 for(let t=p.start-60;t<p.end+60;t+=.5){const s=ctrl.snapshot(0,t),a=frame(t,0).find(s=>s.tripId===p.trip);
  for(const r of s.rows){assert.notEqual(r.state,"conflict");checks++}
  if(t>=p.holdStart&&t<p.release){assert.equal(a.speed,0);assert.equal(a.kind,"signalHold");assert.equal(ctrl.liveAspect(p.signal,t,s.states,0).aspect,"red");holds++}
  if(a){const v=ctrl.liveSupply(t,0,a.p[0],a.p[1]);assert(v.ok);minV=Math.min(minV,v.voltage)}
 }
 assert.equal(holds,sec*2);results.push({sec,checks,holds,minV});
}
x.set(0);assert(!ctrl.snapshot(0,18500).rows.some(r=>r.locked));
console.log({results,peak,districts:power.districts.length});
