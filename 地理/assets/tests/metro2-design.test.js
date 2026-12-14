"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const d=require("../railway/metro2-design.js"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const net=load("rail-network.js","RailNetwork"),tt=load("rail-timetable.js","RailTimetable");
const trips=tt.build(net.lines,net.ST,net.BT).filter(t=>t.line==="地下鉄2号線");
function check(d,trips,assert){
 const S=d.schedule,all=S.units.flatMap(u=>u.history),lookup=new Map(trips.map(t=>[t.id,t]));
 assert(trips.length===194&&all.length===194&&new Set(all.map(h=>h.id)).size===194,"All services");
 assert(S.units.length===9&&d.vehicle.unit_count===11&&d.vehicle.cars_per_unit===6,"Fleet");
 for(const u of S.units){for(let i=0;i<u.history.length;i++){const h=u.history[i],t=lookup.get(h.id);assert(t&&h.dep===t.events[0].dep&&h.arr===t.events.at(-1).arr&&h.from===t.events[0].code&&h.to===t.events.at(-1).code,"Exact timetable");assert(t.events.slice(1).every((e,j)=>e.arr-t.events[j].dep===6),"Running time");if(i)assert(h.from===u.history[i-1].to&&h.dep-u.history[i-1].arr>=6,"Unit turn")}}
 let pairs=0,sameMinute=0,peak=0;
 for(const terminal of ["M2-0","M2-4"]){const visits=S.visits.filter(v=>v.terminal===terminal);for(let i=0;i<visits.length;i++){const a=visits[i];assert(d.line.stations.find(s=>s.id===terminal).track_ids.includes(a.track),"Track exists");for(let j=i+1;j<visits.length;j++){const b=visits[j];assert(a.track!==b.track||a.start-1>=b.end+1||b.start-1>=a.end+1,"Platform occupancy")}}
 for(const a of visits.filter(v=>v.arrival))for(const b of visits.filter(v=>v.departure)){if(a===b)continue;const ar=a.start*60,dep=b.end*60;if(ar===dep)sameMinute++;if(ar-60<dep+60&&dep-5<ar-6){assert(terminal==="M2-0"?+b.track.at(-1)<+a.track.at(-1):+b.track.at(-1)>+a.track.at(-1),"Independent routes");pairs++}}
 peak=Math.max(peak,...Array.from({length:1440},(_,m)=>visits.filter(v=>v.start<=m&&m<v.end).length));
 }
 assert(S.visits.length===203&&S.yardMoves.length===18,"Visits and shunts");
 for(const site of d.sites){const moves=S.yardMoves.filter(m=>m.site===site.id).sort((a,b)=>a.start-b.start);for(let i=0;i<moves.length;i++){assert(moves[i].end-moves[i].start===5,"Yard movement window");if(i)assert(moves[i].start>=moves[i-1].end,"Exclusive outer throat");const m=moves[i],v=S.visits.find(v=>v.unit===m.unit&&v.terminal===site.terminal&&(v.kind==="first"&&v.track===m.to&&v.start===m.end||v.kind==="last"&&v.track===m.from&&v.end===m.start));assert(v,"Yard visit link");}}
 assert(new Set(Object.values(S.next_day_role)).size===9,"Overnight roles bijective");
 for(const [last,next] of Object.entries(S.next_day_role)){const m=S.yardMoves.find(m=>m.unit===last&&/-S\d+$/.test(m.to)),n=S.yardMoves.find(m=>m.unit===next&&/-S\d+$/.test(m.from));assert(m.to===n.from,"Overnight continuity")}
 const p=S.segment_profile;assert(Math.abs(p.cruise_m_s*(p.cruise_s+(p.acceleration_s+p.brake_s)/2)-2000)<1e-6,"Distance");assert(Math.abs(p.acceleration_s+p.brake_s+p.cruise_s-360)<1e-6,"Duration");
 assert(S.validation.arrival_clear_before_stop_s>=6&&S.validation.departure_front_enters_after_start_s>=5&&S.validation.arrival_first_entry_before_stop_s<=60&&S.validation.departure_rear_clear_after_start_s<=60,"Throat timing");
 assert(d.line.structure.running_tunnel_internal_width_m>=4.2+3.8&&d.line.structure.running_tunnel_internal_height_m>=6,"Tunnel clearance");
 const maxGrade=Math.max(...d.line.vertical_profile.slice(1).map((x,i)=>Math.abs((x[1]-d.line.vertical_profile[i][1])/(x[0]-d.line.vertical_profile[i][0])*1000)));return {trips:all.length,units:S.units.length,visits:S.visits.length,shunts:S.yardMoves.length,peak,pairs,sameMinute,maxGrade,minTurn:Math.min(...S.visits.filter(v=>v.kind==="turn").map(v=>v.end-v.start)),cruiseKmh:p.cruise_kmh};
}
console.log(check(d,trips,assert.ok));
for(const a of Object.values(d.vehicle.assets).flatMap(Object.values)){const s=fs.readFileSync(path.join(__dirname,"../railway",a),"utf8");assert.ok(s.startsWith("<svg")&&!/<text\\b/.test(s),"Vehicle SVG "+a);}
