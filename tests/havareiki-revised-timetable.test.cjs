const test=require("node:test"),assert=require("node:assert/strict");
const {n,k,tr,fleet,ret,full,Replay,Bridge,maint}=require("./support/havareiki-fixture.cjs");
const revised=require("../地理/assets/js/havareiki-revised-timetable.js");
test("26 published operating days match independently replayed station times; all work windows and blocks protected",()=>{
 const b=Bridge.create(n,full,fleet,k,tr,ret,Replay,revised);
 assert.equal(b.roster.length,164);
 for(const code of ["2C","2F"]){
  assert(full.tracks.filter(t=>t.id.startsWith(code+"-loop-")).length===2);
  assert(full.platforms.filter(t=>t.id.startsWith(code+"-loop-platform-")).length===2);
 }
 let overnight=false,maxOriginal=0;
 for(let day=0;day<26;day++){
  const plan=b.forDay(day);
  assert.deepEqual(plan.audit.issues,[]);assert.deepEqual(plan.audit.overlaps,[]);
  assert.equal(plan.audit.completed,328);
  for(const t of b.roster){
   const expected=revised.times(day,t.id), actual=plan.eventsFor(t.id);
   assert.deepEqual(expected,actual.flatMap(e=>[Math.floor(e.actualArr+1e-8),Math.floor(e.actualDep+1e-8)]),day+" "+t.id);
   const offset=t.events.findIndex(e=>e.code===actual[0].code);
   actual.forEach((e,i)=>{maxOriginal=Math.max(maxOriginal,e.actualArr-t.events[i+offset].arr);});
  }
  for(const t of plan.frame(5).trains.filter(t=>t.id.endsWith("@-1"))){
   const e=plan.eventsFor(t.id), publicPrevious=revised.times(day-1,t.tripId);
   assert.equal(Math.floor(e.at(-1).actualArr+1440+1e-8),publicPrevious.at(-2));
   overnight=true;
  }
  const job=maint.schedule[day];
  if(job?.possessions.length){
   assert(plan.workApproved);
   const x=plan.frame((job.start+job.end)/2);
   assert(x.blocks.filter(b=>b.possessionIds.length).every(b=>b.aspect==="red"&&!b.trainIds.length));
  }
 }
 assert(overnight);assert(maxOriginal<60,maxOriginal);
 assert(b.roster.some(t=>b.scheduledTrip(0,t).events[0].dep!==t.events[0].dep));
});
