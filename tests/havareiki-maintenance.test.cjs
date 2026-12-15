const test=require("node:test");
const assert=require("node:assert/strict");
const RailNetwork=require("../地理/assets/js/rail-network.js");
const RailTimetable=require("../地理/assets/js/rail-timetable.js");
const Maintenance=require("../地理/assets/js/havareiki-maintenance.js");

const trips=RailTimetable.build(RailNetwork.lines,RailNetwork.ST,RailNetwork.BT);
const baseline=Maintenance.create(RailNetwork,{trips});
const key=(a,b)=>[a,b].sort().join("|");

test("21 domestic sections, 11 maintenance bases, three actual model geometry types, no unapproved facility claims",()=>{
  assert.deepEqual([baseline.stations.length,baseline.segments.length,baseline.bases.length,baseline.fleet.length],[22,21,11,22]);
  assert.equal(baseline.stations.at(-1).km.toFixed(1),"687.2");
  assert.deepEqual(new Set(baseline.fleet.map(v=>v.type)),new Set(["tamper","regulator","inspection"]));
  for(const b of baseline.bases){
    assert.equal(b.status,"国内区間・追加設計");
    assert.equal(b.tracks.length,5);
    assert.deepEqual(new Set(b.assets.map(a=>a.kind)),new Set(["inspection-shed","ballast-bins","rail-rack","staff-room"]));
    for(const v of b.vehicles){
      assert(v.geometry.pieces.length>=4&&v.geometry.tools.length>0);
      assert.deepEqual(v.access.at(-1),v.home);
      assert.deepEqual(v.access[0],[0,b.mainY]);
    }
    for(const t of b.tracks)assert(t.worldPoints.every(([x,y],i)=>Math.abs(x-(b.xM+t.points[i][0]))<1e-8&&y===t.points[i][1]));
  }
});

test("night work covers every section with five-minute protection, no booked passenger or non-revenue conflicts",()=>{
  assert.equal(baseline.schedule.length,21);
  for(const j of baseline.schedule){
    assert(Number.isFinite(j.start),j.id);
    assert(j.possessions.some(p=>p.from===j.segment.from&&p.to===j.segment.to),j.id);
    for(const p of j.possessions){
      const k=key(p.from,p.to);
      const s=baseline.segments.find(s=>k===key(s.from,s.to));
      assert(s);
      assert(p.start-5>=s.window[0]&&p.end+5<=s.window[1],p.id);
      assert(p.workTrainIds.includes(j.vehicle.id)&&p.workTrainIds.includes(j.id));
      assert(baseline.occupied.get(k).every(r=>r.start>=p.end+5||r.end<=p.start-5),p.id);
    }
  }
  assert.equal(baseline.occupied.get("33|34").some(x=>x.id==="HV-R01"),true);
});

test("work trains remain at their home track outside the rotation, and depart/return without a position jump",()=>{
  for(const j of baseline.schedule){
    const parked=baseline.frame(j.start-.1,j.day).vehicles.find(v=>v.id===j.vehicle.id);
    assert.equal(parked.status,"待機");
    assert.equal(baseline.frame(j.start,j.day).vehicles.find(v=>v.id===j.vehicle.id).km,parked.km);
    const taskMinute=j.start+5+j.travel+.2;
    const mv=baseline.frame(taskMinute,j.day).vehicles.find(v=>v.id===j.vehicle.id);
    assert.equal(mv.status,j.task);assert(mv.onMain);
    assert.equal(mv.tripId,j.id);
    assert.equal(baseline.frame(j.end,j.day).vehicles.find(v=>v.id===j.vehicle.id).km,parked.km);
    const launch=j.start+5, before=baseline.frame(launch-1e-5,j.day).vehicles.find(v=>v.id===j.vehicle.id), after=baseline.frame(launch,j.day).vehicles.find(v=>v.id===j.vehicle.id);
    assert(Math.abs(before.xM-after.xM)<1);assert(Math.abs(before.sideM-after.sideM)<1);
  }
  assert.equal(baseline.frame(20,24).possessions.length,0);
  assert.equal(baseline.frame(100,26).job.id,baseline.frame(100,0).job.id);
  assert.equal(baseline.frame(1540,25).job.id,baseline.frame(100,0).job.id);
});

test("supplied HV-R01 is interpreted in seconds, supplemental freight in minutes, and overbooked work stays off mainline",()=>{
  const returnRun={events:[{code:"34",arr:1800,dep:1800},{code:"33",arr:3000,dep:3100}]};
  const freightTrips=[{id:"HV-F-TEST",type:"freight",events:[{code:"20",arr:90,dep:90},{code:"05",arr:265,dep:270}]}];
  const result=Maintenance.create(RailNetwork,{trips,returnRun,freightTrips});
  assert(result.occupied.get("33|34").some(r=>r.id==="HV-R01"&&r.start===30&&r.end===3100/60));
  assert(result.occupied.get("05|20").some(r=>r.id==="HV-F-TEST"&&r.start===90&&r.end===270));
  assert.equal(result.schedule[0].status,"作業枠未設定");
  assert.equal(result.frame(110,0).possessions.length,0);
  assert(result.frame(110,0).vehicles.every(v=>!v.onMain));
});
