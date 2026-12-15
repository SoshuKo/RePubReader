// KIRT operating dispatch: fixed-order constraint propagation over block
// reservations, station tracks and physical-unit turnarounds.  The published
// timetable itself is never rewritten; a plan only shifts actual running.
const KirtDispatch=(()=>{
 function create(model,control){
  const scenarios={
   normal:{label:"通常運転"},
   delay5:{label:"KIRT普通 下り始発＋5分",tripId:"kirt-down-340",seconds:300},
   delay10:{label:"KIRT普通 下り始発＋10分",tripId:"kirt-down-340",seconds:600},
   delay20:{label:"KIRT普通 下り始発＋20分",tripId:"kirt-down-340",seconds:1200},
   signalStop:{label:"特急ドゥラム 駅間信号停止（2分）",tripId:"duram-down-360",stopSeconds:120,stopX:100000}
  };
  let current="normal",summary={scenario:"normal",affected:[],maxDelay:0};

  // Scheduled block entry/exit times are the fixed order to preserve.
  const blockTimes=new Map();
  for(const run of model.runs){
   const half=run.family.cars*run.family.length/2,rows=[];
   for(const b of control.blocks){if(b.dir!==run.dir)continue;
    if(Math.abs(model.laneY((b.lo+b.hi)/2,run.dir,run.service)-(run.dir>0?0:4.2))>4)continue;
    rows.push({block:b.id,enter:run.scheduledTimeAt(b.entry-run.dir*half),
     exit:run.scheduledTimeAt(b.exit+run.dir*half),exitX:b.exit});
   }
   blockTimes.set(run.id,rows);
  }
  // Fixed order is the order in which trains enter the shortcut.  A faster
  // train that would catch a stopping train is held behind it (except at
  // Bilaytsa, where the loop gives a separate physical path); this avoids
  // cyclic constraints from timetable overtaking points.
  const pairConstraints=[];
  const bilaytsa=model.stations.find(s=>s.code==="53").x;
  const loopsAtBilaytsa=run=>run.service==="kirt"||run.service==="alinar";
  for(const dir of [1,-1]){
   const rs=model.runs.filter(r=>r.dir===dir).sort((a,b)=>a.start-b.start);
   for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
    const a=rs[i],b=rs[j];
    if(b.start>a.end+3600)continue;
    const regions=loopsAtBilaytsa(a)!==loopsAtBilaytsa(b)?["before","after"]:["all"];
    for(const region of regions){
     const inRegion=row=>{
      if(region==="all")return true;
      const before=dir>0?row.exitX<bilaytsa:row.exitX>bilaytsa;
      return region==="before"?before:!before;
     };
     const aRows=blockTimes.get(a.id).filter(inRegion).sort((x,y)=>x.enter-y.enter),bRows=blockTimes.get(b.id).filter(inRegion).sort((x,y)=>x.enter-y.enter);
     if(!aRows.length||!bRows.length)continue;
     // Order within a region is fixed; it may change only across Bilaytsa,
     // where the stopping train is physically on the loop.
     const [prev,next]=aRows[0].enter<=bRows[0].enter?[a,b]:[b,a];
     const prevRows=new Map(blockTimes.get(prev.id).filter(inRegion).map(r=>[r.block,r]));
     let need=-Infinity,needX=0;
     for(const row of blockTimes.get(next.id).filter(inRegion)){
      const p=prevRows.get(row.block);if(!p)continue;
      const value=p.exit+30-row.enter;
      if(value>need){need=value;needX=p.exitX}
     }
     if(need>0)pairConstraints.push({prev,next,need,needX,region});
    }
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
  function solve(name){
   const spec=scenarios[name];if(!spec)throw Error("Unknown KIRT dispatch scenario: "+name);
   // Two delay variables per train: before Bilaytsa and after Bilaytsa.
   // A hold in the Bilaytsa loop therefore does not shift the approach.
   const segments=new Map(model.runs.map(r=>[r.id,{before:0,after:0}]));
   const stop=spec.stopSeconds?signalStopPlan(spec):null;
   if(spec.seconds)segments.set(spec.tripId,{before:spec.seconds,after:spec.seconds});
   if(stop)segments.set(stop.tripId,{before:0,after:stop.totalDelay});
   const regionOfX=x=>x<=bilaytsa?"before":"after";
   const delayAt=(run,x)=>stop&&run.id===stop.tripId?(x<=stop.x?0:stop.totalDelay):segments.get(run.id)[regionOfX(x)];
   for(let iteration=0;iteration<60;iteration++){
    let changed=false;
    const require=(run,region,seconds)=>{seconds=Math.max(0,Math.ceil(seconds));
     const seg=segments.get(run.id);
     if(seconds>seg[region]+1e-6){seg[region]=seconds;changed=true}
     if(seg.after<seg.before){seg.after=seg.before;changed=true}};
    for(const c of pairConstraints){
     if(stop&&c.next.id===stop.tripId)continue;
     const region=c.region==="after"?"after":"before";
     require(c.next,region,segments.get(c.prev.id)[region]+c.need);
    }
    const stationUse=new Map();
    for(const run of model.runs)for(const e of run.events){if(!e.stop)continue;
     const st=model.stations.find(s=>s.code===e.code),track=model.trackIdAt(st.x,run.dir,run.service);
     if(!track.includes("loop"))continue; // main-line order is covered by block constraints
     const key=e.code+"|"+track;
     if(!stationUse.has(key))stationUse.set(key,[]);
     stationUse.get(key).push({run,arr:e.arr*60,dep:e.dep*60,x:st.x});
    }
    for(const rows of stationUse.values()){rows.sort((a,b)=>a.arr-b.arr);
     for(let i=1;i<rows.length;i++){const prev=rows[i-1],next=rows[i];
      if(stop&&next.run.id===stop.tripId)continue;
      const prevDelay=prev.x<bilaytsa?segments.get(prev.run.id).before:segments.get(prev.run.id).after;
      require(next.run,regionOfX(next.x),prevDelay+prev.dep+30-next.arr);
     }}
    for(const role of model.roles)for(let i=1;i<role.trips.length;i++){
     const prev=model.runById.get(role.trips[i-1]),next=model.runById.get(role.trips[i]);
     require(next,"before",segments.get(prev.id).after+prev.end+900-next.start);
    }
    if(!changed)break;
   }
   const delays=new Map([...segments.entries()].map(([id,seg])=>[id,seg.after]));
   const affected=[...segments.entries()].filter(([,seg])=>seg.after>0.5)
    .map(([tripId,seg])=>({tripId,delay:seg.after,before:seg.before})).sort((a,b)=>b.delay-a.delay);
   return {scenario:name,label:spec.label,delays,delaySegments:segments,signalStop:stop,affected,
    maxDelay:Math.max(0,...affected.map(a=>a.delay))};
  }
  function setScenario(name){
   const plan=solve(name);current=name;summary=plan;model.setPlan(plan);return plan;
  }
  function state(t,day=0){
   return {scenario:current,label:scenarios[current].label,
    affected:summary.affected,maxDelay:summary.maxDelay,
    roster:model.roster(day,t)};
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
if(typeof module!=="undefined")module.exports=KirtDispatch;
