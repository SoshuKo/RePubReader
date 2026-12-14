"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),load=(file,name)=>new Function(fs.readFileSync(path.join(__dirname,"../js",file),"utf8")+";return "+name)();
const d=require("../railway/metro1-design.js"),n=load("rail-network.js","RailNetwork"),tr=load("rail-timetable.js","RailTimetable").build(n.lines,n.ST,n.BT);
function verify(d,trips,assert){
 const S=d.schedule,T=trips.filter(t=>t.line===d.line.name),lookup=new Map(T.map(t=>[t.id,t])),all=S.units.flatMap(u=>u.history),grade=p=>Math.max(...p.slice(1).map((x,i)=>Math.abs((x[1]-p[i][1])/(x[0]-p[i][0])*1000)));
 assert(T.length===194&&all.length===194&&new Set(all.map(h=>h.id)).size===194,"All trips");
 for(const u of S.units)for(let i=0;i<u.history.length;i++){const h=u.history[i],t=lookup.get(h.id);assert(t&&t.events[0].dep===h.dep&&t.events.at(-1).arr===h.arr&&t.events[0].code===h.from&&t.events.at(-1).code===h.to,"Timetable");if(i)assert(h.dep-u.history[i-1].arr>=6&&h.from===u.history[i-1].to,"Turn");}
 for(const s of d.line.stations.filter(s=>s.track_count===5)){const v=S.visits.filter(x=>x.terminal===s.id);for(let i=0;i<v.length;i++){const a=v[i];assert(+a.track.at(-1)<=5,"Platform");for(let j=i+1;j<v.length;j++){const b=v[j];assert(a.track!==b.track||a.start-1>=b.end+1||b.start-1>=a.end+1,"Platform occupation")}}
 for(const a of v.filter(x=>x.arrival))for(const b of v.filter(x=>x.departure)){if(a===b)continue;const ar=a.start*60,dep=b.end*60;if(ar-60<dep+60&&dep-5<ar-6)assert(s.id==="M1-0"?+b.track.at(-1)<+a.track.at(-1):+b.track.at(-1)>+a.track.at(-1),"Throat route order")}}
 for(const site of d.sites){const m=S.moves.filter(x=>x.site===site.id).sort((a,b)=>a.start-b.start);for(let i=0;i<m.length;i++){assert(m[i].end-m[i].start===5&&m[i].end<=1440,"Yard duration");if(i)assert(m[i].start>=m[i-1].end,"Exclusive yard");}assert(site.storage_tracks===S.units.filter(u=>u.initial===site.terminal).length+1,"Storage capacity");}
 for(const [last,next] of Object.entries(S.next_day_role)){const a=S.moves.find(m=>m.unit===last&&/-S\d+$/.test(m.to)),b=S.moves.find(m=>m.unit===next&&/-S\d+$/.test(m.from));assert(a.to===b.from,"Overnight continuity")}
 assert(new Set(Object.values(S.next_day_role)).size===15,"Role permutation");
 assert(grade(d.line.vertical_profile)<15&&grade(d.transfer_link.vertical_profile)<=10,"Gradient");assert(d.bridge.tracks===4&&d.bridge.independent_track_pairs&&d.bridge.metro_chainage_m[1]-d.bridge.metro_chainage_m[0]===1800,"Bridge length");assert(d.bridge.rail_elevation_m-d.bridge.deck_depth_m-d.bridge.design_high_water_m===9.5,"Bridge clearance");
 assert(d.bridge.mainline.vertical_profile.find(p=>p[0]===800)[1]===14&&d.bridge.mainline.vertical_profile.find(p=>p[0]===2600)[1]===14,"Shared deck level");
 const h=trips.flatMap(t=>t.events.slice(1).flatMap((e,i)=>{const p=t.events[i];return [p.code,e.code].sort().join(",")==="05,22"?[{start:p.dep,end:e.arr}]:[]}));const [a,b]=d.transfer_link.planned_window_min;assert(h.length===110&&h.every(v=>v.end<=a||v.start>=b),"Transfer window");assert(S.moves.every(v=>v.end<=a||v.start>=b),"Yard window");assert(d.transfer_link.connection.chainage_from_yila_m+d.transfer_link.connection.distance_before_maridia_m===33000,"Transfer junction");
 return {trips:T.length,units:S.units.length,visits:S.visits.length,shunts:S.moves.length,maxGrade:grade(d.line.vertical_profile),transferGrade:grade(d.transfer_link.vertical_profile),bridgeClearance:d.bridge.clearance_at_design_high_water_m,mainlineMovements:h.length};
}
console.log(verify(d,tr,assert.ok));
