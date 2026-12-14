// Fleet allocation based on the current GitHub timetable; no new revenue services.
function createFleet(trips,corridor){
 const turn=900,daySeconds=86400,cycleDays=26,delays=new Map(corridor.groups.map(g=>[g.id,g.delaySeconds]));
 const jobs=trips.filter(t=>t.line==="ハヴァレイキ線"||t.line==="Á-Lĭnar").map(t=>({id:t.id,pool:t.line==="Á-Lĭnar"?"airport":"domestic",from:t.events[0].code,to:t.events.at(-1).code,start:t.events[0].dep*60+(delays.get(t.id)||0),end:t.events.at(-1).arr*60+(delays.get(t.id)||0),delay:delays.get(t.id)||0,revenue:true}));
 const duration=Math.max(...jobs.filter(j=>j.from==="34"&&j.to==="30").map(j=>j.end-j.start));
 jobs.push({id:"HV-R01",pool:"domestic",from:"34",to:"30",start:1800,end:1800+duration,delay:0,revenue:false});
 const roles=[],units=[],reserves=[{id:"KLV9-MD01",pool:"domestic",station:"22",track:"MD-S3",purpose:"検修・予備"},{id:"HV-R02",pool:"domestic",station:"20"},{id:"HV-R03",pool:"domestic",station:"29"},{id:"HV-R04",pool:"domestic",station:"30"},{id:"AL-R01",pool:"airport",station:"20"}],maps=[];
 function cycles(next){const seen=new Set(),out=[];for(let i=0;i<next.length;i++){if(seen.has(i))continue;let j=i,c=[];while(!seen.has(j)){seen.add(j);c.push(j);j=next[j]}out.push(c)}return out}
 for(const pool of ["domestic","airport"]){
  const chains=[];for(const j of jobs.filter(j=>j.pool===pool).sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id))){const c=chains.filter(c=>c.at(-1).to===j.from&&c.at(-1).end+turn<=j.start+1e-7).sort((a,b)=>b.at(-1).end-a.at(-1).end)[0];if(c)c.push(j);else chains.push([j])}
  const next=chains.map((c,i)=>c[0].from===c.at(-1).to?i:-1),used=new Set(next.filter(i=>i>=0));for(let i=0;i<chains.length;i++)if(next[i]<0){const j=chains.findIndex((c,j)=>!used.has(j)&&c[0].from===chains[i].at(-1).to&&daySeconds+c[0].start-chains[i].at(-1).end>=turn);if(j<0)throw Error("Night balancing");next[i]=j;used.add(j)}
  // Deterministic pairing improvement: align overnight cycles with the existing 26-day day selector.
  const score=n=>cycles(n).reduce((s,c)=>s+(cycleDays%c.length?c.length:0),0);let state=12345;function rnd(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  let best=next.slice(),bs=score(best),cur=best.slice(),cs=bs;for(let i=0;i<50000&&bs;i++){const a=Math.floor(rnd()*chains.length),b=Math.floor(rnd()*chains.length);if(a===b||chains[a].at(-1).to!==chains[b].at(-1).to||daySeconds+chains[cur[b]][0].start-chains[a].at(-1).end<turn||daySeconds+chains[cur[a]][0].start-chains[b].at(-1).end<turn)continue;[cur[a],cur[b]]=[cur[b],cur[a]];const q=score(cur);if(q<=cs||rnd()<.04){cs=q;if(q<bs){best=cur.slice();bs=q}}else [cur[a],cur[b]]=[cur[b],cur[a]]}
  if(bs)throw Error("Cycle pairing");
  const offset=roles.length,prefix=pool==="domestic"?"HV":"AL";for(let i=0;i<chains.length;i++){const id=prefix+"-"+String(i+1).padStart(2,"0");units.push({id,pool,home:chains[i][0].from});roles.push({index:offset+i,pool,initial:chains[i][0].from,final:chains[i].at(-1).to,jobs:chains[i],next:offset+best[i]})}
 }
 const byTrip=new Map(roles.flatMap(r=>r.jobs.map(j=>[j.id,r.index])));let ids=units.map(u=>u.id);
 for(let day=0;day<cycleDays;day++){maps.push(ids);const next=[];for(const r of roles)next[r.next]=ids[r.index];ids=next}
 if(ids.some((id,i)=>id!==units[i].id))throw Error("Cycle does not close");
 const unitFor=(day,id)=>maps[((day%cycleDays)+cycleDays)%cycleDays][byTrip.get(id)]||null;
 function assignments(day){return roles.map(r=>({...r,unit:maps[((day%cycleDays)+cycleDays)%cycleDays][r.index]}))}
 const stations=[...new Set(roles.flatMap(r=>[r.initial,r.final]))],parking={};
 for(const s of stations){const initial=roles.filter(r=>r.initial===s).length,reserve=reserves.filter(r=>r.station===s).length,events=jobs.flatMap(j=>[...(j.from===s?[{t:j.start,n:-1}]:[]),...(j.to===s?[{t:j.end,n:1}]:[])]).sort((a,b)=>a.t-b.t||a.n-b.n);let count=initial+reserve,peak=count;for(const ev of events){count+=ev.n;peak=Math.max(peak,count);if(count<0)throw Error("Negative parking")}if(count!==initial+reserve)throw Error("Station balance");parking[s]={activeNight:initial,reserve,night:initial+reserve,peak}}
 const stationNames=Object.fromEntries(trips.flatMap(t=>t.events.map(e=>[e.code,e.name])));return {jobs,roles,units,reserves,cycleDays,unitFor,assignments,parking,stationNames,byTrip,cycles:cycles(roles.map(r=>r.next)).map(c=>c.length)};
}
function attachFleet(corridor,fleet){return {...corridor,fleet,frame(t,day=0){return corridor.frame(t).map(s=>{const unit=fleet.unitFor(day,s.tripId);if(!unit)throw Error("Unassigned "+s.tripId);return {...s,unit,physicalUnit:unit,cars:s.cars.map((c,i)=>({...c,id:unit+"-"+(i+1)}))}})}}}
const HavareikiFleet={create:createFleet,attach:attachFleet};
if(typeof module!=='undefined')module.exports=HavareikiFleet;
