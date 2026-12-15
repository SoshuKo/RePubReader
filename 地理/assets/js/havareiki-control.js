// Common read-only interlocking observation and authority calculation for scheduled operation.
const HavareikiControl=(()=>{
 const red=reason=>({aspect:"red",permitted:0,reason}),lo=b=>Math.min(b.entry,b.exit),hi=b=>Math.max(b.entry,b.exit),bin=x=>Math.floor(x/500);
 function extend(model,mainline,engine,vehicle,radeiki){
  if(!model.urban||!model.central||!model.west||!model.control)return model;
  const prior=model.control,base=Math.round(model.spec.chainageKm*1000),origin=engine.nodes.get("MD-station"),urban=[],signals=[],groups=[],reservations=new Map();
  for(const r of mainline.reservations){if(!reservations.has(r.key))reservations.set(r.key,[]);reservations.get(r.key).push({trip:r.id,enter:r.start,release:r.end})}
  // Separate platform protection from the line blocks. The old path reservations
  // include the station centre and would treat a following shunt at its platform
  // as occupying the outbound block. Actual 120 m (Triport/Yila), 220 m (Maridia) platforms + 20 m overlap are
  // reserved as station resources, and line blocks start outside that envelope.
  const stationParts=new Map(),edgeM=code=>code==="22"?130:80;
  function sampled(path,l,h){const n=Math.max(1,Math.ceil((h-l)/25));return Array.from({length:n+1},(_,i)=>engine.sample(path,l+(h-l)*i/n).p)}
  function block(g,id,raw,rs,extra={}){
   const a=raw[0],b=raw.at(-1),entry=a[0]-base,exit=b[0]-base,dir=exit>entry?1:-1,length=raw.slice(1).reduce((v,p,i)=>v+Math.hypot(...p.map((x,j)=>x-raw[i][j])),0),points=raw.map(p=>[p[0]-base,p[1]-origin[1]]);
   const q={id,entry,exit,dir,length,points,group:g,index:g.length,reservations:rs,urban:true,...extra};g.push(q);urban.push(q);signals.push({id,x:entry,y:a[1]-origin[1]+(dir>0?-2.9:2.9),z:a[2],dir,branch:false,urban:true});return q
  }
  function addPlatform(code,dir,side,raw){const key="platform:"+code+":"+dir;if(!stationParts.has(key))stationParts.set(key,{});stationParts.get(key)[side]=raw}
  for(const [key,path] of Object.entries(mainline.paths)){
   const [pair,direction]=key.split(":"),[a,b]=pair.split(","),down=direction==="down",from=pair==="05,20"?(down?"20":"05"):(down?"05":"22"),to=from===a?b:a,n=Math.ceil(path.length/500),g=[];
   addPlatform(from,direction,"out",sampled(path,0,edgeM(from)));addPlatform(to,direction,"in",sampled(path,path.length-edgeM(to),path.length));
   for(let i=0;i<n;i++){const l=Math.max(edgeM(from),i*path.length/n),h=Math.min(path.length-edgeM(to),(i+1)*path.length/n);if(h<=l)continue;block(g,"UR-"+key.replace(/[:,]/g,"-")+"-"+String(i+1).padStart(3,"0"),sampled(path,l,h),reservations.get(key+":"+i)||[])}
   if(g.length)groups.push(g)
  }
  for(const [key,parts] of stationParts){const raw=parts.in&&parts.out?[...parts.in,...parts.out.slice(1)]:parts.in||parts.out,g=[];block(g,"UR-"+key.replace(/:/g,"-"),raw,reservations.get(key)||[],{platform:true});groups.push(g)}
  const blocks=[...prior.blocks,...urban],byId=new Map(blocks.map(b=>[b.id,b])),urbanIds=new Set(urban.map(b=>b.id)),allSignals=[...prior.signals,...signals],spatial=new Map(),stationSignals=new Map((prior.stationSignals||[]).map(s=>[s.id,s]));
  function laneY(b,x){if(b.urban){const ps=b.points;for(let i=1;i<ps.length;i++){const a=ps[i-1],r=ps[i];if(x>=Math.min(a[0],r[0])&&x<=Math.max(a[0],r[0])&&a[0]!==r[0])return a[1]+(r[1]-a[1])*(x-a[0])/(r[0]-a[0])}return Math.abs(x-ps[0][0])<Math.abs(x-ps.at(-1)[0])?ps[0][1]:ps.at(-1)[1]}if(b.id.startsWith("CE-"))return model.central.laneY(x,b.dir,b.lane);if(b.id.startsWith("MT-"))return model.west.laneY(x,b.dir,b.lane);return b.y}
  const nextGroup=new Map();for(const g of groups){const b=g.at(-1),candidate=groups.filter(h=>h!==g&&h[0].dir===b.dir&&Math.abs(h[0].entry-b.exit)<.05&&Math.abs(laneY(h[0],h[0].entry)-laneY(b,b.exit))<.1);if(candidate.length===1)nextGroup.set(g,candidate[0])}
  function ahead(b){const a=b.group.slice(b.index),seen=new Set([b.group]);let g=b.group;while(nextGroup.has(g)&&!seen.has(nextGroup.get(g))){g=nextGroup.get(g);seen.add(g);a.push(...g)}return a}
  for(const b of blocks)for(let k=bin(lo(b)-20);k<=bin(hi(b)+20);k++){if(!spatial.has(k))spatial.set(k,[]);spatial.get(k).push(b)}
  // Inspect both lane variants at common throats, as they represent one physical resource.
  const shared=new Map();
  for(const b of blocks.filter(b=>b.shared)){const k=b.id.split("-").slice(0,2).join("-")+":"+lo(b)+":"+hi(b);if(!shared.has(k))shared.set(k,[]);shared.get(k).push(b)}
  const reservationSet=new Map(blocks.map(b=>[b.id,b.reservations||[]]));
  for(const bs of shared.values()){const rs=bs.flatMap(b=>b.reservations||[]);for(const b of bs)reservationSet.set(b.id,rs)}
  const maridiaProtection=mainline.depotService?.protection||[];
  let dispatch=null;
  const windowOf=(r,a,b)=>dispatch?.enabled()?dispatch.interval(r.trip,a,b):[a,b];
  const lockedAt=(b,t)=>!!b.locked||!!dispatch?.closed(b.id,t);
  function active(b,t){return (reservationSet.get(b.id)||[]).filter(r=>{const [a,z]=windowOf(r,r.enter,r.release);return t>=a&&t<z})}
  const inRoute=(r,t)=>{const [a,b]=windowOf(r,r.start,r.end);return t>=a&&t<b};
  const source=(day,t)=>dispatch?.active(t)?dispatch.frame(t,day):model.frame(t,day);
  const project=p=>[engine.mainlineX(p[0])-base,p[1]-origin[1]],routes=[];
  for(const [name,service] of [["トライポート幹線留置所",mainline.triportService],["イラー・マリディア総合車庫",mainline.depotService]])for(const [i,m] of (service?.moves||[]).entries()){
    routes.push({id:(name.startsWith("トライ")?"HTP":"MD")+"-move-"+i,name,trip:m.trip,kind:m.kind,role:m.role,start:m.start,end:m.end,points:m.p.points.map(project),stationLanes:m.stationLanes?.map(lane=>({...lane,y:lane.y-origin[1]}))});
  }
  for(const sig of stationSignals.values())for(const [i,r] of sig.routes.entries()){
    const st=model.stations?.find(s=>s.code===sig.station),run=model.models?.[sig.station]?.runs.find(q=>q.trip===r.trip&&q.kind===r.kind&&Math.abs(q.end-r.end)<1e-5),points=st&&run?.p?.points?run.p.points.map(p=>[p[0]+st.x-base,p[1]]):[];
    routes.push({id:sig.id+"-"+i,name:st?.name||sig.station,trip:r.trip,kind:r.kind,start:r.start,end:r.end,signal:sig.id,points});
  }
  // Use the original depot motion paths, not a guessed station diagram. Each
  // depot's common throat is exclusively reserved for the complete move.
  for(const [code,local] of Object.entries({...model.models,...(radeiki?{"29":radeiki}:{})})){
   const st=model.stations.find(s=>s.code===code);if(!st)continue;
   for(const [i,m] of (local.moves||[]).entries()){
    if(!m.p?.points?.length)throw Error("Missing physical depot path "+code);
    routes.push({id:code+"-yard-"+i,name:st.name+"車両基地",trip:m.trip,role:m.role,kind:m.kind,start:m.start,end:m.end,resource:"yard:"+code,points:m.p.points.map(p=>[p[0]+st.x-base,p[1]])});
   }
  }
  for(const r of routes)if(/^HTP-move-|^MD-move-/.test(r.id))r.resource=r.id.startsWith("HTP")?"yard:20":"yard:22";
  const yardRoutes=routes.filter(r=>r.resource);
  function yardLocks(day,t,states){
   const result=[];
   for(const r of yardRoutes.filter(r=>inRoute(r,t))){
    const unit=mainline.fleet?.unitFor(day,r.trip),[start,end]=windowOf(r,r.start,r.end),other=yardRoutes.filter(q=>q.resource===r.resource&&q.id!==r.id&&inRoute(q,t)&&mainline.fleet?.unitFor(day,q.trip)!==unit);
    const throat=r.resource==="yard:20"?r.points.filter(p=>p[0]<Math.min(...engine.tracks.filter(t=>/^HV-TP-P[12]$/.test(t.id)).flatMap(t=>t.points.map(p=>project(p)[0])))):r.points;
    const xs=throat.map(p=>p[0]),lo=Math.min(...xs)-30,hi=Math.max(...xs)+30;
    // A Maridia platform can be released after the shunt clears its lane.
    // The single depot throat stays locked across the entire move.
    const lanes=r.stationLanes?.map(lane=>({...lane,protected:inRoute({...lane,trip:r.trip},t)}));
    const occupied=states.filter(s=>s.unit!==unit&&s.cars?.some(c=>{
     if(c.p[0]<lo||c.p[0]>hi)return false;
     const lane=lanes?.find(l=>Math.abs(l.y-c.p[1])<1.6);
     if(lane&&!lane.protected)return false;
     return throat.some((b,i)=>i&&pointDistance(c.p,throat[i-1],b)<1.5);
    })).map(s=>s.unit);
    result.push({...r,start,end,unit,locked:true,conflict:other.length>0||occupied.length>0,conflicts:[...new Set([...other.map(q=>mainline.fleet?.unitFor(day,q.trip)),...occupied])].filter(Boolean)});
   }
   return result;
  }
  const stationRoutes=new Map();for(const r of routes.filter(r=>r.signal)){if(!stationRoutes.has(r.signal))stationRoutes.set(r.signal,[]);stationRoutes.get(r.signal).push(r)}
  const pointDistance=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy,u=n?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/n)):0;return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy)};
  function stationConflict(id,t,states,day,trip){const route=(stationRoutes.get(id)||[]).find(r=>r.trip===trip&&inRoute(r,t));if(!route?.points.length)return false;
   const unit=mainline.fleet?.unitFor(day,trip)||states.find(s=>s.tripId===trip)?.unit,xs=route.points.map(p=>p[0]),min=Math.min(...xs)-30,max=Math.max(...xs)+30;
   return states.some(s=>s.unit!==unit&&s.tripId!==trip&&s.cars?.some(c=>c.p[0]>=min&&c.p[0]<=max&&route.points.some((b,i)=>i&&pointDistance(c.p,route.points[i-1],b)<1.5)));
  }
  const parked=()=>[...(model.freight?.stock||[]),...(model.maintenance?.stock||[])];
  let lastStates=null,lastOcc=null;
  function occupancy(states){if(states===lastStates)return lastOcc;const result=new Map();for(const s of states){for(const c of s.cars?.length?s.cars:[s]){const [x,y]=c.p,half=(c.design?.length||vehicle.length_m)/2;for(const b of spatial.get(bin(x))||[]){if(x+half<=lo(b)||x-half>=hi(b))continue;const px=Math.max(lo(b),Math.min(hi(b),x));if(Math.abs(y-laneY(b,px))>=1.6)continue;if(!result.has(b.id))result.set(b.id,new Map());result.get(b.id).set(s.unit,s.tripId||null)}}}lastStates=states;lastOcc=result;return result}
  let snapshotKey="",cached=null;
  function snapshot(day,t){const sec=Math.floor(t),key=(dispatch?.revision()||0)+":"+day+":"+sec;if(key===snapshotKey)return cached;const states=source(day,sec).concat(parked()),occ=occupancy(states),rows=blocks.map(b=>{const units=[...(occ.get(b.id)?.keys()||[])],rs=active(b,sec),trips=[...new Set(rs.map(r=>r.trip))],conflict=units.length>1||trips.length>1||!!(lockedAt(b,sec)&&units.length)||trips.length>0&&[...(occ.get(b.id)?.values()||[])].some(v=>v&&!trips.includes(v));return {id:b.id,entry:b.entry,exit:b.exit,dir:b.dir,lane:b.lane||0,branch:!!b.branch,locked:lockedAt(b,sec),urban:!!b.urban,units,trips,platform:!!b.platform,state:conflict?"conflict":lockedAt(b,sec)?"locked":units.length?"occupied":trips.length?"reserved":"free"}});const activeRoutes=routes.filter(r=>inRoute(r,sec)).map(r=>{const [start,end]=windowOf(r,r.start,r.end);return {...r,start,end,unit:Number.isInteger(r.role)?mainline.fleet?.assignments(day).find(u=>u.index===r.role)?.unit:mainline.fleet?.unitFor(day,r.trip)}});cached={day,t:sec,states,rows,occ,activeRoutes,yardLocks:yardLocks(day,sec,states),byId:new Map(rows.map(r=>[r.id,r]))};snapshotKey=key;return cached}
  const brake=Math.max(.15,vehicle.brake_m_s2-9.81*Math.max(20,model.spec.vertical.maxGradePermille||0)/1000),reaction=2,limitFor=b=>Math.min(vehicle.max_speed_kmh||100,b.urban?vehicle.corridor?.design_speed_kmh||160:/^(CE|MT)-/.test(b.id)?130:100)/3.6,stop=v=>reaction*v+v*v/(2*brake),speed=d=>Math.max(0,-brake*reaction+Math.sqrt((brake*reaction)**2+2*brake*Math.max(0,d)));
  function indication(id,t,states,day=0){
   const b=byId.get(id),scenario=dispatch?.active(t);
   if(!b){
    const s=stationSignals.get(id);
    if(scenario&&s?.routes.some(r=>dispatch.affected?dispatch.affected(r.trip):r.trip===dispatch.trip)){
     const rs=s.routes.filter(r=>inRoute(r,t)),q=rs[0];
     if(rs.length!==1||stationConflict(id,t,states,day,q.trip))return red("駅進路未設定・競合");
     return {aspect:q.limit===30?"yellow":"green",permitted:q.limit,reason:"再設定駅進路",trip:q.trip};
    }
    const q=prior.liveAspect?prior.liveAspect(id,t,states):prior.aspect(id,t);if(q.trip&&stationConflict(id,t,states,day,q.trip))return red("駅進路・他編成実在線");return q
   }
   const occ=occupancy(states);if(lockedAt(b,t)||occ.get(id)?.size||active(b,t).length>0)return red(lockedAt(b,t)?"進路閉鎖":"閉塞占有・予約");
   const affected=scenario&&b.group.some(q=>(reservationSet.get(q.id)||[]).some(r=>dispatch.affected?dispatch.affected(r.trip):r.trip===dispatch.trip));
   if(!urbanIds.has(id)&&!affected)return prior.liveAspect?prior.liveAspect(id,t,states):prior.aspect(id,t);
   let distance=0;for(const q of ahead(b).slice(0,4)){if(lockedAt(q,t)||occ.get(q.id)?.size||active(q,t).length)break;distance+=q.length}
   const limit=limitFor(b);if(!distance)return red("閉塞占有");return {aspect:distance>=stop(limit)+500?"green":"yellow",permitted:Math.min(limit,speed(distance))*3.6,reason:affected?"運転整理後の固定閉塞":"都市圏固定閉塞"};
  }
  // Read-only speed supervision, shared by all four corridor control zones.
  function movementAuthority({trip,unit,x,y,speed:velocity=0,dir,t,states=[],faults=[],lockedRoutes=[]}){
   const candidates=(spatial.get(bin(x))||[]).filter(b=>b.dir===dir&&x>=lo(b)-1e-6&&x<=hi(b)+1e-6&&(Number.isFinite(y)?Math.abs(laneY(b,x)-y)<1.8:(reservationSet.get(b.id)||[]).some(r=>r.trip===trip)));
   // Shared approach lanes can be geometrically identical. Prefer the trip's
   // actual reserved lane, not an arbitrary duplicate of that physical track.
   const own=b=>active(b,t).some(r=>r.trip===trip)?0:(reservationSet.get(b.id)||[]).some(r=>r.trip===trip)?1:2;
   const b=candidates.sort((a,b)=>own(a)-own(b)||Math.abs(laneY(a,x)-(y??laneY(a,x)))-Math.abs(laneY(b,x)-(y??laneY(b,x)))||dir*(b.entry-a.entry))[0];
   if(!b||own(b)===2&&!b.locked&&!faults.includes(b.id)&&!lockedRoutes.includes(b.id))return {...red("進路未確定"),distance:0,brake:true,covered:false};
   const occ=occupancy(states),bad=new Set(faults.concat(lockedRoutes)),front=x+dir*(states.find(s=>s.unit===unit)?.cars?.length||vehicle.cars_per_unit)*vehicle.length_m/2;
   let distance=0,reason="収録進路終端",permitted=limitFor(b);
   for(const q of ahead(b)){
    if(dir*(q.exit-front)<=0)continue;
    const other=[...(occ.get(q.id)?.keys()||[])].some(u=>u!==unit),reserved=active(q,t).some(r=>r.trip!==trip);
    if(lockedAt(q,t)||bad.has(q.id)||other||reserved){distance=Math.max(0,dir*(q.entry-front));reason=lockedAt(q,t)?"閉鎖":bad.has(q.id)?"故障・進路鎖錠":other?"他編成在線":"他列車予約";break}
    const toEntry=Math.max(0,dir*(q.entry-front)),v=limitFor(q);
    // Braking curve toward the next lower speed zone, including reaction time.
    const allowed=Math.max(0,-brake*reaction+Math.sqrt((brake*reaction)**2+v*v+2*brake*toEntry));
    permitted=Math.min(permitted,q===b?v:Math.max(v,allowed));distance=Math.max(distance,dir*(q.exit-front));
   }
   permitted=Math.min(permitted,speed(distance))*3.6;
   return {permitted,distance,brake:velocity>permitted+1e-7,reason,covered:true,block:b.id};
  }
  // Physical ATS integration for a supplied state. No position clamp or teleport.
  // A late application reports an overrun rather than pretending it stopped.
  function atsStep(state,authority,dt){
   if(!(dt>0&&dt<=1)||!Number.isFinite(state.speed)||!Number.isFinite(state.x)||![1,-1].includes(state.dir)||!Number.isFinite(authority.permitted))throw Error("ATS state");
   const v=Math.max(0,state.speed/3.6),apply=!!state.latched||authority.brake||v>authority.permitted/3.6+1e-7,wait=apply?Math.min(dt,Math.max(0,state.delay??reaction)):dt,braking=apply?Math.min(dt-wait,v/brake):0;
   const speedMps=Math.max(0,v-brake*braking),distance=v*wait+v*braking-brake*braking*braking/2;
   return {x:state.x+state.dir*distance,speed:speedMps*3.6,dir:state.dir,latched:apply,delay:apply?Math.max(0,(state.delay??reaction)-dt):reaction,overrun:Number.isFinite(authority.distance)&&distance>authority.distance+1e-7,stopped:speedMps===0};
  }
  return {...model,control:{...prior,blocks,signals:allSignals,urban:{blocks:urban,signals},snapshot,routes,yardRoutes,maridiaProtection,liveOccupancy:occupancy,aspect:(id,t)=>indication(id,t,source(0,t).concat(parked())),bindDispatch:d=>{dispatch=d;snapshotKey="";cached=null},dispatchRevision:()=>dispatch?.revision()||0,liveAspect:indication,movementAuthority,atsStep,nearbySignals:(a,b,branch)=>prior.nearbySignals(a,b,branch).concat(branch?[]:signals.filter(s=>s.x>=a&&s.x<=b)),summary:{...prior.summary,unifiedBlocks:blocks.length,urbanBlocks:urban.length}}};
 }
 return {extend};
})();if(typeof module!=="undefined")module.exports=HavareikiControl;
