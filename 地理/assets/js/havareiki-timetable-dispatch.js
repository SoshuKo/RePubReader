// Dispatch on the existing physical roster and paths. Resource order is preserved.
// Each movement retains its original speed profile; only verified stationary gaps
// can absorb or add time. Reservations and physical trains share one time mapping.
const HavareikiTimetableDispatch=(()=>{
 const DAY=86400,step=30,eps=1e-6;
 function create(model,fleet){
  const c=model.control,roles=fleet.roles,jobs=fleet.jobs,byJob=new Map(jobs.map(j=>[j.id,j])),roleByJob=fleet.byTrip,ids=fleet.assignments(0),windows=new Map(jobs.map(j=>[j.id,[j.start,j.end]])),resources=[],constraints=new Map(),cache=new Map();
  const nominal=(t,day=0)=>model.frame(Math.max(0,Math.min(DAY-1e-7,t)),day);
  const at=(r,t)=>{const key=Math.round(t*1000)/1000;let a=cache.get(key);if(!a){a=new Map(nominal(key).map(s=>[s.unit,{tripId:s.tripId,speed:s.speed,track:s.track,p:s.p}]));cache.set(key,a)}return a.get(ids[r].unit)};
  const same=(a,b)=>!a&&!b||!!a&&!!b&&!a.tripId&&!b.tripId&&a.speed<eps&&b.speed<eps&&a.track===b.track&&Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])<eps;
  function resource(rs){
   const list=rs.filter(r=>byJob.has(r.trip)&&Number.isFinite(r.enter)&&Number.isFinite(r.release)&&r.release>r.enter).sort((a,b)=>a.enter-b.enter||a.release-b.release);
   for(const r of list){const w=windows.get(r.trip);w[0]=Math.min(w[0],r.enter);w[1]=Math.max(w[1],r.release)}
   if(list.length>1)resources.push(list);
  }
  const shared=new Map();for(const b of c.blocks){if(b.shared){const key=b.id.split("-").slice(0,2).join("-")+":"+Math.min(b.entry,b.exit)+":"+Math.max(b.entry,b.exit);if(!shared.has(key))shared.set(key,[]);shared.get(key).push(...b.reservations)}else resource(b.reservations)}
  for(const rs of shared.values())resource(rs);
  for(const s of c.stationSignals||[])resource(s.routes.map(r=>({trip:r.trip,enter:r.start,release:r.end})));
  // Yard routes use the same shared physical throat; only originally non-overlapping
  // reservations are ordered here. Parallel simultaneous movements stay parallel.
  const yards=new Map();for(const r of c.routes||[]){if(!byJob.has(r.trip))continue;const w=windows.get(r.trip);w[0]=Math.min(w[0],r.start);w[1]=Math.max(w[1],r.end);if(!yards.has(r.name))yards.set(r.name,[]);yards.get(r.name).push({trip:r.trip,enter:r.start,release:r.end})}
  for(const rs of yards.values())resource(rs);
  function edge(a,b,gap){if(a===b)return;const key=a+"\0"+b;const old=constraints.get(key);if(!old||gap<old.gap)constraints.set(key,{a,b,gap})}
  // Preserve the published order and existing headway, allowing only unused slack.
  for(const rs of resources)for(let i=0;i<rs.length;i++){const a=rs[i];for(let j=i+1;j<rs.length;j++){const b=rs[j];if(b.trip!==a.trip&&b.enter>=a.release-eps){edge(a.trip,b.trip,Math.max(0,b.enter-a.release));break}}}
  const anchors=new Map();
  function gap(r,a,b){
   if(b-a<2)return null;
   // Nominal parked state must be unchanged throughout the compression interval.
   const center=(a+b)/2,base=at(r,center);if(base&&(base.tripId||base.speed>eps))return null;
   let l=center,h=center;
   for(let t=center-60;t>a;t-=60){if(!same(base,at(r,t)))break;l=t}
   for(let t=center+60;t<b;t+=60){if(!same(base,at(r,t)))break;h=t}
   if(same(base,at(r,a))&&l-a<60)l=a;
   if(same(base,at(r,b))&&b-h<60)h=b;
   l+=1;h-=1;
   if(h-l<2)return null;
   for(const t of [l,(l+center)/2,center,(center+h)/2,h])if(!same(base,at(r,t)))return null;
   return [l,h];
  }
  for(const r of roles){const a=[];for(let i=1;i<r.jobs.length;i++){const p=r.jobs[i-1],q=r.jobs[i],g=gap(r.index,Math.max(p.end,windows.get(p.id)[1])+1,Math.min(q.start,windows.get(q.id)[0])-1);a.push(g);edge(p.id,q.id,g?Math.max(0,g[1]-g[0]-60):0);if(!g)edge(q.id,p.id,0)}
   const first=r.jobs[0],last=r.jobs.at(-1),start=gap(r.index,0,Math.min(first.start,windows.get(first.id)[0])-1),end=gap(r.index,Math.max(last.end,windows.get(last.id)[1])+1,DAY-1);
   anchors.set(r.index,{start,a,end});
  }cache.clear();
  function solve(request,extra=[]){
   const delay=new Map(jobs.map(j=>[j.id,0]));for(const [id,seconds] of Object.entries(request)){if(!byJob.has(id)||!Number.isFinite(seconds)||seconds<0||seconds>3600)throw Error("Invalid delay "+id);delay.set(id,seconds)}
   const edges=[...constraints.values(),...extra];let changes=true,round=0;
   while(changes&&round++<=jobs.length){changes=false;for(const {a,b,gap} of edges){const n=Math.max(0,delay.get(a)-gap);if(n>delay.get(b)+eps){delay.set(b,n);changes=true}}}
   if(changes)throw Error("Dispatch constraint cycle");
   const timelines=new Map();
   for(const r of roles){const a=anchors.get(r.index),ds=r.jobs.map(j=>delay.get(j.id)),pieces=[];if(ds.every(d=>d<eps))continue;
    function add(l,h,d0,d1){if(h<=l||h+d1<=l+d0+eps)throw Error("No stationary recovery interval "+r.index);pieces.push({l,h,d0,d1,A:l+d0,B:h+d1})}
    if(ds[0]>eps){if(!a.start)throw Error("No departure hold "+r.index);add(...a.start,0,ds[0])}
    for(let i=1;i<ds.length;i++)if(Math.abs(ds[i]-ds[i-1])>eps){if(!a.a[i-1])throw Error("No turnback hold "+r.index);add(...a.a[i-1],ds[i-1],ds[i])}
    const last=ds.at(-1);if(last>eps){if(!a.end||a.end[1]-a.end[0]<=last+1)throw Error("Overnight recovery insufficient "+r.index+" "+last);add(...a.end,last,0)}
    timelines.set(r.index,pieces);
   }
   return {delay,timelines,request,round,affected:[...delay].filter(([_,d])=>d>eps).length,maxDelay:Math.max(...delay.values())};
  }
  function real(plan,role,t){let d=0;for(const p of plan.timelines.get(role)||[]){if(t<p.l)return t+d;if(t<=p.h)return p.A+(t-p.l)/(p.h-p.l)*(p.B-p.A);d=p.d1}return t+d}
  function reference(plan,role,t){let d=0;for(const p of plan.timelines.get(role)||[]){if(t<p.A)return t-d;if(t<=p.B)return p.l+(t-p.A)/(p.B-p.A)*(p.h-p.l);d=p.d1}return t-d}
  function interval(plan,id,a,b){const r=roleByJob.get(id);return r===undefined?[a,b]:[real(plan,r,a),real(plan,r,b)]}
  function frame(plan,t,day,source=nominal){const raw=source(t,day);if(!plan.timelines.size)return raw;const assign=fleet.assignments(day),byUnit=new Map(assign.map(r=>[r.unit,r.index])),frames=new Map([[t,new Map(raw.map(s=>[s.unit,s]))]]),out=raw.filter(s=>!plan.timelines.has(byUnit.get(s.unit)));
   for(const r of assign){if(!plan.timelines.has(r.index))continue;const tau=reference(plan,r.index,t);if(!frames.has(tau))frames.set(tau,new Map(source(tau,day).map(s=>[s.unit,s])));const s=frames.get(tau).get(r.unit);if(s)out.push({...s,delaySeconds:Math.max(0,t-tau),waitReason:!s.tripId&&t-tau>eps?"運転整理・発車待ち":null})}
   return out;
  }
  return {solve,interval,frame,reference,real,anchors,windows,constraints,roleByJob};
 }
 function extend(model,fleet,vehicle,trips){
  const incident=model.dispatch,c=model.control;if(!incident||!c?.bindDispatch)return model;
  let planner=null,plan=null,revision=0,mode="normal",frameKey="",cached=null,powerKey="",loads=null;
  const chosen="hav-local-down-310",tripById=new Map(trips.map(t=>[t.id,t])),nominal=model.frame;
  function prepare(request){if(!planner)planner=create(model,fleet);return planner.solve(request)}
  function setScenario(value,request){
   if(value==="hvR01"){plan=null;incident.setEnabled(true)}
   else if(value==="normal"){incident.setEnabled(false);plan=null}
   else {
    incident.setEnabled(false);
    const seconds={delay5:300,delay10:600,delay20:1200}[value];
    if(!seconds&&value!=="custom")throw Error("Invalid scenario");
    plan=prepare(request||{[chosen]:seconds});
   }
   mode=value;revision++;frameKey="";powerKey="";return plan;
  }
  const enabled=()=>mode!=="normal",active=t=>!!plan||incident.active(t),affected=id=>plan?plan.delay.get(id)>1e-6:incident.enabled()&&id===incident.trip;
  function frame(t,day=0){
   if(!plan)return model.frame(t,day);
   const key=revision+":"+day+":"+t;if(key!==frameKey){frameKey=key;cached=planner.frame(plan,t,day)}return cached;
  }
  function interval(id,a,b){return plan?planner.interval(plan,id,a,b):incident.interval(id,a,b)}
  function referenceTime(id,t){const role=fleet.byTrip.get(id);return plan&&role!==undefined?planner.reference(plan,role,t):t}
  function actualTrip(trip){if(!plan||!fleet.byTrip.has(trip.id))return trip;
   const role=fleet.byTrip.get(trip.id),delay0=model.operatingDelay?.(trip)||fleet.jobs.find(j=>j.id===trip.id)?.delay||0;
   return {...trip,events:trip.events.map(e=>({...e,arr:planner.real(plan,role,e.arr*60+delay0)/60,dep:planner.real(plan,role,e.dep*60+delay0)/60}))};
  }
  function mapPosition(day,t,trip){if(!plan)return model.mapPosition(day,t,trip);
   const tau=referenceTime(trip.id,t),p=model.mapPosition(day,tau,trip);
   if(!p)return null;return {...p,delaySeconds:Math.max(0,t-tau)};
  }
  function mapReturn(t,day=0){if(!plan)return model.mapReturn(t,day);const tau=referenceTime(incident.trip,t),r=model.mapReturn(tau,day);return r?{...r,delaySeconds:Math.max(0,t-tau)}:null}
  function replayDetail(day,t,source){return plan?planner.frame(plan,t,day,source):source(t,day)}
  // Actual coincident demand estimate for delayed KLV-9 movements.  The same
  // vehicle mass, rolling resistance, grade, acceleration and 120 kW auxiliaries
  // are used in each electrical district; no unearned regeneration credit.
  function liveSupply(t,day,x,y){
   if(!plan)return c.liveSupply(t,day,x,y);
   const d=c.districtAt(x,y),sec=Math.floor(t),key=revision+":"+day+":"+sec;
   if(key!==powerKey){powerKey=key;loads=new Map();const prev=new Map(frame(Math.max(0,sec-1),day).map(s=>[s.unit,s]));
    for(const s of frame(sec,day)){if(!fleet.units.some(u=>u.id===s.unit)&&!fleet.reserves.some(u=>u.id===s.unit))continue;
     const p=prev.get(s.unit),v=s.speed/3.6,a=p?Math.max(-vehicle.brake_m_s2,Math.min(vehicle.accel_m_s2,(s.speed-p.speed)/3.6)):0,dx=p?Math.abs(s.p[0]-p.p[0]):0,grade=dx>.1?(model.elevation(s.p[0],s.p[1])-model.elevation(p.p[0],p.p[1]))/dx:0;
     const q=c.districtAt(s.p[0],s.p[1]),kw=Math.max(0,vehicle.loaded_mass_t*(a+9.81*(vehicle.rolling_resistance_permille/1000+grade))*v)/.9+120;
     loads.set(q.id,(loads.get(q.id)||0)+kw);
    }
   }
   const kw=loads.get(d.id)||0;return {district:d.id,kw,installedKw:d.installedKw,nMinusOneKw:d.nMinusOneKw,marginKw:d.nMinusOneKw-kw,...c.voltageAt(d,kw)};
  }
  const dispatch={...incident,setScenario,setEnabled:value=>setScenario(value?"hvR01":"normal"),enabled,active,affected,revision:()=>revision,interval,frame,closed:(id,t)=>mode==="hvR01"&&incident.closed(id,t),mode:()=>mode,plan:()=>plan,referenceTime,actualTrip,replayDetail,unitForTrip:(day,id)=>fleet.unitFor(day,id),summary:()=>plan?{affected:plan.affected,maxDelay:plan.maxDelay,requested:plan.request}:null,state:(t,day)=>plan?null:incident.state(t,day)};
  c.bindDispatch(dispatch);
  return {...model,frame,mapPosition,mapReturn,actualTrip,dispatch,control:{...c,liveSupply}};
 }
 return {create,extend};
})();if(typeof module!=="undefined")module.exports=HavareikiTimetableDispatch;
