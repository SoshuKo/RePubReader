const assert=require("node:assert/strict");
const test=require("node:test");
const path="../地理/assets/js/";
const network=require(path+"rail-network.js");
const timetable=require(path+"rail-timetable.js");
const Freight=require(path+"havareiki-freight.js");
const Maintenance=require(path+"havareiki-maintenance.js");
const Interlocks=require(path+"havareiki-work-interlocks.js");
const passenger=timetable.build(network.lines,network.ST,network.BT);
const freight=Freight.create(network,passenger);
const maintenance=Maintenance.create(network,{trips:passenger,freightTrips:freight.trains});
const W=Interlocks.create(maintenance);
const prove=(at,occupied=[],reserved=[],workComplete=false)=>({at,proven:true,occupied,reserved,workComplete});

test("pending work waits for passenger tails and granted route clearing, and cannot trap an incumbent",()=>{
 const r=W.request(0);let state=W.newState(0);
 const section=Interlocks.section("05","20"),throat=Interlocks.throat("05");
 state=W.step(state,prove(r.earliest-1,[{id:"P1",resources:[section]}]));
 assert.equal(state.phase,"scheduled");
 state=W.step(state,prove(r.earliest,[{id:"P1",resources:[section]}],[{id:"F1",resources:[throat]}]));
 assert.equal(state.phase,"requested");
 assert.deepEqual(state.waitingFor,["P1","F1"]);
 assert.equal(W.holds(state,[section],{trainId:"M1"}),true);
 assert.equal(W.holds(state,[section],{trainId:"P1",incumbent:true}),false);
 assert.equal(W.holds(state,[Interlocks.section("05","22")]),false);
 assert.equal(W.snapshot(state).possessions.length,0);
 state=W.step(state,prove(r.earliest+1,[],[{id:"F1",resources:[throat]}]));
 assert.equal(state.phase,"requested");
 state=W.step(state,prove(r.earliest+2));
 assert.equal(state.phase,"active");
 assert.equal(W.holds(state,[section],{trainId:r.workTrainIds[0]}),false);
 assert.equal(W.holds(state,[section],{trainId:"P1",incumbent:true}),true);
 const start=W.snapshot(state);
 assert.equal(start.workMinute,r.job.start);
 assert(start.possessions.every(p=>p.both&&p.start===r.earliest+2&&p.end===r.earliest+2+r.duration));
});

test("elapsed duration is not a release: moving maintenance, unproved axle-clear and uncleared routing remain locked",()=>{
 const r=W.request(0),resource=r.resources[0],begin=r.earliest,end=begin+r.duration;
 let state=W.step(W.newState(0),prove(begin));
 state=W.step(state,prove(end,[{id:r.workTrainIds[0],resources:[resource]}],[],true));
 assert.equal(state.phase,"releasing");
 assert.equal(W.holds(state,[resource],{trainId:"F1"}),true);
 assert(W.snapshot(state).possessions.some(p=>p.end>end));
 state=W.step(state,{at:end+.5,workComplete:true});
 assert.equal(state.phase,"releasing");
 state=W.step(state,prove(end+1,[],[{id:r.workTrainIds[0],resources:[resource]}],true));
 assert.equal(state.phase,"releasing");
 state=W.step(state,prove(end+2,[],[],false));
 assert.equal(state.phase,"releasing");
 state=W.step(state,prove(end+3,[],[],true));
 assert.equal(state.phase,"cleared");
 assert.equal(W.holds(state,[resource]),false);
 assert.equal(W.snapshot(state).possessions.length,0);
});

test("unknown input fails closed and a late request is cancelled rather than shorten the full closure",()=>{
 const r=W.request(0);let state=W.step(W.newState(0),{at:r.earliest,proven:true,occupied:[],reserved:[{id:"unknown"}]});
 assert.equal(state.phase,"requested");
 assert.equal(W.holds(state,r.resources),true);
 assert.throws(()=>W.step(state,prove(r.earliest-1)),/順送り/);
 state=W.step(state,prove(r.latestStart+1e-6));
 assert.equal(state.phase,"skipped");
 assert.equal(W.snapshot(state).possessions.length,0);
 assert.equal(W.fit(0,[],{}).phase,"unknown");
 assert.equal(W.fit(25,[],{proven:true}).phase,"off-duty");
});

test("whole-line allocation checks 21 work rotations against passenger, HV-R01 and all 10 supplemental freight runs",()=>{
 const observed=(id,events)=>{
  return events.slice(1).flatMap((b,i)=>{
   const a=events[i],legs=maintenance.segments.filter(s=>Interlocks.section(s.from,s.to)===Interlocks.section(a.code,b.code));
   return legs.length?[{id,start:a.arr,end:b.dep,resources:Interlocks.resourcesFor(legs)}]:[];
  });
 };
 const trips=[...passenger,...freight.trains];
 const occupied=trips.flatMap(t=>observed(t.id,t.events));
 // Provide the published non-revenue endpoint bracket conservatively to all five eastern pairs.
 occupied.push(...maintenance.segments.slice(16).map(s=>({id:"HV-R01",start:30,end:193,resources:[Interlocks.section(s.from,s.to)]})));
 assert.equal(freight.trains.length,10);
 for(let day=0;day<21;day++){
  const base=day*1440;
  const absolute=occupied.flatMap(v=>[-1440,0,1440].map(d=>({...v,start:v.start+base+d,end:v.end+base+d})));
  const f=W.fit(day,absolute,{proven:true});
  assert.equal(f.phase,"planned",day+": occupied passenger, freight or night circulation!");
  assert.equal(f.end-f.start,f.request.duration);
  const matches=x=>x.resources.some(q=>f.request.resources.includes(q));
  assert(absolute.filter(matches).every(p=>p.end<=f.start-5+1e-8||p.start>=f.end+5-1e-8),day);
  assert(f.end<=f.request.deadline);
 }
});

test("runtime replay honors every day-specific maintenance closure while preserving civilian train identities",()=>{
 const Runtime=require(path+"havareiki-corridor-replay.js");
 const ret={
  id:"HV-R01",type:"deadhead",line:"ハヴァレイキ線",
  events:[["34",30],["33",47],["32",82],["31",120],["D0",161],["30",193]]
    .map(([code,t],i,a)=>({code,arr:t,dep:i&&i<a.length-1?t+1:t,stop:true}))
 };
 const relevant=passenger.filter(t=>t.line==="ハヴァレイキ線"||t.line==="Á-Lĭnar").map(t=>
   t.line==="Á-Lĭnar"?{...t,events:t.events.filter(e=>["20","05"].includes(e.code))}:t);
 const roster=[...relevant,...freight.trains,ret];
 for(let day=0;day<maintenance.cycleDays;day++){
  const shift=maintenance.schedule[day], locks=shift?.possessions??[];
  const replay=Runtime.create(network,{trains:roster,day,possessions:locks});
  assert.deepEqual(replay.audit.overlaps,[]);
  assert.equal(replay.audit.trains,roster.length);
  assert.equal(replay.audit.completed,roster.length);
  for(const t of freight.trains)assert.equal(replay.eventsFor(t.id)?.length,t.events.length);
  if(!locks.length){assert.deepEqual(replay.frame(200).possessions,[]);continue;}
  for(const time of [shift.start,(shift.start+shift.end)/2,shift.end-.02]){
   const frame=replay.frame(time);
   for(const p of locks){
    assert.equal(frame.possessions.find(q=>q.id===p.id)?.status,"active",`day ${day}, ${p.id} at ${time}`);
    const blocks=frame.blocks.filter(b=>b.possessionIds.includes(p.id));
    assert.equal(new Set(blocks.map(b=>b.direction)).size,2);
    assert(blocks.every(b=>b.aspect==="red"&&b.trainIds.length===0));
   }
  }
  assert(locks.every(p=>!replay.frame(shift.end+.05).possessions.some(q=>q.id===p.id)));
 }
});
