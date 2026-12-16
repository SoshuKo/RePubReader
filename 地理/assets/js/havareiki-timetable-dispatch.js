// Dispatch on the existing physical roster and paths. Resource order is preserved.
// Each movement retains its original speed profile; only verified stationary gaps
// can absorb or add time. Reservations and physical trains share one time mapping.
const HavareikiTimetableDispatch=(()=>{
 const DAY=86400,step=30,eps=1e-6;
 function create(model,fleet,trips=[]){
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
  for(const pair of c.maridiaProtection||[])resource(pair);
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
  function real(plan,role,t,latest=false){let d=0;for(const p of plan.timelines.get(role)||[]){if(t<p.l)return t+d;if(t<=p.h){if(p.exercise){let a=p.A,b=p.B;for(let i=0;i<44;i++){const m=(a+b)/2;const q=p.exercise.sample(m).tau;if(q<t||latest&&q===t)a=m;else b=m}return (a+b)/2}return p.A+(t-p.l)/(p.h-p.l)*(p.B-p.A)}d=p.d1}return t+d}
  function reference(plan,role,t){let d=0;for(const p of plan.timelines.get(role)||[]){if(t<p.A)return t-d;if(t<=p.B)return p.exercise?p.exercise.sample(t).tau:p.l+(t-p.A)/(p.B-p.A)*(p.h-p.l);d=p.d1}return t-d}
  function interval(plan,id,a,b){const r=roleByJob.get(id);return r===undefined?[a,b]:[real(plan,r,a),real(plan,r,b,true)]}
  function frame(plan,t,day,source=nominal){const raw=source(t,day);if(!plan.timelines.size)return raw;const assign=fleet.assignments(day),byUnit=new Map(assign.map(r=>[r.unit,r.index])),frames=new Map([[t,new Map(raw.map(s=>[s.unit,s]))]]),out=raw.filter(s=>!plan.timelines.has(byUnit.get(s.unit)));
   for(const r of assign){if(!plan.timelines.has(r.index))continue;const tau=reference(plan,r.index,t);if(!frames.has(tau))frames.set(tau,new Map(source(tau,day).map(s=>[s.unit,s])));const s=frames.get(tau).get(r.unit);const ex=plan.timelines.get(r.index)?.find(p=>p.exercise&&t>=p.A&&t<p.B)?.exercise,q=ex?.sample(t);if(s)out.push({...s,...(q?{speed:s.speed*q.ratio,atsPhase:q.phase,status:({approach:"停止信号接近",brake:"ATS制動",hold:"停止信号待ち",restart:"再加速"})[q.phase]}:{}),delaySeconds:Math.max(0,t-tau),waitReason:s.speed<eps&&t-tau>eps?(s.tripId?"運転整理・駅停車延長":"運転整理・発車待ち"):null})}
   return out;
  }
  function validate(plan){
   let count=0;
   for(const rs of resources){
    const timed=rs.map(r=>({r,actual:interval(plan,r.trip,r.enter,r.release)}));
    for(let i=0;i<timed.length;i++){
     const a=timed[i];if(a.actual[0]<-eps||a.actual[1]>DAY+eps||a.actual[1]<a.actual[0]-eps)throw Error("運用時刻範囲外 "+a.r.trip);
     for(let j=i+1;j<timed.length;j++){const b=timed[j];if(a.r.trip===b.r.trip||b.r.enter<a.r.release-eps)continue;count++;if(b.actual[0]<a.actual[1]-1e-5)throw Error("進路競合 "+a.r.trip+" / "+b.r.trip)}
    }
   }
   return count;
  }
  // Section-level timetable solver. Each node is a movement between two
  // verified stationary intervals. Edges are actual resource release/entry
  // times. Delays can be absorbed at a turnback, but never by speeding up.
  let sectionModel=null;
  function sections(){
   if(sectionModel)return sectionModel;
   const tripMap=new Map(trips.map(t=>[t.id,t])),byRole=new Map(),byStop=new Map(),byEntry=new Map(),edgeMap=new Map(),nodes=[];
   function addEdge(a,b,slack){if(a===b)return;const key=a+":"+b,old=edgeMap.get(key);if(!old||slack<old.slack)edgeMap.set(key,{a,b,slack})}
   for(const r of roles){
    const a=anchors.get(r.index),gaps=[];
    if(a.start)gaps.push({l:a.start[0],h:a.start[1],min:1,kind:"start"});
    for(let i=0;i<r.jobs.length;i++){
     const j=r.jobs[i],tr=tripMap.get(j.id);
     for(const [k,e] of (tr?.events||[]).entries()){
      if(!e.stop||k===0||k===tr.events.length-1||e.dep-e.arr<.12)continue;
      const l=e.arr*60+j.delay+1,h=e.dep*60+j.delay-1;
      const q=at(r.index,l),v=at(r.index,h),mid=at(r.index,(l+h)/2);
      if(!q||!v||!mid||q.tripId!==j.id||v.tripId!==j.id||mid.tripId!==j.id||[q,v,mid].some(x=>x.speed>eps||x.track!==q.track||Math.hypot(x.p[0]-q.p[0],x.p[1]-q.p[1])>eps)){
       // Boundary entry interval: an Alinar train is not rendered in the
       // trunk scene while dwelling at Ira Central (it is in the KIRT
       // scene), so the stationary check above cannot verify the dwell.
       // Register the scheduled dwell as an entry interval so a delay
       // incurred outside the trunk can seed the departure from Ira
       // without shifting the Dulabay departure or the approach.
       if(j.id.startsWith("alinar-")&&e.code==="05")
        gaps.push({l,h,min:h-l,kind:"entry",trip:j.id,code:e.code});
       continue;
      }
      gaps.push({l,h,min:h-l,kind:"station",trip:j.id,code:e.code});
     }
     if(i<a.a.length&&a.a[i])gaps.push({l:a.a[i][0],h:a.a[i][1],min:Math.min(60,a.a[i][1]-a.a[i][0]),kind:"turn"});
    }
    if(a.end)gaps.push({l:a.end[0],h:a.end[1],min:1,kind:"end"});
    gaps.sort((x,y)=>x.l-y.l);
    for(let i=0;i<gaps.length;i++)if(i&&gaps[i].l<gaps[i-1].h)throw Error("Overlapping stationary intervals");
    const ns=Array.from({length:gaps.length+1},(_,i)=>{const id=nodes.length;nodes.push({id,role:r.index,fixed:i===0||i===gaps.length});return id});
    for(const [i,g] of gaps.entries()){g.a=ns[i];g.b=ns[i+1];addEdge(g.a,g.b,g.h-g.l-g.min);if(g.kind==="station")byStop.set(g.trip+"|"+g.code,g);else if(g.kind==="entry")byEntry.set(g.trip+"|"+g.code,g)}
    byRole.set(r.index,{gaps,ns});
   }
   function nodeAt(role,t,isRelease){const z=byRole.get(role);let i=0;for(const g of z.gaps){if(t<=g.l)return z.ns[i];if(t<g.h)return z.ns[i+(isRelease?1:0)];i++}return z.ns[i]}
   // At a reservation boundary inside a stationary interval use a conservative
   // entry bound (earliest) and release bound (latest).
   for(const rs of resources)for(let i=0;i<rs.length;i++){const a=rs[i];for(let j=i+1;j<rs.length;j++){const b=rs[j];if(a.trip===b.trip||b.enter<a.release-eps)continue;addEdge(nodeAt(roleByJob.get(a.trip),a.release,true),nodeAt(roleByJob.get(b.trip),b.enter,false),Math.max(0,b.enter-a.release))}}
   cache.clear();sectionModel={byRole,byStop,byEntry,edges:[...edgeMap.values()],nodes,nodeAt};return sectionModel;
  }
  function stationOptions(){return [...sections().byStop.values()].map(g=>({id:g.trip,code:g.code,arr:g.l-1,dep:g.h+1}))}
  // Section solver with three seed kinds, all in scheduled order:
  //  holds   - dwell extension at a verified station stop;
  //  entries - absolute departure delay at a boundary entry interval
  //            (delay incurred outside the trunk; earlier running and
  //            the originating departure stay on schedule);
  //  jobSeeds- departure delay of a whole job, seeded after its
  //            preceding stationary interval.
  function solveSections({holds=[],entries=[],jobSeeds={}}={}){
   const z=sections(),extra=[],seeds=[];
   for(const h of holds){
    if(!Number.isFinite(h.seconds)||h.seconds<=0||h.seconds>1800)throw Error("停車延長は1秒〜30分");
    const g=z.byStop.get(h.id+"|"+h.code);if(!g)throw Error("既存の停車時間を確認できません");
    extra.push({a:g.a,b:g.b,slack:-h.seconds});seeds.push([g.b,h.seconds]);
   }
   const entryDelays=new Map();
   for(const e of entries){
    if(!Number.isFinite(e.seconds)||e.seconds<=0||e.seconds>7200)throw Error("進入遅延は1秒〜120分");
    const g=z.byEntry.get(e.id+"|"+e.code);if(!g)throw Error("進入区間を確認できません: "+e.id);
    seeds.push([g.b,e.seconds]);
    entryDelays.set(e.id,Math.max(entryDelays.get(e.id)||0,e.seconds));
   }
   for(const [id,seconds] of Object.entries(jobSeeds)){
    if(!byJob.has(id)||!Number.isFinite(seconds)||seconds<=0||seconds>3600)throw Error("Invalid delay "+id);
    seeds.push([z.nodeAt(roleByJob.get(id),byJob.get(id).start,true),seconds]);
   }
   const ds=new Float64Array(z.nodes.length),queue=[],queued=new Set(),adj=new Map();
   for(const e of [...z.edges,...extra]){if(!adj.has(e.a))adj.set(e.a,[]);adj.get(e.a).push(e)}
   function put(n,d){if(d<=ds[n]+eps)return;if(z.nodes[n].fixed)throw Error("当日編成循環内で回復できません");if(d>7200)throw Error("運転整理の許容範囲を超えます");ds[n]=d;if(!queued.has(n)){queued.add(n);queue.push(n)}}
   for(const [n,d] of seeds)put(n,d);
   let count=0;
   for(let i=0;i<queue.length;i++){const n=queue[i];queued.delete(n);if(++count>z.nodes.length*100)throw Error("進路制約が収束しません");for(const e of adj.get(n)||[])put(e.b,ds[n]-e.slack)}
   const timelines=new Map();for(const [role,{gaps}] of z.byRole){const ps=[];for(const g of gaps){const d0=ds[g.a],d1=ds[g.b];if(Math.abs(d0-d1)<eps)continue;const A=g.l+d0,B=g.h+d1;if(B<=A)throw Error("停車間隔不足");ps.push({l:g.l,h:g.h,A,B,d0,d1})}if(ps.length)timelines.set(role,ps)}
   const plan={timelines,delay:new Map(),request:{...jobSeeds},entryDelays,
    stationHold:holds.length?{...holds[0],arr:z.byStop.get(holds[0].id+"|"+holds[0].code).l-1,dep:z.byStop.get(holds[0].id+"|"+holds[0].code).h+1}:null,
    maxDelay:Math.max(0,...ds),affected:0};
   for(const j of jobs){const r=roleByJob.get(j.id),d=Math.max(real(plan,r,j.start)-j.start,real(plan,r,j.end)-j.end);plan.delay.set(j.id,Math.max(0,d));if(d>eps)plan.affected++}
   return plan;
  }
  function solveStation(id,code,seconds){
   const plan=solveSections({holds:[{id,code,seconds}]});
   plan.request={[id]:seconds};
   return plan;
  }
  return {solve,interval,frame,reference,real,anchors,windows,constraints,roleByJob,validate,stationOptions,solveStation,solveSections};
 }
 // A passenger signal-stop exercise using the actual train path and physical
 // braking/restart integration. The stopped interval is 120 seconds; the
 // downstream timetable is recalculated rather than moving the train abruptly.
 function passengerExercise(model,fleet,vehicle,id="border-down-360",onset=22000,hold=120){
  const c=model.control,unit=fleet.unitFor(0,id),target=t=>model.frame(t,0).find(s=>s.unit===unit),init=target(onset),dt=.25,guard=12;
  if(init?.tripId!==id||init.speed<=0)throw Error("走行中の列車を指定してください");
  const probe=target(onset+1),dir=Math.sign(probe.p[0]-init.p[0]),v0=init.speed/3.6,half=vehicle.cars_per_unit*vehicle.length_m/2,front=init.p[0]+dir*half;
  const fault=c.blocks.filter(b=>!b.locked&&b.dir===dir&&!b.urban&&b.reservations.some(r=>r.trip===id)&&dir*(b.entry-front)>=650&&dir*(b.entry-front)<=1200).sort((a,b)=>dir*(a.entry-b.entry))[0];
  if(!fault)throw Error("停止試験用の連続本線閉塞がありません");
  let t=onset,tau=onset,st={x:init.p[0],speed:init.speed,dir},stop=null,clear=Infinity,phase="approach";
  const points=[{t,tau,v:v0,x:st.x,phase}],brake=Math.max(.15,vehicle.brake_m_s2-9.81*Math.max(20,model.spec.vertical.maxGradePermille||0)/1000);
  for(let i=0;i<4000;i++){
   const q=target(tau);
   if(!q||q.tripId!==id||Math.abs(q.speed-init.speed)>1e-6||Math.abs(q.p[0]-st.x)>1e-5||Math.abs(q.p[1]-init.p[1])>1e-6)throw Error("一定速度本線区間を外れました");
   const states=model.frame(t,0).filter(s=>s.unit!==unit).concat({...q,speed:st.speed}),closed=t<clear;
   const a=c.movementAuthority({trip:id,unit,x:st.x,y:init.p[1],speed:st.speed,dir,t,states,faults:closed?[fault.id]:[]});
   if(!a.covered)throw Error("進路未確定");
   let n;
   if(closed){
    const permitted=Math.min(a.permitted,Math.max(0,-brake*2+Math.sqrt((brake*2)**2+2*brake*Math.max(0,a.distance-guard-v0*dt)))*3.6);
    n=c.atsStep(st,{...a,permitted,brake:st.latched||st.speed>permitted+1e-7},dt);
    if(n.overrun||dir*(fault.entry-(n.x+dir*half))<0)throw Error("停止位置超過");
    phase=n.stopped?"hold":n.latched?"brake":"approach";if(n.stopped&&stop===null){stop=t+dt;clear=stop+hold}
   }else{
    const v=st.speed/3.6,v1=Math.min(v0,v+.4*dt),ramp=(v1-v)/.4,dist=(v+v1)*ramp/2+v1*(dt-ramp);
    if(dist>a.distance||v1*3.6>a.permitted+1e-6)throw Error("進路未開通");
    n={x:st.x+dir*dist,speed:v1*3.6,dir};phase="restart";
   }
   tau+=dir*(n.x-st.x)/v0;t+=dt;st=n;points.push({t,tau,v:st.speed/3.6,x:st.x,phase});if(t>=clear&&Math.abs(st.speed/3.6-v0)<1e-8)break;
  }
  const last=points.at(-1),delay=last.t-last.tau;
  if(stop===null||t<clear||Math.abs(st.speed/3.6-v0)>1e-7||delay<=0)throw Error("停止試験未完了");
  function sample(t){
   const i=Math.max(0,Math.min(points.length-2,Math.floor((t-onset)/dt))),a=points[i],b=points[i+1],h=b.t-a.t,u=Math.max(0,Math.min(1,(t-a.t)/h));
   return {tau:a.tau+(b.tau-a.tau)*(3*u*u-2*u*u*u)+h*(a.v/v0*(u-2*u*u+u*u*u)+b.v/v0*(u*u*u-u*u)),ratio:Math.max(0,(b.tau-a.tau)/h*(6*u-6*u*u)+a.v/v0*(1-4*u+3*u*u)+b.v/v0*(3*u*u-2*u)),phase:b.phase};
  }
  return {id,role:fleet.byTrip.get(id),onset,end:last.t,refEnd:last.tau,delay,stop,clear,fault:fault.id,faultX:fault.entry,stopX:points.find(p=>p.phase==="hold").x,dir,half,points,sample};
 }
 function extend(model,fleet,vehicle,trips){
  const incident=model.dispatch,c=model.control;if(!incident||!c?.bindDispatch)return model;
  let exercise=null,planner=null,plan=null,revision=0,mode="normal",frameKey="",cached=null,powerKey="",loads=null;
  // Entry delays seeded from outside the trunk (Alinar trains delayed
  // on KIRT/coast/KMRT).  They persist across trunk scenario changes
  // until the coordinator replaces them, so neither UI can silently
  // drop the other system's delay.
  let entryDelays=[],scenarioRequest=null;
  const chosen="hav-local-down-310",tripById=new Map(trips.map(t=>[t.id,t])),nominal=model.frame;
  function prepare(request){if(!planner)planner=create(model,fleet,trips);return planner.solve(request)}
  function sectionsPlan(spec){if(!planner)planner=create(model,fleet,trips);return planner.solveSections(spec)}
  function mergeEntryPlan(base){
   if(!entryDelays.length)return base;
   const entry=sectionsPlan({entries:entryDelays});
   if(!base)return entry;
   const timelines=new Map();
   for(const src of [base,entry])for(const [role,pieces] of src.timelines){
    const list=[...(timelines.get(role)||[]),...pieces].sort((a,b)=>a.l-b.l);
    timelines.set(role,list);
   }
   const delay=new Map();
   for(const j of fleet.jobs)delay.set(j.id,Math.max(base.delay.get(j.id)||0,entry.delay.get(j.id)||0));
   return {...base,timelines,delay,entryDelays:entry.entryDelays,
    maxDelay:Math.max(base.maxDelay,entry.maxDelay),
    affected:[...delay.values()].filter(d=>d>1e-6).length};
  }
  function setScenario(value,request,entries){
   const prevEntries=entryDelays;
   if(entries!==undefined)entryDelays=entries;
   let newExercise=null,newPlan=null;
   try{
   if(value==="hvR01"){newPlan=mergeEntryPlan(null)}
   else if(value==="normal"){newPlan=mergeEntryPlan(null)}
   else if(value==="stationHold"){
    newPlan=entryDelays.length
     ?sectionsPlan({holds:[{id:request?.id,code:request?.code,seconds:request?.seconds}],entries:entryDelays})
     :(()=>{if(!planner)planner=create(model,fleet,trips);return planner.solveStation(request?.id,request?.code,request?.seconds)})();
   }else if(value==="passengerStop"){
    newExercise=passengerExercise(model,fleet,vehicle,request?.id,request?.onset,request?.hold);newPlan=prepare({[newExercise.id]:newExercise.delay});
    const e=newExercise,ps=newPlan.timelines.get(e.role);const k=ps.findIndex(p=>p.h<e.onset&&Math.abs(p.d0)<1e-6&&Math.abs(p.d1-e.delay)<1e-6&&p.B<=e.onset+e.delay);if(k<0||Math.abs(newPlan.delay.get(e.id)-e.delay)>1e-6)throw Error("停止試験の前後運用を確保できません");ps.splice(k,1,{l:e.onset,h:e.refEnd,d0:0,d1:e.delay,A:e.onset,B:e.end,exercise:e});
    newPlan=mergeEntryPlan(newPlan);
   }else {
    const seconds={delay5:300,delay10:600,delay20:1200}[value];
    if(!seconds&&value!=="custom")throw Error("Invalid scenario");
    if(value==="custom"&&(!request||!Object.keys(request).length))throw Error("遅延対象を指定してください");
    const jobSeeds=request||{[chosen]:seconds};
    newPlan=entryDelays.length?sectionsPlan({jobSeeds,entries:entryDelays}):prepare(jobSeeds);
    if(entryDelays.length)newPlan.request=jobSeeds;
   }
   if(newPlan){if(!planner)planner=create(model,fleet,trips);newPlan.verifiedIntervals=planner.validate(newPlan)}
   exercise=newExercise;plan=newPlan;mode=value;scenarioRequest=request||null;
   incident.setEnabled(value==="hvR01");
   revision++;frameKey="";powerKey="";return plan;
   }catch(error){entryDelays=prevEntries;throw error}
  }
  function setEntryDelays(entries){
   return setScenario(mode,scenarioRequest,entries);
  }
  // Actual departure delay (seconds) of a trip at one station under the
  // current plan; the coordinator seeds the next system from this.
  function delayAtStation(id,code){
   const trip=tripById.get(id),ev=trip?.events.find(e=>e.code===code);
   if(!trip||!ev)return 0;
   const actual=actualTrip(trip).events.find(e=>e.code===code);
   return Math.max(0,Math.round((actual.dep-ev.dep)*60));
  }
  const enabled=()=>mode!=="normal",active=t=>!!plan||incident.active(t),affected=id=>plan?plan.delay.get(id)>1e-6:incident.enabled()&&id===incident.trip;
  function frame(t,day=0){
   if(!plan)return model.frame(t,day);
   const key=revision+":"+day+":"+t;if(key!==frameKey){frameKey=key;cached=planner.frame(plan,t,day)}return cached;
  }
  function interval(id,a,b){return plan?planner.interval(plan,id,a,b):incident.interval(id,a,b)}
  function referenceTime(id,t){const role=fleet.byTrip.get(id);return plan&&role!==undefined?planner.reference(plan,role,t):t}
  function actualTrip(trip){const adjusted=model.maridiaArrival?.(trip)||trip;if(!plan||!fleet.byTrip.has(trip.id))return adjusted;
   const role=fleet.byTrip.get(trip.id),delay0=model.operatingDelay?.(trip)||fleet.jobs.find(j=>j.id===trip.id)?.delay||0;
   const entry=plan.entryDelays?.get(trip.id)||0;
   return {...adjusted,events:adjusted.events.map(e=>{
    let arr=planner.real(plan,role,e.arr*60+delay0)/60;
    const dep=planner.real(plan,role,e.dep*60+delay0)/60;
    // An entry delay was incurred before Ira Central, so the arrival
    // there is delayed as well; the section timeline only stretches
    // the dwell because the train is rendered by the KIRT scene then.
    if(entry&&e.code==="05")arr=Math.max(arr,e.arr+entry/60);
    return {...e,arr,dep};
   })};
  }
  function mapPosition(day,t,trip){if(!plan)return model.mapPosition(day,t,trip);
   const tau=referenceTime(trip.id,t),p=model.mapPosition(day,tau,trip);
   if(!p)return null;const s=frame(t,day).find(s=>s.tripId===trip.id);return {...p,...(s?{speed:s.speed,atsPhase:s.atsPhase,status:s.status}:{}),delaySeconds:Math.max(0,t-tau)};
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
  const dispatch={...incident,setScenario,setEntryDelays,delayAtStation,entryDelays:()=>entryDelays.map(e=>({...e})),setEnabled:value=>setScenario(value?"hvR01":"normal"),enabled,active,affected,revision:()=>revision,interval,frame,closed:(id,t)=>mode==="hvR01"&&incident.closed(id,t)||!!exercise&&id===exercise.fault&&t>=exercise.onset&&t<exercise.clear,mode:()=>mode,plan:()=>plan,referenceTime,actualTrip,replayDetail,unitForTrip:(day,id)=>fleet.unitFor(day,id),jobs:()=>fleet.jobs.map(j=>({...j})),roster:(day,t)=>{const states=frame(t,day),byUnit=new Map(states.map(s=>[s.unit,s])),byTrip=new Map(trips.map(q=>[q.id,q]));return fleet.assignments(day).map(r=>{const s=byUnit.get(r.unit),time=j=>plan?planner.interval(plan,j.id,j.start,j.end):[j.start,j.end],current=r.jobs.find(j=>{const [a,b]=time(j);return t>=a&&t<b}),next=r.jobs.find(j=>time(j)[0]>t),prev=r.jobs.filter(j=>time(j)[1]<=t).at(-1),station=fleet.stationNames[prev?.to||r.initial]||prev?.to||r.initial;const ext=current&&byTrip.get(current.id),offLine=ext&&!s?ext.events.some(e=>!model.stations.some(st=>st.code===e.code)):false;return {unit:r.unit,trip:s?.tripId||current?.id||null,track:s?.track||station,status:s?.status||s?.transferStatus||(offLine?"幹線情景範囲外":current?"位置未収録":station+"・位置未収録"),speed:s?.speed??null,delay:s?.delaySeconds??null,next:next?.id||null,nextDeparture:next?time(next)[0]:null,waitReason:s?.waitReason||null}}).concat(fleet.reserves.map(r=>{const s=byUnit.get(r.id);return {unit:r.id,trip:null,track:s?.track||r.track||fleet.stationNames[r.station],status:s?.status||s?.transferStatus||"予備・位置未収録",speed:s?.speed??null,delay:null,next:null,nextDeparture:null}}))},stationOptions:()=>{const was=incident.enabled();try{if(was)incident.setEnabled(false);if(!planner)planner=create(model,fleet,trips);return planner.stationOptions()}finally{if(was)incident.setEnabled(true)}},summary:()=>plan?{affected:plan.affected,maxDelay:plan.maxDelay,requested:plan.request,exercise,stationHold:plan.stationHold,entryDelays:plan.entryDelays?[...plan.entryDelays].map(([id,seconds])=>({id,seconds})):[]}:null,state:(t,day)=>exercise?{...exercise,unit:fleet.unitFor(day,exercise.id),phase:t<exercise.onset?"normal":t<exercise.end?exercise.sample(t).phase:"delayed",speed:frame(t,day).find(s=>s.tripId===exercise.id)?.speed||0,closed:t>=exercise.onset&&t<exercise.clear,delaySeconds:Math.max(0,t-referenceTime(exercise.id,t))}:mode==="hvR01"?incident.state(t,day):plan?null:incident.state(t,day)};
  c.bindDispatch(dispatch);
  return {...model,frame,mapPosition,mapReturn,actualTrip,dispatch,control:{...c,liveSupply}};
 }
 return {create,extend,passengerExercise};
})();if(typeof module!=="undefined")module.exports=HavareikiTimetableDispatch;
