"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),k=require("../railway/klv-9-design.js"),l=require("../railway/klv-l16-design.js"),n=load("rail-network.js","RailNetwork"),tr=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro1-operation.js").create(d,tr),m=require("../js/metro1-mainline.js").createCorridor(e,k,tr),x=require("../js/metro1-workshop.js").create(e,k,l,tr);
function verifyWorkshop(e,x,m,k,l,assert){
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),len=c=>c.type==="L16"?7.8:9.75,width=c=>c.type==="L16"?1.4:1.45;
 function overlap(a,b){const norm=u=>{const z=Math.hypot(u[0],u[1]);return [u[0]/z,u[1]/z]},U=norm(a.u),V=norm(b.u),A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1];return [U,A,V,B].every(q=>Math.abs(dot(D,q))<len(a)*Math.abs(dot(U,q))+len(b)*Math.abs(dot(V,q))+width(a)*Math.abs(dot(A,q))+width(b)*Math.abs(dot(B,q))-1e-5)}
 let checks=0,maxSpeed=0,minCoupling=Infinity,maxCoupling=0,boundaries=0,minClearance=Infinity,trainMeters=0,locoMeters=0;const j=e.nodes.get("MD-J");
 for(let t=0;t<86400;t++){const z=x.frame(0,t).filter(s=>s.workshop),a=z.find(s=>s.unit===x.spec.train),b=z.find(s=>s.unit===x.spec.locomotive);assert(a.cars.length===4&&b.cars.length===1,"Formation");maxSpeed=Math.max(maxSpeed,a.speed,b.speed);for(const c of [...a.cars,...b.cars]){minClearance=Math.min(minClearance,dist(c.p,j)-len(c));assert(dist(c.p,j)-len(c)>20,"Mainline junction");}
 for(const c of a.cars)for(const f of b.cars){if(dist(c.p,f.p)>25)continue;checks++;assert(!overlap(c,f),"Interference "+t)}
 if(a.coupled){const gap=dist(a.cars[0].p,b.cars[0].p);minCoupling=Math.min(minCoupling,gap);maxCoupling=Math.max(maxCoupling,gap);assert(gap>17.8&&gap<=18.001,"Coupling "+t)}
 for(const q of m.frame(t))for(const c of [...a.cars,...b.cars])for(const f of q.cars){if(dist(c.p,f.p)>25)continue;checks++;assert(!overlap(c,f),"Mainline interference "+t)}
 }
 for(const t of [3600,...x.actions.map(a=>a.end)]){const a=x.frame(0,t-.00001).filter(s=>s.workshop),b=x.frame(0,t).filter(s=>s.workshop);for(let i=0;i<a.length;i++)for(let k=0;k<a[i].cars.length;k++){assert(dist(a[i].cars[k].p,b[i].cars[k].p)<.001,"Continuity "+t);boundaries++}}
 for(const a of x.actions){trainMeters+=Math.abs(a.train.to-a.train.from);locoMeters+=Math.abs(a.loco.to-a.loco.from)}
 assert(x.completion===10200&&maxSpeed<=15&&dist(x.frame(0,x.completion).find(s=>s.unit===x.spec.train).p,e.nodes.get("MD-R2"))<1e-6,"Completion");
 return {samples:86400,checks,maxSpeed,minCoupling,maxCoupling,boundaries,minClearance,trainMeters,locoMeters,actions:x.actions.length,completion:x.completion};
}
console.log(verifyWorkshop(e,x,m,k,l,assert.ok));
