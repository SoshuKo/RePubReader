// Deterministic scheduled replay; not a dispatch/ATS certification model.
function createRailOperation(data){
  "use strict";
  const {vehicle,line,operations}=data, perf=vehicle.performance, battery=vehicle.battery;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const stations=new Map(line.stations.map(s=>[s.id,s]));
  const nodes=new Map(line.track_nodes.map(n=>[n.id,n]));
  const edges=new Map(line.track_edges.map(e=>[e.id,e]));
  const adjacency=new Map();
  function addEdge(e){const id=e.id||[e.a,e.b].join("--");const edge={...e,id};edges.set(id,edge);for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){if(!adjacency.has(a))adjacency.set(a,[]);adjacency.get(a).push({node:b,edge});}}
  edges.clear();line.track_edges.forEach(addEdge);
  for(const site of Object.values(operations.sites)){site.nodes.forEach(n=>{if(!nodes.has(n.id))nodes.set(n.id,n)});site.edges.forEach(addEdge)}
  const types=new Map([[vehicle.type_id,{id:vehicle.type_id,category:"battery_emu",powered:true,lengthM:vehicle.body.length_over_couplers_mm/1000,tareKg:perf.tare_kg_per_car,loadedKg:perf.design_loaded_kg_per_car,axles:4,motors:perf.motor_count_per_car,coupler:"automatic_close",energy:{kind:"battery",capacityKwh:battery.capacity_kwh_per_car},maxSpeedKmh:perf.max_speed_kmh}]]);
  // Vehicle identities are independent of train services. Future locomotive,
  // wagon and engineering formations may contain different type IDs.
  const cars=new Map(),formations=new Map();
  for(const unit of vehicle.formation.units){for(const id of unit.cars)cars.set(id,{id,typeId:vehicle.type_id});formations.set(unit.id,{id:unit.id,carIds:[...unit.cars]})}
  function consist(id){const f=formations.get(id),ts=f.carIds.map(c=>types.get(cars.get(c).typeId));return {lengthM:ts.reduce((s,t)=>s+t.lengthM,0),massKg:ts.reduce((s,t)=>s+t.loadedKg,0),carIds:f.carIds,types:ts}}
  function pathBetween(a,b){const queue=[a],prev=new Map([[a,null]]);for(let i=0;i<queue.length;i++){const x=queue[i];if(x===b)break;for(const n of adjacency.get(x)||[]){if(prev.has(n.node))continue;prev.set(n.node,x);queue.push(n.node)}}if(!prev.has(b))throw Error("Unconnected route "+a+" "+b);const path=[];for(let x=b;x!==null;x=prev.get(x))path.push(x);return path.reverse()}
  function makePath(ids){let distance=0;const spans=[];for(let i=1;i<ids.length;i++){const a=ids[i-1],b=ids[i],edge=adjacency.get(a)?.find(x=>x.node===b)?.edge;if(!edge)throw Error("Unknown path "+a+" "+b);spans.push({a,b,edge,start:distance,end:distance+edge.length_m});distance+=edge.length_m}return {ids,spans,distance}}
  const points=line.profile.points.map(p=>[p.km*1000,p.rail_elevation_m]),gr=points.slice(1).map((p,i)=>(p[1]-points[i][1])/(p[0]-points[i][0]));
  function elevation(x){let lo=0,hi=gr.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(x>points[m][0])lo=m;else hi=m-1}const i=lo;let z=points[i][1]+gr[i]*(x-points[i][0]);const h=line.profile.vertical_curve_length_m/2;for(let j=Math.max(1,i);j<=Math.min(points.length-2,i+1);j++){const d=x-points[j][0];if(Math.abs(d)<h)z+=(gr[j]-gr[j-1])*(Math.max(0,d+h)**2/(4*h)-Math.max(d,0))}return z}
  const M=perf.design_loaded_kg_per_car*perf.rotational_mass_factor,mass=perf.design_loaded_kg_per_car,r=perf.resistance_kn_per_car;
  const resistance=v=>(r.constant+r.linear_per_kmh*v*3.6+r.quadratic_per_kmh2*(v*3.6)**2)*1000;
  const runProfiles=new Map();
  const solveGrids=new Map();
  function solve(from,to,cap,startM=stations.get(from).km*1000,endM=stations.get(to).km*1000){const x0=startM,x1=endM,D=Math.abs(x1-x0),n=Math.round(D/5),dx=D/n,dir=Math.sign(x1-x0);
    const back=new Float64Array(n+1),speed=new Float64Array(n+1),time=new Float64Array(n+1),energy=new Float64Array(n+1);
    const gkey=from+"|"+to+"|"+x0+"|"+x1;let grid=solveGrids.get(gkey);
    if(!grid){const grade=new Float64Array(n),limit=new Float64Array(n+1),wire=new Uint8Array(n);
     for(let i=0;i<=n;i++){const x=x0+dir*dx*i;let lim=Infinity;for(const q of line.speed_restrictions)if(x>=q.from_km*1000-1e-6&&x<=q.to_km*1000+1e-6)lim=Math.min(lim,q.max_kmh);limit[i]=lim;if(i<n){grade[i]=(elevation(x+dir*dx)-elevation(x))/dx;wire[i]=(x0+dir*dx*(i+.5))>=line.physical_wire_start_km*1000?1:0}}
     grid={grade,limit,wire};solveGrids.set(gkey,grid)}
    const {grade,wire}=grid;
    for(let i=0;i<=n;i++)back[i]=Math.min(cap,grid.limit[i])/3.6;
    back[n]=0;const brake=line.interlocking.ats_braking_target_m_s2;for(let i=n-1;i>=0;i--)back[i]=Math.min(back[i],Math.sqrt(back[i+1]**2+2*brake*dx));
    let peak=0;
    for(let i=0;i<n;i++){const v=speed[i],continuous=wire[i]?perf.continuous_motor_kw*perf.motor_count_per_car:(battery.discharge_continuous_kw_per_car-perf.aux_kw_per_car)*perf.traction_efficiency,power=peak<120?perf.peak_wheel_power_kw:continuous,force=Math.min(perf.starting_tractive_effort_kn*1000,power*1000/Math.max(v,.1)),a=Math.min(perf.starting_accel_kmh_s/3.6,(force-resistance(v)-mass*9.81*grade[i])/M);speed[i+1]=Math.min(back[i+1],Math.sqrt(Math.max(0,v*v+2*a*dx)));const dt=2*dx/(v+speed[i+1]);if(!Number.isFinite(dt))throw Error("Stalled "+from+" "+to);time[i+1]=time[i]+dt;if(force*v>continuous*1000&&speed[i+1]>v)peak+=dt;
      const avg=(v+speed[i+1])/2,work=(.5*M*(speed[i+1]**2-v*v)+(resistance(avg)+mass*9.81*grade[i])*dx)/3600000;
      energy[i+1]=energy[i]+(wire[i]?0:Math.max(work,0)/perf.traction_efficiency-Math.min(Math.max(-work,0)*perf.regen_efficiency,battery.charge_peak_kw_per_car*dt/3600)+perf.aux_kw_per_car*dt/3600);
    }
    return {distance:D,dx,time,speed,energy,duration:time[n]};
  }
  for(const r of line.running_times){let lo=15,hi=line.line_max_speed_kmh;const fastest=solve(r.from,r.to,hi);if(fastest.duration>r.scheduled_seconds+.01)throw Error("Timetable infeasible "+r.from+" "+r.to);for(let i=0;i<25;i++){const m=(lo+hi)/2;if(solve(r.from,r.to,m).duration>r.scheduled_seconds)lo=m;else hi=m}const p=solve(r.from,r.to,hi);p.target=r.scheduled_seconds;p.margin=r.scheduled_seconds-fastest.duration;p.cap=hi;p.draw=r.battery_energy_kwh_per_car_excluding_charge;if([r.from,r.to].includes("71")&&[r.from,r.to].includes("72"))p.draw=Math.max(p.draw,r.net_energy_kwh_per_car);runProfiles.set(r.from+"|"+r.to,p);}
  function profileAt(p,elapsed){const t=clamp(elapsed,0,p.target)*p.duration/p.target;let a=0,b=p.time.length-1;while(a+1<b){const m=(a+b)>>1;if(p.time[m]<=t)a=m;else b=m}const f=clamp((t-p.time[a])/(p.time[b]-p.time[a]),0,1),v=p.speed[a]+(p.speed[b]-p.speed[a])*f,dt=t-p.time[a];return {distance:clamp(a*p.dx+(p.speed[a]+v)*dt/2,0,p.distance),speed:v*3.6,energy:p.energy[a]+(p.energy[b]-p.energy[a])*f}}
  function pathAt(path,d,length){d=clamp(d,0,path.distance);const span=path.spans.find(s=>d<s.end)||path.spans.at(-1);const occupied=path.spans.filter(s=>s.start<d+length/2&&s.end>d-length/2).map(s=>s.edge.id);const near=path.spans.flatMap(s=>[[s.a,s.start],[s.b,s.end]]).filter(([,p])=>Math.abs(p-d)<=length/2).map(([id])=>id);return {edge:span.edge.id,a:span.a,b:span.b,f:clamp((d-span.start)/(span.end-span.start),0,1),occupied:[...new Set(occupied)],near:[...new Set(near)]}}
  function shuntPart(path,start,end){const T=end-start,D=path.distance,a=.5,v=(a*T-Math.sqrt(Math.max(0,(a*T)**2-4*a*D)))/2;if(v>15/3.6+.001||!Number.isFinite(v)||D>15/3.6*T)throw Error("Shunt window too short");return {path,start,end,v,a}}
  function shuntPlan(sh){const cut=sh.reversal_node?sh.path_nodes.indexOf(sh.reversal_node):-1,paths=cut<0?[makePath(sh.path_nodes)]:[makePath(sh.path_nodes.slice(0,cut+1)),makePath(sh.path_nodes.slice(cut))];const start=sh.start_min*60,end=sh.end_min*60,reserve=60,run=end-start-2*reserve-(paths.length-1)*reserve,total=paths.reduce((s,p)=>s+p.distance,0);let at=start+reserve;return paths.map(p=>{const duration=run*p.distance/total,part=shuntPart(p,at,at+duration);at+=duration+reserve;return part})}
  function shuntAt(plan,t,length){let p=plan[0];if(t<p.start)return {...pathAt(p.path,0,length),speed:0,node:p.path.ids[0]};for(const part of plan){p=part;if(t<part.start){const prev=plan[plan.indexOf(part)-1];return {...pathAt(prev.path,prev.path.distance,length),speed:0,node:prev.path.ids.at(-1)}}if(t<=part.end){const q=t-part.start,T=part.end-part.start,ta=part.v/part.a;let d,v;if(q<ta){v=part.a*q;d=v*q/2}else if(q>T-ta){const rem=T-q;v=part.a*rem;d=part.path.distance-v*rem/2}else{v=part.v;d=part.v*(q-ta/2)}return {...pathAt(part.path,d,length),speed:v*3.6}}}return {...pathAt(p.path,p.path.distance,length),speed:0,node:p.path.ids.at(-1)}}
  const compiled=operations.days.map(day=>{
    const byUnit=new Map([...formations.keys()].map(id=>[id,[]])),tripMap=new Map();
    for(const trip of day.trips){const list=byUnit.get(trip.unit);tripMap.set(trip.train_id,trip);const logs=day.soc_normal[trip.unit]?.station_arrivals||[];
      for(let i=0;i<trip.events.length-1;i++){const a=trip.events[i],b=trip.events[i+1],p=runProfiles.get(a.station+"|"+b.station),path=makePath(pathBetween(a.track,b.track));if(Math.abs(path.distance-p.distance)>.02||p.target!==(b.arr_min-a.dep_min)*60)throw Error("Route / timetable mismatch "+trip.train_id);const arrival=logs.find(e=>e.arr_min===b.arr_min&&e.station===b.station)?.soc_pct??null;
        list.push({kind:"run",start:a.dep_min*60,end:b.arr_min*60,from:a.track,to:b.track,trip,stationFrom:a.station,stationTo:b.station,profile:p,path,socEnd:arrival,socStart:arrival===null?null:arrival+p.draw/battery.capacity_kwh_per_car*100});
        if(b.dep_min>b.arr_min)list.push({kind:"dwell",start:b.arr_min*60,end:b.dep_min*60,from:b.track,to:b.track,trip,station:b.station});
      }
    }
    for(const s of day.shunts)byUnit.get(s.unit).push({kind:"shunt",start:s.start_min*60,end:s.end_min*60,from:s.from,to:s.to,shunt:s,plan:shuntPlan(s)});
    for(const m of day.maintenance)byUnit.get(m.unit).push({kind:"maintenance",start:m.start_min*60,end:m.end_min*60,from:m.track,to:m.track,maintenance:m});
    for(const [id,actions] of byUnit){actions.sort((a,b)=>a.start-b.start);let loc=day.start_locations[id],time=0;const full=[];for(const a of actions){if(a.start<time||a.from!==loc)throw Error("Formation discontinuity "+id+" day "+day.day+" "+a.start+" "+loc+" "+a.from);if(a.start>time)full.push({kind:"idle",start:time,end:a.start,from:loc,to:loc});full.push(a);loc=a.to;time=a.end}if(time<86400)full.push({kind:"idle",start:time,end:86400,from:loc,to:loc});if(loc!==day.end_locations[id])throw Error("Incorrect final location "+id);byUnit.set(id,full)}
    return {...day,byUnit,tripMap}
  });
  for(let i=0;i<compiled.length;i++)for(const id of formations.keys())if(compiled[i].end_locations[id]!==compiled[(i+1)%compiled.length].start_locations[id])throw Error("Cycle discontinuity");
  const tracks=new Map(line.stations.flatMap(s=>s.tracks.map(t=>[t.id,{...t,station:s.id}])));for(const site of Object.values(operations.sites))for(const t of site.tracks)tracks.set(t.id,t);
  function activeAt(actions,t){let a=0,b=actions.length-1;while(a<b){const m=(a+b)>>1;if(actions[m].end<=t)a=m+1;else b=m}return actions[a]}
  function stationary(node){return {node,occupied:(adjacency.get(node)||[]).map(e=>e.edge.id),near:[node],speed:0}}
  function socAt(actions,a,t,day,id,q){const index=actions.indexOf(a),prev=actions.slice(0,index).reverse().find(x=>x.kind==="run"),next=actions.slice(index+1).find(x=>x.kind==="run");
    if(!day.soc_normal[id])return null; // A05 has no SOC time series for standby maintenance units.
    if(a.kind==="run"){if(a.socStart===null)return null;const f=clamp((t-a.start)/(a.end-a.start),0,1);return clamp(a.socStart+(a.socEnd-a.socStart)*f,0,100)}
    if(!prev){if(a.kind==="shunt")return 90-1.5*clamp((t-a.start)/(a.end-a.start),0,1);return next&&a.end<=next.start&&a.from.startsWith("0A-")||a.from.startsWith("74-")?next?.socStart??90:90}
    if(next){const begin=prev.end,finish=next.start,ratio=clamp((t-begin)/(finish-begin),0,1),initial=prev.socEnd,final=next.socStart;if(initial===null||final===null)return null;if(final>initial){const seconds=t-begin,active=Math.max(0,Math.min(finish-begin-120,seconds-60)),low=Math.min(active,Math.max(0,80-initial)*battery.capacity_kwh_per_car/100/(battery.charge_peak_kw_per_car-perf.aux_kw_per_car)*3600),estimated=initial+(low*(battery.charge_peak_kw_per_car-perf.aux_kw_per_car)+(active-low)*(battery.charge_above_80pct_kw_per_car-perf.aux_kw_per_car))/3600/battery.capacity_kwh_per_car*100;return clamp(estimated,initial,final)}return initial+(final-initial)*ratio}
    const last=prev.socEnd;if(last===null)return null;if(a.kind==="shunt")return last-1.5*clamp((t-a.start)/(a.end-a.start),0,1);const sh=actions.slice(0,index).reverse().find(x=>x.kind==="shunt");return sh?Math.min(90,last-1.5+(t-sh.end)/60/Math.max(1,day.soc_normal[id].overnight_charge_min)*(90-last+1.5)):last;
  }
  function stateAt(dayIndex,seconds,id){const day=compiled[((dayIndex%compiled.length)+compiled.length)%compiled.length],t=clamp(seconds,0,86399.999),actions=day.byUnit.get(id),a=activeAt(actions,t),length=consist(id).lengthM;let s={unit:id,cars:formations.get(id).carIds,kind:a.kind,from:a.from,to:a.to,tripId:a.trip?.train_id||null,direction:a.trip?.direction||null,purpose:a.trip?"passenger":a.kind==="shunt"?"shunt":a.kind==="maintenance"?"maintenance":"storage",station:a.station||null};
    if(a.kind==="run"){const q=profileAt(a.profile,t-a.start),km0=stations.get(a.stationFrom).km,km1=stations.get(a.stationTo).km;Object.assign(s,pathAt(a.path,q.distance,length),{speed:q.speed,km:km0+Math.sign(km1-km0)*q.distance/1000,progress:q.distance/a.profile.distance,stationFrom:a.stationFrom,stationTo:a.stationTo});}
    else if(a.kind==="shunt")Object.assign(s,shuntAt(a.plan,t,length),{site:a.shunt.site});
    else {Object.assign(s,stationary(a.from));const tr=tracks.get(a.from);if(tr?.station){s.station=tr.station;s.km=stations.get(tr.station).km;s.track=a.from;}}
    s.soc=socAt(actions,a,t,day,id,s);s.charging=!!tracks.get(s.track||s.node)?.charging&&a.kind!=="run"&&a.kind!=="shunt"&&s.soc!==null&&s.soc<89.95;
    s.locks=[];if(a.kind==="run"||a.kind==="dwell"){for(const key of ["A","B"]){const lo=key==="A"?.25:66.07,hi=key==="A"?65.73:103.05;if(s.km!==undefined&&s.km+length/2000>=lo&&s.km-length/2000<=hi)s.locks.push(key)}}return s;
  }
  let cachedKey="",cached=null;function frame(day,t){const k=day+"|"+t;if(k!==cachedKey){cachedKey=k;cached=[...formations.keys()].map(id=>stateAt(day,t,id))}return cached}
  function mapPosition(day,t,trip){const s=frame(day,t).find(x=>x.tripId===trip.id);if(!s)return null;const e=trip.events;if(s.kind==="dwell"){const i=e.findIndex(x=>x.code===s.station);if(i<0)return null;return {x:e[i].xy[0],y:e[i].xy[1],at:e[i].name,next:e.slice(i+1).find(x=>x.stop)?.name,unit:s.unit,speed:0,soc:s.soc}}if(s.kind!=="run")return null;const i=e.findIndex(x=>x.code===s.stationFrom),a=e[i],b=e[i+1];if(!a||!b||b.code!==s.stationTo)return null;let f=s.progress,u=a.xy,v=b.xy,mid=trip.segments[i].mid;if(mid){if(f<.5){v=mid;f*=2}else{u=mid;f=(f-.5)*2}}return {x:u[0]+(v[0]-u[0])*f,y:u[1]+(v[1]-u[1])*f,from:a.name,to:b.name,next:e.slice(i+1).find(x=>x.stop)?.name,unit:s.unit,speed:s.speed,soc:s.soc}}
  function audit(step=1){let samples=0,conflicts=[],minSoc=100,maxSpeed=0,shunts=0,trips=0;for(let d=0;d<compiled.length;d++){trips+=compiled[d].trips.length;shunts+=compiled[d].shunts.length;for(let t=0;t<86400;t+=step){samples++;const states=frame(d,t),owned=new Map(),locks=new Map();for(const s of states){if(s.soc!==null)minSoc=Math.min(minSoc,s.soc);maxSpeed=Math.max(maxSpeed,s.speed);for(const e of [...s.occupied.map(x=>"e:"+x),...s.near.map(x=>"n:"+x)]){if(owned.has(e)&&owned.get(e)!==s.unit&&conflicts.length<20)conflicts.push({day:d+1,t,key:e,units:[owned.get(e),s.unit]});owned.set(e,s.unit)}for(const lock of s.locks){if(locks.has(lock)&&locks.get(lock)!==s.direction&&conflicts.length<20)conflicts.push({day:d+1,t,key:lock});locks.set(lock,s.direction)}}}}return {samples,conflicts,minSoc,maxSpeed,shunts,trips,minimumRunMargin:Math.min(...[...runProfiles.values()].map(p=>p.margin))}}
  const scene=railOperationGeometry({tracks},data);
  return {frame,stateAt,mapPosition,audit,stations,tracks,nodes,edges,formations,cars,types,days:compiled,runProfiles,solve,profileAt,pathAt,consist,scene};
}
// The detailed renderer and interchanges share the engineered track edges.
function railOperationGeometry(engine,data){
 const tracks=engine.tracks;
 const points=new Map(data.line.track_nodes.map(n=>[n.id,[n.km*1000,tracks.get(n.id)?.track_center_offset_m||0]]));
 for(const [a,b] of [["0A-DI","0A-P3"],["0A-P4-B","0A-P4"],["74-YI","74-P2"],["74-P1-B","74-P1"]])
  points.get(a)[1]=points.get(b)[1];
 const yardAreas=[];
 for(const [id,site] of Object.entries(data.operations.sites)){
  const [x,y]=points.get(site.interface),sign=id==="D"?-1:1,root=x+sign*site.lead_length_m;
  const dx=Math.sqrt(50**2-site.track_spacing_m**2);
  const put=(n,a,b)=>points.set(n,[root+sign*a,y+sign*b]);
  put(id+"-J",0,0);put(id+"-H",120,0);put(id+"-H-B",170,0);
  for(const [i,track] of site.tracks.entries()){
   const x=(i+1)*dx,y=(i+1)*site.track_spacing_m;
   put(id+"-J"+(i+1),x,y);put(track.id,x+95,y);put(track.id+"-B",x+140,y);
  }
  const positions=[...points].filter(([key])=>key.startsWith(id+"-")).map(([,p])=>p);
  const xs=positions.map(p=>p[0]),ys=positions.map(p=>p[1]);
  yardAreas.push({id,site,min:Math.min(...xs)-14,max:Math.max(...xs)+14,y0:Math.min(...ys)-4,y1:Math.max(...ys)+4,
   focus:root+sign*(site.tracks.length*dx+50)/2,fy:(Math.min(...ys)+Math.max(...ys))/2});
 }
 function edgePoints(a,b,coords=points){
  const p=coords.get(a),q=coords.get(b);
  if(!p||!q)return null;
  if(/^[DN]-/.test(a)||/^[DN]-/.test(b)||p[1]===q[1])return [p,q];
  const sign=Math.sign(q[0]-p[0]),d=Math.abs(q[0]-p[0]),out=[p];
  if(tracks.get(a)?.station)out.push([p[0]+sign*Math.min(55,d*.4),p[1]]);
  if(tracks.get(b)?.station)out.push([q[0]-sign*Math.min(55,d*.4),q[1]]);
  return [...out,q];
 }
 return {points,yardAreas,edgePoints};
}
const RailOperation={create:createRailOperation};
if(typeof module!=='undefined')module.exports=RailOperation;
