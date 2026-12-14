// Yashaan (34) terminal and overnight stabling, linked to the same fleet and border return profile.
function createYashaan(fleet,vehicle,returnRun){
 const station="34",day=86400,N=vehicle.cars_per_unit,L=vehicle.length_m,tracks=[],nodes={},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),spec={station,gaugeMm:vehicle.gauge_mm,voltage:vehicle.voltage_v,storageTracks:2,storageLength:180,platformLength:340,terminalTracks:2,spacing:6,moveSeconds:300,clearance:30,speedKmh:25,approachM:1200};
 const line=(id,a,b,kind)=>{tracks.push({id,points:[a,b],kind});return [a,b]};
 const bend=(id,a,b,kind)=>{const n=Math.ceil(Math.abs(b[0]-a[0])/2),p=Array.from({length:n+1},(_,i)=>{const u=i/n;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u*u*(3-2*u)]});tracks.push({id,points:p,kind});return p};
 line("YS-down",[-1250,0],[-950,0],"main");line("YS-up",[-1250,4.2],[-600,4.2],"main");const cross=bend("YS-crossover",[-950,0],[-750,4.2],"approach");
 const platforms=[12,18].map((y,i)=>{const id="YS-P"+(i+1);line(id,[-170,y],[170,y],"terminal");return {id,y,west:bend(id+"-west",[-600,4.2],[-170,y],"approach"),east:bend(id+"-east",[170,y],[430,30],"throat")}});
 const roads=[36,42].map((y,i)=>{const id="YS-S"+(i+1),b=[610,y],c=[790,y],center=[700,y],fan=bend(id+"-fan",[430,30],b,"throat");line(id,b,c,"storage");nodes[id]=center;return {id,b,c,center,fan}});
 function path(parts){const points=[],cum=[0];for(const part of parts){if(points.length&&dist(points.at(-1),part[0])>1e-7)throw Error("Disconnected Yashaan path");for(const q of part){if(points.length){const d=dist(points.at(-1),q);if(d<1e-8)continue;cum.push(cum.at(-1)+d)}points.push(q)}}return {points,cum}}
 function sample(p,d){d=Math.max(0,Math.min(p.cum.at(-1),d));let lo=0,hi=p.points.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(p.cum[m]<d)lo=m;else hi=m}const a=p.points[lo],b=p.points[hi],len=p.cum[hi]-p.cum[lo],f=(d-p.cum[lo])/len;return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],u:[(b[0]-a[0])/len,(b[1]-a[1])/len]}}
 const yard=(p,r)=>{const q=path([[[-50,p.y],[170,p.y]],p.east,r.fan,[r.b,r.center,r.c]]);return {...q,start:50,end:q.cum.at(-1)-90,D:q.cum.at(-1)-140}};
 const approach=(p,kind)=>path([[[50,p.y],[-170,p.y]],p.west.slice().reverse(),...(kind==="out"?[[[-600,4.2],[-1250,4.2]]]:[[[-600,4.2],[-750,4.2]],cross.slice().reverse(),[[-950,0],[-1250,0]]])]);
 const first=fleet.roles.filter(r=>r.initial===station).sort((a,b)=>a.index-b.index),last=fleet.roles.filter(r=>r.final===station);if(first.length!==2||last.length!==2||fleet.parking[station].peak!==2)throw Error("Yashaan capacity");
 const roadFor=new Map(first.map((r,i)=>[r.index,roads[i]])),moves=[],visits=[],storage=[],runs=[],reservations=[];
 function reserve(resource,start,end){if(start<0||end>day||end<=start||reservations.some(q=>q.resource===resource&&start<q.end+30-1e-7&&end>q.start-30+1e-7))throw Error("Yashaan reservation "+resource);reservations.push({resource,start,end})}
 function run(trip,kind,p,handoff){const q=approach(p,kind),D=q.cum.at(-1)-100,a=.4,lim=30/3.6,T=Math.ceil(D/lim+lim/(2*a)),v=2*D/(T+Math.sqrt(T*T-2*D/a)),out=kind==="out";let duration=T;
  if(trip==="HV-R01"){if(!out||D>returnRun.segments[0].terminal.zone)throw Error("Return exit zone");let lo=handoff,hi=returnRun.segments[0].end;for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(returnRun.frame(mid).position<D)lo=mid;else hi=mid}duration=(lo+hi)/2-handoff}
  const r={trip,kind,platform:p.id,handoff,p:q,D,T:duration,v,a,start:out?handoff:handoff-duration,end:out?handoff+duration:handoff};runs.push(r);reserve("YS-west",r.start,r.end)
 }
 function move(r,kind,job,road){const out=kind==="out",p=platforms[roads.indexOf(road)],handoff=out?job.start:job.end,start=out?handoff-360:handoff+60,end=start+300,q=yard(p,road),a=.25,b=.35,v=2*q.D/(300+Math.sqrt(300**2-2*(1/a+1/b)*q.D));if(v*3.6>25)throw Error("Yard speed");const m={role:r.index,trip:job.id,kind,road:road.id,platform:p.id,handoff,start,end,p:q,a,b,v};moves.push(m);reserve("YS-yard",start,end);reserve(p.id,out?start:handoff,out?handoff:end);const s={role:r.index,road:road.id,start:out?0:end,end:out?start:day,p:q};storage.push(s);reserve(road.id,s.start,s.end);run(job.id,kind,p,handoff)}
 for(const r of first)move(r,"out",r.jobs[0],roadFor.get(r.index));for(const r of last)move(r,"in",r.jobs.at(-1),roadFor.get(r.next));
 for(const r of fleet.roles)for(let i=1;i<r.jobs.length;i++){const a=r.jobs[i-1],b=r.jobs[i];if(a.to!==station)continue;const p=platforms[visits.length%2],v={role:r.index,arrival:a.id,departure:b.id,platform:p.id,start:a.end,end:b.start};visits.push(v);reserve(p.id,v.start,v.end);run(a.id,"in",p,v.start);run(b.id,"out",p,v.end)}
 function motion(r,t){if(r.trip==="HV-R01"&&r.kind==="out"){const q=returnRun.frame(t);return {d:50+(q?.position??0),speed:q?.speed??0}}const u=Math.max(0,Math.min(r.T,r.kind==="out"?t-r.start:r.end-t)),ta=r.v/r.a;return {d:50+(u<ta?r.a*u*u/2:r.v*(u-ta/2)),speed:Math.min(r.v,r.a*u)*3.6}}
 const stationary=p=>({points:[[-50,p.y],[50,p.y]],cum:[0,100]});
 function frame(t,dayIndex=0){const ids=fleet.assignments(dayIndex),z=[],pFor=id=>platforms.find(p=>p.id===id);
  function push(role,p,d,speed,track,status,tripId,reverse=false){const unit=ids[role].unit,q=sample(p,d);z.push({unit,p:q.p,speed,track,status,tripId,cars:Array.from({length:N},(_,i)=>{const c=sample(p,d+(i-(N-1)/2)*L*(reverse?-1:1)),u=c.u[0]<0?c.u.map(v=>-v):c.u;return {id:unit+"-"+(i+1),p:c.p,u}})})}
  for(const s of storage)if(t>=s.start&&t<s.end)push(s.role,s.p,s.p.end,0,s.road,"留置");
  for(const m of moves){const out=m.kind==="out";if(t>=m.start&&t<m.end){const u=out?m.end-t:t-m.start,ta=m.v/m.a,tb=m.v/m.b,d=u<ta?m.p.start+m.a*u*u/2:u>300-tb?m.p.end-m.b*(300-u)**2/2:m.p.start+m.v*(u-ta/2),v=u<ta?m.a*u:u>300-tb?m.b*(300-u):m.v;push(m.role,m.p,d,v*3.6,"YS-yard",out?"出庫回送":"入庫回送")}else if(out?t>=m.end&&t<m.handoff:t>=m.handoff&&t<m.start)push(m.role,stationary(pFor(m.platform)),50,0,m.platform,"駅待機")}
  for(const q of visits)if(t>=q.start&&t<q.end)push(q.role,stationary(pFor(q.platform)),50,0,q.platform,"折返し待機");
  for(const r of runs)if(t>=r.start&&t<r.end){const q=motion(r,t);push(fleet.byTrip.get(r.trip),r.p,q.d,q.speed,r.platform,r.trip==="HV-R01"?"国境回送発車":r.kind==="out"?"営業発車":"営業接近",r.trip,true)}
  return z;
 }
 return {spec,tracks,nodes,roads,platforms,moves,visits,runs,storage,reservations,frame,sample,motionApproach:motion};
}
const YashaanDepot={create:createYashaan};if(typeof module!=="undefined")module.exports=YashaanDepot;
