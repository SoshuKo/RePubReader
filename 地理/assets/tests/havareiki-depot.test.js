"use strict";
const n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),X=require("../js/havareiki-depot.js");
const tr=t.build(n.lines,n.ST,n.BT),fleet=F.create(tr,m.createCorridor(e.create(d,tr),k,tr));
function verify(x,fleet,k){
 const check=(v,msg)=>{if(!v)throw Error(msg)},eps=1e-6;
 check(x.moves.length===10&&x.through.length===8,"Scope");check(x.roads.length===6&&x.spec.storageLength>=k.cars_per_unit*k.length_m,"Capacity");
 let samples=0,max=0,peak=0,nightPairs=0,returnSamples=0,prev=-1;
 for(let s=0;s<86400;s++){const z=x.frame(s);check(new Set(z.map(a=>a.unit)).size===z.length,"Duplicate unit "+s);check(new Set(z.map(a=>a.track)).size===z.length,"Duplicate berth "+s);peak=Math.max(peak,z.filter(a=>x.roads.includes(a.track)).length);const r=x.returnRun.frame(s);if(r){check(r.position>=prev-eps,"Return order");check(r.speed<=k.max_speed_kmh+eps,"Speed");check(!z.some(a=>a.unit===r.unit),"Return duplicate");prev=r.position;max=Math.max(max,r.speed);returnSamples++}samples++}
 for(let d=0;d<26;d++){const a=x.frame(86399.999,d),b=x.frame(0,d+1);check(a.length===5&&b.length===5,"Night count");for(const z of a){check(b.some(q=>q.track===z.track&&q.unit===z.unit),"Night identity");nightPairs++}const r=x.returnRun.frame(1800,d),job=fleet.jobs.find(j=>j.id==="HV-R01"),end=x.frame(job.end,d).find(q=>q.unit===r.unit);check(end&&end.status==="駅待機","Return arrival handoff");const depart=x.moves.find(m=>m.road==="HV-S6"&&m.kind==="out");check(fleet.unitFor(d,depart.trip)===r.unit,"Return next trip identity")}
 for(const s of x.returnRun.segments){const a=x.returnRun.frame(s.start),b=x.returnRun.frame(s.end-1e-5);check(Math.abs(a.position-s.distance)<eps&&Math.abs(b.position-s.distance-s.length)<eps,"Run endpoints")}
 for(const r of x.reservations)for(const q of x.reservations)if(r!==q&&r.resource===q.resource)check(r.end+30<=q.start+eps||q.end+30<=r.start+eps,"Reserved overlap");
 return {samples,returnSamples,max,peak,nightPairs,moves:x.moves.length,turns:x.visits.length,through:x.through.length,distanceKm:x.returnRun.distance/1000,first:x.moves.reduce((a,b)=>a.start<b.start?a:b).start,last:Math.max(...x.moves.map(m=>m.end)),returnMoves:x.moves.filter(m=>m.road==="HV-S6").map(m=>({kind:m.kind,start:m.start,end:m.end,platform:m.platform}))};
}
console.log(verify(X.create(tr,fleet,k),fleet,k));
