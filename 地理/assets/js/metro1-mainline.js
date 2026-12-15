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
function createCorridor(engine,design,trips){
 const D=design,L=D.length_m,N=D.cars_per_unit,half=L*N/2,C=D.corridor,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),axis=engine.mainlineX,unaxis=engine.mainlineAxis,T=new Map(engine.tracks.map(t=>[t.id,t.points])),physical=p=>[axis(p[0]),p[1],p[2]],dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const paths={};
 function path(parts){const pts=[];for(const part of parts){if(pts.length&&dist(pts.at(-1),part[0])>1e-7)throw Error("Disconnected corridor");pts.push(...(pts.length?part.slice(1):part))}const points=pts.map(physical),cum=[0];for(let i=1;i<points.length;i++)cum.push(cum.at(-1)+dist(points[i],points[i-1]));return {points,cum,length:cum.at(-1)}}
 for(const [dir,i,id] of [["down",0,"HV-D"],["up",1,"HV-U"]]){
  const bridge=T.get("HV-bridge-"+i),east=T.get("MD-main-"+id),last=east.slice(0,-1);
  const parts=[T.get("HV-YL-P"+(i+1)),T.get("HV-YL-LINK-"+i),T.get(id),last];
  paths["05,20:"+dir]=path([dir==="down"?bridge:bridge.slice().reverse()]);
  paths["05,22:"+dir]=path(dir==="down"?parts:parts.slice().reverse().map(p=>p.slice().reverse()));
 }
 const full={};for(const dir of ["down","up"]){const a=paths[(dir==="down"?"05,20":"05,22")+":"+dir],b=paths[(dir==="down"?"05,22":"05,20")+":"+dir];const parts=[a.points.map(p=>[unaxis(p[0]),p[1],p[2]]),b.points.map(p=>[unaxis(p[0]),p[1],p[2]])];if(engine.data.triport_mainline_depot){if(dir==="down")parts.unshift(T.get("HV-TP-P1"));else parts.push(T.get("HV-TP-P2").slice().reverse())}full[dir]=path(parts)}
 function profile(p,duration){const a=D.accel_m_s2,b=D.brake_m_s2,k=1/a+1/b,disc=duration*duration-2*k*p.length;if(disc<0)throw Error("Insufficient time");const v=2*p.length/(duration+Math.sqrt(disc));if(v*3.6>C.design_speed_kmh+1e-7)throw Error("Speed limit");return {p,T:duration,a,b,v,ta:v/a,tb:v/b}}
 function motion(p,t){t=clamp(t,0,p.T);if(t<p.ta)return [p.a*t*t/2,p.a*t,p.a];if(t>p.T-p.tb){const r=p.T-t;return [p.p.length-p.b*r*r/2,p.b*r,-p.b]}return [p.v*(t-p.ta/2),p.v,0]}
 function timeAt(p,d){d=clamp(d,0,p.p.length);if(d<p.v*p.ta/2)return Math.sqrt(2*d/p.a);if(p.p.length-d<p.v*p.tb/2)return p.T-Math.sqrt(2*(p.p.length-d)/p.b);return d/p.v+p.ta/2}
 const groups=[],jobs=[],reservations=[];let peakSpeed=0,peakForce=0,peakPower=0,peakDuration=0,maxLateral=0;
 for(const t of trips){
  const legs=t.events.slice(1).flatMap((b,i)=>{const a=t.events[i],seg=[a.code,b.code].sort().join(",");if(!["05,20","05,22"].includes(seg))return [];const dir=a.code==="20"||a.code==="05"&&b.code==="22"?"down":"up",p=paths[seg+":"+dir],plannedStart=a.dep*60,plannedEnd=b.arr*60;return [{id:t.id,trip:t,type:t.type,seg,dir,from:a.name,to:b.name,fromCode:a.code,toCode:b.code,plannedStart,plannedEnd,profile:profile(p,plannedEnd-plannedStart)}]});
  if(!legs.length)continue;
  const g={id:t.id,trip:t,dir:legs[0].dir,legs,start:legs[0].plannedStart-30,end:legs.at(-1).plannedEnd+30,resources:[]};groups.push(g);
  for(const j of legs){
   const p=j.profile,path=p.p,n=Math.ceil(path.length/500);
   for(let k=0;k<n;k++){const lo=k*path.length/n,hi=(k+1)*path.length/n;g.resources.push({key:j.seg+":"+j.dir+":"+k,start:j.plannedStart+timeAt(p,lo-half),end:j.plannedStart+timeAt(p,hi+half)+30})}
   const mass=D.loaded_mass_t*1000;let high=0;
   for(let i=0;i<=Math.ceil(p.T*4);i++){const t=Math.min(p.T,i/4),[d,v,a]=motion(p,t),q=engine.sample(path,d),force=mass*(a+9.81*(q.u[2]+D.rolling_resistance_permille/1000))/1000,power=Math.max(0,force*v);peakForce=Math.max(peakForce,force);peakPower=Math.max(peakPower,power);peakSpeed=Math.max(peakSpeed,v*3.6);if(power>D.motors*D.continuous_motor_kw)high+=.25;const qa=engine.sample(path,Math.max(0,d-5)),qb=engine.sample(path,Math.min(path.length,d+5)),theta=Math.abs(Math.atan2(qa.u[0]*qb.u[1]-qa.u[1]*qb.u[0],qa.u[0]*qb.u[0]+qa.u[1]*qb.u[1]));if(theta>1e-8)maxLateral=Math.max(maxLateral,v*v*theta/dist(qa.p,qb.p))}
   peakDuration=Math.max(peakDuration,high);
  }
  const a=legs[0],b=legs.at(-1);g.resources.push({key:"platform:"+a.fromCode+":"+g.dir,start:g.start,end:a.plannedStart+30},{key:"platform:"+b.toCode+":"+g.dir,start:b.plannedEnd-30,end:g.end+30});
  if(legs.length===2)g.resources.push({key:"platform:05:"+g.dir,start:a.plannedEnd-30,end:b.plannedStart+30});
 }
 // Conservative fixed order, preserving all original station dwell and run times.
 const free=new Map();
 const yila=g=>g.resources.find(r=>r.key==="platform:05:"+g.dir).start;
 for(const g of groups.sort((a,b)=>a.dir.localeCompare(b.dir)||(a.dir==="up"?yila(a)-yila(b):a.start-b.start)||a.id.localeCompare(b.id))){
  g.delaySeconds=Math.max(0,...g.resources.map(r=>(free.get(r.key)||0)-r.start));
  g.start+=g.delaySeconds;g.end+=g.delaySeconds;
  for(const r of g.resources){const start=r.start+g.delaySeconds,end=r.end+g.delaySeconds;free.set(r.key,end);reservations.push({key:r.key,id:g.id,start,end})}
  for(const j of g.legs){j.start=j.plannedStart+g.delaySeconds;j.end=j.plannedEnd+g.delaySeconds;j.delaySeconds=g.delaySeconds;jobs.push(j)}
 }
 if(peakForce>D.max_tractive_force_kn||peakPower>D.motors*D.peak_motor_kw||peakDuration>D.peak_duration_s||maxLateral>1)throw Error("Performance "+JSON.stringify({peakForce,peakPower,peakDuration,maxLateral}));
 const show=p=>[unaxis(p[0]),p[1],p[2]],visualU=(p,u)=>[unaxis(p[0]+u[0])-unaxis(p[0]),u[1],u[2]];
 function frame(t){
  return groups.filter(g=>g.start<=t&&t<g.end).map(g=>{
   let j=g.legs.find(j=>j.start<=t&&t<j.end),q,speed=0,kind="dwell",p,d;
   if(j){p=j.profile.p;[d,speed]=motion(j.profile,t-j.start);q=engine.sample(p,d);kind="run"}
   else {j=g.legs.find(j=>t<j.start)||g.legs.at(-1);p=j.profile.p;d=t<j.start?0:p.length;q=engine.sample(p,d)}
   const footprint=full[g.dir],offset=(j.seg===(g.dir==="down"?"05,20":"05,22")?0:paths[(g.dir==="down"?"05,20":"05,22")+":"+g.dir].length)+(engine.data.triport_mainline_depot&&g.dir==="down"?80:0);q=engine.sample(footprint,d+offset);const sign=q.u[0]<0?-1:1,cars=Array.from({length:N},(_,i)=>{const k=engine.sample(footprint,d+offset+(i-(N-1)/2)*L*sign),u=k.u[0]<0?k.u.map(x=>-x):k.u;return {id:g.id+"-"+(i+1),type:i===0||i===N-1?"Mc":"M",family:"KLV-9",flip:i===N-1,p:show(k.p),u:visualU(k.p,u),physicalU:u}});
   return {unit:g.id,tripId:g.id,mainline:true,kind,typeName:g.trip.name||({local:"普通",semi:"区間特急",rapid:"急行",airport:"空港急行",limited:"特急"})[g.trip.type],p:show(q.p),cars,speed:speed*3.6,delaySeconds:g.delaySeconds,dir:g.dir,from:j.from,to:j.to,actualDeparture:j.start,actualArrival:j.end};
  });
 }
 // In the shared station scene retain its surveyed in-world bridge/platform
 // geometry; use the same physical train IDs, positions and stops as the map.
 function frameReplay(states){
  return states.flatMap(v=>{
   const id=v.tripId||v.id, g=groups.find(g=>g.id===id);
   if(!g||v.trip?.cars)return [];
   let j=g.legs.find(j=>j.fromCode===v.from&&j.toCode===v.to);
   let f=v.progress;
   if(v.at){
    j=g.legs.find(j=>j.fromCode===v.at)||g.legs.find(j=>j.toCode===v.at);
    if(j)f=j.fromCode===v.at?0:1;
   }
   if(!j)return [];
   const footprint=full[g.dir],offset=(j.seg===(g.dir==="down"?"05,20":"05,22")?0:paths[(g.dir==="down"?"05,20":"05,22")+":"+g.dir].length)+(engine.data.triport_mainline_depot&&g.dir==="down"?80:0);
   const stop=v.at?(v.at==="20"?N*L/2:0):0;
   const d=clamp(f,0,1)*j.profile.p.length+offset+stop;
   const q=engine.sample(footprint,d),sign=q.u[0]<0?-1:1;
   const cars=Array.from({length:N},(_,i)=>{
    const k=engine.sample(footprint,d+(i-(N-1)/2)*L*sign),u=k.u[0]<0?k.u.map(x=>-x):k.u;
    return {id:v.unit+"-"+(i+1),type:i===0||i===N-1?"Mc":"M",family:"KLV-9",flip:i===N-1,p:show(k.p),u:visualU(k.p,u),physicalU:u};
   });
   return [{unit:v.unit,tripId:id,mainline:true,kind:v.speed>0?"run":"dwell",typeName:g.trip.name||({local:"普通",semi:"区間特急",rapid:"急行",airport:"空港急行",limited:"特急"})[j.type],p:show(q.p),cars,speed:v.speed||0,delaySeconds:(v.delayMinutes||0)*60,dir:g.dir,from:j.from,to:j.to,...(v.reason?{transferStatus:v.reason}:{})}];
  });
 }
 return {frame,frameReplay,groups,jobs,reservations,design,paths,report:{trips:groups.length,legs:jobs.length,affected:groups.filter(g=>g.delaySeconds>1e-6).length,maxDelay:Math.max(...groups.map(g=>g.delaySeconds)),lastArrival:Math.max(...groups.map(g=>g.end)),peakSpeed,peakForce,peakPower,peakDuration,maxLateral,mainlandLength:paths["05,22:down"].length,bridgeLength:paths["05,20:down"].length}};
}
const Metro1Mainline={create:createMainline,createCorridor};
if(typeof module!=='undefined')module.exports=Metro1Mainline;
