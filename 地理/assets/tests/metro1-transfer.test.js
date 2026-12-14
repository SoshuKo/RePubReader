"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),l=require("../railway/klv-l16-design.js"),n=load("rail-network.js","RailNetwork"),tr=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT),e=require("../js/metro1-operation.js").create(d,tr),x=require("../js/metro1-transfer.js").create(e,l,tr);
function verify(e,x,assert){
 const overlap=(a,b)=>{const len=c=>c.type==="L16"?7.8:9.75,w=c=>c.type==="L16"?1.4:1.45,n=c=>{const q=Math.hypot(c.u[0],c.u[1]);return [c.u[0]/q,c.u[1]/q]},U=n(a),V=n(b),A=[-U[1],U[0]],B=[-V[1],V[0]],D=[a.p[0]-b.p[0],a.p[1]-b.p[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];return [U,A,V,B].every(k=>Math.abs(dot(D,k))<len(a)*Math.abs(dot(U,k))+len(b)*Math.abs(dot(V,k))+w(a)*Math.abs(dot(A,k))+w(b)*Math.abs(dot(B,k))-1e-5)};
 let checks=0,max=0,gapMin=Infinity,gapMax=0,boundaries=0;
 for(let s=3600;s<=x.completion;s++){const ss=x.frame(0,s),a=ss.find(s=>s.unit==="M1-17"),b=ss.find(s=>s.unit==="L16-02");max=Math.max(max,a.speed,b.speed);for(const u of [a,b])for(const v of ss.filter(z=>z.unit!==u.unit))for(const c of u.cars)for(const f of v.cars){if(Math.abs(c.p[0]-f.p[0])>23||Math.abs(c.p[1]-f.p[1])>8||Math.abs(c.p[2]-f.p[2])>3)continue;checks++;assert(!overlap(c,f),"Collision "+s+" "+u.unit+" "+v.unit)}if(a.coupled){const gap=Math.min(...a.cars.map(c=>Math.hypot(...c.p.map((v,i)=>v-b.cars[0].p[i]))));gapMin=Math.min(gapMin,gap);gapMax=Math.max(gapMax,gap);assert(gap>=17.8&&gap<=18.001,"Coupling gap")}}
 for(const a of x.actions.slice(1)){const p=x.frame(0,a.start-.0001),q=x.frame(0,a.start);for(const id of ["M1-17","L16-02"])for(const c of p.find(s=>s.unit===id).cars){const d=q.find(s=>s.unit===id).cars.find(k=>k.id===c.id);assert(Math.hypot(...c.p.map((v,i)=>v-d.p[i]))<.002,"Continuity");boundaries++}}
 const T=new Map(e.tracks.map(t=>[t.id,t.points])),node=id=>e.nodes.get(id),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),same=(a,b)=>dist(a,b)<1e-7;for(const id of ["HV-D","HV-U"])assert(same(T.get(id).at(-1),T.get("MD-main-"+id)[0]),"Mainline continuity");
 assert(same(T.get("MD-access")[0],node("MD-J"))&&same(T.get("MD-access").at(-1),node("MD-F")),"Depot entry");
 const md=e.data.maridia_depot,ids=[...Array.from({length:md.reception_tracks},(_,i)=>"MD-R"+(i+1)),...Array.from({length:md.storage_tracks},(_,i)=>"MD-S"+(i+1)),...Array.from({length:md.inspection_tracks},(_,i)=>"MD-I"+(i+1)),"MD-W1",...Array.from({length:md.locomotive_tracks},(_,i)=>"MD-L"+(i+1))];for(const id of ids){assert(same(T.get(id+"-fan")[0],node("MD-F"))&&same(T.get(id+"-fan").at(-1),T.get(id)[0]),"Depot fan "+id)}
 assert(Math.abs(node("MD-J")[0]-node("HV-DL-J")[0]-22500)<1e-7&&Math.abs(node("MD-station")[0]-node("MD-J")[0]-2500)<1e-7,"Depot chainage");
 assert(x.completion===10620&&max<20,"Completion");
 return {samples:x.completion-3600+1,checks,max,gapMin,gapMax,boundaries,depotTracks:ids.length,completion:x.completion};
}
console.log(verify(e,x,assert.ok));
