"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const d=require("../railway/metro2-design.js"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const n=load("rail-network.js","RailNetwork"),t=load("rail-timetable.js","RailTimetable");
function check(d,trips,assert){
 const l=d.transfer_link,c=l.connection;
 assert(c.chainage_from_naki_m+c.distance_before_arkei_central_m===c.segment_length_m,"Junction chainage");
 assert(l.gauge_mm===d.line.gauge_mm&&l.voltage_v===d.line.voltage_v,"Common rail and power");
 const grades=l.vertical_profile.slice(1).map((v,i)=>1000*(v[1]-l.vertical_profile[i][1])/(v[0]-l.vertical_profile[i][0]));
 assert(Math.max(...grades.map(Math.abs))===13.75&&l.vertical_profile.at(-1)[0]===l.length_m,"Vertical profile");
 assert(l.vertical_profile.at(-1)[1]===-d.line.stations[0].rail_depth_m,"Depot elevation");
 assert(l.graph.branch_edges_m.reduce((a,b)=>a+b,0)===l.length_m,"Link distance");
 for(const track of [c.mainline_reception_track,...l.destination.reception_tracks,l.destination.runaround_track,l.destination.headshunt])assert(track.effective_length_m>=l.maximum_transfer_train_length_m,"Transfer train length");
 const visited=new Set(["HV-D"]);for(let i=0;i<l.graph.nodes.length;i++)for(const [a,b] of l.graph.edges){if(visited.has(a))visited.add(b);if(visited.has(b))visited.add(a)}
 assert(l.graph.nodes.every(n=>visited.has(n)),"Connected infrastructure");
 assert(l.destination.storage_tracks_unchanged===d.sites.find(s=>s.id==="MZ").storage_tracks,"Existing storage");
 const crossing=trips.flatMap(t=>t.events.slice(1).flatMap((e,i)=>{const p=t.events[i];return [e.code,p.code].sort().join(",")==="26,27"?[{start:p.dep,end:e.arr}]:[]}));
 const [s,e]=l.operations.planned_window_min;
 assert(crossing.length===62&&crossing.every(t=>t.end<=s||t.start>=e),"Mainline scheduled conflicts");
 const metro=trips.filter(t=>t.line==="地下鉄2号線");assert(metro.length===194,"Metro timetable unchanged");
 assert(d.schedule.yardMoves.filter(m=>m.site==="MZ").every(m=>m.end<=s||m.start>=e),"Depot scheduled shunts");
 return {mainlineCrossings:crossing.length,metroTrips:metro.length,window:[s,e],maxGrade:Math.max(...grades.map(Math.abs)),nodes:visited.size,mainlineConflicts:0,depotShuntConflicts:0};
}
console.log(check(d,t.build(n.lines,n.ST,n.BT),assert.ok));
