// Triport–Yila corridor: preserve the source schedule and reserve directional routes for local operating times.
function createMainline(engine,design,trips){
 "use strict";
 const D=design,C=D.corridor,L=D.length_m,N=D.cars_per_unit,half=L*N/2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),paths={};
 function path(points){const cum=[0];for(let i=1;i<points.length;i++)cum.push(cum[i-1]+dist(points[i],points[i-1]));return {points,cum,length:cum.at(-1)}}
 for(const [dir,index] of [["down",0],["up",1]]){const p=engine.tracks.find(t=>t.id==="HV-bridge-"+index).points;paths[dir]=path(dir==="down"?p:p.slice().reverse())}
 function profile(distance,T){const a=D.accel_m_s2,b=D.brake_m_s2,k=1/a+1/b,disc=T*T-2*k*distance;if(disc<0)throw Error("Insufficient time");const v=2*distance/(T+Math.sqrt(disc));if(v*3.6>C.design_speed_kmh+1e-8)throw Error("Speed limit");return {distance,T,a,b,v,ta:v/a,tb:v/b}}
 function motion(p,t){t=clamp(t,0,p.T);if(t<p.ta)return [p.a*t*t/2,p.a*t,p.a];if(t>p.T-p.tb){const r=p.T-t;return [p.distance-p.b*r*r/2,p.b*r,-p.b]}return [p.v*(t-p.ta/2),p.v,0]}
 const jobs=trips.flatMap(t=>t.events.slice(1).flatMap((b,i)=>{const a=t.events[i];if([a.code,b.code].sort().join(",")!=="05,20")return [];return [{id:t.id,trip:t,type:t.type,dir:a.code==="20"?"down":"up",from:a.name,to:b.name,plannedStart:a.dep*60,plannedEnd:b.arr*60}]}));
 let peakForce=0,peakPower=0,peakSpeed=0,peakDuration=0,minRadius=Infinity,maxLateral=0;
 const reservations=[];
 for(const dir of ["down","up"]){
  let free=0;
  for(const j of jobs.filter(j=>j.dir===dir).sort((a,b)=>a.plannedStart-b.plannedStart||a.id.localeCompare(b.id))){
   j.start=Math.max(j.plannedStart,free);j.duration=j.plannedEnd-j.plannedStart;j.end=j.start+j.duration;j.delaySeconds=j.start-j.plannedStart;j.path=paths[dir];j.profile=profile(j.path.length,j.duration);free=j.end+C.minimum_clearance_s;
   reservations.push({dir,tripId:j.id,start:j.start,end:j.end+C.minimum_clearance_s});
   let high=0;
   const p=j.profile,mass=D.loaded_mass_t*1000;
   // Sample the traction demand including track gradient and rolling resistance.
   for(let i=0;i<=Math.ceil(j.duration*4);i++){const t=Math.min(j.duration,i/4),[d,v,a]=motion(p,t),q=engine.sample(j.path,d),force=mass*(a+9.81*(q.u[2]+D.rolling_resistance_permille/1000))/1000,power=Math.max(0,force*v);peakForce=Math.max(peakForce,force);peakPower=Math.max(peakPower,power);peakSpeed=Math.max(peakSpeed,v*3.6);if(power>D.motors*D.continuous_motor_kw)high+=.25;const qa=engine.sample(j.path,Math.max(0,d-5)),qb=engine.sample(j.path,Math.min(j.path.length,d+5)),theta=Math.abs(Math.atan2(qa.u[0]*qb.u[1]-qa.u[1]*qb.u[0],qa.u[0]*qb.u[0]+qa.u[1]*qb.u[1]));if(theta>1e-8){const radius=dist(qa.p,qb.p)/theta;minRadius=Math.min(minRadius,radius);maxLateral=Math.max(maxLateral,v*v/radius)}}
   peakDuration=Math.max(peakDuration,high);
  }
 }
 if(peakPower>D.motors*D.peak_motor_kw||peakForce>D.max_tractive_force_kn||peakDuration>D.peak_duration_s||maxLateral>1.0)throw Error("KLV-9 performance "+JSON.stringify({peakForce,peakPower,peakDuration,maxLateral}));
 function frame(t){return jobs.filter(j=>t>=j.start&&t<j.end).map(j=>{const [distance,v]=motion(j.profile,t-j.start),q=engine.sample(j.path,distance),unit=j.id,sign=q.u[0]<0?-1:1;
  const cars=Array.from({length:N},(_,i)=>{const k=engine.sample(j.path,distance+(i-(N-1)/2)*L*sign);return {id:unit+"-"+(i+1),type:i===0||i===N-1?"Mc":"M",family:"KLV-9",flip:i===N-1,p:k.p,u:k.u[0]<0?k.u.map(v=>-v):k.u}});
  return {unit,tripId:j.id,mainline:true,kind:"run",typeName:j.trip.name||({local:"普通",semi:"区間特急",rapid:"急行",airport:"空港急行",limited:"特急"})[j.type],p:q.p,cars,speed:v*3.6,delaySeconds:j.delaySeconds,dir:j.dir,from:j.from,to:j.to,actualDeparture:j.start,actualArrival:j.end};
 })}
 const report={trips:jobs.length,affected:jobs.filter(j=>j.delaySeconds>1e-6).length,maxDelay:Math.max(...jobs.map(j=>j.delaySeconds)),peakForce,peakPower,peakSpeed,peakDuration,minRadius,maxLateral,lastArrival:Math.max(...jobs.map(j=>j.end))};
 return {frame,jobs,reservations,report,design};
}
const Metro1Mainline={create:createMainline};
if(typeof module!=='undefined')module.exports=Metro1Mainline;
