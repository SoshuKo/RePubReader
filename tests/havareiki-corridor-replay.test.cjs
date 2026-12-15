'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const n=require('../地理/assets/js/rail-network.js');
const tt=require('../地理/assets/js/rail-timetable.js');
const replay=require('../地理/assets/js/havareiki-corridor-replay.js');
const line='ハヴァレイキ線';
const plan=(id, type, codes, times, options={})=>({id,type,line,events:codes.map((code,i)=>{
  const [arr,dep]=Array.isArray(times[i])?times[i]:[times[i],times[i]];
  return {code,arr,dep};
}),...options});
function verifyNoOverlap(c,minutes) {
  assert.deepEqual(c.audit.overlaps,[]);
  for(const m of minutes){
    const f=c.frame(m);
    assert(f.blocks.every(b=>b.trainIds.length<=1));
    for(const b of f.blocks)if(b.trainIds.length)assert.equal(b.aspect,'red');
  }
}
test('follows the already committed timetable data across all 22 stations and 21 segments without overlap', ()=>{
  const trips=tt.build(n.lines,n.ST,n.BT).filter(t=>t.line===line);
  const src=structuredClone(trips[0].events),c=replay.create(n,{trains:trips});
  assert.equal(c.audit.stations,22);assert.equal(c.audit.sections,21);
  assert.equal(c.audit.trains,trips.length);assert.equal(c.audit.completed,trips.length);
  assert(c.audit.blocks>500);assert(c.audit.holds>0);assert(c.audit.maxArrivalDelayMinutes>0);
  assert.deepEqual(trips[0].events,src);
  verifyNoOverlap(c,Array.from({length:288},(_,i)=>i*5));
});
test('second train actually waits at occupied entrance before moving, then has distinct planned and actual times',()=>{
  const c=replay.create(n,{trains:[
    plan('first','freight',['20','05'],[400,430],{lengthM:230}),
    plan('second','local',['20','05'],[401,426]),
  ]});
  const a=c.frame(402), b=c.frame(403);
  const waiting=(f)=>f.trains.find(t=>t.id==='second');
  assert.equal(waiting(a).phase,'held');
  assert.equal(waiting(a).speed,0);assert.equal(waiting(a).xKm,waiting(b).xKm);
  assert.equal(waiting(a).at,'20');
  const event=c.eventsFor('second')[0];
  assert.equal(event.plannedDep,401);assert(event.actualDep>=410);
  assert(c.frame(event.actualDep+1).trains.find(t=>t.id==='second').speed>0);
  verifyNoOverlap(c,[402,410,411,417,430,436]);
});
test('a 230 m consist retains the tail block after its head enters the next block',()=>{
  const c=replay.create(n,{trains:[plan('long','freight',['20','05'],[100,130],{lengthM:230})]});
  const after=c.frame(110.25).blocks.filter(b=>b.trainIds.includes('long'));
  assert.equal(after.length,2);
  const clear=c.frame(112).blocks.filter(b=>b.trainIds.includes('long'));
  assert.equal(clear.length,1);assert.notEqual(clear[0].id,after[0].id);
});
test('night possession prevents admission before closure and releases after reopening',()=>{
  const c=replay.create(n,{trains:[
    plan('public','local',['20','05'],[10,35]),plan('opposite','freight',['05','20'],[12,40]),
  ],possessions:[{id:'PW',from:'20',to:'05',start:24,end:60}]});
  assert.equal(c.eventsFor('public')[0].actualDep,60);
  assert.equal(c.eventsFor('opposite')[0].actualDep,60);
  assert(c.frame(25).blocks.filter(b=>b.segmentId==='20-05').every(b=>b.aspect==='red'));
  assert.equal(c.frame(25).possessions[0].status,'active');assert.equal(c.frame(60).possessions.length,0);
  verifyNoOverlap(c,[25,59.9,60,75,85]);
});
test('prior-day train and locomotive remain in the replay across midnight',()=>{
  const yesterday=plan('overnight@-1','freight',['20','05'],[-2,18],{unit:'L',sourceTripId:'overnight'});
  const today=plan('new','freight',['05','20'],[0,20],{unit:'L'});
  const c=replay.create(n,{trains:[today,yesterday]});
  const early=c.frame(0).trains;
  assert.equal(early.find(x=>x.id==='overnight@-1').tripId,'overnight');
  assert(!early.some(x=>x.id==='new'));
  assert(c.eventsFor('new')[0].actualDep>c.eventsFor('overnight@-1').at(-1).actualArr);
  verifyNoOverlap(c,[-1,0,4,8,18,20,21,40]);
});
test('calls for a closed or absent route can never get a passing indication',()=>{
  const c=replay.create(n,{trains:[plan('not-connected','freight',['30','34'],[550,580])]});
  assert.equal(c.eventsFor('not-connected'),null);
  assert.equal(c.audit.issues[0].reason,'進路またはダイヤ不明');
  assert(c.frame(NaN).blocks.every(b=>b.aspect==='red'));
  assert(c.frame(550).stations.flatMap(s=>s.routes).every(q=>q.aspect==='red'));
});
test('a faster service can pass at Maridia while the local waits on its actual second platform',()=>{
  const slow=plan('slow','local',['05','22','23'],[100,[128,129],166]);
  const fast=plan('fast','limited',['05','22','23'],[107,130,151]);
  const c=replay.create(n,{trains:[slow,fast]});
  const old=c.eventsFor('slow')[1], exp=c.eventsFor('fast')[1];
  assert(old.actualArr<exp.actualArr);
  assert(old.actualDep-exp.actualDep>=5);
  assert.equal(c.frame(130).trains.find(t=>t.id==='slow').track,'passing');
  assert(c.audit.todayHoldExamples.some(h=>h.id==='slow'&&h.reason==='待避線で通過待ち'));
  verifyNoOverlap(c,[128.5,129.5,130,131,133,135.5]);
});
