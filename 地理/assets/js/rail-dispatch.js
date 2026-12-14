// Conservative station-to-station route reservation and deterministic rescheduling; fictional simulation only.
function createRailDispatch(base,data){
 "use strict";
 const perf=data.vehicle.performance,battery=data.vehicle.battery,capacity=battery.capacity_kwh_per_car,upper=capacity*battery.normal_soc_max,lower=capacity*battery.normal_soc_min,ids=[...base.formations.keys()];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),incident=new Map();
 for(const e of base.edges.values())for(const n of [e.a,e.b]){if(!incident.has(n))incident.set(n,[]);incident.get(n).push(e.id)}
 const stationary=n=>new Set(["n:"+n,...(incident.get(n)||[]).map(e=>"e:"+e)]);
 const resources=a=>a.kind==="run"||a.kind==="shunt"?new Set((a.kind==="run"?[a.path]:a.plan.map(p=>p.path)).flatMap(p=>[...p.ids.map(n=>"n:"+n),...p.spans.map(s=>"e:"+s.edge.id)])):stationary(a.from);
 const corridor=a=>a.kind==="run"?(Math.max(base.stations.get(a.stationFrom).km,base.stations.get(a.stationTo).km)<=65.9?"A":"B"):null;
 const releaseAt=a=>["0A","71","74"].includes(a.stationTo);
 // A controlled signal-hold exercise, not an infrastructure failure model.
 const stopSignal=data.line.signals.find(s=>s.id==="0A-E-B01-D"),holdSeconds=120;
 const stopM=stopSignal.km*1000-(base.consist(ids[0]).lengthM/2+5);
 function stopExercise(a){
  const p=a.profile,cap=p.cap,from=base.stations.get(a.stationFrom).km*1000,to=base.stations.get(a.stationTo).km*1000;
  function part(x0,x1,target){
   let lo=15,hi=cap;if(base.solve(a.stationFrom,a.stationTo,hi,x0,x1).duration>target+.001)throw Error("Stop exercise timing");
   for(let i=0;i<25;i++){const mid=(lo+hi)/2;if(base.solve(a.stationFrom,a.stationTo,mid,x0,x1).duration>target)lo=mid;else hi=mid}
   const p=base.solve(a.stationFrom,a.stationTo,hi,x0,x1);p.target=target;return p;
  }
  const p1=base.solve(a.stationFrom,a.stationTo,cap,from,stopM),p2=base.solve(a.stationFrom,a.stationTo,cap,stopM,to);
  const t1=Math.ceil(p1.duration),duration=Math.ceil((t1+holdSeconds+p2.duration)/60)*60,t2=duration-t1-holdSeconds;
  return {first:part(from,stopM,t1),second:part(stopM,to,t2),t1,t2,duration,distance:stopM-from,signal:stopSignal.id,hold:holdSeconds};
 }
 let special=null;
 function sampleSpecial(x,t){
  if(t<x.t1)return base.profileAt(x.first,t);
  const first=base.profileAt(x.first,x.t1),hold=Math.min(x.hold,t-x.t1),e=first.energy+perf.aux_kw_per_car*hold/3600;
  if(t<x.t1+x.hold)return {distance:x.distance,speed:0,energy:e,signalHold:true};
  const q=base.profileAt(x.second,t-x.t1-x.hold);return {distance:x.distance+q.distance,speed:q.speed,energy:e+q.energy};
 }
 function schedule(dayIndex,minutes){
  const day=base.days[dayIndex],units=ids.map(id=>({id,loc:day.start_locations[id],actions:day.byUnit.get(id).filter(a=>a.kind!=="idle"),i:0,ready:0,active:null,done:[]}));
  const held=new Map(),locks=[],waits=[],events=[];let time=0,guard=0;
  function earliest(u,a){let start=Math.max(a.start,u.ready);const p=u.done.at(-1);
   if(a.kind==="run"&&a.trip.train_id==="tsapa-down-360"&&a.stationFrom==="0A")start=Math.max(start,a.start+(minutes===120?0:minutes)*60);
   if(p?.kind==="run"&&a.kind==="run"&&p.trip.train_id!==a.trip.train_id)start=Math.max(start,p.actualEnd+600);
   if(p?.kind==="shunt"&&a.kind==="run"||p?.kind==="run"&&a.kind==="shunt")start=Math.max(start,p.actualEnd+300);return start;}
  function blocked(u,a){const key=corridor(a);if(key&&held.has(key)&&held.get(key).unit!==u.id)return "単線区間の進路待ち";
   const r=resources(a);for(const v of units){if(v===u)continue;const h=v.active?v.active.resources:stationary(v.loc);if([...r].some(x=>h.has(x)))return "番線・進路の開通待ち"}return null;}
  while(units.some(u=>u.active||u.i<u.actions.length)){
   if(++guard>10000||time>=86400)throw Error("Dispatch exceeds operating day");
   for(const u of units){const a=u.active;if(!a||a.actualEnd!==time)continue;u.done.push(a);u.loc=a.to;u.ready=time;u.active=null;u.i++;
    if(a.kind==="run"&&releaseAt(a)){const k=corridor(a),l=held.get(k);if(l?.unit!==u.id)throw Error("Lost direction lock");l.end=time;held.delete(k)}}
   for(const u of units.filter(u=>!u.active&&u.i<u.actions.length).sort((a,b)=>a.actions[a.i].start-b.actions[b.i].start||a.id.localeCompare(b.id))){
    const a=u.actions[u.i];if(earliest(u,a)>time)continue;if(a.from!==u.loc)throw Error("Location mismatch");
    const reason=blocked(u,a);if(reason){if(!u.wait)u.wait={unit:u.id,from:a.from,start:time,reason,tripId:a.trip?.train_id||null};continue}
    if(u.wait){waits.push({...u.wait,end:time});u.wait=null}
    const key=corridor(a);if(key&&!held.has(key)){const l={key,unit:u.id,direction:a.trip.direction,start:time,end:null};held.set(key,l);locks.push(l)}
    const exercise=minutes===120&&a.kind==="run"&&a.trip.train_id==="tsapa-down-360"&&a.stationFrom==="0A"?(special||(special=stopExercise(a))):null;
    u.active={...a,exercise,actualStart:time,actualEnd:time+(exercise?exercise.duration:a.end-a.start),resources:resources(a)};
    events.push({unit:u.id,kind:a.kind,start:time,end:u.active.actualEnd,scheduledStart:a.start,from:a.from,to:a.to,tripId:a.trip?.train_id||null});
   }
   let next=Infinity;for(const u of units)if(u.active)next=Math.min(next,u.active.actualEnd);else if(u.i<u.actions.length){const e=earliest(u,u.actions[u.i]);if(e>time)next=Math.min(next,e)}
   if(!Number.isFinite(next)){if(units.some(u=>u.active||u.i<u.actions.length))throw Error("Dispatch deadlock "+JSON.stringify(units.map(u=>[u.id,u.loc,u.actions[u.i]?.to])));break}time=next;
  }
  if(held.size)throw Error("Unreleased lock");
  const byUnit=new Map(),trips=new Map(day.trips.map(t=>[t.train_id,{...t,events:t.events.map(e=>({...e}))}]));
  for(const u of units){const a=[];let at=0,loc=day.start_locations[u.id];
   for(const m of u.done){if(m.actualStart>at)a.push({kind:"idle",from:loc,to:loc,actualStart:at,actualEnd:m.actualStart,next:m});a.push(m);at=m.actualEnd;loc=m.to;
    if(m.kind==="run"){const t=trips.get(m.trip.train_id),i=t.events.findIndex(e=>e.station===m.stationFrom);t.events[i].dep_min=m.actualStart/60;t.events[i+1].arr_min=m.actualEnd/60;if(i===0)t.events[0].arr_min=t.events[0].dep_min;if(i+1===t.events.length-1)t.events.at(-1).dep_min=t.events.at(-1).arr_min;}}
   if(loc!==day.end_locations[u.id])throw Error("End location mismatch");if(at<86400)a.push({kind:"idle",from:loc,to:loc,actualStart:at,actualEnd:86400});byUnit.set(u.id,a)}
  for(const tr of trips.values()){tr.start_min=tr.events[0].dep_min;tr.end_min=tr.events.at(-1).arr_min}
  return {dayIndex,minutes,byUnit,trips,locks,waits,events};
 }
 function runEnergy(p,elapsed){const t=clamp(elapsed,0,p.target)*p.duration/p.target;let lo=0,hi=p.time.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(p.time[m]<=t)lo=m;else hi=m}const f=clamp((t-p.time[lo])/(p.time[hi]-p.time[lo]),0,1);return p.energy[lo]+(p.energy[hi]-p.energy[lo])*f}
 function charger(track,unit){const tr=base.tracks.get(track),n=base.formations.get(unit).carIds.length;if(!tr)return {low:0,high:0,wire:false};
  if(tr.charging){const k=(tr.charging_feeder_mw*1000/n-perf.aux_kw_per_car)*battery.charge_station_efficiency;return {low:Math.min(battery.charge_peak_kw_per_car,k),high:Math.min(battery.charge_above_80pct_kw_per_car,k),wire:false}}
  if(tr.charger_kw){const k=Math.max(0,tr.charger_kw*battery.charge_station_efficiency/n-perf.aux_kw_per_car);return {low:k,high:k,wire:false}}
  return {low:0,high:0,wire:!!tr.station&&base.stations.get(tr.station).km>=data.line.physical_wire_start_km};
 }
 function charge(e,seconds,info){const a=Math.min(seconds,Math.max(0,capacity*.8-e)*3600/Math.max(.001,info.low));return Math.min(upper,e+a*info.low/3600+(seconds-a)*info.high/3600)}
 function shuntEnergy(day,a,id){if(a.shuntSeries)return a.shuntSeries;const n=a.end-a.start,out=new Float64Array(n+1),M=perf.design_loaded_kg_per_car*perf.rotational_mass_factor,r=perf.resistance_kn_per_car;let prev=0;
  for(let t=1;t<=n;t++){const v=t===n?0:base.stateAt(day,a.start+t,id).speed/3.6,avg=(prev+v)/2,V=avg*3.6,w=(.5*M*(v*v-prev*prev)+(r.constant+r.linear_per_kmh*V+r.quadratic_per_kmh2*V*V)*1000*avg)/3600000;out[t]=out[t-1]+Math.max(w,0)/perf.traction_efficiency-Math.min(Math.max(-w,0)*perf.regen_efficiency,battery.charge_peak_kw_per_car/3600)+perf.aux_kw_per_car/3600;prev=v}a.shuntSeries=out;return out}
 function energy(p,initial){
  const final={};let minimum=upper;
  for(const [id,actions] of p.byUnit){let e=initial[id];
   for(let i=0;i<actions.length;){const a=actions[i],e0=e;
    if(a.kind==="run"||a.kind==="shunt"){const T=a.actualEnd-a.actualStart,series=a.kind==="shunt"?shuntEnergy(p.dayIndex,a,id):null;
     a.energyAt=t=>{const q=clamp(t-a.actualStart,0,T);if(!series)return Math.min(upper,e0-(a.exercise?sampleSpecial(a.exercise,q).energy:runEnergy(a.profile,q)));const j=Math.min(T-1,Math.floor(q));return Math.min(upper,e0-series[j]-(series[j+1]-series[j])*(q-j))};a.chargeAt=()=>false;e=a.energyAt(a.actualEnd);minimum=Math.min(minimum,e);i++;continue}
    let j=i+1;while(j<actions.length&&!["run","shunt"].includes(actions[j].kind)&&actions[j].from===a.from)j++;
    const start=a.actualStart,end=actions[j-1].actualEnd,info=charger(a.from,id),aux=perf.aux_kw_per_car/3600,cs=Math.min(end,start+(start===0?0:60)),ce=Math.max(cs,end-(end===86400?0:60));
    const fn=t=>{const q=clamp(t,start,end);if(info.wire)return e0;if(info.low<=0)return e0-(q-start)*aux;return charge(e0-Math.min(q-start,cs-start)*aux,Math.max(0,Math.min(q,ce)-cs),info)-Math.max(0,q-ce)*aux};
    for(let k=i;k<j;k++){actions[k].energyAt=fn;actions[k].chargeAt=t=>info.low>0&&t>=cs&&t<ce&&fn(t)<upper-1e-6}
    e=fn(end);minimum=Math.min(minimum,fn(cs),e);i=j;
   }final[id]=e;
  }p.initial={...initial};p.final=final;p.minSoc=minimum/capacity*100;return final;
 }
 const cycles=new Map();let delay=0,frameKey="",states=null;
 function cycle(minutes){if(cycles.has(minutes))return cycles.get(minutes);const plans=base.days.map((_,i)=>schedule(i,minutes));let initial=Object.fromEntries(ids.map(id=>[id,upper])),converged=false;
  for(let k=0;k<8;k++){let e=initial;for(const p of plans)e=energy(p,e);if(ids.every(id=>Math.abs(e[id]-initial[id])<1e-6)){converged=true;break}initial=e}
  if(!converged)throw Error("Battery cycle does not converge");if(plans.some(p=>p.minSoc*capacity/100<lower))throw Error("Battery below design minimum");cycles.set(minutes,plans);return plans}
 function plan(day){return cycle(delay)[day]}
 function active(actions,t){let lo=0,hi=actions.length-1;while(lo<hi){const m=(lo+hi)>>1;if(actions[m].actualEnd<=t)lo=m+1;else hi=m}return actions[lo]}
 function state(p,t,id){const a=active(p.byUnit.get(id),t),next=a.next;let s;
  if(a.exercise){
   const q=sampleSpecial(a.exercise,t-a.actualStart),km0=base.stations.get(a.stationFrom).km;
   s={unit:id,cars:base.formations.get(id).carIds,kind:"run",from:a.from,to:a.to,tripId:a.trip.train_id,direction:a.trip.direction,purpose:"passenger",station:null,stationFrom:a.stationFrom,stationTo:a.stationTo,...base.pathAt(a.path,q.distance,base.consist(id).lengthM),speed:q.speed,km:km0+q.distance/1000,progress:q.distance/a.path.distance,signalHold:!!q.signalHold};
  }else if(a.kind!=="idle")s={...base.stateAt(p.dayIndex,a.start+t-a.actualStart,id)};
  else{const tr=base.tracks.get(a.from),station=tr?.station||null,waiting=next?.kind==="run"&&t>=next.start;s={unit:id,cars:base.formations.get(id).carIds,kind:waiting?"dwell":"idle",from:a.from,to:a.to,node:a.from,near:[a.from],occupied:incident.get(a.from)||[],speed:0,track:station?a.from:undefined,station,km:station?base.stations.get(station).km:undefined,tripId:waiting?next.trip.train_id:null,direction:waiting?next.trip.direction:null,purpose:waiting?"passenger":"storage"}}
  const ls=p.locks.filter(l=>l.unit===id&&l.start<=t&&t<l.end);s.locks=ls.map(l=>l.key);s.direction=ls[0]?.direction||s.direction;
  s.soc=a.energyAt(t)/capacity*100;s.charging=a.chargeAt(t);s.reserved=a.kind==="run"||a.kind==="shunt"?[...a.resources].filter(x=>x.startsWith("e:")).map(x=>x.slice(2)):[];
  s.waitReason=s.signalHold?"閉塞信号停止":p.waits.find(w=>w.unit===id&&w.start<=t&&t<w.end)?.reason||null;
  if(!s.waitReason&&a.kind==="idle"&&next?.kind==="run"&&t>=next.start)s.waitReason=next.trip.train_id==="tsapa-down-360"&&next.stationFrom==="0A"?"設定した発車遅延":"折返し・発車準備";
  s.delaySeconds=a.kind==="idle"?next?Math.max(0,t-next.start):0:Math.max(0,a.actualStart-a.start)+(a.exercise?Math.max(0,(t-a.actualStart)-a.profile.target*s.progress):0);s.actualStart=a.actualStart;s.actualEnd=a.actualEnd;return s;
 }
 function frame(day,t){t=clamp(t,0,86399.999);const key=day+"|"+delay+"|"+t;if(key!==frameKey){const p=plan(day);states=ids.map(id=>state(p,t,id));frameKey=key}return states}
 function actualTrip(day,trip){const tr=plan(day).trips.get(trip.id);return tr?{...trip,events:trip.events.map((e,i)=>({...e,arr:tr.events[i].arr_min,dep:tr.events[i].dep_min}))}:trip}
 function mapPosition(day,t,trip){const s=frame(day,t).find(x=>x.tripId===trip.id);if(!s)return null;const e=trip.events,extra={unit:s.unit,speed:s.speed,soc:s.soc,delaySeconds:s.delaySeconds,waitReason:s.waitReason};
  if(s.kind==="dwell"){const i=e.findIndex(x=>x.code===s.station);return i<0?null:{x:e[i].xy[0],y:e[i].xy[1],at:e[i].name,next:e.slice(i+1).find(x=>x.stop)?.name,...extra}}
  if(s.kind!=="run")return null;const i=e.findIndex(x=>x.code===s.stationFrom),a=e[i],b=e[i+1];if(!a||!b||b.code!==s.stationTo)return null;let f=s.progress,u=a.xy,v=b.xy,mid=trip.segments[i].mid;if(mid){if(f<.5){v=mid;f*=2}else{u=mid;f=(f-.5)*2}}return {x:u[0]+(v[0]-u[0])*f,y:u[1]+(v[1]-u[1])*f,from:a.name,to:b.name,next:e.slice(i+1).find(x=>x.stop)?.name,...extra}
 }
 function signals(day,t){
  const p=plan(day),ss=frame(day,t),result=data.line.signals.map(sig=>({...sig,aspect:"stop",unit:null})),byId=new Map(result.map(s=>[s.id,s]));
  for(const s of ss){
   if(s.kind!=="run")continue;
   const a=active(p.byUnit.get(s.unit),t),dir=s.direction==="down"?1:-1,from=base.stations.get(a.stationFrom).km,to=base.stations.get(a.stationTo).km,front=s.km+dir*base.consist(s.unit).lengthM/2000;
   const eligible=result.filter(sig=>{
    if(sig.direction!==s.direction||(sig.km-from)*dir<0||(to-sig.km)*dir<0)return false;
    if(sig.track)return sig.track===a.from;
    if(sig.node)return a.path.spans.some(span=>span.a===sig.node);
    // Home signals protect the reserved station throat at the destination.
    return sig.kind==="home"&&Math.abs(to-sig.km)<.31;
   }).sort((a,b)=>(a.km-b.km)*dir);
   for(let i=0;i<eligible.length;i++){
    const sig=eligible[i];if((sig.km-front)*dir<-1e-7)continue;
    const denied=a.exercise&&sig.id===a.exercise.signal&&t<a.actualStart+a.exercise.t1+a.exercise.hold;
    const next=eligible[i+1],nextDenied=next&&a.exercise&&next.id===a.exercise.signal&&t<a.actualStart+a.exercise.t1+a.exercise.hold;
    sig.unit=s.unit;sig.aspect=denied?"stop":nextDenied?"caution":"proceed";
   }
  }
  return result;
 }
 function blocks(day,t){const ss=frame(day,t);
  return data.line.track_edges.filter(e=>e.role==="single_main").map(e=>{
   const occupied=ss.find(s=>s.occupied.includes(e.id)),reserved=ss.find(s=>s.reserved.includes(e.id));
   return {id:e.id,a:e.a,b:e.b,km0:base.nodes.get(e.a).km,km1:base.nodes.get(e.b).km,lengthM:e.length_m,section:e.direction_lock,state:occupied?"occupied":reserved?"reserved":"free",unit:occupied?.unit||reserved?.unit||null};
  });
 }
 return {...base,frame,mapPosition,actualTrip,signals,blocks,plan,setDelay(m){if(![0,5,10,20,120].includes(m))throw Error("Invalid delay");cycle(m);delay=m;frameKey=""},getDelay(){return delay}};
}
const RailDispatch={create:createRailDispatch};
if(typeof module!=='undefined')module.exports=RailDispatch;
