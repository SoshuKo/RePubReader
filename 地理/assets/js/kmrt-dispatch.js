// KMRT operating dispatch: fixed-order constraint propagation over block
// reservations, station tracks, physical-unit turnarounds and the Alinar
// split/couple constraints at Bilaytsa.  The published timetable is never
// rewritten; a plan only shifts actual running.
const KmrtDispatch=(()=>{
 function create(model,control,kirtModel){
  const scenarios={
   normal:{label:"通常運転"},
   delay5:{label:"KMRT普通 下り始発＋5分",tripId:"km-local-down-330",seconds:300},
   delay10:{label:"KMRT普通 下り始発＋10分",tripId:"km-local-down-330",seconds:600},
   delay20:{label:"KMRT普通 下り始発＋20分",tripId:"km-local-down-330",seconds:1200},
   signalStop:{label:"KMRT急行 駅間信号停止（2分）",tripId:"km-express-down-390",stopSeconds:120,stopX:100000}
  };
  let current="normal",summary={scenario:"normal",affected:[],maxDelay:0};
  const blockTimes=new Map();
  for(const run of model.runs){
   const half=run.family.cars*run.family.length/2,rows=[];
   for(const b of control.blocks){if(b.dir!==run.dir)continue;
    rows.push({block:b.id,enter:run.scheduledTimeAt(b.entry-run.dir*half),
     exit:run.scheduledTimeAt(b.exit+run.dir*half),exitX:b.exit});
   }
   blockTimes.set(run.id,rows);
  }
  const pairConstraints=[];
  for(const dir of [1,-1]){
   const rs=model.runs.filter(r=>r.dir===dir).sort((a,b)=>a.start-b.start);
   for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
    const a=rs[i],b=rs[j];if(b.start>a.end+3600)continue;
    const aRows=blockTimes.get(a.id),bRows=blockTimes.get(b.id);
    const [prev,next]=aRows[0].enter<=bRows[0].enter?[a,b]:[b,a];
    const prevRows=new Map(blockTimes.get(prev.id).map(r=>[r.block,r]));
    let need=-Infinity,needX=0;
    for(const row of blockTimes.get(next.id)){
     const p=prevRows.get(row.block);if(!p)continue;
     const value=p.exit+30-row.enter;
     if(value>need){need=value;needX=p.exitX}
    }
    if(need>0)pairConstraints.push({prev,next,need,needX});
   }
  }
  function signalStopPlan(spec){
   const run=model.runById.get(spec.tripId),x=spec.stopX;
   const passSpeed=run.scheduledAt(run.scheduledTimeAt(x)).v;
   const brake=run.family.brake,accel=run.family.accel;
   const brakeDist=passSpeed*passSpeed/(2*brake),accelDist=passSpeed*passSpeed/(2*accel);
   const brakeStart=run.scheduledTimeAt(x-brakeDist);
   const stopStart=brakeStart+passSpeed/brake,stopEnd=stopStart+spec.stopSeconds;
   const accelEnd=stopEnd+passSpeed/accel;
   const totalDelay=accelEnd-run.scheduledTimeAt(x+accelDist);
   return {tripId:run.id,x,passSpeed,brake,accel,brakeDist,accelDist,
    brakeStart,stopStart,stopEnd,accelEnd,totalDelay,stopSeconds:spec.stopSeconds};
  }
  // Delay inherited from a delayed Alinar arrival at Bilaytsa (down split).
  function alinarDelay(coupling){
   if(!kirtModel?.delaySegment)return 0;
   const seg=kirtModel.delaySegment(coupling.alinarTripId);
   return coupling.dir>0?seg.before:seg.after;
  }
  function solve(name){
   const spec=scenarios[name];if(!spec)throw Error("Unknown KMRT dispatch scenario: "+name);
   const delays=new Map(model.runs.map(r=>[r.id,0]));
   const stop=spec.stopSeconds?signalStopPlan(spec):null;
   if(spec.seconds)delays.set(spec.tripId,spec.seconds);
   if(stop)delays.set(stop.tripId,stop.totalDelay);
   const couplingDelays=[];
   for(let iteration=0;iteration<60;iteration++){
    let changed=false;
    const require=(run,seconds)=>{seconds=Math.max(0,Math.ceil(seconds));
     if(seconds>delays.get(run.id)+1e-6){delays.set(run.id,seconds);changed=true}};
    for(const c of pairConstraints){
     if(stop&&c.next.id===stop.tripId)continue;
     require(c.next,delays.get(c.prev.id)+c.need);
    }
    // Station loop / terminal track order.
    const stationUse=new Map();
    for(const run of model.runs)for(const e of run.events){if(!e.stop)continue;
     if(run.service==="express"&&run.dir<0&&e.code==="53")continue; // coupling row below
     const st=model.stations.find(s=>s.code===e.code),track=model.trackIdAt(st.x,run.dir);
     const key=e.code+"|"+track;
     if(!stationUse.has(key))stationUse.set(key,[]);
     stationUse.get(key).push({run,arr:e.arr*60,dep:e.dep*60});
    }
    // Up express portions occupy the Bilaytsa up loop until coupling.
    for(const c of model.couplings)if(c.dir<0){
     const key="53|KM-53-U-loop";
     if(!stationUse.has(key))stationUse.set(key,[]);
     stationUse.get(key).push({run:model.runById.get(c.runId),arr:model.runById.get(c.runId).end,dep:c.alinarDep});
    }
    for(const rows of stationUse.values()){rows.sort((a,b)=>a.arr-b.arr);
     for(let i=1;i<rows.length;i++){const prev=rows[i-1],next=rows[i];
      if(prev.run===next.run)continue;
      if(stop&&next.run.id===stop.tripId)continue;
      require(next.run,delays.get(prev.run.id)+prev.dep+30-next.arr);
     }}
    // Physical-unit turnarounds, including coupled Triport legs.
    for(const role of model.roles)for(let i=1;i<role.trips.length;i++){
     const prev=model.runById.get(role.trips[i-1]),next=model.runById.get(role.trips[i]);
     require(next,delays.get(prev.id)+model.effectiveEnd(prev)+900-model.effectiveStart(next));
    }
    // Down split: the portion cannot leave before the Alinar portion has
    // arrived and split (scheduled splitSeconds, minimum 360 s).
    for(const c of model.couplings)if(c.dir>0){
     const run=model.runById.get(c.runId);
     require(run,alinarDelay(c)+Math.max(360,c.splitSeconds)-c.splitSeconds);
    }
    if(!changed)break;
   }
   // Up coupling: delay beyond the waiting buffer would delay the Alinar
   // departure; record it explicitly instead of hiding it.
   for(const c of model.couplings)if(c.dir<0){
    const d=delays.get(c.runId),extra=Math.max(0,d-c.bufferSeconds);
    couplingDelays.push({runId:c.runId,alinarTripId:c.alinarTripId,delay:d,
     bufferSeconds:c.bufferSeconds,alinarDelaySeconds:extra});
   }
   const affected=[...delays.entries()].filter(([,d])=>d>0.5)
    .map(([tripId,delay])=>({tripId,delay})).sort((a,b)=>b.delay-a.delay);
   return {scenario:name,label:spec.label,delays,signalStop:stop,affected,couplingDelays,
    maxDelay:Math.max(0,...affected.map(a=>a.delay))};
  }
  function setScenario(name){
   const plan=solve(name);current=name;summary=plan;model.setPlan(plan);return plan;
  }
  function state(t,day=0){
   return {scenario:current,label:scenarios[current].label,
    affected:summary.affected,maxDelay:summary.maxDelay,
    couplingDelays:summary.couplingDelays||[],roster:model.roster(day,t)};
  }
  model.control=control;
  const dispatch={scenarios,setScenario,solve,state,pairConstraints,
   get current(){return current},get summary(){return summary},
   revision:()=>model.revision};
  model.dispatch=dispatch;
  return dispatch;
 }
 return {create};
})();
if(typeof module!=="undefined")module.exports=KmrtDispatch;
