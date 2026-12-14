"use strict";
const fs=require("node:fs"),path=require("node:path"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/klv-l16-design.js"),m=require("../railway/metro2-design.js"),n=load("rail-network.js","RailNetwork"),t=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro2-operation.js").create(m,t),x=require("../js/metro2-transfer.js").create(e,d,t);
function test(x,engine){let max=0,checks=0,gapMin=Infinity,gapMax=0;
 const overlap=(a,b)=>{const len=c=>c.type==="L16"?7.8:9.75,w=c=>c.type==="L16"?1.4:1.45,unit=c=>{const l=Math.hypot(c.u[0],c.u[1]);return [c.u[0]/l,c.u[1]/l]},U=unit(a),V=unit(b),A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];return [U,A,V,B].every(k=>Math.abs(dot(D,k))<len(a)*Math.abs(dot(U,k))+len(b)*Math.abs(dot(V,k))+w(a)*Math.abs(dot(A,k))+w(b)*Math.abs(dot(B,k))-1e-5)};
 for(let s=3600;s<=x.completion;s++){const ss=x.frame(0,s),a=ss.find(s=>s.unit==="M2-10"),b=ss.find(s=>s.unit==="L16-01");max=Math.max(max,a.speed,b.speed);for(const u of [a,b])for(const v of ss.filter(z=>z.unit!==u.unit))for(const c of u.cars)for(const f of v.cars){if(Math.abs(c.p[0]-f.p[0])>22||Math.abs(c.p[1]-f.p[1])>6||Math.abs(c.p[2]-f.p[2])>3)continue;checks++;if(overlap(c,f))throw Error("Collision "+s+" "+u.unit+" "+v.unit+" "+JSON.stringify([c.p,f.p]))}if(a.coupled){const gap=Math.hypot(...(a.cars.reduce((best,c)=>Math.hypot(...c.p.map((v,i)=>v-b.cars[0].p[i]))<Math.hypot(...best.p.map((v,i)=>v-b.cars[0].p[i]))?c:best)).p.map((v,i)=>v-b.cars[0].p[i]));gapMin=Math.min(gapMin,gap);gapMax=Math.max(gapMax,gap);if(gap<17.8||gap>18.001)throw Error("Coupling distance "+gap)}}
 for(const a of x.actions.slice(1)){const p=x.frame(0,a.start-.0001),q=x.frame(0,a.start);for(const id of ["M2-10","L16-01"])for(const c of p.find(s=>s.unit===id).cars){const d=q.find(s=>s.unit===id).cars.find(k=>k.id===c.id);if(Math.hypot(...c.p.map((v,i)=>v-d.p[i]))>.002)throw Error("Discontinuity "+id+" "+a.start)}}
 return {samples:x.completion-3600+1,max,checks,gapMin,gapMax,route:x.route.length,actions:x.actions.length};
}
for(const closureSeconds of [0,180,600]){
 const y=require("../js/metro2-transfer.js").create(e,d,t,{closureSeconds});
 const z=y.energySummary;
 if(Math.abs(z.initialKwh-z.drawKwh+z.regenKwh+z.chargeKwh-z.finalKwh)>1e-6||z.endSoc!==d.energy.soc_max||z.peakDischarge>d.battery_continuous_kw||z.minSoc<d.energy.soc_min||z.firstFullAfterReturn>=86400)throw Error("Energy balance");
 let prev=y.energyAt(0);for(let q=1;q<86400;q++){const a=y.energyAt(q);if(Math.abs(a.kwh-prev.kwh+prev.batteryKw/3600)>1e-7)throw Error("Energy continuity "+q);if(a.soc<d.energy.soc_min||a.soc>d.energy.soc_max+1e-9)throw Error("SOC range");prev=a}
 for(let q=5400;q<5400+closureSeconds;q++)if(y.energyAt(q).batteryKw!==8)throw Error("Signal wait auxiliary consumption");
 console.log({closureSeconds,...test(y,e),completion:y.completion,energy:z});
 if(y.completion!==10080+closureSeconds)throw Error("completion");
 for(let q=5400;q<5400+closureSeconds;q++){const a=y.authority(q),s=y.frame(0,q).find(s=>s.unit==="L16-01");if(a.aspect!=="stop"||!a.waiting||s.speed!==0)throw Error("hold "+q)}
 for(let i=0;i<y.reservations.length;i++)for(let j=i+1;j<y.reservations.length;j++){const a=y.reservations[i],b=y.reservations[j];if(a.resource===b.resource&&a.start<b.end&&b.start<a.end)throw Error("lock overlap")}
 for(const a of y.reservations)for(const b of y.restrictions)if(a.resource===b.resource&&a.start<b.end&&b.start<a.end)throw Error("Closure overlap");
}
