"use strict";
const assertNode=require("node:assert/strict");
const data=require("../js/rail-operation-data.js");
const base=require("../js/rail-operation.js").create(data);
const engine=require("../js/rail-dispatch.js").create(base,data);
const network=require("../js/rail-network.js");
const trains=require("../js/rail-timetable.js").build(network.lines,network.ST,network.BT).filter(t=>t.line==="ツァパ線");
function assert(ok,msg){assertNode.ok(ok,msg)}
function auditScenario(engine,trains,minutes,step){engine.setDelay(minutes);let samples=0,minSOC=100,maxSpeed=0,waits=0,runCount=0,shuntCount=0,maxDelay=0;for(let d=0;d<4;d++){const p=engine.plan(d),next=engine.plan((d+1)%4);
 assert(p.trips.size===18,"trip count");assert(p.events.filter(e=>e.kind==="shunt").length===10,"shunt count");runCount+=p.trips.size;shuntCount+=10;
 for(const id of Object.keys(p.final))assert(Math.abs(p.final[id]-next.initial[id])<1e-6,"Midnight SOC discontinuity");
 for(const tr of trains){const actual=engine.actualTrip(d,tr);if(minutes===0)assert(actual.events.every((e,i)=>e.arr===tr.events[i].arr&&e.dep===tr.events[i].dep),"Timetable changed");assert(actual.events.every((e,i)=>e.arr>=tr.events[i].arr&&e.dep>=tr.events[i].dep),"Early arrival/departure");for(let i=0;i<actual.events.length-1;i++)assert(actual.events[i+1].arr-actual.events[i].dep===tr.events[i+1].arr-tr.events[i].dep,"Changed running time");assert(actual.events.at(-1).arr<1440,"Day overflow")}
 const first=p.trips.get("tsapa-down-360");assert(first.start_min===360+minutes,"Initial delay");waits+=p.waits.length;maxDelay=Math.max(maxDelay,...p.events.filter(e=>e.kind==="run").map(e=>e.start-e.scheduledStart));
 // Reservations are checked at every event boundary, not only periodic samples.
 const boundaries=[...new Set([...p.events.flatMap(e=>[e.start,e.end]),...p.locks.flatMap(l=>[l.start,l.end])])].filter(x=>x<86400);
 function check(t,collect){const seen=new Map(),locks=new Map();let chargeD=0,chargeN=0;
 for(const s of engine.frame(d,t)){assert(Number.isFinite(s.soc)&&s.soc>=20-1e-6&&s.soc<=90+1e-6,"SOC bound");assert(s.speed>=-1e-6&&s.speed<=120.001,"Speed bound");if(s.kind==="shunt")assert(s.speed<=15.001,"Shunt speed");if(collect){minSOC=Math.min(minSOC,s.soc);maxSpeed=Math.max(maxSpeed,s.speed)}
 for(const r of new Set([...s.occupied.map(e=>"e:"+e),...s.near.map(n=>"n:"+n),...s.reserved.map(e=>"e:"+e)])){assert(!seen.has(r)||seen.get(r)===s.unit,"Occupied/reserved conflict: "+d+" "+t+" "+r);seen.set(r,s.unit)}
 for(const k of s.locks){assert(!locks.has(k)||locks.get(k)===s.unit,"Direction conflict");locks.set(k,s.unit)}
 if(s.charging){const track=s.track||s.node,tr=engine.tracks.get(track);if(track?.startsWith("D-"))chargeD+=tr.charger_kw||0;if(track?.startsWith("N-"))chargeN+=tr.charger_kw||0;}
 }assert(chargeD<=1000&&chargeN<=500,"Yard feeder limit");}
 for(const x of boundaries)check(x,false);
 for(let sec=0;sec<86400;sec+=step){check(sec,true);samples++}
 }return {minutes,step,samples,minSOC:+minSOC.toFixed(3),maxSpeed:+maxSpeed.toFixed(3),waits,runCount,shuntCount,maxDelay};}
for(const m of [0,5,10,20])console.log(auditScenario(engine,trains,m,m===20?1:5));
engine.setDelay(20);
assert(engine.plan(0).trips.get("tsapa-up-372").events[3].dep_min===418,"Kirago delay");
assert(engine.signals(0,410*60).find(s=>s.id==="71-P2-U-EXIT").aspect==="stop","Red departure");
assert(engine.signals(0,418*60).find(s=>s.id==="71-P2-U-EXIT").aspect==="proceed","Green departure");
