"use strict";
const n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),X=require("../js/havareiki-depot.js");
const tr=t.build(n.lines,n.ST,n.BT),fleet=F.create(tr,m.createCorridor(e.create(d,tr),k,tr));
const plan=X.create(tr,fleet,k),hv=require("../js/havareiki-approaches.js").extend(require("../js/havareiki-geometry.js").create(plan,fleet,k),fleet,k),ys=require("../js/yashaan-depot.js").create(fleet,k,plan.returnRun);
function verifyYashaan(x,fleet,ret,hv){
 const ok=(v,m)=>{if(!v)throw Error(m)},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);function overlap(a,b){const U=a.u,V=b.u,A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1];return [U,A,V,B].every(q=>Math.abs(dot(D,q))<10*(Math.abs(dot(U,q))+Math.abs(dot(V,q)))+1.45*(Math.abs(dot(A,q))+Math.abs(dot(B,q)))-1e-5)}
 let samples=0,checks=0,max=0,night=0,boundaries=0,peak=0;
 function scan(t){const z=x.frame(t);ok(new Set(z.map(q=>q.unit)).size===z.length,"Duplicate "+t);peak=Math.max(peak,z.length);for(let i=0;i<z.length;i++){max=Math.max(max,z[i].speed);for(const b of z.slice(i+1))for(const a of z[i].cars)for(const c of b.cars)if(dist(a.p,c.p)<25){checks++;ok(!overlap(a,c),"Collision "+t)}}samples++}
 for(let t=0;t<86400;t++)scan(t);
 const extra=new Set();for(const q of x.moves.concat(x.runs))for(let t=Math.ceil(q.start*4);t<q.end*4;t++)if(t%4)extra.add(t);for(const t of extra)scan(t/4);
 for(let d=0;d<26;d++){const a=x.frame(86399.999,d),b=x.frame(0,d+1);ok(a.length===2&&b.length===2,"Night");for(const q of a){ok(b.some(s=>s.unit===q.unit&&s.track===q.track&&dist(s.p,q.p)<1e-7),"Night identity");night++}for(const q of x.moves.concat(x.runs)){const unit=fleet.unitFor(d,q.trip);for(const t of q.p.start!==undefined?[q.start,q.end]:[q.handoff]){const a=x.frame(t-.00001,d).find(s=>s.unit===unit),b=x.frame(t,d).find(s=>s.unit===unit);ok(a&&b&&a.cars.every((c,i)=>c.id===b.cars[i].id&&dist(c.p,b.cars[i].p)<.001),"Boundary "+q.trip+" "+t);boundaries+=4}}
 const yr=x.runs.find(r=>r.trip==="HV-R01"),hr=hv.runs.find(r=>r.trip==="HV-R01");for(const t of [yr.start,yr.end-1e-5,hr.start,hr.end-1e-5]){const r=ret.frame(t,d),q=t<yr.end?x.frame(t,d).find(s=>s.unit===r.unit):hv.frame(t,d).find(s=>s.unit===r.unit);ok(q&&Math.abs(q.speed-r.speed)<1e-7&&q.cars.every((c,i)=>c.id===r.cars[i].id),"Return profile handoff "+t)}
 }
 let prev=-1,retMax=0,retSamples=0;for(let t=1800;t<ret.segments.at(-1).end;t+=.25){const r=ret.frame(t);ok(r.position>=prev-1e-7&&r.speed<=160,"Return motion");prev=r.position;retMax=Math.max(retMax,r.speed);retSamples++}
 ok(max<=30+1e-6&&x.moves.length===4&&x.visits.length===4&&x.runs.length===12&&peak<=2,"Scope");
 return {samples,extra:extra.size,checks,max,night,boundaries,peak,retMax,retSamples,exitEnd:x.runs.find(r=>r.trip==="HV-R01").end,entryStart:hv.runs.find(r=>r.trip==="HV-R01").start};
}
console.log(verifyYashaan(ys,fleet,plan.returnRun,hv));
