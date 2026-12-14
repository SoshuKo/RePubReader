// Havareiki station (30): berth and yard-route reservations plus the HV-R01 longitudinal run.
// Local geometry and physical route interlocking are deliberately separate from this planner.
function createHavareikiDepot(trips,fleet,vehicle){
 const station="30",day=86400,clearance=30,moveSeconds=300;
 const spec={station,storageTracks:6,storageLength:180,spacing:6,terminalTracks:4,platformLength:340,throughTracks:2,gaugeMm:vehicle.gauge_mm,voltage:vehicle.voltage_v,clearance,moveSeconds};
 const roads=Array.from({length:6},(_,i)=>"HV-S"+(i+1)),platforms=Array.from({length:4},(_,i)=>"HV-P"+(i+3)),reservations=[],moves=[],visits=[];
 const first=fleet.roles.filter(r=>r.initial===station).sort((a,b)=>a.index-b.index),last=fleet.roles.filter(r=>r.final===station);
 if(first.length!==4||last.length!==4||fleet.parking[station].peak>roads.length||fleet.reserves.filter(r=>r.station===station&&r.id==="HV-R04").length!==1)throw Error("Havareiki capacity");
 const roadFor=new Map(first.map((r,i)=>[r.index,roads[i]]));
 const free=(resource,start,end)=>reservations.every(r=>r.resource!==resource||end+clearance<=r.start+1e-7||start>=r.end+clearance-1e-7);
 const reserve=(resource,start,end,role,kind)=>{if(start<0||end>day||start>=end||!free(resource,start,end))throw Error("Reservation conflict "+resource);reservations.push({resource,start,end,role,kind})};
 const ret=fleet.jobs.find(j=>j.id==="HV-R01"),retRole=fleet.roles.find(r=>r.jobs.some(j=>j.id===ret.id)),retIndex=retRole.jobs.findIndex(j=>j.id===ret.id),retNext=retRole.jobs[retIndex+1];
 if(ret.to!==station||ret.from!=="34"||retNext?.from!==station||retNext.start-ret.end<900)throw Error("Return handoff");
 const pending=[];
 for(const r of fleet.roles)for(let i=1;i<r.jobs.length;i++){
  const a=r.jobs[i-1],b=r.jobs[i];if(a.to!==station)continue;
  if(a.id===ret.id){pending.push({kind:"in",role:r.index,trip:a.id,handoff:a.end,road:roads[5]},{kind:"out",role:r.index,trip:b.id,handoff:b.start,road:roads[5]});continue}
  visits.push({role:r.index,arrival:a.id,departure:b.id,start:a.end,end:b.start});
 }
 for(const v of visits.sort((a,b)=>a.start-b.start)){const p=platforms.find(p=>free(p,v.start-30,v.end+30));if(!p)throw Error("Terminal capacity");v.platform=p;reserve(p,v.start-30,v.end+30,v.role,"turn")}
 for(const r of first)pending.push({kind:"out",role:r.index,trip:r.jobs[0].id,handoff:r.jobs[0].start,road:roadFor.get(r.index)});
 for(const r of last)pending.push({kind:"in",role:r.index,trip:r.jobs.at(-1).id,handoff:r.jobs.at(-1).end,road:roadFor.get(r.next)});
 for(const m of pending.sort((a,b)=>a.handoff-b.handoff||a.kind.localeCompare(b.kind))){
  let chosen;for(let shift=0;shift<=1200&&!chosen;shift+=5){const out=m.kind==="out",start=out?m.handoff-60-moveSeconds-shift:m.handoff+60+shift,end=start+moveSeconds,pa=out?start:m.handoff-30,pb=out?m.handoff+30:end;
   if(pa<0||pb>day||!free("HV-yard-lead",start,end))continue;
   const platform=platforms.find(p=>free(p,pa,pb));if(platform)chosen={...m,start,end,platform,pa,pb};
  }
  if(!chosen)throw Error("No yard slot "+m.trip);const q=chosen;reserve("HV-yard-lead",q.start,q.end,q.role,q.kind);reserve(q.platform,q.pa,q.pb,q.role,q.kind);moves.push(q);
 }
 const jobs=new Map(fleet.jobs.map(j=>[j.id,j]));
 const through=trips.flatMap(t=>{const i=t.events.findIndex(e=>e.code===station);if(i<=0||i>=t.events.length-1||!jobs.has(t.id))return [];const e=t.events[i],j=jobs.get(t.id),p=t.events[i-1].code==="2F"?"HV-P1":"HV-P2",v={trip:t.id,platform:p,start:e.arr*60+j.delay,end:e.dep*60+j.delay,role:fleet.byTrip.get(t.id)};reserve(p,v.start-30,v.end+30,v.role,"through");return [v]});
 const storage=[];for(const m of moves){if(m.road===roads[5])continue;if(m.kind==="out")storage.push({road:m.road,role:m.role,start:0,end:m.start});else storage.push({road:m.road,role:m.role,start:m.end,end:day})}
 const ri=moves.find(m=>m.trip===ret.id),ro=moves.find(m=>m.trip===retNext.id&&m.road===roads[5]);if(!ri||!ro||ri.end+clearance>ro.start)throw Error("Return road handoff");
 storage.push({road:roads[5],role:retRole.index,start:ri.end,end:ro.start},{road:roads[4],unit:"HV-R04",start:0,end:day});
 for(const s of storage)reserve(s.road,s.start,s.end,s.role??null,"storage");
 // Reuse the reverse border service's exact section running and dwell times for the non-revenue trip.
 const template=trips.find(t=>t.service==="border-up"&&t.events[0].code===ret.from&&t.events.at(-1).code===ret.to);
 if(!template||Math.abs((template.events.at(-1).arr-template.events[0].dep)*60-(ret.end-ret.start))>1e-6)throw Error("Return duration");
 const events=template.events.map(e=>({code:e.code,arr:ret.start+(e.arr-template.events[0].dep)*60,dep:ret.start+(e.dep-template.events[0].dep)*60})),segments=[];let distance=0;
 for(let i=0;i<template.segments.length;i++){const length=template.segments[i].distance*1000,start=events[i].dep,end=events[i+1].arr,T=end-start,a=vehicle.accel_m_s2,b=vehicle.brake_m_s2,k=1/a+1/b,disc=T*T-2*k*length;if(disc<0)throw Error("Infeasible return run");const v=2*length/(T+Math.sqrt(disc));if(v*3.6>vehicle.max_speed_kmh)throw Error("Return overspeed");segments.push({from:events[i].code,to:events[i+1].code,start,end,length,distance,v,a,b});distance+=length}
 // Slow terminal zones for the balancing trip, without changing the section times.
 function terminalProfile(s,departure){
  const cap=30/3.6,zone=departure?1300:1800,A=departure?s.a:s.b,B=departure?s.b:s.a,T=s.end-s.start,D=s.length;
  const lowT=zone/cap+cap/(2*A);
  function phases(v){const t1=cap/A,t2=(zone-cap*cap/(2*A))/cap,t3=(v-cap)/A,t5=v/B,t4=T-t1-t2-t3-t5;return {times:[t1,t2,t3,t4,t5],speeds:[0,cap,cap,v,v],acc:[A,0,A,0,-B],distance:zone+(cap+v)*t3/2+v*t4+v*t5/2}}
  let lo=cap,hi=Math.min(vehicle.max_speed_kmh/3.6,(T-lowT+cap/A)/(1/A+1/B));if(phases(lo).distance>D||phases(hi).distance<D)throw Error("Terminal speed profile");
  for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(phases(mid).distance<D)lo=mid;else hi=mid}
  const f=phases((lo+hi)/2);return {zone,cap,max:(lo+hi)/2,departure,at(elapsed){let t=departure?elapsed:T-elapsed,x=0,v=0;for(let i=0;i<5;i++){const u=Math.min(Math.max(t,0),f.times[i]);x+=f.speeds[i]*u+f.acc[i]*u*u/2;v=f.speeds[i]+f.acc[i]*u;t-=u;if(t<=1e-10)break}return {position:departure?x:D-x,speed:Math.max(0,v)}}}
 }
 segments[0].terminal=terminalProfile(segments[0],true);segments.at(-1).terminal=terminalProfile(segments.at(-1),false);
 function returnFrame(t,dayIndex=0){if(t<ret.start||t>=ret.end)return null;const unit=fleet.unitFor(dayIndex,ret.id),s=segments.find(s=>t>=s.start&&t<s.end);let position,speed=0,atStation=null;
  if(s?.terminal){const q=s.terminal.at(t-s.start);position=s.distance+q.position;speed=q.speed}
  else if(s){const elapsed=t-s.start,left=s.end-t,ta=s.v/s.a,tb=s.v/s.b;if(elapsed<ta){position=s.distance+s.a*elapsed*elapsed/2;speed=s.a*elapsed}else if(left<tb){position=s.distance+s.length-s.b*left*left/2;speed=s.b*left}else{position=s.distance+s.v*(elapsed-ta/2);speed=s.v}}
  else{const i=events.findIndex(e=>t>=e.arr&&t<e.dep);if(i<0)throw Error("Return gap");position=segments[i-1].distance+segments[i-1].length;atStation=events[i].code}
  return {unit,trip:ret.id,position,speed:speed*3.6,atStation,cars:Array.from({length:vehicle.cars_per_unit},(_,i)=>({id:unit+"-"+(i+1),position:position+(i-(vehicle.cars_per_unit-1)/2)*vehicle.length_m}))};
 }
 function frame(t,dayIndex=0){const ids=fleet.assignments(dayIndex),unit=r=>ids[r].unit,states=[];
  for(const s of storage)if(t>=s.start&&t<s.end)states.push({unit:s.unit||unit(s.role),track:s.road,status:"留置"});
  for(const m of moves){if(t>=m.start&&t<m.end)states.push({unit:unit(m.role),track:"HV-yard-lead",status:m.kind==="out"?"出庫進路予約":"入庫進路予約"});else if(m.kind==="out"?t>=m.end&&t<m.handoff:t>=m.handoff&&t<m.start)states.push({unit:unit(m.role),track:m.platform,status:"駅待機"})}
  for(const v of visits)if(t>=v.start&&t<v.end)states.push({unit:unit(v.role),track:v.platform,status:"折返し待機"});
  for(const v of through)if(t>=v.start&&t<v.end)states.push({unit:unit(v.role),track:v.platform,status:"途中停車"});
  return states;
 }
 function mapFrame(t,dayIndex=0){const q=returnFrame(t,dayIndex);if(!q)return null;const i=events.findIndex(e=>e.code===q.atStation);if(i>=0){const e=template.events[i];return {...q,x:e.xy[0],y:e.xy[1],at:e.name}}const j=segments.findIndex(s=>t>=s.start&&t<s.end),s=segments[j],a=template.events[j],b=template.events[j+1],mid=template.segments[j].mid;let f=(q.position-s.distance)/s.length,u=a.xy,v=b.xy;if(mid){if(f<.5){v=mid;f*=2}else{u=mid;f=(f-.5)*2}}return {...q,x:u[0]+(v[0]-u[0])*f,y:u[1]+(v[1]-u[1])*f,from:a.name,to:b.name}}
 return {spec,roads,platforms,reservations,moves,visits,through,storage,returnRun:{events,segments,distance,frame:returnFrame,mapFrame},frame};
}
const HavareikiDepot={create:createHavareikiDepot};
if(typeof module!=="undefined")module.exports=HavareikiDepot;
