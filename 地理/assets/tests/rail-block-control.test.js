"use strict";
const nodeAssert=require("node:assert/strict"),data=require("../js/rail-operation-data.js"),base=require("../js/rail-operation.js").create(data),engine=require("../js/rail-dispatch.js").create(base,data),network=require("../js/rail-network.js"),trains=require("../js/rail-timetable.js").build(network.lines,network.ST,network.BT).filter(t=>t.line==="ツァパ線");
function assert(v,m){nodeAssert.ok(v,m)}
function check(engine,data,trains,assert){
 const reports=[];
 for(const scenario of [0,5,10,20,120]){
  engine.setDelay(scenario);let samples=0,minimum=100,maximum=0,holds=0,passed=0,report=null,signalChecks=0;
  for(let d=0;d<4;d++){
   const p=engine.plan(d),next=engine.plan((d+1)%4);
   assert(p.trips.size===18,"Trip count");assert(p.events.filter(e=>e.kind==="shunt").length===10,"Shunt count");
   for(const id of Object.keys(p.final))assert(Math.abs(p.final[id]-next.initial[id])<1e-6,"SOC continuity");
   for(const tr of trains){const a=engine.actualTrip(d,tr);if(!scenario)assert(a.events.every((e,i)=>e.arr===tr.events[i].arr&&e.dep===tr.events[i].dep),"Unchanged timetable");assert(a.events.every((e,i)=>e.arr>=tr.events[i].arr&&e.dep>=tr.events[i].dep),"Early operation")}
   const step=scenario===120?1:5;
   for(let t=0;t<86400;t+=step){const ss=engine.frame(d,t),owned=new Map(),locks=new Map();samples++;
    for(const s of ss){minimum=Math.min(minimum,s.soc);maximum=Math.max(maximum,s.speed);assert(s.soc>=20-1e-6&&s.soc<=90+1e-6&&s.speed<=120.001,"Physical bounds");
     for(const r of new Set([...s.occupied,...s.reserved].map(e=>"e:"+e).concat(s.near.map(n=>"n:"+n)))){assert(!owned.has(r)||owned.get(r)===s.unit,"Resource conflict");owned.set(r,s.unit)}
     for(const k of s.locks){assert(!locks.has(k)||locks.get(k)===s.unit,"Direction lock");locks.set(k,s.unit)}
     if(s.signalHold){holds++;assert(s.speed===0&&Math.abs(s.km-4.16)<1e-8,"Signal hold position");assert(engine.signals(d,t).find(s=>s.id==="0A-E-B01-D").aspect==="stop","Signal hold aspect")}
    }
    if(t%60===0){const sig=engine.signals(d,t),blocks=engine.blocks(d,t);assert(sig.length===66&&blocks.length===29,"Equipment counts");for(const b of blocks){assert(b.lengthM<=4000,"Block segment length");if(b.state!=="free")assert(owned.get("e:"+b.id)===b.unit,"Block owner");}for(const q of sig.filter(q=>q.aspect!=="stop"))assert(ss.some(s=>s.unit===q.unit&&s.kind==="run"&&s.direction===q.direction),"Signal without authorized train");signalChecks++}
   }
   for(const [id,actions] of p.byUnit)for(const a of actions.filter(a=>a.kind==="run")){
    const dir=a.trip.direction==="down"?1:-1,start=engine.stations.get(a.stationFrom).km,end=engine.stations.get(a.stationTo).km,half=engine.consist(id).lengthM/2000;
    const applicable=data.line.signals.filter(s=>s.direction===a.trip.direction&&(s.km-start)*dir>half&&(end-s.km)*dir>=0&&(s.track?s.track===a.from:s.node?a.path.spans.some(e=>e.a===s.node):s.kind==="home"&&Math.abs(end-s.km)<.31));
    for(const sig of applicable){let lo=a.actualStart,hi=a.actualEnd-1e-6;
     for(let i=0;i<35;i++){const mid=(lo+hi)/2,s=engine.frame(d,mid).find(s=>s.unit===id);if((s.km+dir*half-sig.km)*dir<0)lo=mid;else hi=mid}
     const q=engine.signals(d,Math.max(a.actualStart,lo-.005)).find(s=>s.id===sig.id);
     assert(q.aspect!=="stop","Red crossing "+sig.id+" "+a.trip.train_id+" "+lo);passed++;
    }
   }
   if(scenario===120){const a=[...p.byUnit.values()].flat().find(a=>a.exercise),t=a.actualStart+a.exercise.t1;
    assert(engine.signals(d,a.actualStart).find(s=>s.id==="0A-P3-D-EXIT").aspect==="caution","Approach caution");
    assert(engine.signals(d,t+120).find(s=>s.id===a.exercise.signal).aspect==="proceed","Release green");
    assert(engine.frame(d,t+120).find(s=>s.unit===a.trip.unit).speed===0,"Restart from zero");
    assert(p.trips.get("tsapa-down-360").events[1].arr_min===385,"Recomputed arrival");
    report={stopStart:t,restart:t+120,arrival:a.actualEnd,extra:a.actualEnd-a.actualStart-(a.end-a.start)};
   }
  }
  if(scenario===120)assert(holds===480,"4 x 120 s stops");
  reports.push({scenario,samples,minimum:+minimum.toFixed(3),maximum:+maximum.toFixed(3),holds,passed,signalChecks,report});
 }
 return reports;
}
console.log(check(engine,data,trains,assert));
