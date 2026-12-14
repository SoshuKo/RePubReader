"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),k=require("../railway/klv-9-design.js"),n=load("rail-network.js","RailNetwork"),tr=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro1-operation.js").create(d,tr),m=require("../js/metro1-mainline.js").create(e,k,tr);
function test(e,m,assert){
 const jobs=m.jobs;
 assert(jobs.length===126&&new Set(jobs.map(j=>j.id)).size===126,"All trips");
 for(const dir of ["down","up"]){const a=m.reservations.filter(r=>r.dir===dir).sort((a,b)=>a.start-b.start);for(let i=1;i<a.length;i++)assert(a[i-1].end<=a[i].start+1e-8,"Reservation conflict")}
 for(const j of jobs){assert(j.start>=j.plannedStart&&Math.abs(j.end-j.start-(j.plannedEnd-j.plannedStart))<1e-7,"Timing");assert(j.end<=86400,"Midnight")}
 const overlap=(a,b)=>{const norm=v=>{const q=Math.hypot(v[0],v[1]);return [v[0]/q,v[1]/q]},U=norm(a.u),V=norm(b.u),A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1];return [U,A,V,B].every(k=>Math.abs(dot(D,k))<10*(Math.abs(dot(U,k))+Math.abs(dot(V,k)))+1.45*(Math.abs(dot(A,k))+Math.abs(dot(B,k)))-1e-5)};
 let checks=0,parallel=0,simultaneousBridge=0,maxUnits=0,example=null;
 for(let q=0;q<86400;q++){const s=m.frame(q),metro=e.frame(0,q);maxUnits=Math.max(maxUnits,s.length);assert(s.length<=2,"Excess mainline occupation");const inBridge=u=>u.p[0]>=800&&u.p[0]<=2600;if(s.some(inBridge)&&metro.some(u=>u.kind==="run"&&inBridge(u))){simultaneousBridge++;if(example===null&&s.some(u=>u.p[0]>900&&u.p[0]<2500)&&metro.some(u=>u.kind==="run"&&u.p[0]>900&&u.p[0]<2500&&s.some(v=>Math.abs(v.p[0]-u.p[0])<60)))example=q}
  for(const a of s){assert(a.cars.length===4&&a.speed<=160,"Mainline formation/speed");for(const b of [...s,...metro]){if(a.unit===b.unit||Math.abs(a.p[0]-b.p[0])>145||Math.abs(a.p[1]-b.p[1])>15)continue;for(const c of a.cars)for(const d of b.cars){if(Math.abs(c.p[0]-d.p[0])>23||Math.abs(c.p[1]-d.p[1])>8||Math.abs(c.p[2]-d.p[2])>4)continue;checks++;assert(!overlap(c,d),"Vehicle interference "+q+" "+a.unit+" "+b.unit);if(!b.mainline&&inBridge(a)&&inBridge(b))parallel++}}}
 }
 assert(m.report.affected===9&&m.report.maxDelay===330,"Dispatch result");return {samples:86400,checks,parallel,simultaneousBridge,maxUnits,example,...m.report};
}
console.log(test(e,m,assert.ok));
