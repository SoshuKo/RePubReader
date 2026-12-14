"use strict";
const assert=require("node:assert/strict");
const network=require("../js/rail-network.js");
const tt=require("../js/rail-timetable.js");
const data=require("../js/rail-operation-data.js");
const engine=require("../js/rail-operation.js").create(data);
const trains=tt.build(network.lines,network.ST,network.BT).filter(t=>t.line==="ツァパ線");
assert.equal(trains.length,18);
for(let d=0;d<4;d++)for(const tr of trains){
 const plan=engine.days[d].tripMap.get(tr.id);assert.ok(plan,tr.id);
 assert.deepEqual(plan.events.map(e=>[e.station,e.arr_min,e.dep_min]),tr.events.map(e=>[e.code,e.arr,e.dep]));
 assert.ok(engine.mapPosition(d,tr.events[0].dep*60,tr));
 const end=tr.events.at(-1).arr*60;assert.equal(engine.mapPosition(d,end,tr),null);
}
const report=engine.audit(1);
assert.deepEqual(report.conflicts,[]);assert.equal(report.trips,72);assert.equal(report.shunts,40);
assert.ok(report.minSoc>=20);assert.ok(report.maxSpeed<=120.001);assert.ok(report.minimumRunMargin>0);
console.log(JSON.stringify(report,null,2));
