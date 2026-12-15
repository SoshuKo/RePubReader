// One authority feeds train markers, timetable overlay, signal lamps and the diorama.
// Only fictional RePubS replay data is handled here.
const HavareikiOperationBridge=(()=>{
 "use strict";
 const DAY=1440, line="ハヴァレイキ線", airport="Á-Lĭnar";
 const mod=(n,b)=>((n%b)+b)%b;
 const vocabulary={wait:"信号待ち",waiting:"信号待ち",held:"信号待ち",hold:"信号待ち",dwell:"停車",station:"停車",run:"営業走行",running:"営業走行",approach:"接近",pass:"通過"};
 const nativeKey=(p)=>p==="red"||p==="stop"?"red":p==="yellow"||p==="caution"?"yellow":p==="green"||p==="proceed"?"green":"red";
 const holds=s=>["wait","waiting","held","hold","waiting-signal","queued"].includes(s.phase);
 function create(network,scene,fleet,k,passenger,returnRun,build,options={}){
  if(!build?.create)throw Error("ハヴァレイキ全線の運行エンジンが見つかりません");
  const stations=scene.stations, byStation=new Map(stations.map(s=>[s.code,s]));
  const extraReturn={id:"HV-R01",line,type:"deadhead",name:"国境回送",events:returnRun.events.map(e=>{
   const st=byStation.get(e.code);return {...e,name:st?.name,xy:network.ST[e.code],stop:true,arr:e.arr/60,dep:e.dep/60};
  })};
  const roster=passenger.filter(t=>t.line===line||t.line===airport).concat(scene.freight.trains,extraReturn);
  const jobs=new Map(fleet.jobs.map(r=>[r.id,r]));
  const byTrip=new Map(roster.map(t=>[t.id,t]));
  const selected=new Map();
  const oldFrame=scene.frame,oldControl=scene.control, allBlocks=scene.signals.blocks;
  const drawn=new Set(allBlocks.map(b=>b.id));
  const stationHeads=new Set(stations.flatMap(s=>["HV-"+s.code+"-up","HV-"+s.code+"-down"]));
  const cycleDays=scene.maintenance.cycleDays;
  const classFor=(t)=>t.type==="freight"?"貨物":t.type==="deadhead"?"回送":t.type==="airport"?"空港急行":"旅客";
  function forDay(day){
   day=mod(day,cycleDays);
   let plan=selected.get(day);
   if(plan)return plan;
   const previous=mod(day-1,cycleDays);
   function dayTrains(cycle,offset,suffix){
    return roster.map(t=>{
     // On the airport service only the shared Triport–Ilaa route is controlled here.
     const events=t.line===airport?t.events.filter(e=>["20","05"].includes(e.code)):t.events;
     const shift=(jobs.get(t.id)?.delay||0)/60+offset+(options.departureAdjustments?.[t.id]||0);
     const unit=fleet.unitFor(cycle,t.id)||(t.type==="freight"?t.id:t.unit)||t.id;
     const scheduledUnit=jobs.has(t.id);
     return {...t,id:t.id+suffix,sourceTripId:t.id,unit,
      turnSeconds:scheduledUnit?900:0,
      outsideBeforeSec:t.line===airport?Math.round((events[0].dep-t.events[0].dep)*60):0,
      outsideAfterSec:t.line===airport?Math.round((t.events.at(-1).arr-events.at(-1).arr)*60):0,
      lengthM:t.cars?t.cars.reduce((v,c)=>v+c.length+.45,0):k.length_m*k.cars_per_unit,
      events:events.map(e=>({...e,arr:e.arr+shift,dep:e.dep+shift}))};
    });
   }
   const list=dayTrains(previous,-DAY,"@-1").concat(dayTrains(day,0,""));
   const own=scene.maintenance.schedule[day]?.possessions||[], prior=scene.maintenance.schedule[previous]?.possessions||[];
   const compound=prior.map(p=>({...p,id:p.id+"@-1",jobId:p.jobId+"@-1",start:p.start-DAY,end:p.end-DAY,day:null})).concat(own.map(p=>({...p,day:null})));
   plan=build.create(network,{trains:list,blocks:allBlocks,possessions:compound,day});
   const job=scene.maintenance.schedule[day], workStart=job?.start;
   plan.workApproved=Number.isFinite(workStart)&&own.length>0&&own.every(p=>plan.frame(workStart).possessions.some(q=>q.id===p.id&&q.status==="active"));
   plan.workPlan=job;
   if(selected.size>=3)selected.delete(selected.keys().next().value);
   selected.set(day,plan);return plan;
  }
  let snapshot=null,when="",minuteNow=0,dayNow=0,replayFrame=null,routeMap=null,blockMap=null,standKey="",stand=[];
  function get(day,t){
   const key=day+":"+t;
   if(key!==when){
    if(dayNow!==day)eventCache.clear();dayNow=day;minuteNow=t/60;when=key;snapshot=forDay(day).frame(minuteNow);
    replayFrame=snapshot.trains??[];
    routeMap=new Map((snapshot.stations||[]).flatMap(s=>(s.routes||[]).flatMap(r=>[[r.id,r],["HV-"+s.code+"-"+r.direction,r]])));
    blockMap=new Map((snapshot.blocks||[]).map(b=>[b.id,b]));
   }
   return snapshot;
  }
  function scheduledTrip(day,trip){
   const times=options.times?.(day,trip.id);
   if(!times)return trip;
   const controlled=trip.line===airport?trip.events.filter(e=>["20","05"].includes(e.code)):trip.events;
   if(times.length!==2*controlled.length)return trip;
   const by=new Map(controlled.map((e,i)=>[e.code,[times[2*i],times[2*i+1]]]));
   const lead=controlled[0]!==trip.events[0],tail=controlled.at(-1)!==trip.events.at(-1);
   let offset=times[1]-controlled[0].dep;
   return {...trip,events:trip.events.map(e=>{
    const a=by.get(e.code);
    if(a){
     const dwell=e.dep-e.arr;
     const arr=lead&&e===controlled[0]?Math.floor(a[1]-dwell+1e-8):a[0];
     const dep=tail&&e===controlled.at(-1)?Math.floor(a[0]+dwell+1e-8):a[1];
     offset=dep-e.dep;return {...e,arr,dep};
    }
    return {...e,arr:Math.floor(e.arr+offset+1e-8),dep:Math.floor(e.dep+offset+1e-8)};
   })};
  }
  let eventCache=new Map();
  function delayOf(v,day,trip){
   if(!options.times)return Number(v.delayMinutes)||0;
   const schedule=scheduledTrip(/@-1$/.test(v.id)?day-1:day,trip).events;
   const code=v.at||v.to, scheduled=schedule.find(e=>e.code===code);
   let events=eventCache.get(v.id);
   if(!events){events=forDay(day).eventsFor(v.id);eventCache.set(v.id,events);}
   const actual=events?.find(e=>e.code===code);
   if(!scheduled||!actual)return 0;
   const depart=!!v.at&&v.phase!=="arrived", actualTime=depart?actual.actualDep:actual.actualArr;
   const offset=/@-1$/.test(v.id)?DAY:0;
   return Math.max(0,Math.floor(actualTime+offset+1e-8)-(depart?scheduled.dep:scheduled.arr));
  }
  function asStock(v,day){
   const code=String(v.sourceTripId||v.tripId||v.id).replace(/@-1$/,""),trip=byTrip.get(code), st=byStation.get(v.at), from=byStation.get(v.from),to=byStation.get(v.to);
   if(!trip)return null;
   const sign=v.direction==="up"||v.direction===-1?-1:1;
   const lane=sign===1?0:4.2;
   const localX=Number.isFinite(v.xKm)?v.xKm*1000:st?.x;
   if(!Number.isFinite(localX))return null;
   const point=[localX,v.track==="passing"?(sign===1?-11:15.2):lane];
   const direction=[sign,0],type=classFor(trip),speed=holds(v)?0:(Number(v.speedKmh??v.speed)||0);
   const id=v.unit||fleet.unitFor(day,trip.id)||trip.id;
   const status=holds(v)?"信号待ち":vocabulary[v.phase]||"走行", track=st?.name||(from&&to?from.name+" → "+to.name:"");
   let cars;
   if(trip.cars){let marker=0;cars=trip.cars.map((design,i)=>{
    const p=[point[0]-sign*(marker+design.length/2),point[1]];marker+=design.length+.45;
    return {id:id+"-"+i,p,u:direction,design};
   });}else cars=Array.from({length:k.cars_per_unit},(_,i)=>({id:id+"-"+(i+1),
    p:[point[0]-sign*((sign===1?k.cars_per_unit-1-i:i)+.5)*k.length_m,point[1]],u:direction}));
   return {unit:id,tripId:trip.id,p:point,speed,status:holds(v)?type+"・信号待ち":type+"・"+status,track,
    cars,waitReason:holds(v)?v.reason||"進路の開通待ち":"",delayMinutes:delayOf(v,day,trip),phase:v.phase,at:v.at,from:v.from,to:v.to};
  }
  function frame(t,day=0){
   get(day,t);
   const trains=replayFrame.map(v=>asStock(v,day)).filter(Boolean);
   const ids=new Set(trains.map(v=>v.unit));
   // Keep yard geography/objects and the genuine maintenance fleet. Timetable-
   // interpolated revenue/shunt movements never share the authoritative rails.
   const plan=forDay(day), win=plan.workPlan, inWindow=win?.start<=t/60&&t/60<win?.end;
   const granted=inWindow&&plan.workApproved&&win.possessions.every(p=>snapshot.possessions.some(w=>w.id===p.id&&w.status==="active"));
   const key=day+":"+Math.floor(t)+":"+Boolean(granted);
   if(standKey!==key){
    standKey=key;
    stand=oldFrame(t,day).filter(s=>/^HV-MB/.test(s.unit)?(!inWindow||granted):
     /^(TP|MD|TN|RD|HV|YS)-F-[SL]$/.test(s.unit)||(!s.tripId&&s.speed<.1&&/留置|予備|待機/.test(s.status)&&s.track&&/-(S|L)/.test(s.track)));
    if(inWindow&&!granted)for(const base of scene.maintenance.bases)for(const v of base.vehicles){
     const pos=[base.km*1000+v.home[0],v.home[1]],g=v.geometry;
     stand.push({unit:v.id,p:pos,speed:0,status:"基地待機・保線進路未確保",track:v.track,cars:[{id:v.id,p:pos,u:[1,0],
      design:{name:g.name,length:g.lengthM,width:g.widthM,height:3.2,color:g.body,roof:g.roof,type:v.type,pieces:g.pieces,tools:g.tools,deck:g.deck}}]});
    }
   }
   const work=stand.filter(s=>!ids.has(s.unit));
   return trains.concat(work);
  }
  function actualTrip(day,trip){
   if(!byTrip.has(trip.id))return trip;
   const plan=forDay(day), events=plan.eventsFor(trip.id);
   if(!Array.isArray(events)||!events.length)return trip;
   const by=new Map(events.map(e=>[e.code,e]));
   const first=trip.events.find(e=>e.code===events[0].code);
   const lead=first!==trip.events[0], tail=events.at(-1).code!==trip.events.at(-1).code;
   let offset=lead?events[0].actualDep-first.dep:0;
   return {...trip,events:trip.events.map(e=>{
    const a=by.get(e.code);
    if(a&&Number.isFinite(a.actualArr??a.arr)&&Number.isFinite(a.actualDep??a.dep)){
     const dwell=e.dep-e.arr, arr=lead&&e===first?a.actualDep-dwell:a.actualArr??a.arr,
       dep=tail&&e.code===events.at(-1).code?a.actualArr+dwell:a.actualDep??a.dep;
     offset=dep-e.dep;return {...e,arr,dep};
    }
    return {...e,arr:e.arr+offset,dep:e.dep+offset};
   })};
  }
  function mapPosition(day,t,trip){
   get(day,t);const v=replayFrame.find(v=>v.id===trip.id)||replayFrame.find(v=>(v.sourceTripId||v.tripId)===trip.id||v.id===trip.id+"@-1");
   if(!v)return null;
   const s=asStock(v,day);if(!s)return null;
   const source=byTrip.get(trip.id)||trip, actual=actualTrip(day,source), st=byStation.get(v.at), from=byStation.get(v.from), to=byStation.get(v.to);
   const [x,y]=scene.alignment.mapPoint(...s.p);
   const at=v.at?actual.events.findIndex(e=>e.code===v.at):actual.events.findIndex(e=>e.code===v.to)-1;
   return {x,y,at:st?.name,from:from?.name,to:to?.name,next:actual.events.slice(Math.max(0,at+1)).find(e=>e.stop)?.name||actual.events.at(-1)?.name,
    unit:s.unit,speed:s.speed,delaySeconds:s.delayMinutes*60,waitReason:s.waitReason,blockId:v.blockId};
  }
  const control={
   ...oldControl,
   nearbySignals(lo,hi,branch){return oldControl.nearbySignals(lo,hi,branch).filter(s=>branch||drawn.has(s.id)||stationHeads.has(s.id));},
   refresh(t,day=dayNow){return get(day,t);},
   aspect(id,t){get(dayNow,t);const b=blockMap.get(id)||routeMap.get(id);
    // No authority from a prior playback when the active controller does not provide one.
    return {...b,aspect:nativeKey(b?.aspect),reason:b?.reason||"連動進路未設定"};},
   liveAspect(id,t){return this.aspect(id,t);}
  };
  // Expose all native lamp locations (including the closed foreign branch), but
  // indications without replay authority remain red.
  return {view:{...scene,frame,control,showDelay:true,followUnits:scene.followUnits?.concat([...fleet.units,...fleet.reserves].filter(u=>u.pool==="airport"))||[]},frame,get,forDay,scheduledTrip,actualTrip,mapPosition,has:id=>byTrip.has(id),roster,stationBy:byStation,cycleDays};
 }
 return {create};
})();
if(typeof module!=="undefined")module.exports=HavareikiOperationBridge;
