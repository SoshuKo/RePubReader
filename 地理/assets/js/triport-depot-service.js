// Triport mainline yard, overnight formations and reserved transfer moves.
function createTriportService(engine,corridor,fleet,design){
 const T=new Map(engine.tracks.map(t=>[t.id,t.points])),dist=(a,b)=>{const dx=a[0]-b[0],dy=a[1]-b[1],dz=(a[2]||0)-(b[2]||0);return Math.sqrt(dx*dx+dy*dy+dz*dz)},N=design.cars_per_unit,L=design.length_m,a=.3,b=.4,limit=25/3.6,margin=15;
 const byGroup=new Map(corridor.groups.map(g=>[g.id,g])),rev=id=>T.get(id).slice().reverse(),last=fleet.roles.filter(r=>r.final==="20").sort((a,b)=>b.jobs.at(-1).end-a.jobs.at(-1).end),first=fleet.roles.filter(r=>r.initial==="20"),assign=new Map(last.map((r,i)=>[r.next,i+1]));
 const road=i=>"HTP-S"+String(i).padStart(2,"0"),paths=new Map();
 function path(i,dir){const key=i+":"+dir;if(paths.has(key))return paths.get(key);const id=road(i),parts=[[engine.nodes.get(id),T.get(id)[0]],rev(id+"-branch"),...Array.from({length:i-1},(_,j)=>rev("HTP-ladder-"+(i-1-j))),rev("HTP-lead"),rev("HTP-"+dir),T.get("HV-TP-P"+(dir==="down"?1:2))],points=[],cum=[0];for(const part of parts){if(points.length&&dist(points.at(-1),part[0])>1e-7)throw Error("Disconnected "+id);for(const p of part){if(points.length){const d=dist(points.at(-1),p);if(d<1e-8)continue;cum.push(cum.at(-1)+d)}points.push(p)}}const runLength=cum.at(-1),duration=Math.ceil(runLength/limit+limit/2*(1/a+1/b))+5,v=2*runLength/(duration+Math.sqrt(duration*duration-2*(1/a+1/b)*runLength));for(const p of T.get("HV-bridge-"+(dir==="down"?0:1)).slice(1,10)){cum.push(cum.at(-1)+dist(points.at(-1),p));points.push(p)}const r={points,cum,length:cum.at(-1),runLength,duration,v};paths.set(key,r);return r}
 const moves=first.map(r=>({kind:"out",role:r.index,trip:r.jobs[0].id,handoff:byGroup.get(r.jobs[0].id).start,track:road(assign.get(r.index)),p:path(assign.get(r.index),"down")})).concat(last.map(r=>({kind:"in",role:r.index,trip:r.jobs.at(-1).id,handoff:byGroup.get(r.jobs.at(-1).id).end,track:road(assign.get(r.next)),p:path(assign.get(r.next),"up")})));
 const scheduled=[],dayParking=[],cache=new Map(),near=t=>{if(!cache.has(t))cache.set(t,corridor.frame(t).filter(s=>s.p[0]<150));return cache.get(t)};
 function fits(m){if(m.start<0||m.end>86400||scheduled.some(q=>m.start<q.end+margin&&m.end+margin>q.start))return false;const out=m.kind==="out",p=m.p,from=out?m.end:m.handoff,to=out?m.handoff:m.start,y=engine.sample(p,p.runLength).p[1];for(let t=Math.floor(from-15);t<=Math.ceil(to+15);t++)if(near(t).some(s=>s.tripId!==m.trip&&s.cars.some(c=>Math.abs(c.p[1]-y)<3&&Math.abs(c.p[0])<80)))return false;return true}
 for(const m of [...moves.filter(m=>m.kind==="out").sort((a,b)=>b.handoff-a.handoff),...moves.filter(m=>m.kind==="in").sort((a,b)=>a.handoff-b.handoff)]){let ok=false;for(let shift=0;shift<=900;shift+=5){m.start=m.kind==="out"?m.handoff-m.p.duration-shift:m.handoff+shift;m.end=m.start+m.p.duration;if(fits(m)){scheduled.push(m);ok=true;break}}if(!ok)throw Error("No slot "+m.trip+" "+m.track+" "+m.p.duration)}
 function motion(p,t){t=Math.max(0,Math.min(p.duration,t));const v=p.v,ta=v/a,tb=v/b;if(t<ta)return [a*t*t/2,a*t];if(t>p.duration-tb){const r=p.duration-t;return [p.runLength-b*r*r/2,b*r]}return [v*(t-ta/2),v]}
 // Use the remaining time windows on the same existing roads for midday
 // turnbacks. No new revenue trip or overnight assignment is introduced.
 const roadUse=new Map();
 function claim(track,start,end){if(!roadUse.has(track))roadUse.set(track,[]);roadUse.get(track).push({start,end})}
 for(const m of moves)claim(m.track,m.kind==="out"?0:m.start,m.kind==="out"?m.end:86400);
 function roadFree(track,start,end){return !(roadUse.get(track)||[]).some(r=>start<r.end+margin&&end+margin>r.start)}
 const gaps=fleet.roles.flatMap(r=>r.jobs.slice(1).map((j,i)=>({role:r.index,prev:r.jobs[i],next:j}))).filter(g=>g.prev.to==="20"&&g.next.from==="20").sort((a,b)=>a.prev.end-b.prev.end);
 for(const g of gaps){
  const arrival=byGroup.get(g.prev.id)?.end,departure=byGroup.get(g.next.id)?.start;
  if(!Number.isFinite(arrival)||!Number.isFinite(departure))throw Error("Missing midday handoff "+g.prev.id);
  let choice=null;
  for(let i=1;i<=18&&!choice;i++){
   const pi=path(i,"up"),po=path(i,"down"),track=road(i);
   for(let a=0;a<=600&&!choice;a+=15){
    const incoming={kind:"in",role:g.role,trip:g.prev.id,handoff:arrival,track,p:pi,start:arrival+a,end:arrival+a+pi.duration,midday:true};
    if(!fits(incoming))continue;
    for(let b=0;b<=600&&!choice;b+=15){
     const outgoing={kind:"out",role:g.role,trip:g.next.id,handoff:departure,track,p:po,start:departure-b-po.duration,end:departure-b,midday:true};
     if(outgoing.start<incoming.end+60||!roadFree(track,incoming.start,outgoing.end)||!fits(outgoing))continue;
     choice={incoming,outgoing};break;
    }
   }
  }
  if(!choice)throw Error("No midday Triport slot "+g.prev.id+" / "+g.next.id);
  const {incoming,outgoing}=choice;incoming.parkUntil=outgoing.start;outgoing.parkFrom=outgoing.start;scheduled.push(incoming,outgoing);moves.push(incoming,outgoing);claim(incoming.track,incoming.start,outgoing.end);dayParking.push(choice);
 }
 const reserves=fleet.reserves.filter(r=>r.station==="20").map((r,i)=>({unit:r.id,p:path(19+i,"down"),track:road(19+i)}));
 function frame(t,day=0){const ids=fleet.assignments(day),s=[];function stock(unit,p,q,v,kind,label,track){const center=engine.sample(p,q);s.push({unit,depotStock:true,triportStock:true,kind,transferStatus:label,p:center.p,speed:v*3.6,cars:Array.from({length:N},(_,i)=>{const c=engine.sample(p,q+(i-(N-1)/2)*L);return {id:unit+"-"+(i+1),family:"KLV-9",type:i===0||i===N-1?"Mc":"M",flip:i===N-1,p:c.p,u:c.u,physicalU:c.u}}),track,tripId:null})}
 for(const m of moves){const out=m.kind==="out",active=t>=m.start&&t<m.end,parked=out?t<m.start&&(!m.midday||t>=m.parkFrom):t>=m.end&&(!m.midday||t<m.parkUntil),wait=out?t>=m.end&&t<m.handoff:t>=m.handoff&&t<m.start;if(!active&&!parked&&!wait)continue;const unit=ids.find(r=>r.index===m.role).unit,[q,v]=active?motion(m.p,out?t-m.start:m.end-t):[wait?m.p.runLength:0,0];stock(unit,m.p,q,v,active?"shunt":wait?"dwell":"storage",active?(out?"出庫回送":"入庫回送"):wait?"回送待機":"留置",active?"トライポート幹線留置所連絡線":wait?"タネイ・トライポート駅":m.track)}
 for(const r of reserves)stock(r.unit,r.p,0,0,"reserve","予備",r.track);
 return s}
 return {moves,frame,assign,road,margin,paths,motion,reserves,dayParking};
}
const TriportDepotService={create:createTriportService};
if(typeof module!=='undefined')module.exports=TriportDepotService;
