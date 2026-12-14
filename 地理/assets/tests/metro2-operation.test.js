"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const d=require("../railway/metro2-design.js"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const n=load("rail-network.js","RailNetwork"),t=load("rail-timetable.js","RailTimetable"),trips=t.build(n.lines,n.ST,n.BT),e=require("../js/metro2-operation.js").create(d,trips);
function test(e,trips,assert){
 const trainTrips=trips.filter(t=>t.line===e.data.line.name);let runs=0,shunts=0,boundaries=0,maxSpeed=0,closest=Infinity,checks=0;
 assert(e.cycleDays===7,"Seven-day unit permutation");assert(e.byTrip.size===194,"All timetable trips");
 for(const tr of trainTrips){const role=e.byTrip.get(tr.id),a=e.byRole.get(role).filter(a=>a.tripId===tr.id);assert(a[0].start===tr.events[0].dep*60&&a.at(-1).end===tr.events.at(-1).arr*60,"Timetable endpoints");for(const q of a.filter(a=>a.kind==="run")){const f=tr.events.find(x=>x.code===q.stationFrom),g=tr.events.find(x=>x.code===q.stationTo);assert(q.start===f.dep*60&&q.end===g.arr*60,"Segment timing");runs++}}
 for(const [role,aa] of e.byRole){assert(aa[0].start===0&&aa.at(-1).end===86400,"Full day");for(let i=1;i<aa.length;i++){assert(aa[i-1].end===aa[i].start,"No action gap");const t=aa[i].start,a=e.frame(0,t-.0001).find(s=>s.role===role),b=e.frame(0,t).find(s=>s.role===role);assert(Math.hypot(...a.p.map((v,j)=>v-b.p[j]))<.002,"Centre continuity "+role+" "+t);for(const c of a.cars){const q=b.cars.find(x=>x.id===c.id);assert(Math.hypot(...c.p.map((v,j)=>v-q.p[j]))<.005,"Car continuity "+role+" "+t)}boundaries++}shunts+=aa.filter(a=>a.kind==="shunt").length}
 for(let day=0;day<7;day++){const a=e.frame(day,86399.999),b=e.frame((day+1)%7,0);for(const s of a){const q=b.find(x=>x.unit===s.unit);assert(s.node===q.node,"Overnight storage "+day+" "+s.unit)}}
 function rectOverlap(a,b){const u=a.u.slice(0,2),v=b.u.slice(0,2),normal=w=>[-w[1],w[0]],norm=w=>{const l=Math.hypot(...w);return w.map(x=>x/l)},U=norm(u),V=norm(v),A=normal(U),B=normal(V),delta=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];return [U,A,V,B].every(k=>Math.abs(dot(delta,k))<10*(Math.abs(dot(U,k))+Math.abs(dot(V,k)))+1.45*(Math.abs(dot(A,k))+Math.abs(dot(B,k)))-1e-5)}
 for(let t=0;t<86400;t++){const ss=e.frame(0,t),blocks=e.blockStates(ss);assert(blocks.length===32&&ss.length===11,"Equipment/fleet count");for(const s of ss){assert(s.cars.length===6&&s.p.every(Number.isFinite),"Valid geometry");maxSpeed=Math.max(maxSpeed,s.speed);assert(s.speed<=(s.kind==="shunt"?20:80)+1e-6,"Speed");for(const c of s.cars)assert(c.p.every(Number.isFinite)&&c.u.every(Number.isFinite),"Car position")}
 for(let i=0;i<ss.length;i++)for(let j=i+1;j<ss.length;j++){const a=ss[i],b=ss[j];if(Math.abs(a.p[0]-b.p[0])>155||Math.abs(a.p[1]-b.p[1])>35)continue;for(const c of a.cars)for(const d of b.cars){const dx=Math.abs(c.p[0]-d.p[0]),dy=Math.abs(c.p[1]-d.p[1]);if(dx<20)closest=Math.min(closest,dy);if(dx<23&&dy<7){checks++;assert(!rectOverlap(c,d),"Car overlap "+t+" "+a.unit+" "+b.unit)}}}
 }
 assert(runs===776&&shunts===18,"Run and shunt counts");return {trips:trainTrips.length,runs,shunts,boundaries,samples:86400,carClearanceChecks:checks,minimumLateralM:closest,maxSpeed,cycleDays:e.cycleDays,blocks:32,tracks:e.tracks.length};
}
console.log(test(e,trips,assert.ok));
for(const seconds of [180,300]){
 const delayed=require("../js/metro2-operation.js").create(d,trips,{incident:{tripId:"metro2-down-420",station:"M2-0",seconds}});
 const actual=trips.map(delayed.actualTrip);
 assert.equal(delayed.actualTrip(trips.find(t=>t.id==="metro2-down-420")).events[0].dep,420+seconds/60);
 for(let t=25200;t<25200+seconds;t++){const s=delayed.frame(0,t).find(s=>s.role==="M2-08");assert.equal(s.speed,0);assert.equal(s.waitReason,"車両点検")}
 console.log({seconds,...delayed.dispatchReport,...test(delayed,actual,assert.ok)});
}
