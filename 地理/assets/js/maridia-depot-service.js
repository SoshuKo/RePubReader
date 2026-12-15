// Maridia depot-to-platform handoffs and reserve stock.
function createDepotService(engine,corridor,fleet,design){
 const T=new Map(engine.tracks.map(t=>[t.id,t.points])),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),station=engine.nodes.get("MD-station"),spec={speed:25,runSeconds:300,margin:30,storage:["MD-S1","MD-S2"],dayStorage:["MD-S1","MD-S2","MD-T1"]},L=design.length_m,N=design.cars_per_unit;
 function path(id,dir){const a=T.get(id),b=T.get("MD-east-"+dir),points=[engine.nodes.get(id),a.at(-1),...T.get(id+"-east").slice(1),...(id==="MD-T1"?[]:T.get("MD-east-lead").slice(1)),...b.slice(1),[station[0],b.at(-1)[1],station[2]]],cum=[0];for(let i=1;i<points.length;i++)cum.push(cum.at(-1)+dist(points[i-1],points[i]));const length=cum.at(-1),max=spec.speed/3.6,duration=id==="MD-T1"?Math.ceil(length/max+max*(1/.3+1/.4)/2)+5:spec.runSeconds;return {points,cum,length,duration}}
 const paths=Object.fromEntries(spec.dayStorage.flatMap(id=>["up","down"].map(dir=>[id+":"+dir,path(id,dir)]))),first=fleet.roles.filter(r=>r.initial==="22").sort((a,b)=>a.jobs[0].start-b.jobs[0].start),last=fleet.roles.filter(r=>r.final==="22"),moves=[];
 function motion(p,t){const T=p.duration,a=.3,b=.4,k=1/a+1/b,v=2*p.length/(T+Math.sqrt(T*T-2*k*p.length)),ta=v/a,tb=v/b;if(v*3.6>spec.speed)throw Error("Speed "+v*3.6);t=Math.max(0,Math.min(T,t));if(t<ta)return [a*t*t/2,a*t];if(t>T-tb)return [p.length-b*(T-t)**2/2,b*(T-t)];return [v*(t-ta/2),v]}
 const approachLimit=station[0]-650;
 const cache=new Map(),near=t=>{if(!cache.has(t))cache.set(t,corridor.frame(t).filter(s=>s.p[0]>station[0]-1000));return cache.get(t)};
 function reserve(m){const out=m.kind==="out";let a=Infinity,b=-Infinity;for(let dt=0;dt<=m.p.duration;dt++){const [q]=motion(m.p,out?dt:m.p.duration-dt);if(engine.sample(m.p,q+N*L/2).p[0]>=approachLimit){a=Math.min(a,dt);b=Math.max(b,dt)}}return {start:m.start+a,end:m.start+b}}
 function safe(m){const r=reserve(m),out=m.kind==="out";for(let t=Math.floor(r.start-spec.margin);t<=Math.ceil(r.end+spec.margin);t++){if(near(t).some(s=>s.tripId!==m.trip&&s.cars.some(c=>c.p[0]+L/2>=approachLimit)))return false}
 const a=out?m.end:m.handoff,b=out?m.handoff:m.start,y=m.p.points.at(-1)[1];for(let t=Math.floor(a-spec.margin);t<=Math.ceil(b+spec.margin);t++)if(near(t).some(s=>s.tripId!==m.trip&&s.cars.some(c=>Math.abs(c.p[1]-y)<2.9&&Math.abs(c.p[0]-station[0])<N*L)))return false;return true}
 // Protect the portions of each shunt that actually foul each main track.
 // The additional lateral clearance covers the yaw of a 20 m car on the lead.
 const clearance=4,span=N*L/2,laneY={down:station[1],up:station[1]+4.2};
 const routeWindows=new Map();
 for(const p of Object.values(paths)){
  const lanes={};
  for(const [dir,y] of Object.entries(laneY)){
   const points=[];
   for(let i=1;i<p.points.length;i++){
    const a=p.points[i-1],b=p.points[i];
    if(Math.min(a[1],b[1])>y+clearance||Math.max(a[1],b[1])<y-clearance)continue;
    points.push(i-1,i);
   }
   if(!points.length)continue;
   const a=Math.min(...points),b=Math.max(...points);
   lanes[dir]={x:p.points[a][0],lo:p.cum[a]-span,hi:p.cum[b]+span};
  }
  routeWindows.set(p,lanes);
 }
 const passages=new Map();
 for(const lanes of routeWindows.values())for(const [dir,limit] of Object.entries(lanes)){
  const key=dir+":"+limit.x;
  if(passages.has(key))continue;
  const intervals=[];
  for(const g of corridor.groups.filter(g=>g.dir===dir)){
   const inbound=dir==="down";
   if(inbound?g.legs.at(-1).toCode!=="22":g.legs[0].fromCode!=="22")continue;
   let a=g.start,b=g.end;
   while(b-a>.25){
    const mid=(a+b)/2,occupies=near(mid).some(s=>s.tripId===g.id&&s.cars.some(c=>c.p[0]+L/2>=limit.x));
    if(occupies===inbound)b=mid;else a=mid;
   }
   intervals.push({trip:g.id,enter:inbound?a-1:g.start,release:inbound?g.end:b+1});
  }
  passages.set(key,intervals);
 }
 function stationWindows(move){
  const out=move.kind==="out",result=[];
  for(const [dir,zone] of Object.entries(routeWindows.get(move.p))){
   const first=out?zone.lo:move.p.length-zone.hi,last=out?zone.hi:move.p.length-zone.lo;
   function timeAt(distance){
    if(distance<=0)return 0;
    if(distance>=move.p.length)return move.p.duration;
    let a=0,b=move.p.duration;
    while(b-a>.25){
     const mid=(a+b)/2;
     if(motion(move.p,mid)[0]<distance)a=mid;else b=mid;
    }
    return (a+b)/2;
   }
   let enter=move.start+(out?timeAt(first):move.p.duration-timeAt(move.p.length-first))-1;
   let release=move.start+(out?timeAt(last):move.p.duration-timeAt(move.p.length-last))+1;
   if(dir===(out?"up":"down")){
    enter=Math.min(enter,move.handoff);
    release=Math.max(release,move.handoff);
   }
   result.push({y:laneY[dir],own:{trip:move.trip,enter,release},traffic:passages.get(dir+":"+zone.x)});
  }
  return result;
 }
 function freeAtStation(move){
  return stationWindows(move).every(({own,traffic})=>traffic.every(p=>p.trip===move.trip||own.enter>=p.release+spec.margin||own.release<=p.enter-spec.margin));
 }
 function schedule(m){for(let shift=0;shift<=600;shift+=15){const out=m.kind==="out";m.start=out?m.handoff-spec.runSeconds-shift:m.handoff+shift;m.end=m.start+spec.runSeconds;if(safe(m)){m.reservation=reserve(m);moves.push(m);return}}throw Error("No route slot "+m.trip)}
 for(const [i,r] of first.entries()){const j=r.jobs[0],g=corridor.groups.find(g=>g.id===j.id),id=spec.storage[i];schedule({kind:"out",role:r.index,id,trip:j.id,handoff:g.start,p:paths[id+":up"]})}
 for(const r of last){const j=r.jobs.at(-1),g=corridor.groups.find(g=>g.id===j.id),id=spec.storage[first.findIndex(q=>q.index===r.next)];schedule({kind:"in",role:r.index,id,trip:j.id,handoff:g.end,p:paths[id+":down"]})}
 // A turnback can enter the depot only if both platform handoffs, the
 // common east lead and the complete storage interval fit the existing plan.
 const dayParking=[],unserved=[],groups=new Map(corridor.groups.map(g=>[g.id,g]));
 const gaps=fleet.roles.flatMap(r=>r.jobs.slice(1).flatMap((next,i)=>{
  const previous=r.jobs[i];
  return previous.to==="22"&&next.from==="22"?[{role:r.index,previous,next}]:[];
 })).sort((a,b)=>a.previous.end-b.previous.end);
 const overlaps=(a,b,c,d)=>a<d+spec.margin&&b>c-spec.margin;
 function roadFree(id,start,end){
  return !moves.some(m=>m.id===id&&overlaps(start,end,m.kind==="in"?m.start:(m.parkFrom??0),m.kind==="out"?m.end:(m.parkUntil??86400)));
 }
 function leadFree(move){
  return !moves.some(m=>overlaps(move.start,move.end,m.start,m.end));
 }
 for(const {role,previous,next} of gaps){
  const arrival=groups.get(previous.id).end,departure=groups.get(next.id).start;
  let choice;
  for(const id of spec.dayStorage){
   for(let wait=0;wait<=600&&!choice;wait+=15){
    const incoming={kind:"in",role,id,trip:previous.id,handoff:arrival,p:paths[id+":down"],start:arrival+wait,end:arrival+wait+paths[id+":down"].duration};
    if(!leadFree(incoming)||!freeAtStation(incoming))continue;
    for(let waitOut=0;waitOut<=600;waitOut+=15){
     const outgoing={kind:"out",role,id,trip:next.id,handoff:departure,p:paths[id+":up"],start:departure-waitOut-paths[id+":up"].duration,end:departure-waitOut};
     if(outgoing.start<incoming.end+60||!roadFree(id,incoming.start,outgoing.end)||!leadFree(outgoing)||!freeAtStation(outgoing))continue;
     choice={incoming,outgoing};break;
    }
   }
   if(choice)break;
  }
  if(!choice){unserved.push({arrival:previous.id,departure:next.id});continue}
  const {incoming,outgoing}=choice;
  incoming.parkUntil=outgoing.start;
  outgoing.parkFrom=outgoing.start;
  for(const move of [incoming,outgoing]){move.reservation=reserve(move);moves.push(move)}
  dayParking.push(choice);
 }



 // Use the same lane boundaries for delay propagation and initial scheduling.
 const protection=[];
 for(const move of moves){
  const windows=stationWindows(move);
  move.stationLanes=windows.map(({y,own})=>({y,start:own.enter,end:own.release}));
  for(const {own,traffic} of windows)for(const p of traffic){
   if(p.trip===move.trip)continue;
   if(own.enter<p.release&&own.release>p.enter)throw Error("Maridia approach overlap "+move.trip+" / "+p.trip);
   protection.push([own,p]);
  }
 }
 cache.clear();

 const reserveStock=fleet.reserves.filter(r=>r.station==="22").map(r=>{
  const points=T.get(r.track),a=points[0],b=points.at(-1),p=engine.nodes.get(r.track);
  const length=dist(a,b),u=b.map((v,i)=>(v-a[i])/length);
  if(length<N*L||Math.min(dist(a,p),dist(p,b))<N*L/2)throw Error("Reserve track too short "+r.track);
  return stock(r.id,r.track,p,0,"reserve","予備留置",d=>({p:p.map((v,i)=>v+d*u[i]),u}),0);
 });
 function stock(unit,track,p,speed,kind,transferStatus,sample,q){
  const cars=Array.from({length:N},(_,i)=>{
   const {p,u}=sample(q+(i-(N-1)/2)*L);
   return {id:unit+"-"+(i+1),family:"KLV-9",type:i===0||i===N-1?"Mc":"M",flip:i===N-1,p,u,physicalU:u};
  });
  return {unit,depotStock:true,kind,transferStatus,p,speed,cars,track,tripId:null};
 }
 function frame(t,day=0){
  const roles=fleet.assignments(day),states=[...reserveStock];
  for(const m of moves){
   const out=m.kind==="out",active=t>=m.start&&t<m.end;
   const parked=out?t>=(m.parkFrom??-Infinity)&&t<m.start:t>=m.end&&t<(m.parkUntil??Infinity);
   const wait=out?t>=m.end&&t<m.handoff:t>=m.handoff&&t<m.start;
   if(!active&&!parked&&!wait)continue;
   const unit=roles[m.role].unit,[q,v]=active?motion(m.p,out?t-m.start:m.end-t):[wait?m.p.length:0,0];
   const sample=d=>engine.sample(m.p,d);
   states.push(stock(unit,wait?"マリディア駅":active?"総合車庫東側連絡線":m.id,sample(q).p,v*3.6,
    active?"shunt":wait?"dwell":"storage",active?(out?"出庫回送":"入庫回送"):wait?"回送待機":"留置",sample,q));
  }
  return states;
 }
 return {moves,paths,frame,spec,first,last,dayParking,unserved,reserveStock,protection};
}
const MaridiaDepotService={create:createDepotService};
if(typeof module!=='undefined')module.exports=MaridiaDepotService;
