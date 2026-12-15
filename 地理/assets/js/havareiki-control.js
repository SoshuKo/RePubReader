// Common read-only interlocking observation and authority calculation for scheduled operation.
const HavareikiControl=(()=>{
 const red=reason=>({aspect:"red",permitted:0,reason}),lo=b=>Math.min(b.entry,b.exit),hi=b=>Math.max(b.entry,b.exit),bin=x=>Math.floor(x/500);
 function extend(model,mainline,engine,vehicle){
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
   for(let i=0;i<n;i++){const l=Math.max(edgeM(from),i*path.length/n),h=Math.min(path.length-edgeM(to),(i+1)*path.length/n);if(h<=l)continue;block(g,"UR-"+key.replace(/[:,]/g,"-")+"-"+String(i+1).padStart(3,"0"),sampled(path,l,h),reservations.get(key+":"+i)||[],{resource:key+":"+i})}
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
  const exercise=mainline.exercise;
  function active(b,t){let rs=reservationSet.get(b.id)||[];const x=exercise?.active;if(x&&b.resource){const r=x.reservations.find(r=>r.key===b.resource);if(r)rs=rs.filter(q=>q.trip!==x.trip).concat({trip:r.id,enter:r.start,release:r.end})}return rs.filter(r=>t>=r.enter&&t<r.release)}
  const closed=(b,t)=>{const x=exercise?.active;return !!(x&&b.id===x.signal&&t>=x.signalStart&&t<x.release)};
  const project=p=>[engine.mainlineX(p[0])-base,p[1]-origin[1]],routes=[];
  for(const [name,service] of [["トライポート幹線留置所",mainline.triportService],["イラー・マリディア総合車庫",mainline.depotService]])for(const [i,m] of (service?.moves||[]).entries()){
    routes.push({id:(name.startsWith("トライ")?"HTP":"MD")+"-move-"+i,name,trip:m.trip,kind:m.kind,role:m.role,start:m.start,end:m.end,points:m.p.points.map(project)});
  }
  for(const sig of stationSignals.values())for(const [i,r] of sig.routes.entries()){
    const st=model.stations?.find(s=>s.code===sig.station),run=model.models?.[sig.station]?.runs.find(q=>q.trip===r.trip&&q.kind===r.kind&&Math.abs(q.end-r.end)<1e-5),points=st&&run?.p?.points?run.p.points.map(p=>[p[0]+st.x-base,p[1]]):[];
    routes.push({id:sig.id+"-"+i,name:st?.name||sig.station,trip:r.trip,kind:r.kind,start:r.start,end:r.end,signal:sig.id,points});
  }
  const stationRoutes=new Map();for(const r of routes.filter(r=>r.signal)){if(!stationRoutes.has(r.signal))stationRoutes.set(r.signal,[]);stationRoutes.get(r.signal).push(r)}
  const pointDistance=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy,u=n?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/n)):0;return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy)};
  function stationConflict(id,t,states,day,trip){const route=(stationRoutes.get(id)||[]).find(r=>r.trip===trip&&t>=r.start&&t<r.end);if(!route?.points.length)return false;
   const unit=mainline.fleet?.unitFor(day,trip)||states.find(s=>s.tripId===trip)?.unit,xs=route.points.map(p=>p[0]),min=Math.min(...xs)-30,max=Math.max(...xs)+30;
   return states.some(s=>s.unit!==unit&&s.tripId!==trip&&s.cars?.some(c=>c.p[0]>=min&&c.p[0]<=max&&route.points.some((b,i)=>i&&pointDistance(c.p,route.points[i-1],b)<1.5)));
  }
  const parked=()=>[...(model.freight?.stock||[]),...(model.maintenance?.stock||[])];
  let lastStates=null,lastOcc=null;
  function occupancy(states){if(states===lastStates)return lastOcc;const result=new Map();for(const s of states){for(const c of s.cars?.length?s.cars:[s]){const [x,y]=c.p,half=(c.design?.length||vehicle.length_m)/2;for(const b of spatial.get(bin(x))||[]){if(x+half<=lo(b)||x-half>=hi(b))continue;const px=Math.max(lo(b),Math.min(hi(b),x));if(Math.abs(y-laneY(b,px))>=1.6)continue;if(!result.has(b.id))result.set(b.id,new Map());result.get(b.id).set(s.unit,s.tripId||null)}}}lastStates=states;lastOcc=result;return result}
  let snapshotKey="",cached=null;
  function snapshot(day,t){const sec=Math.floor(t),key=day+":"+sec+":"+(exercise?.revision||0);if(key===snapshotKey)return cached;const states=model.frame(sec,day).concat(parked()),occ=occupancy(states),rows=blocks.map(b=>{const units=[...(occ.get(b.id)?.keys()||[])],rs=active(b,sec),trips=[...new Set(rs.map(r=>r.trip))],conflict=units.length>1||trips.length>1||!!((b.locked||closed(b,sec))&&units.length)||trips.length>0&&[...(occ.get(b.id)?.values()||[])].some(v=>v&&!trips.includes(v));return {id:b.id,entry:b.entry,exit:b.exit,dir:b.dir,lane:b.lane||0,branch:!!b.branch,locked:!!b.locked||closed(b,sec),urban:!!b.urban,units,trips,platform:!!b.platform,state:conflict?"conflict":b.locked||closed(b,sec)?"locked":units.length?"occupied":trips.length?"reserved":"free"}});const activeRoutes=routes.filter(r=>sec>=r.start&&sec<r.end).map(r=>({...r,unit:Number.isInteger(r.role)?mainline.fleet?.assignments(day).find(u=>u.index===r.role)?.unit:mainline.fleet?.unitFor(day,r.trip)}));cached={day,t:sec,states,rows,occ,activeRoutes,byId:new Map(rows.map(r=>[r.id,r]))};snapshotKey=key;return cached}
  const brake=Math.max(.15,vehicle.brake_m_s2-9.81*(model.spec.vertical.maxGradePermille||10)/1000),reaction=2,limit=Math.min(100,vehicle.max_speed_kmh||100)/3.6,urbanLimit=(vehicle.corridor?.design_speed_kmh||vehicle.max_speed_kmh||100)/3.6,stop=v=>reaction*v+v*v/(2*brake),speed=d=>Math.max(0,-brake*reaction+Math.sqrt((brake*reaction)**2+2*brake*Math.max(0,d)));
  function indication(id,t,states,day=0){
   const b=byId.get(id);if(!b){const q=prior.liveAspect?prior.liveAspect(id,t,states):prior.aspect(id,t);if(q.trip&&stationConflict(id,t,states,day,q.trip))return red("駅進路・他編成実在線");return q}
   const occ=occupancy(states);if(closed(b,t))return red("信号停止訓練");if(b.locked||occ.get(id)?.size||active(b,t).length>0)return red(b.locked?"進路閉鎖":"閉塞占有・予約");
   if(!urbanIds.has(id))return prior.liveAspect?prior.liveAspect(id,t,states):prior.aspect(id,t);
   let distance=0;for(const q of ahead(b).slice(0,4)){if(q.locked||closed(q,t)||occ.get(q.id)?.size||active(q,t).length)break;distance+=q.length}
   if(!distance)return red("閉塞占有");return {aspect:distance>=stop(urbanLimit)+500?"green":"yellow",permitted:Math.min(urbanLimit,speed(distance))*3.6,reason:"都市圏固定閉塞"};
  }
  // Read-only speed supervision, shared by all four corridor control zones.
  function movementAuthority({trip,unit,x,y,speed:velocity=0,dir,t,states=[],faults=[],lockedRoutes=[]}){
   const options=(spatial.get(bin(x))||[]).filter(b=>b.dir===dir&&x>=lo(b)-100&&x<=hi(b)+100&&!b.locked&&(Number.isFinite(y)?Math.abs(laneY(b,x)-y)<1.8:(reservationSet.get(b.id)||[]).some(r=>r.trip===trip)));
   const b=options.sort((a,b)=>Math.abs(laneY(a,x)-(y??laneY(a,x)))-Math.abs(laneY(b,x)-(y??laneY(b,x)))||Math.abs(a.entry-x)-Math.abs(b.entry-x))[0];
   if(!b)return {...red("進路未確定"),distance:0,brake:true};
   const occ=occupancy(states),bad=new Set(faults.concat(lockedRoutes)),front=x+dir*(states.find(s=>s.unit===unit)?.cars?.length||vehicle.cars_per_unit)*vehicle.length_m/2;let distance=0,reason="区間終端";
   for(const q of ahead(b)){if(dir*(q.exit-front)<=0)continue;const other=[...(occ.get(q.id)?.keys()||[])].some(u=>u!==unit),reserved=active(q,t).some(r=>r.trip!==trip);
    if(q.locked||closed(q,t)||bad.has(q.id)||other||reserved){reason="停止・競合進路";break}distance=Math.max(distance,dir*(q.exit-front))}
   const permitted=Math.min(b.urban?urbanLimit:limit,speed(distance))*3.6;return {permitted,distance,brake:velocity>permitted+1e-7,reason};
  }
  return {...model,control:{...prior,blocks,signals:allSignals,urban:{blocks:urban,signals},snapshot,routes,exercise,liveOccupancy:occupancy,aspect:(id,t)=>indication(id,t,model.frame(t,0).concat(parked())),liveAspect:indication,movementAuthority,nearbySignals:(a,b,branch)=>prior.nearbySignals(a,b,branch).concat(branch?[]:signals.filter(s=>s.x>=a&&s.x<=b)),summary:{...prior.summary,unifiedBlocks:blocks.length,urbanBlocks:urban.length}}};
 }
 return {extend};
})();if(typeof module!=="undefined")module.exports=HavareikiControl;
