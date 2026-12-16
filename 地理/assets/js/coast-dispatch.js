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
  let current="normal",currentRequest={},summary={scenario:"normal",label:"通常運転",affected:[],maxDelay:0};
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
  // Rows are pre-grouped by section and the loop-lane test is done once
  // per row, not once per pair.
  const pairConstraints=[];
  const blockById=new Map(control.blocks.map(b=>[b.id,b]));
  const sectionRows=new Map();
  for(const run of model.runs){
   const bySection=Array.from({length:sections},()=>[]);
   for(const row of blockTimes.get(run.id).values()){
    const block=blockById.get(row.block);
    const loop=Math.abs(model.laneY((block.lo+block.hi)/2,run.dir,run.service,run)-(run.dir>0?0:4.2))>4;
    bySection[row.section].push({...row,loop});
   }
   sectionRows.set(run.id,bySection);
  }
  for(let section=0;section<sections;section++){
   const lo=model.stations[section].x,hi=model.stations[section+1].x;
   for(const dir of [1,-1]){
    const rs=model.runs.filter(r=>r.dir===dir&&r.hi>lo&&r.lo<hi)
     .sort((a,b)=>a.start-b.start);
    const exitX=dir>0?hi:lo;
    const exitTime=new Map(rs.map(r=>[r.id,r.scheduledTimeAt(exitX)]));
    for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
     const a=rs[i],b=rs[j];
     if(b.start>a.end+3600)break;
     const [lead,foll]=exitTime.get(a.id)<=exitTime.get(b.id)?[a,b]:[b,a];
     const leadRows=new Map(sectionRows.get(lead.id)[section].map(r=>[r.block,r]));
     let need=-Infinity;
     for(const row of sectionRows.get(foll.id)[section]){
      if(row.loop)continue;
      const p=leadRows.get(row.block);if(!p)continue;
      need=Math.max(need,p.exit+30-row.enter);
     }
     if(need>-14400)pairConstraints.push({section,lead,foll,need});
    }
   }
  }
  // Depot / turnback throat moves share one throat per terminal.
  const throatConstraints=[];
  {
   const moves=[];
   for(const role of model.roles)for(const run of role.runs){
    moves.push({run,kind:'out',code:run.events[0].code,start:run.start-180,end:run.start});
    moves.push({run,kind:'in',code:run.events.at(-1).code,start:run.end,end:run.end+180});
   }
   const byCode=new Map();
   for(const m of moves){const key=m.code+'|'+m.kind;if(!byCode.has(key))byCode.set(key,[]);byCode.get(key).push(m)}
   for(const rows of byCode.values()){rows.sort((a,b)=>a.start-b.start);
    for(let i=1;i<rows.length;i++){const prev=rows[i-1],next=rows[i];
     if(prev.run===next.run)continue;
     const st=model.stations.find(q=>q.code===next.code);
     if(!st)continue;
     throatConstraints.push({prev:prev.run,next:next.run,need:prev.end+30-next.start,
      section:sectionOf(st.x+(next.kind==="out"?next.run.dir:-next.run.dir)*1)});
    }}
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
   // Station track use, grouped once at creation from the scheduled
  // timetable.  Grouping inside solve() would read the currently
  // applied plan through trackIdAt/laneY and ratchet: returning to
  // normal operation would keep the previous plan's loop choices.
  const stationUse=new Map();
  for(const run of model.runs)for(const e of run.events){
   if(!e.stop)continue;
   const st=model.stations.find(s=>s.code===e.code);
   const key=e.code+"|"+model.trackIdAt(st.x,run.dir,run.service,run);
   if(!stationUse.has(key))stationUse.set(key,[]);
   stationUse.get(key).push({run,code:e.code,arr:e.arr*60,dep:e.dep*60});
  }
  for(const rows of stationUse.values())rows.sort((a,b)=>a.arr-b.arr);
 function solve(name,request={}){
   const spec=scenarios[name]||(name==="custom"?{label:"営業列車指定・遅延整理"}:
    name==="stationHold"?{label:"途中駅停車延長・区間別運転整理"}:null);
   if(!spec)throw Error("Unknown coast dispatch scenario: "+name);
   if(!request||typeof request!=="object"||Array.isArray(request))throw Error("運転整理の指定が不正です");
   if(request.holds!==undefined&&!Array.isArray(request.holds))throw Error("停車延長の指定が不正です");
   for(const k of ["delays","external"])if(request[k]!==undefined&&(!request[k]||typeof request[k]!=="object"||Array.isArray(request[k])))throw Error("遅延の指定が不正です");
   const delaySegments=new Map(model.runs.map(r=>[r.id,new Array(sections).fill(0)]));
   const stop=spec.stopSeconds?signalStopPlan(spec):null;
   const require=(run,section,seconds)=>{
    seconds=Math.max(0,Math.ceil(seconds));
    if(seconds>14400)throw Error("遅延が大きすぎて運転整理できません（最大4時間）。列車の順序（追越し順）を入れ替える整理には未対応のため、この条件は適用できません。遅延や停車延長を小さくして試してください");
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
   const seed=(id,value)=>{
    const seconds=typeof value==="object"?value.seconds:value;
    const legs=model.tripLegs.get(id)||(model.runById.get(id)?[model.runById.get(id)]:null);
    if(!legs)throw Error("対象列車が湾岸線にありません: "+id);
    if(typeof seconds!=="number"||!Number.isFinite(seconds)||seconds<0||seconds>7200)throw Error("遅延は0〜120分で指定してください");
    if(value&&typeof value==="object"&&value.x!==undefined&&!Number.isFinite(value.x))throw Error("遅延開始位置が不正です");
    for(const run of legs)requireFrom(run,sectionOf((typeof value==="object"&&value.x!==undefined?value.x:run.nodes[0].x)+run.dir*1),seconds);
   };
   const holds=(request.holds||[]).map(h=>{
    if(!h||typeof h!=="object")throw Error("停車延長の指定が不正です");
    const legs=model.tripLegs.get(h.tripId);
    if(!legs)throw Error("対象列車が湾岸線にありません: "+h.tripId);
    const st=model.stations.find(q=>q.code===h.code);
    const tripEvents=legs[0].trip?legs[0].trip.events:legs.flatMap(r=>r.events);
    if(h.code===tripEvents[0].code||h.code===tripEvents.at(-1).code)throw Error("始発駅・終着駅では停車延長できません: "+h.code);
    const run=legs.find(r=>r.events.some((e,i)=>e.code===h.code&&e.stop&&i>0&&i<r.events.length-1))
     ||legs.find(r=>r.events[0].code===h.code&&r.events[0].stop)
     ||legs.find(r=>r.events.some(e=>e.code===h.code&&e.stop));
    if(!st||!run)throw Error("停車駅ではありません: "+h.code);
    if(!h||typeof h!=="object"||typeof h.seconds!=="number"||!Number.isFinite(h.seconds)||h.seconds<=0||h.seconds>3600)throw Error("停車延長は1〜60分で指定してください");
    return {run,x:st.x,seconds:h.seconds};
   });
   if(spec.seconds)seed(spec.tripId,spec.seconds);
   for(const [id,seconds] of Object.entries(request.delays||{}))seed(id,seconds);
   for(const [id,seconds] of Object.entries(request.external||{}))seed(id,seconds);
   if(stop){
    const run=model.runById.get(stop.legId);
    requireFrom(run,sectionOf(stop.x),stop.totalDelay);
   }
   for(const run of model.runs){
    const inherited=inheritedDelay(run);
    if(inherited>0)requireFrom(run,sectionOf(run.lo+1),inherited);
   }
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
    for(const h of holds){
     const seg=delaySegments.get(h.run.id);
     const up=sectionOf(h.x-h.run.dir*1),down=sectionOf(h.x+h.run.dir*1);
     if(requireFrom(h.run,down,seg[up]+h.seconds))changed=true;
    }
    for(const c of throatConstraints){
     if(stop&&c.next.tripId===stop.tripId)continue;
     if(require(c.next,c.section,Math.max(...delaySegments.get(c.prev.id))+c.need))changed=true;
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
   return {scenario:name,label:spec.label,request,holds,delays,delaySegments,signalStop:stop,
    affected,kirtPropagation,maxDelay:Math.max(0,...affected.map(a=>a.delay))};
  }
  function setScenario(name,request={}){
   const plan=solve(name,request);current=name;currentRequest=request;summary=plan;model.setPlan(plan);return plan;
  }
  function tripOptions(){
   return [...model.tripLegs.entries()].map(([id,legs])=>({id,start:legs[0].start,
    label:legs[0].trip.events[0].name+"発 "+legs[0].service+" "+id})).sort((a,b)=>a.start-b.start);
  }
  function stationOptions(){
   const out=[];
   for(const [id,legs] of model.tripLegs)for(const r of legs)for(const e of r.events)
    if(e.stop&&e.code!==r.trip.events[0].code&&e.code!==r.trip.events.at(-1).code)
     out.push({tripId:id,code:e.code,arr:e.arr*60,label:id+" "+e.name});
   return out.sort((a,b)=>a.arr-b.arr);
  }
  function state(t,day=0){
   return {scenario:current,label:summary.label||scenarios[current]?.label||current,
    affected:summary.affected,maxDelay:summary.maxDelay,
    kirtPropagation:summary.kirtPropagation||[],roster:model.roster(day,t)};
  }
  model.control=control;
  const dispatch={scenarios,setScenario,solve,state,pairConstraints,throatConstraints,tripOptions,stationOptions,get request(){return currentRequest},
   get current(){return current},get summary(){return summary},
   revision:()=>model.revision};
  model.dispatch=dispatch;
  return dispatch;
 }
 return {create};
})();
if(typeof module!=="undefined")module.exports=CoastDispatch;
