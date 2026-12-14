// Darfley station, finalized local design derived from the current fleet and timetable.
function createDarfley(trips,fleet,vehicle,returnRun){
 const station="D0",day=86400,L=vehicle.length_m,N=vehicle.cars_per_unit,tracks=[],nodes={},moves=[],visits=[],runs=[],storage=[],reservations=[],jobs=new Map(fleet.jobs.map(j=>[j.id,j]));
 const spec={station,chainageKm:541.1,gaugeMm:vehicle.gauge_mm,voltage:vehicle.voltage_v,throughTracks:2,terminalTracks:1,storageTracks:3,storageLength:180,platformLength:340,spacing:6,clearance:30,moveSeconds:300,approachM:1200,terminalSpeedKmh:30,throughSpeedKmh:70,yardSpeedKmh:25,explicitPlatforms:true};
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function line(id,a,b,kind){const p=[a,b];tracks.push({id,points:p,kind});return p}
 function bend(id,a,b,kind){const count=Math.ceil(Math.abs(a[0]-b[0])/2),p=Array.from({length:count+1},(_,i)=>{const u=i/count;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u*u*(3-2*u)]});tracks.push({id,points:p,kind});return p}
 const platforms=[{id:"DF-P1",y:0,edgeSide:-1},{id:"DF-P2",y:4.2,edgeSide:1},{id:"DF-P3",y:12,edgeSide:1}];
 for(const p of platforms){line(p.id,[-170,p.y],[170,p.y],p.id==="DF-P3"?"terminal":"main");nodes[p.id]=[0,p.y]}
 for(const p of platforms.slice(0,2)){line(p.id+"-W",[-1250,p.y],[-170,p.y],"main");line(p.id+"-E",[170,p.y],[1250,p.y],"main")}
 const cross=bend("DF-west-crossover",[-1000,0],[-800,4.2],"approach"),branch=bend("DF-terminal-west",[-650,4.2],[-170,12],"approach"),lead=bend("DF-terminal-east",[170,12],[430,24],"throat");
 const roads=[30,36,42].map((y,i)=>{const id="DF-S"+(i+1),b=[610,y],center=[700,y],c=[790,y],fan=bend(id+"-fan",[430,24],b,"throat");line(id,b,c,"storage");nodes[id]=center;return {id,y,b,center,c,fan}});
 function path(parts){const points=[],cum=[0];for(const p of parts){if(points.length&&dist(points.at(-1),p[0])>1e-6)throw Error("Disconnected D0");for(const q of p){if(points.length){const d=dist(points.at(-1),q);if(d<1e-8)continue;cum.push(cum.at(-1)+d)}points.push(q)}}return {points,cum}}
 function sample(p,d){d=Math.max(0,Math.min(p.cum.at(-1),d));let lo=0,hi=p.points.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(p.cum[m]<d)lo=m;else hi=m}const a=p.points[lo],b=p.points[hi],l=p.cum[hi]-p.cum[lo],f=(d-p.cum[lo])/l;return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],u:[(b[0]-a[0])/l,(b[1]-a[1])/l]}}
 function reserve(resource,start,end,trip){if(start<0||end>day||start>=end||reservations.some(q=>q.resource===resource&&start<q.end+30-1e-7&&end>q.start-30+1e-7))throw Error("D0 reservation "+resource+" "+trip);reservations.push({resource,start,end,trip})}
 const first=fleet.roles.filter(r=>r.initial===station).sort((a,b)=>a.index-b.index),last=fleet.roles.filter(r=>r.final===station);
 if(first.length!==3||last.length!==3||fleet.parking[station].peak!==3)throw Error("D0 capacity");
 const roadFor=new Map(first.map((r,i)=>[r.index,roads[i]]));
 function approach(trip,kind,p,handoff,west,terminal=false,returnLeg=false){
  const out=kind==="out",y=p.y,sign=west?-1:1;let q;
  if(terminal){const parts=[[[50,12],[-170,12]],branch.slice().reverse()];if(out)parts.push([[-650,4.2],[-1250,4.2]]);else parts.push([[-650,4.2],[-800,4.2]],cross.slice().reverse(),[[-1000,0],[-1250,0]]);q=path(parts)}
  else q=path([[[-sign*50,y],[sign*1250,y]]]);
  const D=q.cum.at(-1)-100,a=terminal?.4:.6,cap=(terminal?30:70)/3.6,T=Math.ceil(D/cap+cap/(2*a)),v=2*D/(T+Math.sqrt(T*T-2*D/a));
  let start=out?handoff:handoff-T,end=out?handoff+T:handoff;
  if(returnLeg){const event=returnRun.events.find(e=>e.code===station),idx=returnRun.events.indexOf(event),s=out?returnRun.segments[idx]:returnRun.segments[idx-1],point=out?s.distance+D:s.distance+s.length-D;let l=s.start,h=s.end;for(let i=0;i<60;i++){const mid=(l+h)/2;if(returnRun.frame(mid).position<point)l=mid;else h=mid}if(out)end=(l+h)/2;else start=(l+h)/2}
  const r={trip,kind,platform:p.id,handoff,west,p:q,D,T:end-start,a,v,start,end,returnLeg};runs.push(r);reserve(west?"DF-west":"DF-east",start,end,trip)
 }
 function yard(p,r){const q=path([[[-50,p.y],[170,p.y]],lead,r.fan,[r.b,r.center,r.c]]);return {...q,start:50,end:q.cum.at(-1)-90,D:q.cum.at(-1)-140}}
 const terminal=platforms[2];
 function move(role,kind,job,road){const out=kind==="out",handoff=out?job.start:job.end,start=out?handoff-360:handoff+60,end=start+300,q=yard(terminal,road),a=.25,b=.35,v=2*q.D/(300+Math.sqrt(300**2-2*(1/a+1/b)*q.D));
  if(v*3.6>25)throw Error("D0 yard overspeed");const m={role:role.index,kind,trip:job.id,road:road.id,platform:terminal.id,handoff,start,end,p:q,a,b,v};moves.push(m);reserve("DF-yard",start,end,job.id);reserve(terminal.id,out?start:handoff,out?handoff:end,job.id);
  const s={role:role.index,road:road.id,start:out?0:end,end:out?start:day,p:q};storage.push(s);reserve(road.id,s.start,s.end,job.id);approach(job.id,kind,terminal,handoff,true,true)
 }
 for(const r of first)move(r,"out",r.jobs[0],roadFor.get(r.index));for(const r of last)move(r,"in",r.jobs.at(-1),roadFor.get(r.next));
 for(const r of fleet.roles)for(let i=1;i<r.jobs.length;i++){const a=r.jobs[i-1],b=r.jobs[i];if(a.to!==station)continue;const v={role:r.index,arrival:a.id,departure:b.id,platform:terminal.id,start:a.end,end:b.start};visits.push(v);reserve(terminal.id,v.start,v.end,a.id);approach(a.id,"in",terminal,v.start,true,true);approach(b.id,"out",terminal,v.end,true,true)}
 const through=[];
 for(const trip of trips){const i=trip.events.findIndex(e=>e.code===station),j=jobs.get(trip.id);if(i<=0||i>=trip.events.length-1||!j)continue;const down=trip.events[i-1].code==="30",p=platforms[down?0:1],ev=trip.events[i],v={trip:trip.id,role:fleet.byTrip.get(trip.id),platform:p.id,start:ev.arr*60+j.delay,end:ev.dep*60+j.delay};through.push(v);reserve(p.id,v.start,v.end,v.trip);approach(v.trip,"in",p,v.start,down);approach(v.trip,"out",p,v.end,!down)}
 const re=returnRun.events.find(e=>e.code===station),rv={trip:"HV-R01",role:fleet.byTrip.get("HV-R01"),platform:platforms[1].id,start:re.arr,end:re.dep,returnLeg:true};through.push(rv);reserve(rv.platform,rv.start,rv.end,rv.trip);approach(rv.trip,"in",platforms[1],rv.start,false,false,true);approach(rv.trip,"out",platforms[1],rv.end,true,false,true);
 const stationary=p=>({points:[[-50,p.y],[50,p.y]],cum:[0,100]}),byPlatform=id=>platforms.find(p=>p.id===id);
 function motion(r,t,dayIndex=0){const out=r.kind==="out";if(r.returnLeg){const q=returnRun.frame(t,dayIndex),i=returnRun.events.findIndex(e=>e.code===station),at=returnRun.segments[i].distance;return {d:50+Math.abs(q.position-at),speed:q.speed}}const u=Math.max(0,Math.min(r.T,out?t-r.start:r.end-t)),ta=r.v/r.a;return {d:50+(u<ta?r.a*u*u/2:r.v*(u-ta/2)),speed:Math.min(r.v,r.a*u)*3.6}}
 function frame(t,dayIndex=0){const ids=fleet.assignments(dayIndex),states=[];
  function push(role,p,d,speed,track,status,tripId){const unit=ids[role].unit,q=sample(p,d),sign=q.u[0]<0?-1:1;states.push({unit,p:q.p,speed,track,status,tripId,cars:Array.from({length:N},(_,i)=>{const c=sample(p,d+(i-(N-1)/2)*L*sign),u=c.u[0]<0?c.u.map(v=>-v):c.u;return {id:unit+"-"+(i+1),p:c.p,u}})})}
  for(const s of storage)if(t>=s.start&&t<s.end)push(s.role,s.p,s.p.end,0,s.road,"留置");
  for(const m of moves){const out=m.kind==="out";if(t>=m.start&&t<m.end){const u=out?m.end-t:t-m.start,ta=m.v/m.a,tb=m.v/m.b,d=u<ta?m.p.start+m.a*u*u/2:u>300-tb?m.p.end-m.b*(300-u)**2/2:m.p.start+m.v*(u-ta/2),v=u<ta?m.a*u:u>300-tb?m.b*(300-u):m.v;push(m.role,m.p,d,v*3.6,"DF-yard",out?"出庫回送":"入庫回送")}else if(out?t>=m.end&&t<m.handoff:t>=m.handoff&&t<m.start)push(m.role,stationary(terminal),50,0,terminal.id,"駅待機")}
  for(const q of visits)if(t>=q.start&&t<q.end)push(q.role,stationary(terminal),50,0,terminal.id,"折返し待機");
  for(const q of through)if(t>=q.start&&t<q.end)push(q.role,stationary(byPlatform(q.platform)),50,0,q.platform,q.returnLeg?"回送途中停車":"途中停車",q.trip);
  for(const r of runs)if(t>=r.start&&t<r.end){const q=motion(r,t,dayIndex);push(fleet.byTrip.get(r.trip),r.p,q.d,q.speed,r.platform,r.returnLeg?"国境回送":r.kind==="out"?"営業発車":"営業接近",r.trip)}
  return states
 }
 return {spec,tracks,nodes,roads,platforms,moves,visits,runs,through,storage,reservations,frame,sample,motionApproach:motion}
}
const DarfleyDepot={create:createDarfley};if(typeof module!=="undefined")module.exports=DarfleyDepot;
