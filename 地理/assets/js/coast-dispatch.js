// Coast line operating dispatch: fixed-order constraint propagation over
// directional blocks, station tracks and physical-unit turnarounds.
// Delay is a per-leg, per-station-section variable: a local held in a
// passing loop for a faster train only shifts its running after that
// station.  The published timetable itself is never rewritten.
const CoastDispatch=(()=>{
 function create(model,control,kirtModel){
  const scenarios={
   normal:{label:"通常運転"},
   delay5:{label:"中部普通 イラー中央始発＋5分",tripId:"coast-central-down-310",seconds:300},
   delay10:{label:"中部普通 イラー中央始発＋10分",tripId:"coast-central-down-310",seconds:600},
   delay20:{label:"中部普通 イラー中央始発＋20分",tripId:"coast-central-down-310",seconds:1200},
   signalStop:{label:"急行 駅間信号停止（2分）",tripId:"coast-rapid-up-595",stopSeconds:120,stopX:200000}
  };
  let current="normal",summary={scenario:"normal",affected:[],maxDelay:0};
  const sections=model.stations.length-1;
  const sectionOf=x=>model.sectionIndex(Math.max(0,Math.min(model.spec.lengthM-1,x)));

  // Scheduled block entry/exit times per leg (partial legs only cover
  // their own blocks).
  const blockTimes=new Map();
  for(const run of model.runs){
   const half=run.family.cars*run.family.length/2,rows=new Map();
   for(const b of control.blocks){
    if(b.dir!==run.dir||b.hi<=run.lo||b.lo>=run.hi)continue;
    rows.set(b.id,{block:b.id,section:sectionOf((b.lo+b.hi)/2),
     enter:run.scheduledTimeAt(b.entry-run.dir*half),
     exit:run.scheduledTimeAt(b.exit+run.dir*half)});
   }
   blockTimes.set(run.id,rows);
  }
  // Within one station section the order is the scheduled exit order: a
  // faster train that leaves the section first is the leader, and the
  // overtaken train is held in the loop at the section entry station.
  // Order may therefore change only at stations, never between them.
  const pairConstraints=[];
  const blockById=new Map(control.blocks.map(b=>[b.id,b]));
  for(let section=0;section<sections;section++){
   const lo=model.stations[section].x,hi=model.stations[section+1].x;
   for(const dir of [1,-1]){
    const rs=model.runs.filter(r=>r.dir===dir&&r.hi>lo&&r.lo<hi)
     .sort((a,b)=>a.start-b.start);
    for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
     const a=rs[i],b=rs[j];
     if(b.start>a.end+3600)continue;
     const exitX=dir>0?hi:lo;
     const [lead,foll]=a.scheduledTimeAt(exitX)<=b.scheduledTimeAt(exitX)?[a,b]:[b,a];
     const leadRows=blockTimes.get(lead.id);
     let need=-Infinity;
     for(const row of blockTimes.get(foll.id).values()){
      if(row.section!==section)continue;
      const p=leadRows.get(row.block);if(!p)continue;
      // Blocks where the follower is on a passing loop do not conflict
      // with the leader on the main line.
      const block=blockById.get(row.block);
      if(Math.abs(model.laneY((block.lo+block.hi)/2,foll.dir,foll.service,foll)-(foll.dir>0?0:4.2))>4)continue;
      need=Math.max(need,p.exit+30-row.enter);
     }
     // Keep near-miss constraints too: a leader delayed by an earlier
     // hold can otherwise be caught by a follower that was clear in the
     // published timetable.
     if(need>-7200)pairConstraints.push({section,lead,foll,need});
    }
   }
  }
  function signalStopPlan(spec){
   const run=model.tripLegs.get(spec.tripId)[0],x=spec.stopX;
   const passSpeed=run.scheduledAt(run.scheduledTimeAt(x)).v;
   const brake=run.family.brake,accel=run.family.accel;
   const brakeDist=passSpeed*passSpeed/(2*brake),accelDist=passSpeed*passSpeed/(2*accel);
   const brakeStart=run.scheduledTimeAt(x-run.dir*brakeDist);
   const stopStart=brakeStart+passSpeed/brake,stopEnd=stopStart+spec.stopSeconds;
   const accelEnd=stopEnd+passSpeed/accel;
   const totalDelay=accelEnd-run.scheduledTimeAt(x+run.dir*accelDist);
   return {tripId:spec.tripId,legId:run.id,x,passSpeed,brake,accel,brakeDist,accelDist,
    brakeStart,stopStart,stopEnd,accelEnd,totalDelay,stopSeconds:spec.stopSeconds};
  }
  // Delay inherited from the KIRT section: south legs of Duram /
  // international Dulabay / Alinar cannot leave Seran before the same
  // physical unit arrives over the shortcut.
  function inheritedDelay(run){
   if(!kirtModel?.delaySegment)return 0;
   if(!["duram","intl","alinar"].includes(run.service))return 0;
   if(run.events[0].code!=="0E"&&run.events.at(-1).code!=="11")return 0;
   if(run.lo<model.stations.find(s=>s.code==="0E").x)return 0;
   return kirtModel.delaySegment(run.tripId).after||0;
  }
  function solve(name){
   const spec=scenarios[name];if(!spec)throw Error("Unknown coast dispatch scenario: "+name);
   const delaySegments=new Map(model.runs.map(r=>[r.id,new Array(sections).fill(0)]));
   const stop=spec.stopSeconds?signalStopPlan(spec):null;
   const require=(run,section,seconds)=>{
    seconds=Math.max(0,Math.ceil(seconds));
    const seg=delaySegments.get(run.id);
    if(seconds>seg[section]+1e-6){seg[section]=seconds;return true}
    return false;
   };
   const requireFrom=(run,section,seconds)=>{
    let changed=false;
    const order=run.dir>0?[...Array(sections).keys()]:[...Array(sections).keys()].reverse();
    for(const s of order){
     if(run.dir>0?s<section:s>section)continue;
     if(require(run,s,seconds))changed=true;
    }
    return changed;
   };
   if(spec.seconds){
    const run=model.tripLegs.get(spec.tripId)[0];
    requireFrom(run,sectionOf(run.nodes[0].x+run.dir*1),spec.seconds);
   }
   if(stop){
    const run=model.runById.get(stop.legId);
    requireFrom(run,sectionOf(stop.x),stop.totalDelay);
   }
   for(const run of model.runs){
    const inherited=inheritedDelay(run);
    if(inherited>0)requireFrom(run,sectionOf(run.lo+1),inherited);
   }
   // Station track use, grouped once.
   const stationUse=new Map();
   for(const run of model.runs)for(const e of run.events){
    if(!e.stop)continue;
    const st=model.stations.find(s=>s.code===e.code);
    const key=e.code+"|"+model.trackIdAt(st.x,run.dir,run.service,run);
    if(!stationUse.has(key))stationUse.set(key,[]);
    stationUse.get(key).push({run,code:e.code,arr:e.arr*60,dep:e.dep*60});
   }
   for(const rows of stationUse.values())rows.sort((a,b)=>a.arr-b.arr);
   for(let iteration=0;iteration<80;iteration++){
    let changed=false;
    for(const c of pairConstraints){
     if(stop&&c.foll.id===stop.legId&&c.section>=sectionOf(stop.x))continue;
     if(require(c.foll,c.section,delaySegments.get(c.lead.id)[c.section]+c.need))changed=true;
    }
    // Delay never decreases along the direction of travel.
    for(const run of model.runs){
     const seg=delaySegments.get(run.id);
     const order=run.dir>0?[...Array(sections).keys()]:[...Array(sections).keys()].reverse();
     for(let k=1;k<order.length;k++)
      if(seg[order[k]]<seg[order[k-1]]){seg[order[k]]=seg[order[k-1]];changed=true}
    }
    // Station loop / main track order.
    for(const rows of stationUse.values()){
     for(let i=1;i<rows.length;i++){
      const prev=rows[i-1],next=rows[i];
      if(prev.run===next.run)continue;
      if(stop&&next.run.id===stop.legId)continue;
      const st=model.stations.find(s=>s.code===next.code);
      const section=sectionOf(st.x+next.run.dir*1);
      const prevDelay=delaySegments.get(prev.run.id)[sectionOf(st.x+prev.run.dir*1)];
      if(require(next.run,section,prevDelay+prev.dep+30-next.arr))changed=true;
     }
    }
    // Physical-unit turnarounds (coast pool and Frikau).
    for(const role of model.roles){
     for(let i=1;i<role.runs.length;i++){
      const prev=role.runs[i-1],next=role.runs[i];
      const prevDelay=Math.max(...delaySegments.get(prev.id));
      const section=sectionOf(next.nodes[0].x+next.dir*1);
      if(require(next,section,prevDelay+prev.end+model.turnaround-next.start))changed=true;
     }
    }
    if(!changed)break;
   }
   const delays=new Map();
   for(const [tripId,legs] of model.tripLegs)
    delays.set(tripId,Math.max(0,...legs.map(r=>Math.max(...delaySegments.get(r.id)))));
   const affected=[...delays.entries()].filter(([,d])=>d>0.5)
    .map(([tripId,delay])=>({tripId,delay})).sort((a,b)=>b.delay-a.delay);
   // Coast delay that would propagate into the KIRT section is recorded
   // explicitly (the KIRT plan itself is not re-solved from here).
   const kirtPropagation=[];
   for(const run of model.runs){
    if(run.service!=="duram"&&run.service!=="intl")continue;
    if(run.events.at(-1).code!=="05")continue;
    const d=Math.max(...delaySegments.get(run.id));
    if(d>0)kirtPropagation.push({tripId:run.tripId,delaySeconds:d});
   }
   return {scenario:name,label:spec.label,delays,delaySegments,signalStop:stop,
    affected,kirtPropagation,maxDelay:Math.max(0,...affected.map(a=>a.delay))};
  }
  function setScenario(name){
   const plan=solve(name);current=name;summary=plan;model.setPlan(plan);return plan;
  }
  function state(t,day=0){
   return {scenario:current,label:scenarios[current].label,
    affected:summary.affected,maxDelay:summary.maxDelay,
    kirtPropagation:summary.kirtPropagation||[],roster:model.roster(day,t)};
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
if(typeof module!=="undefined")module.exports=CoastDispatch;
