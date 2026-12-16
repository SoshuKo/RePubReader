// Cross-system delay coordination for the four branch lines.
//
// Through trains (Duram, Alinar, international) run over more than one
// modelled system.  A delay incurred in one system must appear in the
// next system the train enters, in either direction of travel, without
// a delay incurred downstream travelling backwards in time.  The
// coordinator therefore seeds each system only from segments of the
// same trip that are scheduled before the segment it models, iterates
// to a fixed point (capped), and leaves each dispatch's own constraint
// propagation to do the rest.  KMRT up expresses that miss their Alinar
// coupling buffer seed the Alinar trip in KIRT at Bilaytsa.
//
// The Havareiki trunk (models.trunk, optional) joins the same fixed
// point through Ira Central, the Alinar boundary station:
//  - a down Alinar delayed on the trunk seeds KIRT at Ira with its
//    actual Ira departure delay;
//  - an up Alinar delayed on KIRT/coast/KMRT seeds the trunk as a
//    station-entry delay at Ira, so the trunk section Ira-Triport and
//    its knock-on trains shift while the Dulabay departure does not.
const RailCoordination=(()=>{
 function create(models){
  const routes=["kirt","kmrt","coast","seran"].filter(r=>models[r]?.dispatch);
  const trunk=models.trunk?.dispatch?.setEntryDelays?models.trunk:null;
  const state={};
  for(const r of routes)state[r]={scenario:"normal",request:{}};
  const trunkState={scenario:"normal",request:null};
  const legDelay=(model,run)=>{
   const seg=model.dispatch.summary?.delaySegments?.get(run.id);
   return seg?Math.max(0,...seg):0;
  };
  function seeds(){
   const out={kirt:{},kmrt:{},coast:{},seran:{}};
   const put=(route,id,seconds,x)=>{
    if(!(seconds>0))return;
    const cur=out[route][id];
    seconds=Math.min(7200,Math.ceil(seconds));
    if(!cur||seconds>cur.seconds)out[route][id]={seconds,x};
   };
   const {kirt,kmrt,coast}=models;
   if(kirt&&coast){
    for(const [tripId,legs] of coast.tripLegs){
     const kirtRun=kirt.runById.get(tripId);
     if(!kirtRun)continue;
     for(const leg of legs){
      // Coast segment scheduled before the KIRT segment (up through
      // trains): its delay is the KIRT entry delay.
      if(leg.end<=kirtRun.start+60)
       put("kirt",tripId,legDelay(coast,leg),kirtRun.nodes[0].x);
      // KIRT segment scheduled before this coast leg (down through
      // trains, and the northern leg of up trains after KIRT): seed
      // only that leg, at its entry.
      if(kirtRun.end<=leg.start+60)
       put("coast",leg.id,kirt.delayOf(tripId),leg.nodes[0].x);
     }
    }
   }
   if(kirt&&kmrt){
    for(const c of kmrt.dispatch.summary?.couplingDelays||[])
     if(c.alinarDelaySeconds>0)
      put("kirt",c.alinarTripId,c.alinarDelaySeconds,159110);
   }
   if(kirt&&trunk){
    for(const run of kirt.runs){
     if(!run.id.startsWith("alinar-down-"))continue;
     put("kirt",run.id,trunk.dispatch.delayAtStation(run.id,"05"),0);
    }
   }
   return out;
  }
  // Up Alinar trains enter the trunk at Ira Central; their KIRT-side
  // arrival delay there is the trunk entry delay.
  function trunkEntries(){
   if(!trunk||!models.kirt)return [];
   const out=[];
   for(const run of models.kirt.runs){
    if(!run.id.startsWith("alinar-up-"))continue;
    const seconds=Math.ceil(models.kirt.delayAt(run,1));
    if(seconds>0)out.push({id:run.id,code:"05",seconds:Math.min(7200,seconds)});
   }
   return out;
  }
  function solveAll(external){
   for(const r of routes){
    const {scenario,request}=state[r];
    models[r].dispatch.setScenario(scenario,
     {...request,external:{...(request.external||{}),...external[r]}});
   }
  }
  function signature(){
   const base=routes.map(r=>{
    const s=models[r].dispatch.summary;
    return r+":"+Math.round(s.maxDelay)+":"+s.affected.length+":"+
     s.affected.reduce((a,x)=>a+Math.round(x.delay),0);
   }).join("|");
   if(!trunk)return base;
   const s=trunk.dispatch.summary();
   return base+"|trunk:"+(s?Math.round(s.maxDelay)+":"+s.affected:0)+":"+
    trunk.dispatch.entryDelays().map(e=>e.id+"="+e.seconds).join(",");
  }
  function resolve(){
   // First pass with no external seeds clears any previous ratchet;
   // KMRT and coast already read the fresh KIRT plan internally.
   solveAll({kirt:{},kmrt:{},coast:{},seran:{}});
   if(trunk)trunk.dispatch.setEntryDelays([]);
   let rounds=0,converged=false,prev=signature();
   for(rounds=1;rounds<=12;rounds++){
    if(trunk)trunk.dispatch.setEntryDelays(trunkEntries());
    solveAll(seeds());
    const next=signature();
    if(next===prev){converged=true;break}
    prev=next;
   }
   return {rounds,converged,
    summaries:Object.fromEntries(routes.map(r=>[r,models[r].dispatch.summary])),
    trunkSummary:trunk?trunk.dispatch.summary():null};
  }
  function apply(route,scenario,request={}){
   if(!routes.includes(route))throw Error("Unknown route: "+route);
   const prev=state[route];
   state[route]={scenario,request};
   try{
    const result=resolve();
    if(!result.converged)throw Error("運転整理が収束しませんでした（遅延が大きすぎます）");
    return result;
   }catch(error){
    // Roll back to the previous coordinated state so a failed
    // application never leaves routes in a mixed, unrecoverable plan.
    state[route]=prev;
    try{resolve()}catch(_){/* previous state was valid; keep original error */}
    throw error;
   }
  }
  // Trunk scenario changes go through the same fixed point, so a trunk
  // delay reaches KIRT/coast and a branch delay stays applied to the
  // trunk section instead of being dropped by the scenario change.
  function applyTrunk(scenario,request){
   if(!trunk)throw Error("Trunk model is not coordinated");
   const prev={...trunkState};
   try{
    trunk.dispatch.setScenario(scenario,request,trunkEntries());
    trunkState.scenario=scenario;trunkState.request=request||null;
    const result=resolve();
    if(!result.converged)throw Error("運転整理が収束しませんでした（遅延が大きすぎます）");
    return result;
   }catch(error){
    trunkState.scenario=prev.scenario;trunkState.request=prev.request;
    try{trunk.dispatch.setScenario(prev.scenario,prev.request,trunkEntries());resolve()}catch(_){}
    throw error;
   }
  }
  // Section-wise actual times for an Alinar trip: each event takes
  // its time from the system that models that section (trunk
  // Triport-Ira, KIRT Ira-Seran, coast Seran-Dulabay), so a delay
  // never shifts events scheduled before it was incurred.  Shifts
  // are clamped monotone along the trip.
  function assembleAlinar(trip){
   const {kirt,coast}=models;
   if(!trip.id.startsWith("alinar-")||!kirt?.hasTrip(trip.id))return null;
   const down=trip.events[0].code==="20";
   const trunkActual=trunk?trunk.actualTrip(trip):null;
   const kirtActual=kirt.actualTrip(trip);
   const coastActual=coast?.hasTrip(trip.id)?coast.actualTrip(trip):null;
   const pick=(actual,code)=>actual?.events.find(e=>e.code===code);
   let arrShift=0,depShift=0;
   const events=trip.events.map(e=>{
    const sources=[];
    if(e.code==="20"||e.code==="05")sources.push(pick(trunkActual,e.code));
    if(e.code!=="20"&&e.code!=="11"&&e.code!=="10"&&e.code!=="0F")
     sources.push(pick(kirtActual,e.code));
    if(e.code==="0E"||e.code==="0F"||e.code==="10"||e.code==="11")
     sources.push(pick(coastActual,e.code));
    if(e.code==="05"&&!down)sources.push(pick(kirtActual,e.code));
    let arr=e.arr,dep=e.dep;
    for(const s of sources){if(!s)continue;arr=Math.max(arr,s.arr);dep=Math.max(dep,s.dep)}
    arrShift=Math.max(arrShift,arr-e.arr);
    depShift=Math.max(depShift,dep-e.dep,arrShift);
    return {...e,arr:e.arr+arrShift,dep:e.dep+depShift};
   });
   return {...trip,events};
  }
  return {apply,applyTrunk,assembleAlinar,state,trunkState,seeds,trunkEntries,routes};
 }
 return {create};
})();
if(typeof module!=="undefined")module.exports=RailCoordination;
