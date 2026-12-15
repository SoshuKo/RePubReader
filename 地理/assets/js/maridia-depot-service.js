// Maridia depot-to-platform handoffs and reserve stock.
function createDepotService(engine,corridor,fleet,design){
 const T=new Map(engine.tracks.map(t=>[t.id,t.points])),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),station=engine.nodes.get("MD-station"),spec={speed:25,runSeconds:300,margin:30,storage:["MD-S1","MD-S2"]},L=design.length_m,N=design.cars_per_unit;
 function path(id,dir){const a=T.get(id),b=T.get("MD-east-"+dir),points=[engine.nodes.get(id),a.at(-1),...T.get(id+"-east").slice(1),...T.get("MD-east-lead").slice(1),...b.slice(1),[station[0],b.at(-1)[1],station[2]]],cum=[0];for(let i=1;i<points.length;i++)cum.push(cum.at(-1)+dist(points[i-1],points[i]));return {points,cum,length:cum.at(-1)}}
 const paths=Object.fromEntries(spec.storage.flatMap(id=>["up","down"].map(dir=>[id+":"+dir,path(id,dir)]))),first=fleet.roles.filter(r=>r.initial==="22").sort((a,b)=>a.jobs[0].start-b.jobs[0].start),last=fleet.roles.filter(r=>r.final==="22"),moves=[];
 function motion(p,t){const T=spec.runSeconds,a=.3,b=.4,k=1/a+1/b,v=2*p.length/(T+Math.sqrt(T*T-2*k*p.length)),ta=v/a,tb=v/b;if(v*3.6>spec.speed)throw Error("Speed "+v*3.6);t=Math.max(0,Math.min(T,t));if(t<ta)return [a*t*t/2,a*t];if(t>T-tb)return [p.length-b*(T-t)**2/2,b*(T-t)];return [v*(t-ta/2),v]}
 const approachLimit=station[0]-650;
 const cache=new Map(),near=t=>{if(!cache.has(t))cache.set(t,corridor.frame(t).filter(s=>s.p[0]>station[0]-1000));return cache.get(t)};
 function reserve(m){const out=m.kind==="out";let a=Infinity,b=-Infinity;for(let dt=0;dt<=spec.runSeconds;dt++){const [q]=motion(m.p,out?dt:spec.runSeconds-dt);if(engine.sample(m.p,q+N*L/2).p[0]>=approachLimit){a=Math.min(a,dt);b=Math.max(b,dt)}}return {start:m.start+a,end:m.start+b}}
 function safe(m){const r=reserve(m),out=m.kind==="out";for(let t=Math.floor(r.start-spec.margin);t<=Math.ceil(r.end+spec.margin);t++){if(near(t).some(s=>s.tripId!==m.trip&&s.cars.some(c=>c.p[0]+L/2>=approachLimit)))return false}
 const a=out?m.end:m.handoff,b=out?m.handoff:m.start,y=m.p.points.at(-1)[1];for(let t=Math.floor(a-spec.margin);t<=Math.ceil(b+spec.margin);t++)if(near(t).some(s=>s.tripId!==m.trip&&s.cars.some(c=>Math.abs(c.p[1]-y)<2.9&&Math.abs(c.p[0]-station[0])<N*L)))return false;return true}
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
  for(const id of spec.storage){
   for(let wait=0;wait<=600&&!choice;wait+=15){
    const incoming={kind:"in",role,id,trip:previous.id,handoff:arrival,p:paths[id+":down"],start:arrival+wait,end:arrival+wait+spec.runSeconds};
    if(!leadFree(incoming)||!safe(incoming))continue;
    for(let waitOut=0;waitOut<=600;waitOut+=15){
     const outgoing={kind:"out",role,id,trip:next.id,handoff:departure,p:paths[id+":up"],start:departure-waitOut-spec.runSeconds,end:departure-waitOut};
     if(outgoing.start<incoming.end+60||!roadFree(id,incoming.start,outgoing.end)||!leadFree(outgoing)||!safe(outgoing))continue;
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

 // Share the verified station approach windows with the delay planner. Protect
 // each shunt against each revenue passage without serializing the two main lines.
 const passages=[];
 for(const g of corridor.groups){
  const inbound=g.legs.at(-1).toCode==="22";
  if(!inbound&&g.legs[0].fromCode!=="22")continue;
  let a=g.start,b=g.end;
  const occupies=t=>near(t).some(s=>s.tripId===g.id&&s.cars.some(c=>c.p[0]+L/2>=approachLimit));
  while(b-a>.25){
   const mid=(a+b)/2;
   if(occupies(mid)===inbound)b=mid;else a=mid;
  }
  const enter=inbound?a-1:g.start,release=inbound?g.end:b+1;
  const y=inbound?paths["MD-S1:down"].points.at(-1)[1]:paths["MD-S1:up"].points.at(-1)[1];
  passages.push({trip:g.id,enter,release,y});
 }
 const protection=[];
 for(const m of moves){
  const out=m.kind==="out",y=m.p.points.at(-1)[1];
  const approach={trip:m.trip,enter:m.reservation.start-1,release:m.reservation.end+1};
  const wait={trip:m.trip,enter:out?m.end:m.handoff,release:out?m.handoff:m.start};
  for(const p of passages){
   if(p.trip===m.trip)continue;
   const own=p.y===y?{...approach,enter:Math.min(approach.enter,wait.enter),release:Math.max(approach.release,wait.release)}:approach;
   // Reserve only the protected approach; the shunt beyond it is already
   // covered by the independent, full-duration depot lead lock.
   if(own.enter<p.release&&own.release>p.enter)throw Error("Maridia approach overlap "+m.trip+" / "+p.trip);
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
