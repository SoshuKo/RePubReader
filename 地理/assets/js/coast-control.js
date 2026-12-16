// Coast line block, route, signal, power and ATS model.
// Directional blocks are at most 500 m.  Reservations include the physical
// train length and a 30 second clearing margin, matching the Havareiki line.
const CoastControl=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function create(model){
  const span=model.spec.lengthM,count=Math.ceil(span/500),blockLength=span/count;
  const boundaries=Array.from({length:count+1},(_,i)=>i*blockLength);
  const blocks=[];
  for(const dir of [1,-1])for(let i=0;i<count;i++){
   const a=boundaries[i],b=boundaries[i+1];
   blocks.push({id:"CB-"+(dir>0?"D":"U")+"-"+String(i+1).padStart(3,"0"),dir,index:i,
    entry:dir>0?a:b,exit:dir>0?b:a,lo:a,hi:b,length:b-a,lane:0});
  }
  const signals=blocks.map(b=>({id:b.id+"-S",block:b.id,dir:b.dir,x:b.entry,y:b.dir>0?-3.2:7.4}));
  const signalById=new Map(signals.map(s=>[s.id,s]));
  const halfLength=run=>run.family.cars*run.family.length/2;
  const blockById=new Map(blocks.map(b=>[b.id,b]));
  // Fast path for liveAspect: judge only the target and next block
  // instead of rebuilding the full snapshot (all blocks x all states)
  // on every animation frame, which at 10x speed meant a full
  // snapshot per frame.  Results are identical to snapshot rows.
  function occupiedIn(b,states){return states.filter(s=>s.tripId&&s.dir===b.dir&&s.trackId===(b.dir>0?"CB-D-main":"CB-U-main")&&
      s.p[0]+halfLength(model.runById.get(s.legId))>b.lo&&s.p[0]-halfLength(model.runById.get(s.legId))<b.hi)}
  function reservedIn(blockId,t,day){
   reservations(day);
   if(!reservationCache.byBlock){
    reservationCache.byBlock=new Map();
    for(const r of reservationCache.value){
     if(!reservationCache.byBlock.has(r.block))reservationCache.byBlock.set(r.block,[]);
     reservationCache.byBlock.get(r.block).push(r);
    }
   }
   return (reservationCache.byBlock.get(blockId)||[]).filter(r=>t>=r.reservedFrom&&t<=r.reservedTo);
  }
  function blockState(b,t,states,day){
   const occupied=occupiedIn(b,states),reserved=reservedIn(b.id,t,day);
   const conflict=occupied.length>1||reserved.filter(r=>t>=r.enter&&t<=r.exit).length>1;
   return {state:conflict?"conflict":occupied.length?"occupied":reserved.length?"reserved":"free",
    units:[...new Set([...occupied.map(s=>s.unit),...reserved.map(r=>r.unit)])]};
  }

  let reservationCache={key:"",value:null},routeCache={key:"",value:null};
  function reservations(day=0){
   const key=model.revision+":"+day;
   if(reservationCache.key===key)return reservationCache.value;
   const out=[];
   for(const run of model.runs){
    const unit=model.unitFor(day,run.id),half=halfLength(run);
    for(const b of blocks){if(b.dir!==run.dir)continue;
     if(b.hi<=run.lo||b.lo>=run.hi)continue;
     if(Math.abs(model.laneY((b.lo+b.hi)/2,run.dir,run.service,run)-(run.dir>0?0:4.2))>4)continue;
     const enter=model.actualTimeAt(run,b.entry-run.dir*half);
     const exit=model.actualTimeAt(run,b.exit+run.dir*half);
     out.push({block:b.id,dir:b.dir,unit,trip:run.tripId,leg:run.id,enter,exit,reservedFrom:enter-60,reservedTo:exit+30});
    }
   }
   reservationCache={key,value:out,byBlock:null};return out;
  }
  function stationRoutes(day=0){
   const key=model.revision+":"+day;
   if(routeCache.key===key)return routeCache.value;
   const out=[];
   for(const run of model.runs){
    const unit=model.unitFor(day,run.id);
    for(const e of run.events){if(!e.stop)continue;
     const st=model.stations.find(s=>s.code===e.code),trackId=model.trackIdAt(st.x,run.dir,run.service,run);
     const y=model.laneY(st.x,run.dir,run.service,run);
     out.push({id:run.id+"@"+e.code,name:st.name+" "+trackId,unit,trip:run.id,track:trackId,
      start:e.arr*60+model.delayAt(run,st.x-run.dir*1)-60,end:e.dep*60+model.delayAt(run,st.x+run.dir*1)+30,points:[[st.x-420,y],[st.x+420,y]],kind:"station"});
    }
   }
   // Depot throat routes for coast-pool and Frikau units at terminals.
   for(const unit of model.allUnits){
    const role=model.roleForUnit(day,unit);if(!role)continue;
    for(const {run} of model.jobsForUnit(day,unit)){
     const term=run.events[0].code,endTerm=run.events.at(-1).code;
     if(model.depotRoads[term]){
      const st=model.stations.find(q=>q.code===term);
      out.push({id:unit+"-out-"+run.id,name:st.name+" 出庫進路",unit,trip:run.tripId,track:term+"-throat-out",
       start:model.actualStart(run)-180,end:model.actualStart(run),
       points:[[st.x+model.depotRoads[term].side*900,34],[st.x,model.laneY(st.x,run.dir,run.service,run)]],kind:"out"});
     }
     if(model.depotRoads[endTerm]){
      const st=model.stations.find(q=>q.code===endTerm);
      out.push({id:unit+"-in-"+run.id,name:st.name+" 入庫進路",unit,trip:run.tripId,track:endTerm+"-throat-in",
       start:model.actualEnd(run),end:model.actualEnd(run)+180,
       points:[[st.x,model.laneY(st.x,run.dir,run.service,run)],[st.x+model.depotRoads[endTerm].side*900,34]],kind:"in"});
     }
    }
   }
   routeCache={key,value:out};return out;
  }
  let cache={key:"",value:null};
  function snapshot(day=0,t=0){
   const key=model.revision+":"+day+":"+Math.floor(t);
   if(cache.key===key)return cache.value;
   const states=model.frame(t,day),routes=stationRoutes(day);
   // Always refresh reservations for the requested day/revision;
   // reusing a previous day's byBlock index would judge aspects
   // from stale reservations after a day or scenario change.
   const allReservations=reservations(day);
   if(!reservationCache.byBlock){
    reservationCache.byBlock=new Map();
    for(const r of allReservations){
     if(!reservationCache.byBlock.has(r.block))reservationCache.byBlock.set(r.block,[]);
     reservationCache.byBlock.get(r.block).push(r);
    }
   }
   const resByBlock=new Map();
   for(const [block,list] of reservationCache.byBlock){
    const active=list.filter(r=>t>=r.reservedFrom&&t<=r.reservedTo);
    if(active.length)resByBlock.set(block,active);
   }
   // Occupancy by inverse lookup (state -> candidate blocks)
   // instead of blocks x states filtering; predicate is unchanged.
   const occByBlock=new Map();
   for(const s of states){
    if(!s.tripId||s.trackId!==(s.dir>0?"CB-D-main":"CB-U-main"))continue;
    const half=halfLength(model.runById.get(s.legId));
    const i0=Math.max(0,Math.floor((s.p[0]-half)/blockLength)-1);
    const i1=Math.min(count-1,Math.floor((s.p[0]+half)/blockLength)+1);
    for(let i=i0;i<=i1;i++){
     const b=blocks[(s.dir>0?0:count)+i];
     if(s.p[0]+half>b.lo&&s.p[0]-half<b.hi){
      if(!occByBlock.has(b.id))occByBlock.set(b.id,[]);
      occByBlock.get(b.id).push(s);
     }
    }
   }
   const rows=blocks.map(b=>{
    const occupied=occByBlock.get(b.id)||[];
    const reserved=resByBlock.get(b.id)||[];
    const conflict=occupied.length>1||reserved.filter(r=>t>=r.enter&&t<=r.exit).length>1;
    return {...b,state:conflict?"conflict":occupied.length?"occupied":reserved.length?"reserved":"free",
     units:[...new Set([...occupied.map(s=>s.unit),...reserved.map(r=>r.unit)])],
     trips:[...new Set([...occupied.map(s=>s.tripId),...reserved.map(r=>r.trip)])]};
   });
   const activeRoutes=routes.filter(r=>t>=r.start&&t<=r.end);
   // Route locking conflict: two different units holding the same track
   // (station track, loop or depot throat) at the same time.
   const byTrack=new Map();
   for(const r of activeRoutes){
    if(!byTrack.has(r.track))byTrack.set(r.track,[]);
    byTrack.get(r.track).push(r);
   }
   let routeConflicts=0;
   const core=r=>r.kind==="station"?[r.start+60,r.end-30]:[r.start,r.end];
   for(const r of activeRoutes){
    const [rs,re]=core(r);
    r.conflicts=byTrack.get(r.track).filter(q=>{
     if(q===r||q.unit===r.unit)return false;
     const [qs,qe]=core(q);
     if(Math.min(re,qe)-Math.max(rs,qs)<=0)return false;
     const rx=r.points.map(pt=>pt[0]),qx=q.points.map(pt=>pt[0]);
     return Math.min(Math.max(...rx),Math.max(...qx))-
      Math.max(Math.min(...rx),Math.min(...qx))>0;
    }).map(q=>q.id);
    r.conflict=r.conflicts.length>0;
    if(r.conflict)routeConflicts++;
   }
   const yardLocks=activeRoutes.filter(r=>r.kind==="in"||r.kind==="out")
    .map(r=>({...r,conflict:r.conflict,conflicts:r.conflicts}));
   const value={day,t,states,rows,activeRoutes,yardLocks,routeConflicts,
    conflicts:rows.filter(r=>r.state==="conflict").length+routeConflicts};
   cache={key,value};return value;
  }
  function nearbySignals(x0,x1){return signals.filter(s=>s.x>=x0-600&&s.x<=x1+600)}
  function liveAspect(id,t,states,day=0){
   // Accept a block id as well as its signal id (block view aggregation
   // passes block ids); signal ids are block id + "-S".
   const signal=signalById.get(id)||signalById.get(id+"-S");
   if(!signal)return {aspect:"red"};
   const sts=states||model.frame(t,day),block=blockById.get(signal.block);
   const row=block?blockState(block,t,sts,day):null;
   if(!row||row.state==="occupied"||row.state==="conflict")return {aspect:"red",block:signal.block};
   const nextIndex=block.index+signal.dir;
   const nextBlock=nextIndex>=0&&nextIndex<count?blocks[(signal.dir>0?0:count)+nextIndex]:null;
   const next=nextBlock?blockState(nextBlock,t,sts,day):null;
   // A reservation held only by the train approaching this signal is
   // its own route, not a reason for caution.
   const approaching=sts
    .filter(q=>q.tripId&&q.dir===signal.dir&&(signal.x-q.p[0])*signal.dir>=-100&&(signal.x-q.p[0])*signal.dir<=800)
    .sort((a,b)=>Math.abs(signal.x-a.p[0])-Math.abs(signal.x-b.p[0]))[0];
   const reservedByOther=row.state==="reserved"&&
    row.units.some(u=>u!==approaching?.unit);
   if(reservedByOther||next?.state==="occupied"||next?.state==="conflict")return {aspect:"yellow",block:signal.block};
   return {aspect:"green",block:signal.block};
  }
  const aspect=(id,t)=>liveAspect(id,t,model.frame(t,0),0);

  // Power districts: at most 10 km, 3 MW rectifier units, 60% margin (dispatch holds bunch trains), N-1.
  const districtCount=Math.ceil(span/10000),districtLength=span/districtCount;
  const districts=Array.from({length:districtCount},(_,i)=>({
   id:"CB-PS-"+String(i+1).padStart(2,"0"),index:i,lo:i*districtLength,hi:(i+1)*districtLength,
   x:(i+.5)*districtLength,y:i%2?19:-15,units:2,installedKw:6000,peakKw:0
  }));
  const districtAt=x=>districts[clamp(Math.floor(x/districtLength),0,districtCount-1)];
  for(let t=0;t<86400;t+=60){
   const loads=new Array(districtCount).fill(0);
   for(const s of (model.powerStates?model.powerStates(t):model.frame(t,0)))if(s.tripId)loads[districtAt(s.p[0]).index]+=Math.max(0,model.loadKw(s));
   districts.forEach((d,i)=>{d.peakKw=Math.max(d.peakKw,loads[i])});
  }
  for(const d of districts){
   d.units=clamp(Math.ceil(d.peakKw*1.6/3000)+1,3,7); // 60% margin: dispatch holds bunch trains
   d.installedKw=d.units*3000;d.n1Kw=(d.units-1)*3000;
  }
  function nearSubstations(x0,x1){return districts.filter(d=>d.x>=x0-12000&&d.x<=x1+12000)
   .map(d=>({id:d.id,x:d.x,y:d.y,units:d.units,installedKw:d.installedKw}))}
  function liveSupply(t,day,x){
   const d=districtAt(x),states=model.frame(t,day).filter(s=>s.tripId&&districtAt(s.p[0])===d);
   const kw=states.reduce((sum,s)=>sum+model.loadKw(s),0);
   const current=Math.max(0,kw)*1000/1500;
   const resistance=0.002+0.004*Math.abs(x-d.x)/1000/2;
   const voltage=1500-current*resistance;
   return {district:d.id,kw,voltage,installedKw:d.installedKw,n1Kw:d.n1Kw,
    ok:kw<=d.n1Kw&&voltage>=1200,trains:states.length};
  }
  function powerAudit(day=0,stepSeconds=30){
   let peak=0,minVoltage=Infinity,over=0,samples=0;
   for(let t=0;t<86400;t+=stepSeconds)for(const d of districts){
    const q=liveSupply(t,day,d.x);samples++;peak=Math.max(peak,q.kw);minVoltage=Math.min(minVoltage,q.voltage);if(!q.ok)over++;
   }
   return {districts:districtCount,samples,peakKw:peak,minVoltage,over,
    installedKw:districts.reduce((s,d)=>s+d.installedKw,0)};
  }

  // ATS: 2 s reaction, service brake, grade correction.
  function brakingDistance(speedKmh,grade=0,brake=0.65){
   const v=speedKmh/3.6,effective=Math.max(0.25,brake+9.80665*grade);
   return v*2+v*v/(2*effective);
  }
  function allowedSpeedKmh(distance,grade=0,brake=0.65){
   const effective=Math.max(0.25,brake+9.80665*grade);
   const v=-2*effective+Math.sqrt(4*effective*effective+2*effective*Math.max(0,distance));
   return v*3.6;
  }
  function simulateStop(speedKmh,distance,grade=0){
   let v=speedKmh/3.6,x=0,t=0;const dt=0.05,effective=Math.max(0.25,0.65+9.80665*grade);
   while(v>0&&t<300){const a=t<2?0:effective;v=Math.max(0,v-a*dt);x+=v*dt;t+=dt}
   return {distance:x,time:t,within:x<=distance,margin:distance-x};
  }

  return {blocks,boundaries,signals,districts,snapshot,reservations,stationRoutes,
   nearbySignals,liveAspect,aspect,districtAt,nearSubstations,liveSupply,powerAudit,
   brakingDistance,allowedSpeedKmh,simulateStop,
   dispatchRevision:()=>model.revision};
 }
 return {create};
})();
if(typeof module!=="undefined")module.exports=CoastControl;
