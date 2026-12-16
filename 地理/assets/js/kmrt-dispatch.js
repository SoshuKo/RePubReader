// KMRT operating dispatch: fixed-order constraint propagation over block
// reservations, station tracks, depot throats, physical-unit turnarounds
// and the Alinar split/couple constraints at Bilaytsa.  Delay is a
// per-station-section variable.  The published timetable is never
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
  let current="normal",currentRequest={},
   summary={scenario:"normal",label:"通常運転",affected:[],maxDelay:0};
  const sections=model.stations.length-1;
  const sectionOf=x=>model.sectionIndex(Math.max(0,Math.min(model.spec.lengthM-1,x)));
  const blockTimes=new Map();
  for(const run of model.runs){
   const half=run.family.cars*run.family.length/2,rows=new Map();
   for(const b of control.blocks){if(b.dir!==run.dir)continue;
    rows.set(b.id,{block:b.id,section:sectionOf((b.lo+b.hi)/2),
     enter:run.scheduledTimeAt(b.entry-run.dir*half),
     exit:run.scheduledTimeAt(b.exit+run.dir*half)});
   }
   blockTimes.set(run.id,rows);
  }
  // Adjacent trains per block, aggregated to one constraint per ordered
  // pair per section (section entry order decides the leader), matching
  // the KIRT dispatch and avoiding delay-amplifying order flips.
  const pairConstraints=[];
  {
   const byBlock=new Map(),firstEntry=new Map(),best=new Map();
   for(const run of model.runs){
    for(let section=0;section<sections;section++){
     const entryX=run.dir>0?model.stations[section].x:model.stations[section+1].x;
     const lo=Math.min(run.nodes[0].x,run.nodes.at(-1).x),hi=Math.max(run.nodes[0].x,run.nodes.at(-1).x);
     if(entryX>=lo&&entryX<=hi)firstEntry.set(section+"|"+run.id,run.scheduledTimeAt(entryX));
    }
    for(const row of blockTimes.get(run.id).values()){
     if(!byBlock.has(row.block))byBlock.set(row.block,[]);
     byBlock.get(row.block).push({run,...row});
    }
   }
   for(const rows of byBlock.values()){
    rows.sort((a,b)=>a.enter-b.enter);
    for(let i=1;i<rows.length;i++){
     const prev=rows[i-1],next=rows[i];
     if(prev.run===next.run)continue;
     const need=prev.exit+30-next.enter;
     if(need<=-14400)continue;
     const key=next.section+"|"+prev.run.id+"|"+next.run.id;
     if(!best.has(key)||need>best.get(key).need)
      best.set(key,{section:next.section,lead:prev.run,foll:next.run,need});
    }
   }
   for(const c of best.values())
    if(firstEntry.get(c.section+"|"+c.lead.id)<=firstEntry.get(c.section+"|"+c.foll.id))
     pairConstraints.push(c);
  }
  // Depot throat moves at Bilaytsa / Goneiki share one throat each.
  const throatConstraints=[];
  {
   const moves=[];
   for(const role of model.roles)for(const id of role.trips){
    const run=model.runById.get(id);
    moves.push({run,kind:'out',code:run.events[0].code,start:model.effectiveStart(run)-180,end:model.effectiveStart(run)});
    moves.push({run,kind:'in',code:run.events.at(-1).code,start:model.effectiveEnd(run),end:model.effectiveEnd(run)+180});
   }
   const byCode=new Map();
   for(const m of moves){const key=m.code+'|'+m.kind;if(!byCode.has(key))byCode.set(key,[]);byCode.get(key).push(m)}
   for(const rows of byCode.values()){rows.sort((a,b)=>a.start-b.start);
    for(let i=1;i<rows.length;i++){const prev=rows[i-1],next=rows[i];
     if(prev.run===next.run)continue;
     const st=model.stations.find(s=>s.code===next.code);
     throatConstraints.push({prev:prev.run,next:next.run,need:prev.end+30-next.start,
      section:sectionOf(st.x+(next.kind==="out"?next.run.dir:-next.run.dir)*1)});
    }}
  }
  const stationUse=new Map();
  for(const run of model.runs)for(const e of run.events){if(!e.stop)continue;
   if(run.service==="express"&&run.dir<0&&e.code==="53")continue; // coupling row below
   const st=model.stations.find(s=>s.code===e.code),track=model.trackIdAt(st.x,run.dir);
   const key=e.code+"|"+track;
   if(!stationUse.has(key))stationUse.set(key,[]);
   stationUse.get(key).push({run,code:e.code,arr:e.arr*60,dep:e.dep*60});
  }
  for(const c of model.couplings)if(c.dir<0){
   const key="53|KM-53-U-loop";
   if(!stationUse.has(key))stationUse.set(key,[]);
   const run=model.runById.get(c.runId);
   stationUse.get(key).push({run,code:"53",arr:run.end,dep:c.alinarDep});
  }
  for(const rows of stationUse.values())rows.sort((a,b)=>a.arr-b.arr);

  function signalStopPlan(spec){
   const run=model.runById.get(spec.tripId),x=spec.stopX;
   const passSpeed=run.scheduledAt(run.scheduledTimeAt(x)).v;
   const brake=run.family.brake,accel=run.family.accel;
   const brakeDist=passSpeed*passSpeed/(2*brake),accelDist=passSpeed*passSpeed/(2*accel);
   const brakeStart=run.scheduledTimeAt(x-run.dir*brakeDist);
   const stopStart=brakeStart+passSpeed/brake,stopEnd=stopStart+spec.stopSeconds;
   const accelEnd=stopEnd+passSpeed/accel;
   const totalDelay=accelEnd-run.scheduledTimeAt(x+run.dir*accelDist);
   return {tripId:run.id,x,passSpeed,brake,accel,brakeDist,accelDist,
    brakeStart,stopStart,stopEnd,accelEnd,totalDelay,stopSeconds:spec.stopSeconds};
  }
  function alinarDelay(coupling){
   if(!kirtModel?.delaySegment)return 0;
   const seg=kirtModel.delaySegment(coupling.alinarTripId);
   return coupling.dir>0?seg.before:seg.after;
  }
  function solve(name,request={}){
   const spec=scenarios[name]||(name==="custom"?{label:"営業列車指定・遅延整理"}:
    name==="stationHold"?{label:"途中駅停車延長・区間別運転整理"}:null);
   if(!spec)throw Error("Unknown KMRT dispatch scenario: "+name);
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
    const run=model.runById.get(id);
    if(!run)throw Error("対象列車がKMRTにありません: "+id);
    if(typeof seconds!=="number"||!Number.isFinite(seconds)||seconds<0||seconds>7200)throw Error("遅延は0〜120分で指定してください");
    if(value&&typeof value==="object"&&value.x!==undefined&&!Number.isFinite(value.x))throw Error("遅延開始位置が不正です");
    requireFrom(run,sectionOf((typeof value==="object"&&value.x!==undefined?value.x:run.nodes[0].x)+run.dir*1),seconds);
   };
   const holds=(request.holds||[]).map(h=>{
    if(!h||typeof h!=="object")throw Error("停車延長の指定が不正です");
    const run=model.runById.get(h.tripId);
    if(!run)throw Error("対象列車がKMRTにありません: "+h.tripId);
    const st=model.stations.find(q=>q.code===h.code);
    if(!st||!run.events.some(e=>e.code===h.code&&e.stop))throw Error("停車駅ではありません: "+h.code);
    if(h.code===run.events[0].code||h.code===run.events.at(-1).code)throw Error("始発駅・終着駅では停車延長できません: "+h.code);
    if(!h||typeof h!=="object"||typeof h.seconds!=="number"||!Number.isFinite(h.seconds)||h.seconds<=0||h.seconds>3600)throw Error("停車延長は1〜60分で指定してください");
    return {run,x:st.x,seconds:h.seconds};
   });
   if(spec.seconds)seed(spec.tripId,spec.seconds);
   for(const [id,seconds] of Object.entries(request.delays||{}))seed(id,seconds);
   for(const [id,seconds] of Object.entries(request.external||{}))seed(id,seconds);
   if(stop)requireFrom(model.runById.get(stop.tripId),sectionOf(stop.x),stop.totalDelay);
   for(let iteration=0;iteration<80;iteration++){
    let changed=false;
    for(const c of pairConstraints){
     if(stop&&c.foll.id===stop.tripId&&c.section>=sectionOf(stop.x))continue;
     if(require(c.foll,c.section,delaySegments.get(c.lead.id)[c.section]+c.need))changed=true;
    }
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
    for(const rows of stationUse.values()){
     for(let i=1;i<rows.length;i++){
      const prev=rows[i-1],next=rows[i];
      if(prev.run===next.run)continue;
      if(stop&&next.run.id===stop.tripId)continue;
      const st=model.stations.find(s=>s.code===next.code);
      const section=sectionOf(st.x+next.run.dir*1);
      const prevDelay=delaySegments.get(prev.run.id)[sectionOf(st.x+prev.run.dir*1)];
      if(require(next.run,section,prevDelay+prev.dep+30-next.arr))changed=true;
     }
    }
    for(const c of throatConstraints){
     if(stop&&c.next.id===stop.tripId)continue;
     if(require(c.next,c.section,Math.max(...delaySegments.get(c.prev.id))+c.need))changed=true;
    }
    for(const role of model.roles)for(let i=1;i<role.trips.length;i++){
     const prev=model.runById.get(role.trips[i-1]),next=model.runById.get(role.trips[i]);
     const prevDelay=Math.max(...delaySegments.get(prev.id));
     if(requireFrom(next,sectionOf(next.nodes[0].x+next.dir*1),
      prevDelay+model.effectiveEnd(prev)+900-model.effectiveStart(next)))changed=true;
    }
    for(const c of model.couplings)if(c.dir>0){
     const run=model.runById.get(c.runId);
     if(requireFrom(run,sectionOf(run.nodes[0].x+1),
      alinarDelay(c)+Math.max(360,c.splitSeconds)-c.splitSeconds))changed=true;
    }
    if(!changed)break;
   }
   const couplingDelays=[];
   for(const c of model.couplings)if(c.dir<0){
    const d=Math.max(...delaySegments.get(c.runId)),extra=Math.max(0,d-c.bufferSeconds);
    couplingDelays.push({runId:c.runId,alinarTripId:c.alinarTripId,delay:d,
     bufferSeconds:c.bufferSeconds,alinarDelaySeconds:extra});
   }
   const delays=new Map(model.runs.map(r=>[r.id,Math.max(0,...delaySegments.get(r.id))]));
   const affected=[...delays.entries()].filter(([,d])=>d>0.5)
    .map(([tripId,delay])=>({tripId,delay})).sort((a,b)=>b.delay-a.delay);
   return {scenario:name,label:spec.label,request,holds,delays,delaySegments,
    signalStop:stop,affected,couplingDelays,
    maxDelay:Math.max(0,...affected.map(a=>a.delay))};
  }
  function setScenario(name,request={}){
   const plan=solve(name,request);current=name;currentRequest=request;summary=plan;model.setPlan(plan);return plan;
  }
  function tripOptions(){
   return model.runs.map(r=>({id:r.id,start:r.start,
    label:r.trip.events[0].name+"発 "+r.service+" "+r.id})).sort((a,b)=>a.start-b.start);
  }
  function stationOptions(){
   const out=[];
   for(const r of model.runs)for(const e of r.events)
    if(e.stop&&e.code!==r.events[0].code&&e.code!==r.events.at(-1).code)
     out.push({tripId:r.id,code:e.code,arr:e.arr*60,label:r.id+" "+e.name});
   return out.sort((a,b)=>a.arr-b.arr);
  }
  function state(t,day=0){
   return {scenario:current,label:summary.label||scenarios[current]?.label||current,
    affected:summary.affected,maxDelay:summary.maxDelay,
    couplingDelays:summary.couplingDelays||[],roster:model.roster(day,t)};
  }
  model.control=control;
  const dispatch={scenarios,setScenario,solve,state,pairConstraints,throatConstraints,
   tripOptions,stationOptions,get request(){return currentRequest},
   get current(){return current},get summary(){return summary},
   revision:()=>model.revision};
  model.dispatch=dispatch;
  return dispatch;
 }
 return {create};
})();
if(typeof module!=="undefined")module.exports=KmrtDispatch;
