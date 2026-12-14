"use strict";
const load=(name)=>require("../"+name),n=load("js/rail-network.js"),t=load("js/rail-timetable.js"),k=load("railway/klv-9-design.js"),d=load("railway/metro1-design.js"),e=load("js/metro1-operation.js"),m=load("js/metro1-mainline.js"),F=load("js/havareiki-fleet.js"),H=load("js/havareiki-depot.js"),D=load("js/darfley-depot.js");
const tr=t.build(n.lines,n.ST,n.BT),fleet=F.create(tr,m.createCorridor(e.create(d,tr),k,tr)),ret=H.create(tr,fleet,k).returnRun;
function auditDarfley(model,fleet){
 const ok=(v,m)=>{if(!v)throw Error(m)},L=20,W=2.9,half=L/2,wide=W/2;let checks=0,max=0,peak=0,samples=0,night=0,boundaries=0,returnSamples=0;
 function overlap(a,b){const dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1],u=a.u,v=b.u,n=[-u[1],u[0]],m=[-v[1],v[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];return [u,v,n,m].every(axis=>Math.abs(dx*axis[0]+dy*axis[1])<half*Math.abs(dot(u,axis))+wide*Math.abs(dot(n,axis))+half*Math.abs(dot(v,axis))+wide*Math.abs(dot(m,axis))-1e-7)}
 function check(t){const z=model.frame(t,0);samples++;peak=Math.max(peak,z.length);ok(new Set(z.map(s=>s.unit)).size===z.length,"duplicate unit "+t);
  for(const s of z){ok(s.cars.length===4,"formation");ok(s.speed>=0&&s.speed<=160,"speed");if(s.status==="国境回送")returnSamples++;if(/入庫|出庫/.test(s.status))ok(s.speed<=25.00001,"yard cap");else if(s.status!=="国境回送"&&s.tripId)ok(s.speed<=(s.track==="DF-P3"?30.00001:70.00001),"approach cap");max=Math.max(max,s.speed)}
  for(let i=0;i<z.length;i++)for(let j=i+1;j<z.length;j++)for(const a of z[i].cars)for(const b of z[j].cars){if(Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])>22)continue;checks++;ok(!overlap(a,b),"collision "+t+" "+z[i].unit+" "+z[j].unit)}
 }
 for(let t=0;t<86400;t++)check(t);const extra=new Set();for(const r of [...model.runs,...model.moves])for(let q=Math.ceil(r.start*4);q<r.end*4;q++)if(q%4)extra.add(q/4);for(const t of extra)check(t);
 const times=[...new Set([...model.moves,...model.runs,...model.visits,...model.through].flatMap(r=>[r.start,r.end,...(r.handoff?[r.handoff]:[])]))];
 for(let d=0;d<26;d++){const a=model.frame(86399.999,d),b=model.frame(0,d+1);ok(a.length===3&&b.length===3,"night count");for(const s of a){const q=b.find(v=>v.unit===s.unit);ok(q&&q.track===s.track,"night identity");night++}
  for(const t of times){if(t<=0||t>=86400)continue;const a=model.frame(t-.00001,d),b=model.frame(t+.00001,d);for(const s of a){const q=b.find(v=>v.unit===s.unit);if(!q)continue;for(const car of s.cars){const next=q.cars.find(c=>c.id===car.id);ok(next&&Math.hypot(car.p[0]-next.p[0],car.p[1]-next.p[1])<.002,"boundary "+t+" "+s.unit+" "+car.id);boundaries++}}}
 }
 return {samples,extra:extra.size,checks,max,peak,night,boundaries,returnSamples,runs:model.runs.length,moves:model.moves.length,visits:model.visits.length,through:model.through.length,reservations:model.reservations.length}
}
console.log(auditDarfley(D.create(tr,fleet,k,ret),fleet));
