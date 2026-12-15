// Deterministic, physically integrated incident replay on the existing domestic HV-R01 working.
// The published passenger timetable, normal-day motion, and physical 26-day cycle are never rewritten.
// A closed block is selected from the actual reserved alignment; a stopped train is never teleported.
const HavareikiDispatch=(()=>{
 const trip="HV-R01",onset=3600,closureSeconds=180,clear=onset+closureSeconds,recover=14400,dt=.25,guard=12,restartAccel=.4;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function extend(model,fleet,vehicle){
  const c=model.control;
  if(!c?.movementAuthority||!c.atsStep||!c.bindDispatch)return model;
  let plan=null,enabled=false,revision=0,frameKey="",cached=[];
  const unit=day=>fleet.unitFor(day,trip),target=(t,day)=>model.frame(t,day).find(s=>s.unit===unit(day));
  function prepare(){
   if(plan)return plan;
   const init=target(onset,0),dir=-1;
   if(init?.tripId!==trip||init.speed<=0)throw Error("HV-R01 is not running at incident time");
   const v0=init.speed/3.6,front=init.p[0]+dir*vehicle.cars_per_unit*vehicle.length_m/2;
   const fault=c.blocks.filter(b=>!b.locked&&b.dir===dir&&!b.urban&&b.reservations.some(r=>r.trip===trip)&&dir*(b.entry-front)>=650&&dir*(b.entry-front)<=1200).sort((a,b)=>dir*(a.entry-b.entry))[0];
   if(!fault)throw Error("No reserved block on the HV-R01 approach");
   // This incident is deliberately wholly inside a constant-speed section.
   // Integrate the physical ATS braking state, then reuse the exact existing
   // route at its corresponding continuous reference time (not a coordinate clamp).
   let t=onset,st={x:init.p[0],dir,speed:init.speed},tau=onset,phase="approach",stoppedAt=null,resumedAt=null;
   const points=[{t,tau,v:v0,phase,x:st.x}],brake=Math.max(.15,vehicle.brake_m_s2-9.81*Math.max(20,model.spec.vertical.maxGradePermille||0)/1000);
   const delayOf=(v,d)=>Math.max(0,-brake*2+Math.sqrt((brake*2)**2+2*brake*Math.max(0,d)));
   for(let n=0;n<4000;n++){
    const reference=target(tau,0);
    if(!reference||reference.tripId!==trip||Math.abs(reference.speed/3.6-v0)>1e-7||Math.abs(reference.p[0]-st.x)>1e-5||Math.abs(reference.p[1]-init.p[1])>1e-7)throw Error("Incident leaves audited constant-speed route");
    const states=model.frame(t,0).filter(s=>s.unit!==init.unit).concat({...reference,speed:st.speed});
    const faulted=t<clear,authority=c.movementAuthority({trip,unit:init.unit,x:st.x,y:init.p[1],speed:st.speed,dir,t,states,faults:faulted?[fault.id]:[]});
    if(!authority.covered)throw Error("Missing incident movement authority");
    let next;
    if(faulted){
     // Trigger before the worst-case two-second reaction curve, including
     // one sample of advance and a 12 m guard. The actual limit stays separate.
     const permitted=Math.min(authority.permitted,delayOf(st.speed/3.6,authority.distance-guard-v0*dt)*3.6);
     const requested=st.latched||st.speed>permitted+1e-7;
     next=c.atsStep(st,{...authority,permitted,brake:requested},dt);
     if(next.overrun||dir*(fault.entry-(next.x+dir*vehicle.cars_per_unit*vehicle.length_m/2))<0)throw Error("ATS stopping point overrun");
     phase=next.stopped?"hold":next.latched?"brake":"approach";
     if(next.stopped&&stoppedAt===null)stoppedAt=t+dt;
    }else{
     if(stoppedAt===null)throw Error("Fault cleared before complete stop");
     const v=st.speed/3.6,v1=Math.min(v0,v+restartAccel*dt),ramp=Math.min(dt,(v1-v)/restartAccel),dist=(v+v1)*ramp/2+v1*(dt-ramp);
     if(dist>authority.distance||v1*3.6>authority.permitted+1e-6)throw Error("Restart without authority");
     next={x:st.x+dir*dist,dir,speed:v1*3.6};phase="restart";
     if(resumedAt===null)resumedAt=t;
    }
    tau+=dir*(next.x-st.x)/v0;t+=dt;st=next;points.push({t,tau,v:st.speed/3.6,phase,x:st.x});
    if(t>=clear&&Math.abs(st.speed/3.6-v0)<1e-8)break;
   }
   const end=points.at(-1),delay=end.t-end.tau;
   if(stoppedAt===null||resumedAt===null||end.v<v0-1e-8||delay<=0||end.t>=recover)throw Error("Incident did not recover");
   const before=target(recover-delay,0),after=target(recover,0);
   if(!before||!after||before.tripId||after.tripId||before.speed!==0||after.speed!==0||Math.hypot(before.p[0]-after.p[0],before.p[1]-after.p[1])>1e-7||before.track!==after.track)throw Error("No parked recovery interval");
   for(let s=recover-delay;s<=recover;s+=1){const q=target(s,0);if(!q||q.tripId||q.speed!==0||q.track!==after.track||Math.hypot(q.p[0]-after.p[0],q.p[1]-after.p[1])>1e-7)throw Error("Recovery interval is not stationary")}
   plan={fault:fault.id,faultX:fault.entry,points,end:end.t,delay,stoppedAt,resumedAt,stopX:points.find(p=>p.phase==="hold").x,initialSpeed:v0*3.6,unitTrack:after.track};return plan;
  }
  function sample(t){
   const p=plan;if(!enabled||!p||t<onset||t>=recover)return {tau:t,phase:"normal",ratio:1};
   if(t>=p.end)return {tau:t-p.delay,phase:"delayed",ratio:1};
   const i=clamp(Math.floor((t-onset)/dt),0,p.points.length-2),a=p.points[i],b=p.points[i+1],h=b.t-a.t,u=clamp((t-a.t)/h,0,1),v0=p.initialSpeed/3.6;
   // Cubic Hermite interpolation uses position and velocity from the physical
   // integrator. It keeps the continuous RAF clock and velocity at boundaries.
   const tau=a.tau+(b.tau-a.tau)*(3*u*u-2*u*u*u)+h*(a.v/v0*(u-2*u*u+u*u*u)+b.v/v0*(u*u*u-u*u));
   const ratio=Math.max(0,(b.tau-a.tau)/h*(6*u-6*u*u)+a.v/v0*(1-4*u+3*u*u)+b.v/v0*(3*u*u-2*u));
   return {tau,ratio,phase:b.phase};
  }
  function realTime(t,latest=false){
   const p=plan;if(!enabled||!p||t<=onset||t>=recover)return t;
   if(t>=p.points.at(-1).tau)return Math.min(recover,t+p.delay);
   let l=onset,h=p.end;for(let i=0;i<48;i++){const m=(l+h)/2,v=sample(m).tau;if(v<t||latest&&v===t)l=m;else h=m}return (l+h)/2;
  }
  function interval(id,a,b){return id===trip&&enabled?[realTime(a),realTime(b,true)]:[a,b]}
  function frame(t,day=0){
   if(!enabled||!plan||t<onset||t>=recover)return model.frame(t,day);
   const key=revision+":"+day+":"+t;if(key===frameKey)return cached;
   const q=sample(t),id=unit(day),states=model.frame(t,day),s=target(q.tau,day);
   if(!s||!states.some(r=>r.unit===id))throw Error("Missing physical HV-R01 cycle unit");
   const status={approach:"閉塞故障・接近",brake:"ATS制動",hold:"停止信号待ち",restart:"進路開通・再加速",delayed:s.status}[q.phase]||s.status;
   const state={...s,status,speed:s.speed*q.ratio,delaySeconds:Math.max(0,t-q.tau),atsPhase:q.phase};
   cached=states.map(r=>r.unit===id?state:r);frameKey=key;return cached;
  }
  function mapReturn(t,day=0){
   if(!enabled||!plan||t<onset||t>=recover)return model.mapReturn(t,day);
   const q=sample(t),r=model.mapReturn(q.tau,day);if(!r)return null;
   const s=frame(t,day).find(r=>r.unit===unit(day)),p=model.alignment.mainMap(s.p[0]);return {...r,x:p[0],y:p[1],speed:s.speed,delaySeconds:Math.max(0,t-q.tau),atsPhase:q.phase,status:s.status};
  }
  function setEnabled(value){if(value)prepare();if(enabled!==!!value){enabled=!!value;revision++;frameKey=""}return plan}
  function state(t,day=0){if(!enabled)return null;const q=sample(t),s=frame(t,day).find(r=>r.unit===unit(day));return {phase:q.phase,unit:unit(day),speed:s?.speed??0,delaySeconds:Math.max(0,t-q.tau),fault:plan.fault,faultX:plan.faultX,closed:t>=onset&&t<clear,stopX:plan.stopX,delay:plan.delay,stoppedAt:plan.stoppedAt,resumedAt:plan.resumedAt,recover}}
  const dispatch={trip,onset,clear,recover,prepare,setEnabled,enabled:()=>enabled,revision:()=>revision,active:t=>enabled&&t>=onset&&t<recover,frame,interval,closed:(id,t)=>enabled&&t>=onset&&t<clear&&id===plan.fault,state,unit,reference:sample,mapReturn};
  let powerKey="",powerDelta=new Map();
  function contribution(s,prev,tau,actual){
   if(!s)return 0;
   const r=model.sections.find(r=>r.trip===s.tripId&&tau>=r.start&&tau<r.end);
   if(r&&(!actual||actual.phase==="delayed"||actual.phase==="approach"))return c.demand(r,tau).supplyKw;
   const v=s.speed/3.6,a=clamp((s.speed-(prev?.speed??s.speed))/3.6,-vehicle.brake_m_s2,vehicle.accel_m_s2);
   const grade=r?model.gradeAt(model.spec.vertical.mainKnots,s.p[0]).grade*-1:0;
   return Math.max(0,vehicle.loaded_mass_t*(a+9.81*(grade+vehicle.rolling_resistance_permille/1000))*v)/.9+120;
  }
  function liveSupply(t,day,x,y){
   const raw=c.liveSupply(t,day,x,y),d=c.districtAt(x,y);
   if(!dispatch.active(t)||!/^HV-\d+$/.test(d?.id||""))return raw;
   const sec=Math.floor(t),key=revision+":"+day+":"+sec;
   if(key!==powerKey){
    powerKey=key;powerDelta=new Map();
    const old=target(sec,day),prev=target(sec-1,day),q=sample(sec),actual=frame(sec,day).find(s=>s.unit===unit(day)),actualPrev=frame(sec-1,day).find(s=>s.unit===unit(day));
    const add=(s,kw)=>{if(s){const id=c.districtAt(...s.p.slice(0,2)).id;powerDelta.set(id,(powerDelta.get(id)||0)+kw)}};
    add(old,-contribution(old,prev,sec,null));add(actual,contribution(actual,actualPrev,q.tau,q));
   }
   const kw=Math.max(0,raw.kw+(powerDelta.get(d.id)||0));return {...raw,kw,...c.voltageAt(d,kw)};
  }
  c.bindDispatch(dispatch);
  return {...model,frame,mapReturn,dispatch,control:{...c,liveSupply}};
 }
 return {extend};
})();if(typeof module!=="undefined")module.exports=HavareikiDispatch;
