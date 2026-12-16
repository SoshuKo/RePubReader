// Coast line (Wangan-sen): Gyurabei to Dulabay (568.80 km, 18 stations).
// The current timetable is authoritative.  Through trains (Duram, Alinar,
// international Dulabay) appear as partial legs; their physical units are
// the same KD / AL / KI units as in the KIRT scene, never re-invented here.
// Coast locals and rapids form a new KLV-9 pool (CW units) whose roles are
// the minimum chain cover of the current timetable at 10 minute turnarounds.
const CoastCorridor=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Sampled from the pure-blue (0,0,255) pixels of the canonical 1428x1005
 // map.  Station endpoints are the existing ST coordinates; engineering
 // chainage uses the existing station distances, not a uniform map scale.
 const traces=[
  [[381, 200], [386, 198], [390, 195], [394, 192], [398, 188], [402, 185], [406, 181], [410, 178], [414, 174], [418, 171], [422, 168], [427, 166], [432, 164], [437, 162], [442, 162], [447, 162], [452, 162], [457, 162], [460, 165]],
  [[460, 165], [465, 167], [470, 169], [474, 173], [478, 177], [482, 181], [486, 185], [489, 188]],
  [[489, 188], [489, 193], [490, 198], [490, 203], [490, 208], [489, 213], [486, 216]],
  [[486, 216], [481, 218], [476, 220], [472, 224], [468, 228], [465, 233], [462, 238], [461, 239]],
  [[461, 239], [461, 244], [459, 249], [459, 254], [457, 259], [452, 262]],
  [[452, 262], [447, 264], [442, 266], [437, 266], [432, 266], [427, 266], [422, 266], [417, 266], [412, 267], [407, 269], [402, 271], [399, 274]],
  [[399, 274], [396, 279], [392, 283], [389, 288], [388, 293], [388, 298], [387, 303], [387, 308], [387, 313], [385, 318], [382, 322], [378, 326], [377, 327]],
  [[377, 327], [375, 332], [372, 336], [368, 340], [364, 344], [360, 348], [356, 352]],
  [[356, 352], [351, 354], [346, 355], [341, 357], [336, 359], [331, 360], [326, 361], [324, 363]],
  [[324, 363], [319, 363], [314, 361], [309, 361], [304, 358], [300, 354], [296, 350], [292, 346], [288, 342], [283, 340], [278, 340], [273, 340], [268, 343], [265, 347], [261, 351], [258, 356], [255, 360], [251, 364], [248, 367]],
  [[248, 367], [243, 369], [238, 370], [233, 373], [229, 376], [225, 380], [222, 384], [224, 389], [228, 392], [233, 394], [238, 396], [242, 399], [247, 400], [252, 400], [257, 401], [261, 405], [264, 409], [266, 414], [266, 419], [266, 424], [267, 429], [271, 432], [272, 433]],
  [[272, 433], [277, 433], [282, 433], [287, 433], [292, 433], [297, 432], [302, 431], [307, 431], [312, 431], [317, 432], [322, 435], [325, 438]],
  [[325, 438], [328, 442], [332, 446], [336, 450], [339, 455], [340, 460], [342, 465], [343, 470], [345, 472]],
  [[345, 472], [347, 477], [349, 482], [353, 486], [358, 489], [362, 492], [366, 496], [370, 499], [374, 501], [375, 502]],
  [[375, 502], [373, 507], [374, 512], [374, 517], [374, 522], [374, 527], [373, 532], [371, 537], [368, 542], [364, 546], [362, 548]],
  [[362, 548], [359, 552], [356, 556], [353, 560], [352, 565], [352, 570], [353, 575], [355, 580], [356, 585], [352, 589], [348, 593], [345, 597], [344, 602], [344, 607], [343, 612], [346, 612]],
  [[346, 612], [344, 617], [344, 622], [341, 626], [337, 630], [333, 634], [330, 638], [328, 643], [326, 648], [326, 653], [325, 658], [325, 663], [324, 668]]
 ];
 const elevationKnots=[[0,12],[57700,18],[81500,25],[99900,22],[123600,15],
  [142300,20],[176200,28],[216100,35],[237300,30],[258900,26],[311300,32],
  [362300,14],[398400,20],[424900,16],[452000,15],[482800,12],[528500,10],
  [568800,8]];

 function create(network,trips,kirtModel,klvDesign,klv7Design){
  const line=network.lines.find(l=>l.name==="湾岸線");
  if(!line)throw Error("Coast line is missing from rail-network.js");
  const stations=line.stations.map(([name,mark,code],i)=>({
   name,mark,code,x:Math.round(line.segments.slice(0,i).reduce((s,a)=>s+a[0],0)*1000)
  }));
  for(const st of stations)st.elevation=elevationKnots.find(k=>k[0]===st.x)?.[1];
  const S=new Map(stations.map(s=>[s.code,s])),marks=stations.map(s=>s.x),span=marks.at(-1);
  if(stations.length!==18||span!==568800)throw Error("Coast station chainage mismatch: "+stations.length+" stations, "+span+" m");
  const spec={station:"coast",name:"湾岸線",chainageKm:0,lengthM:span,gaugeMm:klvDesign.gauge_mm,
   voltage:klvDesign.voltage_v,throughTracks:2,explicitPlatforms:true,northUp:true,platformLength:180,clearance:30,
   designSpeedKmh:160,vertical:{datumM:0}};

  // --- Alignment: source-map trace + metric engineering axis -------------
  const poly=ps=>{const cum=[0];for(let i=1;i<ps.length;i++)cum.push(cum.at(-1)+dist(ps[i],ps[i-1]));return {ps,cum,len:cum.at(-1)}};
  const paths=traces.map(poly),mainPixels=paths.reduce((n,p)=>n+p.len,0),mapScale=span/mainPixels;
  function point(p,f){const d=clamp(f,0,1)*p.len;let l=0,h=p.ps.length-1;while(h-l>1){const m=(l+h)>>1;if(p.cum[m]<=d)l=m;else h=m}const a=p.ps[l],b=p.ps[h],u=(d-p.cum[l])/(p.cum[h]-p.cum[l]);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
  function mainMap(x){
   if(x<=0){const a=traces[0][0],b=traces[0][1],f=x/(marks[1]-marks[0])*paths[0].len/dist(a,b);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
   if(x>=span){const a=traces.at(-1).at(-2),b=traces.at(-1).at(-1),f=(x-span)/(marks.at(-1)-marks.at(-2))*paths.at(-1).len/dist(a,b);return [b[0]+(b[0]-a[0])*f,b[1]+(b[1]-a[1])*f]}
   let i=1;while(marks[i]<x)i++;return point(paths[i-1],(x-marks[i-1])/(marks[i]-marks[i-1]));
  }
  const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,f)=>a+wrap(b-a)*f;
  const bearing=(x,w)=>angle(mainMap(x-w),mainMap(x+w));
  const stationBearings=marks.map(x=>bearing(x,1800));
  function mainHeading(x){let a=bearing(x,2200);for(let i=0;i<marks.length;i++){const d=Math.abs(x-marks[i]);if(d<4000)a=mix(stationBearings[i],a,smooth((d-1800)/2200))}return a}
  const step=10,origin=-2500,end=span+2500,table={start:origin,finish:end,pts:[[0,0]],heading:mainHeading};
  for(let x=origin;x<end;x+=step){const d=Math.min(step,end-x),a=mainHeading(x+d/2),p=table.pts.at(-1);table.pts.push([p[0]+d*Math.cos(a),p[1]+d*Math.sin(a)])}
  function at(x){x=clamp(x,table.start,table.finish);const i=Math.min(table.pts.length-2,Math.floor((x-table.start)/step)),a=table.pts[i],b=table.pts[i+1],f=(x-table.start-i*step)/Math.min(step,table.finish-table.start-i*step);return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],theta:mainHeading(x)}}
  const offset=(q,y)=>[q.p[0]-Math.sin(q.theta)*y,q.p[1]+Math.cos(q.theta)*y];
  function world(x,y=0){return offset(at(x),y)}
  function mapPoint(x,y=0){const p=mainMap(x),theta=bearing(x,300),off=(y-2.1)/mapScale;return [p[0]-Math.sin(theta)*off,p[1]+Math.cos(theta)*off]}
  function nearestMap(p){let best={d:Infinity,x:0,y:2.1,branch:false};for(let j=0;j<paths.length;j++){const q=paths[j];for(let i=1;i<q.ps.length;i++){const a=q.ps[i-1],b=q.ps[i],dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1),d=Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);if(d<best.d)best={d,x:marks[j]+(marks[j+1]-marks[j])*(q.cum[i-1]+u*(q.cum[i]-q.cum[i-1]))/q.len,y:2.1,branch:false}}}return best}
  const all=traces.flat(),bounds={minX:Math.min(...all.map(p=>p[0])),maxX:Math.max(...all.map(p=>p[0])),minY:Math.min(...all.map(p=>p[1])),maxY:Math.max(...all.map(p=>p[1]))};
  const alignment={traces,marks,mainPixels,mapScale,bounds,world,mapPoint,mainMap,nearestMap,mainHeading,
   stationMap:Object.fromEntries(stations.map((s,i)=>[s.code,i===stations.length-1?traces.at(-1).at(-1):traces[i][0]]))};

  function elevation(x){
   x=clamp(x,0,span);let i=1;while(elevationKnots[i][0]<x)i++;
   const a=elevationKnots[i-1],b=elevationKnots[i],f=smooth((x-a[0])/(b[0]-a[0]));return a[1]+(b[1]-a[1])*f;
  }
  const gradeAt=x=>(elevation(x+50)-elevation(x-50))/100;
  function landscape(x){
   if(stations.some(s=>Math.abs(x-s.x)<1200))return "station";
   if(Math.abs(x-S.get("0E").x)<2600)return "bridge"; // Seritin river mouth
   if(x<70000)return "coast";
   if(x<142300)return "farmland";
   if(x<260000)return "woodland";
   if(x<330000)return "valley";
   if(x<400000)return "coast";
   if(x<452000)return "farmland";
   return "coast";
  }

  // --- Vehicle families and speed profiles -------------------------------
  const families={
   klv:{design:klvDesign,cars:klvDesign.cars_per_unit,length:klvDesign.length_m,
    mass:klvDesign.loaded_mass_t*1000,accel:0.55,brake:0.65,cap:160/3.6,
    continuousKw:klvDesign.motors*klvDesign.continuous_motor_kw,
    types:klvDesign.formation,panCars:new Set([2]),familyName:"KLV-9"},
   klv7:{design:klv7Design,cars:klv7Design.cars_per_unit,length:klv7Design.length_m,
    mass:klv7Design.loaded_mass_t*1000,accel:klv7Design.service_accel_m_s2,
    brake:klv7Design.service_brake_m_s2,cap:160/3.6,
    continuousKw:klv7Design.motors*klv7Design.continuous_motor_kw,
    types:klv7Design.formation,panCars:new Set(klv7Design.pantograph_cars),familyName:"KLV-7-300"}
  };
  function profile(D,T,v0,v1,fam){
   const a=fam.accel,b=fam.brake;
   function phases(v){const A=v>=v0?a:-b,B=v1>=v?a:-b,t1=(v-v0)/A,t3=(v1-v)/B,t2=T-t1-t3;return {t1,t2,t3,A,B,d:(v0+v)*t1/2+v*t2+(v+v1)*t3/2}}
   let lo=0,hi=Math.min(fam.cap,(T+v0/a+v1/b)/(1/a+1/b));
   if(phases(lo).t2<-1e-7||phases(hi).t2<-1e-7||phases(lo).d>D+1e-4||phases(hi).d<D-1e-4)
    throw Error("Coast speed profile infeasible "+JSON.stringify({D,T,v0,v1}));
   for(let i=0;i<56;i++){const v=(lo+hi)/2;if(phases(v).d<D)lo=v;else hi=v}
   const v=(lo+hi)/2,{t1,t3,A,B}=phases(v);
   return {max:Math.max(v0,v1,v),peak:v,at(t){t=clamp(t,0,T);
    if(t<t1)return {d:v0*t+A*t*t/2,v:v0+A*t,a:A};
    if(t<T-t3)return {d:(v0+v)*t1/2+v*(t-t1),v,a:0};
    const left=T-t;return {d:D-v1*left+B*left*left/2,v:v1-B*left,a:B};
   },timeAt(d){let l=0,h=T;for(let i=0;i<42;i++){const m=(l+h)/2;if(this.at(m).d<d)l=m;else h=m}return (l+h)/2}};
  }

  // --- Legs: contiguous coast sections of each passenger trip ------------
  const stationIndex=new Map(stations.map((s,i)=>[s.code,i]));
  const serviceOf=trip=>
   trip.service.startsWith("coast-north-")?"north":
   trip.service.startsWith("coast-central-rush-")?"rush":
   trip.service.startsWith("coast-central-")?"central":
   trip.service.startsWith("coast-south-")?"south":
   trip.service.startsWith("coast-rapid-")?"rapid":
   trip.service.startsWith("duram-")?"duram":
   trip.service.startsWith("alinar-")?"alinar":
   trip.service.startsWith("intl-frikau-")?"frikau":
   trip.service.startsWith("intl-dulabay-")?"intl":null;
  const passSpeed={rapid:125/3.6,duram:150/3.6,intl:152/3.6,alinar:148/3.6,frikau:130/3.6};
  const runs=[],tripLegs=new Map();
  for(const trip of trips){
   const service=serviceOf(trip);if(!service||trip.type==="freight")continue;
   const legs=[];let cur=[];
   const flush=()=>{if(cur.length>1)legs.push(cur);cur=[]};
   for(const e of trip.events){
    if(S.has(e.code)&&(cur.length===0||Math.abs(stationIndex.get(e.code)-stationIndex.get(cur.at(-1).code))===1))cur.push(e);
    else{flush();if(S.has(e.code))cur=[e]}
   }
   flush();
   legs.forEach((events,legIndex)=>{
    const family=service==="frikau"?families.klv7:families.klv;
    const dir=Math.sign(S.get(events.at(-1).code).x-S.get(events[0].code).x);
    const nodes=events.map(e=>({code:e.code,x:S.get(e.code).x,arr:e.arr*60,dep:e.dep*60,
     stop:e.stop,v:e.stop?0:(passSpeed[service]||0)}));
    const parts=[];
    for(let i=1;i<nodes.length;i++){const a=nodes[i-1],b=nodes[i],D=Math.abs(b.x-a.x),T=b.arr-a.dep;
     parts.push({from:a.code,to:b.code,a,b,D,T,start:a.dep,end:b.arr,curve:profile(D,T,a.v,b.v,family)});}
    const run={id:trip.id+"#"+legIndex,tripId:trip.id,trip,service,family,dir,events,nodes,parts,
     legIndex,start:nodes[0].dep,end:nodes.at(-1).arr,
     entryArr:nodes[0].arr,exitDep:nodes.at(-1).dep,
     lo:Math.min(nodes[0].x,nodes.at(-1).x),hi:Math.max(nodes[0].x,nodes.at(-1).x),
     maxSpeed:Math.max(...parts.map(p=>p.curve.max))*3.6};
    run.scheduledAt=t=>{
     if(t<=nodes[0].dep)return {x:nodes[0].x,v:0,a:0,station:nodes[0].code};
     if(t>=nodes.at(-1).arr)return {x:nodes.at(-1).x,v:0,a:0,station:nodes.at(-1).code};
     for(let i=0;i<parts.length;i++){const p=parts[i];
      if(t<p.end){const q=p.curve.at(t-p.start);return {x:p.a.x+dir*q.d,v:q.v,a:q.a,part:p}}
      const n=nodes[i+1];if(t<n.dep)return {x:n.x,v:0,a:0,station:n.code};
     }
     return {x:nodes.at(-1).x,v:0,a:0,station:nodes.at(-1).code};
    };
    run.scheduledTimeAt=x=>{
     const target=dir*(x-nodes[0].x),total=Math.abs(nodes.at(-1).x-nodes[0].x);
     if(target<=0)return nodes[0].dep;if(target>=total)return nodes.at(-1).arr;
     for(const p of parts){const a=dir*(p.a.x-nodes[0].x),b=dir*(p.b.x-nodes[0].x);
      if(target<=b)return p.start+p.curve.timeAt(target-a);
     }
     return nodes.at(-1).arr;
    };
    runs.push(run);
    if(!tripLegs.has(trip.id))tripLegs.set(trip.id,[]);
    tripLegs.get(trip.id).push(run);
   });
  }
  const runById=new Map(runs.map(r=>[r.id,r]));
  if(tripLegs.size!==153||runs.length!==163)
   throw Error("Coast trip/leg count mismatch: "+tripLegs.size+" trips, "+runs.length+" legs");

  // --- Physical fleet: minimum chain cover for coast locals / rapids -----
  // Jobs are whole trips (north/central/rush/south/rapid).  A unit may take
  // the next job from the same terminal after a 10 minute turnaround (the
  // source standard for ordinary trains).  Maximum bipartite matching gives
  // the minimum fleet; roles are the resulting chains.
  const coastJobs=[...tripLegs.values()].filter(legs=>["north","central","rush","south","rapid"].includes(legs[0].service))
   .map(legs=>legs[0]).sort((a,b)=>a.start-b.start);
  const TURNAROUND=600;
  const nextJobs=coastJobs.map(job=>coastJobs.map((other,j)=>j)
   .filter(j=>coastJobs[j].events[0].code===job.events.at(-1).code&&job.end+TURNAROUND<=coastJobs[j].start)
   .sort((a,b)=>coastJobs[a].start-coastJobs[b].start));
  const matchedFrom=new Array(coastJobs.length).fill(-1);
  function augment(u,seen){
   for(const v of nextJobs[u]){if(seen[v])continue;seen[v]=1;
    if(matchedFrom[v]<0||augment(matchedFrom[v],seen)){matchedFrom[v]=u;return true}}
   return false;
  }
  for(let i=0;i<coastJobs.length;i++)augment(i,new Array(coastJobs.length).fill(0));
  const matchedTo=new Array(coastJobs.length).fill(-1);
  matchedFrom.forEach((u,v)=>{if(u>=0)matchedTo[u]=v});
  const chains=[];
  coastJobs.forEach((job,i)=>{
   if(matchedFrom[i]>=0)return;
   const chain=[];let j=i;
   while(j>=0){chain.push(coastJobs[j]);j=matchedTo[j]}
   chains.push(chain);
  });
  chains.sort((a,b)=>a[0].start-b[0].start);
  const roles=chains.map((chain,i)=>({
   id:"CW-"+String.fromCharCode(65+Math.floor(i/26))+(i%26+1),pool:"coast",family:families.klv,
   trips:chain.map(r=>r.tripId),runs:chain,
   startTerminal:chain[0].events[0].code,endTerminal:chain.at(-1).events.at(-1).code
  }));
  // Frikau: one KLV-7 unit, Ira <-> Gyurabei, overnight at Ira.
  roles.push({id:"KI-F",pool:"frikau",family:families.klv7,
   trips:["intl-frikau-out-480","intl-frikau-in-1070"],
   runs:["intl-frikau-out-480","intl-frikau-in-1070"].map(id=>tripLegs.get(id)[0]),
   startTerminal:"05",endTerminal:"05"});
  const roleByTrip=new Map(roles.flatMap(r=>r.trips.map(id=>[id,r])));
  // Pair roles into day cycles: tomorrow's role starts where today's ends.
  const coastRoles=roles.filter(r=>r.pool==="coast");
  const cycleOf=new Map(),unitCycles=[],balancingLinks=[],roleSuccessor=new Map();
  {
   // Successor of each role starts where the role ends.  The timetable
   // itself is unbalanced by one unit (one more role ends at Seran than
   // starts there, one more starts at Ira than ends there), so exactly
   // one overnight balancing empty move Seran -> Ira closes the cycle.
   const successor=new Map(),usedStart=new Set();
   for(const code of ["00","05","0E","11"]){
    const ending=coastRoles.filter(r=>r.endTerminal===code);
    const starting=coastRoles.filter(r=>r.startTerminal===code);
    ending.forEach((r,i)=>{if(starting[i]){successor.set(r.id,starting[i]);usedStart.add(starting[i].id)}});
   }
   const leftoverEnd=coastRoles.filter(r=>!successor.has(r.id));
   const leftoverStart=coastRoles.filter(r=>!usedStart.has(r.id));
   if(leftoverEnd.length!==leftoverStart.length)
    throw Error("Coast role successor mismatch");
   leftoverEnd.forEach((r,i)=>{
    successor.set(r.id,leftoverStart[i]);
    balancingLinks.push({from:r.endTerminal,to:leftoverStart[i].startTerminal,afterRole:r.id});
   });
   successor.forEach((v,k)=>roleSuccessor.set(k,v));
   const seen=new Set();
   for(const role of coastRoles){
    if(seen.has(role.id))continue;
    const cycle=[];let cur=role;
    while(!seen.has(cur.id)){seen.add(cur.id);cycle.push(cur);cur=successor.get(cur.id)}
    unitCycles.push(cycle);
    cycle.forEach(r=>cycleOf.set(r.id,cycle));
   }
  }
  let unitSerial=0;
  const cycleUnits=new Map();
  for(const cycle of unitCycles)
   cycleUnits.set(cycle,cycle.map(()=>"CW-"+String(++unitSerial).padStart(2,"0")));
  const coastUnitCount=unitSerial;
  function unitFor(day,id){
   const run=runById.get(id)||tripLegs.get(id)?.[0];
   if(!run)return null;
   if(run.service==="duram"||run.service==="intl"||run.service==="alinar")
    return kirtModel?.unitFor(day,run.tripId)||null;
   if(run.service==="frikau")return "KI-03";
   const role=roleByTrip.get(run.tripId);if(!role)return null;
   const cycle=cycleOf.get(role.id),units=cycleUnits.get(cycle);
   const ri=cycle.indexOf(role);
   return units[((ri-day)%units.length+units.length)%units.length];
  }
  function roleForUnit(day,unit){
   if(unit==="KI-03")return roles.find(r=>r.id==="KI-F");
   for(const cycle of unitCycles){
    const units=cycleUnits.get(cycle),ui=units.indexOf(unit);
    if(ui>=0)return cycle[(ui+day)%cycle.length];
   }
   return null;
  }
  // Overnight / layover slots per terminal.  Every layover interval of
  // every role (before the first job, between jobs, after the last job)
  // is coloured per terminal so that two units never share a storage
  // road at the same time; the overnight interval merges a role's end
  // with its successor role's start, so a unit keeps the same road
  // across midnight.  The one balancing unit ends at Seran and starts
  // at Ira: it runs empty Seran -> Ira in the small hours (below).
  const terminals=["00","05","0E","11"];
  const slotCount=Object.fromEntries(terminals.map(code=>[code,Math.max(
   coastRoles.filter(r=>r.startTerminal===code).length,
   coastRoles.filter(r=>r.endTerminal===code).length)]));
  const balancingStartId=balancingLinks.length?roleSuccessor.get(balancingLinks[0].afterRole)?.id:null;
  const BALANCE_MOVE={start:1200,duration:13936}; // 00:20 -> 04:12, avg 80 km/h
  const layovers=[];
  for(const role of roles){
   const runs=role.runs;
   layovers.push({key:role.id+"|start",terminal:role.startTerminal,
    arcs:[[0,Math.min(86400,runs[0].start+1800)]],inAt:null,outAt:runs[0].start});
   runs.forEach((run,i)=>{
    if(i+1<runs.length)layovers.push({key:role.id+"|mid"+i,
     terminal:run.events.at(-1).code,arcs:[[run.end,Math.min(86400,runs[i+1].start+1800)]],
     inAt:run.end,outAt:runs[i+1].start});
   });
   layovers.push({key:role.id+"|end",terminal:role.endTerminal,
    arcs:[[runs.at(-1).end,86400]],inAt:runs.at(-1).end,outAt:null});
  }
  // The balancing unit still occupies its Seran road until 00:20.
  if(balancingLinks.length){
   const endLay=layovers.find(l=>l.key===balancingLinks[0].afterRole+"|end");
   if(endLay)endLay.arcs.push([0,BALANCE_MOVE.start]);
  }
  const layoverByKey=new Map(layovers.map(l=>[l.key,l]));
  const parent=new Map(layovers.map(l=>[l.key,l.key]));
  const findRoot=k=>{while(parent.get(k)!==k){parent.set(k,parent.get(parent.get(k)));k=parent.get(k)}return k};
  for(const role of coastRoles){
   const succ=roleSuccessor.get(role.id);
   if(succ&&succ.startTerminal===role.endTerminal)
    parent.set(findRoot(role.id+"|end"),findRoot(succ.id+"|start"));
  }
  parent.set(findRoot("KI-F|end"),findRoot("KI-F|start"));
  const slotNodes=new Map();
  for(const l of layovers){
   const root=findRoot(l.key);
   if(!slotNodes.has(root))slotNodes.set(root,{terminal:l.terminal,arcs:[],keys:[]});
   const node=slotNodes.get(root);node.arcs.push(...l.arcs);node.keys.push(l.key);
  }
  const arcsOverlap=(a,b)=>a.some(([a0,a1])=>b.some(([b0,b1])=>a0<b1&&b0<a1));
  const slotColor=new Map(),slotRoadsNeeded={};
  for(const code of terminals){
   const nodes=[...slotNodes.values()].filter(n=>n.terminal===code)
    .sort((a,b)=>Math.min(...a.arcs.map(x=>x[0]))-Math.min(...b.arcs.map(x=>x[0])));
   const colored=[];
   for(const node of nodes){
    const used=new Set(colored.filter(c=>arcsOverlap(c.arcs,node.arcs)).map(c=>c.color));
    let color=0;while(used.has(color))color++;
    node.color=color;colored.push(node);
    for(const k of node.keys)slotColor.set(k,color);
   }
   slotRoadsNeeded[code]=colored.length?Math.max(...colored.map(c=>c.color))+1:0;
  }
  // Depot throat moves (180 s in / out) are serialised per terminal:
  // out moves are fixed by the departure, in moves wait at the platform
  // until the throat is free.
  const moveShift=new Map();
  for(const code of terminals){
   const fixed=layovers.filter(l=>l.terminal===code&&l.outAt!==null)
    .map(l=>[l.outAt-180,l.outAt]);
   const ins=layovers.filter(l=>l.terminal===code&&l.inAt!==null)
    .sort((a,b)=>a.inAt-b.inAt);
   const taken=[...fixed];
   for(const l of ins){
    let start=l.inAt;
    for(;;){
     const clash=taken.find(([a,b])=>start<b&&a<start+180);
     if(!clash)break;
     start=clash[1];
    }
    moveShift.set(l.key,start-l.inAt);
    taken.push([start,start+180]);
   }
  }
  const reserves=[
   {unit:"CW-R01",family:families.klv,terminal:"05",status:"予備",location:"イラー中央車両基地"},
   {unit:"CW-R02",family:families.klv,terminal:"0E",status:"予備",location:"セラン中央車両基地"}
  ];
  const throughUnits=["KD-01","KD-02","KD-03","KD-04","KI-01","KI-02","KI-03",
   "AL-01","AL-02","AL-03","AL-04","AL-05","AL-R01"];
  const allUnits=[...Array.from({length:coastUnitCount},(_,i)=>"CW-"+String(i+1).padStart(2,"0")),
   "CW-R01","CW-R02",...throughUnits];

  // --- Track layout --------------------------------------------------------
  // Double track, left-hand running: dir>0 (toward Dulabay) y=0, dir<0
  // y=4.2.  Every station has directional passing loops (y=-8 / 12.2):
  // the current timetable overtakes at 63 places, so the source rule
  // limiting overtaking to Shorigina / Ganeiki / Seran cannot be kept
  // without rewriting the timetable; loops at all stations are the new
  // design that lets locals wait clear of the main line.
  const tracks=[],platforms=[],roads=[],nodes={};
  const addTrack=(id,kind,points,extra={})=>{tracks.push({id,kind,points,...extra});return tracks.at(-1)};
  const curve=(x0,x1,y0,y1,n=36)=>Array.from({length:n+1},(_,i)=>{const f=i/n;return [x0+(x1-x0)*f,y0+(y1-y0)*smooth(f)]});
  addTrack("CB-D-main","main",[[-1600,0],[span+1600,0]]);
  addTrack("CB-U-main","main",[[-1600,4.2],[span+1600,4.2]]);
  function loopTracks(code,cx,half=950){
   addTrack("CB-"+code+"-D-loop","loop",[...curve(cx-half,cx-half+650,0,-8),[cx+half-650,-8],...curve(cx+half-650,cx+half,-8,0).slice(1)]);
   addTrack("CB-"+code+"-U-loop","loop",[...curve(cx-half,cx-half+650,4.2,12.2),[cx+half-650,12.2],...curve(cx+half-650,cx+half,12.2,4.2).slice(1)]);
  }
  for(const st of stations)loopTracks(st.code,st.x);
  // Terminals have a second directional loop: originating trains depart
  // from it, terminating trains arrive into the first loop, so a same-
  // direction arrival and departure never need the same track.
  for(const code of terminals){
   const cx=S.get(code).x;
   addTrack("CB-"+code+"-D-loop2","loop",[...curve(cx-950,cx-300,0,-16),[cx+300,-16],...curve(cx+300,cx+950,-16,0).slice(1)]);
   addTrack("CB-"+code+"-U-loop2","loop",[...curve(cx-950,cx-300,4.2,20.2),[cx+300,20.2],...curve(cx+300,cx+950,20.2,4.2).slice(1)]);
  }
  for(const st of stations.slice(1,-1)){
   addTrack("CB-"+st.code+"-XW","crossover",[[st.x-720,0],[st.x-560,4.2]],{locked:true});
   addTrack("CB-"+st.code+"-XE","crossover",[[st.x+560,4.2],[st.x+720,0]],{locked:true});
  }
  // Connection boundaries (Seran link unlocked; others locked; the other lines keep their own scenes).
  const ira=S.get("05").x,seran=S.get("0E").x,darigi=S.get("0A").x;
  addTrack("CB-05-KIRT-D","boundary",curve(ira-300,ira+1500,-8,-30,24),{locked:true});
  addTrack("CB-05-KIRT-U","boundary",curve(ira-300,ira+1500,12.2,34,24),{locked:true});
  addTrack("CB-05-HV-D","boundary",curve(ira+300,ira+1700,0,-22,24),{locked:true});
  addTrack("CB-05-HV-U","boundary",curve(ira+300,ira+1700,4.2,-17.8,24),{locked:true});
  addTrack("CB-0A-TSAPA","boundary",curve(darigi+320,darigi+1700,-8,-34,24),{locked:true});
  addTrack("CB-0E-KIRT-D","boundary",curve(seran+300,seran-1500,-8,-30,24),{locked:true});
  addTrack("CB-0E-KIRT-U","boundary",curve(seran+300,seran-1500,12.2,34,24),{locked:true});
  addTrack("CB-0E-SERAN-D","boundary",curve(seran+320,seran+1700,-16,-38,24));
  addTrack("CB-0E-SERAN-U","boundary",curve(seran+320,seran+1700,-11.8,-33.8,24));
  addTrack("CB-00-INTL","boundary",[[-2600,2.1],[-950,2.1]],{locked:true});
  addTrack("CB-11-INTL","boundary",[[span+950,2.1],[span+2600,2.1]],{locked:true});

  // Shared-station premises: the other lines serving the same station
  // are drawn inside the same station area (own track pair + platforms),
  // so switching the route filter never makes the station lose lines.
  // Other-line pair inside the same premises. The pair is straight
  // through the platforms, then bends away along the other line's true
  // map heading (relDeg = other down heading - host down heading, from
  // the source map) and continues 1.5 km into the inter-station
  // sections; the other line's actual trains are injected onto it by
  // transport.js via sharedPremises, so it is never a decorative stub.
  const sharedPremises=[];
  function otherLine(cx,id,yDown,relDeg,other,code,lineColor){
   const rel=relDeg*Math.PI/180,dirSign=Math.cos(rel)<0?-1:1;
   const bend=d=>12*Math.sin(rel)*Math.tanh(Math.max(0,Math.abs(d)-400)/700)*Math.sign(d);
   for(const [suffix,y] of [["D",yDown],["U",yDown+4.2],["D-loop",yDown-8],["U-loop",yDown+12.2]]){
    const points=[];for(let h=-1500;h<=1500;h+=75)points.push([cx+h,y+bend(h*dirSign)]);
    addTrack(id+"-"+suffix,"boundary",points,{locked:true,otherLine:other});
   }
   platforms.push({id:id+"-D-plat",x:cx,y:yDown,edgeSide:-1,length:220,lineColor});
   platforms.push({id:id+"-U-plat",x:cx,y:yDown+4.2,edgeSide:1,length:220,lineColor});
   sharedPremises.push({code,other,cx,yDown,relDeg});
  }
  otherLine(ira,"CB-05-XHV",27,-117.3,"trunk","05","#31834e");
  otherLine(ira,"CB-05-XKIRT",-31.2,-80.3,"kirt","05","#5754a3");
  otherLine(seran,"CB-0E-XKIRT",27,14.4,"kirt","0E","#5754a3");
  otherLine(seran,"CB-0E-XSERAN",-31.2,-87.4,"seran","0E","#bd3434");
  otherLine(darigi,"CB-0A-XTSAPA",-24,162.6,"tsapa","0A","#9a7400");
  // Depots / stabling at the four terminals, sized from overnight demand.
  const depotSpec={
   "00":{name:"ギュラベイ車両基地",side:-1,extra:Math.max(2,slotRoadsNeeded["00"]-slotCount["00"]+2)},
   "05":{name:"イラー中央車両基地",side:1,extra:Math.max(3,slotRoadsNeeded["05"]-slotCount["05"]+2)},
   "0E":{name:"セラン中央車両基地",side:1,extra:Math.max(3,slotRoadsNeeded["0E"]-slotCount["0E"]+2)},
   "11":{name:"デュラベイ留置線",side:-1,extra:Math.max(4,slotRoadsNeeded["11"]-slotCount["11"]+2)}
  };
  const depotRoads={};
  for(const code of terminals){
   const st=S.get(code),d=depotSpec[code];
   const count=slotCount[code]+d.extra;
   const baseX=st.x+d.side*1250;
   const ys=Array.from({length:count},(_,i)=>28+i*6);
   depotRoads[code]={baseX,ys,count,name:d.name,side:d.side};
   addTrack("CB-"+code+"-depot-lead","throat",
    [...curve(st.x+d.side*620,baseX,12.2,28,24),[baseX+d.side*330,28]]);
   ys.forEach((y,i)=>{
    const x0=d.side>0?baseX:baseX-330,x1=d.side>0?baseX+330:baseX;
    addTrack("CB-"+code+"-G"+(i+1),"storage",[[x0,y],[x1,y]]);
   });
   for(let i=1;i<ys.length;i++)
    addTrack("CB-"+code+"-ladder-"+i,"throat",curve(baseX-d.side*(260-i*12),baseX+d.side*40,ys[i-1],ys[i],18));
  }
  for(const st of stations){
   const length=st.mark==="hub"?220:st.mark==="rapid"?200:160;
   platforms.push({id:st.code+"-D",x:st.x,y:0,edgeSide:-1,length});
   platforms.push({id:st.code+"-U",x:st.x,y:4.2,edgeSide:1,length});
   platforms.push({id:st.code+"-D-loop",x:st.x,y:-8,edgeSide:1,length:180});
   platforms.push({id:st.code+"-U-loop",x:st.x,y:12.2,edgeSide:-1,length:180});
   if(terminals.includes(st.code)){
    platforms.push({id:st.code+"-D-loop2",x:st.x,y:-16,edgeSide:1,length:180});
    platforms.push({id:st.code+"-U-loop2",x:st.x,y:20.2,edgeSide:-1,length:180});
   }
  }
  const stationPositions=Object.fromEntries(stations.map(s=>[s.code,[s.x,2.1]]));
  function addRoad(id,label,p){roads.push({id,label});nodes[id]=p}
  for(const code of terminals){
   const d=depotRoads[code];
   d.ys.forEach((y,i)=>addRoad("CB-"+code+"-G"+(i+1),d.name+" "+(i+1)+"番線",
    [d.baseX+d.side*165,y]));
  }
  for(const code of ["04","0B","0E"]){
   addRoad("CB-"+code+"-D-loop",S.get(code).name+" 下り待避線",[S.get(code).x,-8]);
   addRoad("CB-"+code+"-U-loop",S.get(code).name+" 上り待避線",[S.get(code).x,12.2]);
  }
  const observations=[
   ...terminals.map(code=>({id:"CB-depot-"+code,label:depotSpec[code].name,
    p:[depotRoads[code].baseX+depotRoads[code].side*165,28+depotRoads[code].count*3]})),
   {id:"CB-ira-boundary",label:"イラー中央 ハヴァレイキ線・KIRT接続境界",p:[ira+700,2.1]},
   {id:"CB-darigi-boundary",label:"ダリギナセイ ツァパ線接続境界",p:[darigi+500,-20]},
   {id:"CB-seran-boundary",label:"セラン中央 KIRT接続境界（鎖錠）・セラン線接続",p:[seran,2.1]},
   {id:"CB-myuneiki-brt",label:"ミュネイキ デュラベイBRT接続境界",p:[S.get("10").x,-28]}
  ];
  for(const o of observations)nodes[o.id]=o.p;
  const facilities={surfaces:[],buildings:[],equipment:[],sites:[],stock:[]};
  facilities.equipment.push({kind:"metroEntrance",x:S.get("05").x+150,y:-26,w:14,d:6,lineColor:"#95539a"}); // 地下鉄1号線ナラター乗換入口
  for(const code of terminals){
   const d=depotRoads[code],x0=d.side>0?d.baseX-190:d.baseX-370;
   // Workshop / washing shed stand clear beyond the outermost storage
   // road: no building footprint may overlap a road (trains stabled on
   // the roads were drawn over the workshop roof before this fix).
   const outerY=28+(d.count-1)*6;
   facilities.surfaces.push({x:x0,y:22,w:560,d:outerY+46,kind:"ballast"});
   facilities.surfaces.push({x:x0,y:outerY+43,w:560,d:7,kind:"road"});
   facilities.buildings.push({x:x0+210,y:outerY+7,w:250,d:17,h:8.5,kind:"workshop"});
   facilities.buildings.push({x:x0+210,y:outerY+27,w:250,d:8,h:6.5,kind:"shed"});
   facilities.equipment.push({x:d.side>0?d.baseX+345:d.baseX-379,y:30,w:34,d:22,h:9,kind:"gantry"});
   facilities.equipment.push({x:x0+70,y:outerY+9,w:18,d:8,h:3.2,kind:"charger"});
   facilities.sites.push({id:"CB-depot-"+code,
    switches:d.ys.map((y,i)=>({x:d.baseX-d.side*(60-i*12),y}))});
  }
  // Port equipment at the bay terminals: quay, water, container stacks
  // and portal cranes on the seaward side of the station.
  for(const code of ["00","0E","11"]){
   const st=S.get(code);
   // Seaward side from the source map (terrain grey = sea): at
   // Gyurabei the bay lies east/south-east of the station and at
   // Dulabay the sea lies west, and at Seran Central the sea lies
   // west of the southbound line: all on the right (+y) of the down
   // direction.  Port equipment must sit on
   // that side, mirrored about the track centre y=2.1.
   const seaSide=1; // all three ports: sea is right of down direction (+y) on the terrain map
   const shift=code==="0E"?-650:0,shiftY=code==="0E"?-22:0;
   const my=(y,d)=>seaSide>0?4.2-(y+shiftY)-d:y+shiftY;
   facilities.surfaces.push({x:st.x-420+shift,y:my(-64,22),w:840,d:22,kind:"water",seaSide});
   facilities.surfaces.push({x:st.x-420+shift,y:my(-42,10),w:840,d:10,kind:"quay",seaSide});
   for(let i=0;i<6;i++)
    facilities.equipment.push({x:st.x-360+shift+i*120,y:my(-38,7),w:44,d:7,h:3.4,kind:"container",seaSide});
   for(const dx of [-240,60])
    facilities.equipment.push({x:st.x+shift+dx,y:my(-46,16),w:70,d:16,h:26,kind:"crane",seaSide,hookDir:seaSide});
   facilities.buildings.push({x:st.x-160+shift,y:my(-34,9),w:190,d:9,h:7,kind:"shed",seaSide});
  }
  facilities.surfaces.push({x:S.get("10").x-260,y:-46,w:520,d:18,kind:"road"});
  facilities.buildings.push({x:S.get("10").x-120,y:-42,w:160,d:10,h:5,kind:"shed"});
  // BRT busway and boarding shelter inside the same station premises
  // (BRT operation itself is outside this stage; no BRT vehicles run).
  for(const code of ["10","11"]){
   const st=S.get(code);
   facilities.surfaces.push({x:st.x-300,y:-30,w:600,d:9,kind:"road"});
   facilities.surfaces.push({x:st.x-90,y:-21,w:180,d:3,kind:"quay"});
   facilities.buildings.push({x:st.x-30,y:-24.5,w:60,d:3.5,h:3.4,kind:"shed"});
  }
  facilities.surfaces.push({x:darigi-320,y:-44,w:640,d:14,kind:"ballast"});

  const localServices=new Set(["north","central","rush","south"]);
  function laneY(x,dir,service,run){
   const base=dir>0?0:4.2;
   // Locals wait in the passing loop at every station; rapids and through
   // trains keep the main line unless the dispatch plan holds them at a
   // station for a faster train, in which case they clear into the loop.
   // Rapids also use the loop at their terminals for turnback.
   let f=0;
   // At a terminal, originating trains depart from the second loop and
   // terminating trains arrive into the first loop.
   const originCode=run?.events?.[0]?.code,destCode=run?.events?.at(-1)?.code;
   if(localServices.has(service)){
    for(const st of stations){const d=Math.abs(x-st.x);if(d<950)f=Math.max(f,(st.code===originCode?2:1)*smooth((950-d)/650))}
   }else{
    if(service==="rapid")for(const st of stations){
     if(st.code!==destCode&&st.code!==originCode)continue;
     const d=Math.abs(x-st.x);if(d<950)f=Math.max(f,(st.code===originCode?2:1)*smooth((950-d)/650))}
    const seg=run?delaySegmentsOf(run):null;
    if(seg)for(const st of stations){
     const d=Math.abs(x-st.x);if(d>=950)continue;
     const before=seg[sectionIndex(clamp(st.x-dir*1,0,span-1))];
     const after=seg[sectionIndex(clamp(st.x+dir*1,0,span-1))];
     if(after>before)f=Math.max(f,smooth((950-d)/650));
    }
   }
   return base+(dir>0?-8:8)*f;
  }
  const trackIdAt=(x,dir,service,run)=>{
   const y=laneY(x,dir,service,run);
   if(Math.abs(y-(dir>0?0:4.2))>4){
    const st=stations.reduce((best,s)=>Math.abs(s.x-x)<Math.abs(best.x-x)?s:best);
    const second=Math.abs(y-(dir>0?0:4.2))>12;
    return "CB-"+st.code+(dir>0?"-D-loop":"-U-loop")+(second?"2":"");
   }
   return dir>0?"CB-D-main":"CB-U-main";
  };
  const sectionIndex=x=>clamp(Math.floor(stations.findIndex((s,i)=>i===stations.length-1||x<stations[i+1].x)),0,16);

  // --- Dispatch plan hook --------------------------------------------------
  let plan=null,revision=0;
  const frameCache={key:"",value:[]};
  function setPlan(next){plan=next;revision++;frameCache.key="";}
  const delaySegmentsOf=run=>plan?.delaySegments?.get(run.id)||null;
  function delayAt(run,x){
   const seg=delaySegmentsOf(run);if(!seg)return 0;
   return seg[sectionIndex(clamp(x,run.lo,run.hi-1))];
  }
  const delayOf=id=>{
   const legs=tripLegs.get(id);if(!legs)return 0;
   return Math.max(0,...legs.map(r=>{const s=delaySegmentsOf(r);return s?Math.max(...s):0}));
  };
  function actualAt(run,t){
   const stop=plan?.signalStop;
   if(stop&&stop.tripId===run.tripId){
    if(t<stop.brakeStart)return run.scheduledAt(t);
    if(t<stop.stopStart){const tau=t-stop.brakeStart;return {x:stop.x-run.dir*(stop.brakeDist-stop.passSpeed*tau+.5*stop.brake*tau*tau),v:Math.max(0,stop.passSpeed-stop.brake*tau),a:-stop.brake,ats:true}}
    if(t<stop.stopEnd)return {x:stop.x,v:0,a:0,ats:true,signalStop:true};
    if(t<stop.accelEnd){const tau=t-stop.stopEnd;return {x:stop.x+run.dir*.5*stop.accel*tau*tau,v:stop.accel*tau,a:stop.accel,ats:true}}
    return run.scheduledAt(t-stop.totalDelay);
   }
   const seg=delaySegmentsOf(run);
   if(!seg)return run.scheduledAt(t);
   // Holds happen at stations: delay grows between adjacent sections.
   for(let i=1;i<run.nodes.length;i++){
    const node=run.nodes[i];
    const before=seg[sectionIndex(Math.min(node.x,run.hi-1)-(run.dir>0?1:-1)*0)] ;
    const secBefore=sectionIndex(clamp(node.x-run.dir*1,0,span-1));
    const secAfter=sectionIndex(clamp(node.x+run.dir*1,0,span-1));
    const hold=seg[secAfter]-seg[secBefore];
    if(hold>0){
     const holdStart=node.arr+seg[secBefore],holdEnd=node.dep+seg[secBefore]+hold;
     if(t>=holdStart&&t<holdEnd)return {x:node.x,v:0,a:0,station:node.code,held:true};
    }
   }
   let tau=t-seg[sectionIndex(clamp(run.nodes[0].x,0,span-1))];
   for(let k=0;k<3;k++){
    const q=run.scheduledAt(tau);
    tau=t-delayAt(run,q.x);
   }
   return run.scheduledAt(tau);
  }
  function actualTimeAt(run,x){
   const stop=plan?.signalStop;
   if(stop&&stop.tripId===run.tripId){
    const rel=(x-stop.x)*run.dir; // metres past the stop point
    if(rel<-stop.brakeDist)return run.scheduledTimeAt(x);
    if(rel<0){const d=rel+stop.brakeDist;return stop.brakeStart+(stop.passSpeed-Math.sqrt(Math.max(0,stop.passSpeed**2-2*stop.brake*d)))/stop.brake}
    if(rel===0)return stop.stopStart;
    if(rel<stop.accelDist)return stop.stopEnd+Math.sqrt(2*rel/stop.accel);
    return run.scheduledTimeAt(x)+stop.totalDelay;
   }
   return run.scheduledTimeAt(x)+delayAt(run,x);
  }
  const actualStart=run=>run.start+delayAt(run,run.nodes[0].x+run.dir*1);
  const actualEnd=run=>run.end+(plan?.signalStop?.tripId===run.tripId?plan.signalStop.totalDelay:delayAt(run,run.nodes.at(-1).x-run.dir*1));
  function actualTrip(trip){
   const legs=tripLegs.get(trip.id);if(!legs)return trip;
   const kirtSeg=kirtModel?.delaySegment?.(trip.id);
   let arrShift=0,depShift=0;
   return {...trip,events:trip.events.map(e=>{
    let ownArr=0,ownDep=0;
    if(S.has(e.code)){
     const leg=legs.find(r=>e.code===r.events[0].code||r.events.some(x=>x.code===e.code));
     if(leg){const x=S.get(e.code).x;ownArr=delayAt(leg,x-leg.dir)/60;ownDep=delayAt(leg,x+leg.dir)/60}
    }else if(kirtSeg){
     ownArr=ownDep=(kirtSeg.after||0)/60;
    }
    arrShift=Math.max(arrShift,ownArr);depShift=Math.max(depShift,ownDep,arrShift);
    return {...e,arr:e.arr+arrShift,dep:e.dep+depShift};
   })};
  }

  function carsFor(unit,family,x,y,dir,speed,status,service,run){
   const out=[];
   for(let i=0;i<family.cars;i++){
    const cx=x+(i-(family.cars-1)/2)*family.length;
    const cy=y+(laneY(cx,dir,service,run)-laneY(x,dir,service,run));
    const dy=(laneY(cx+1,dir,service,run)-laneY(cx-1,dir,service,run))/2,mag=Math.hypot(1,dy);
    out.push({id:unit+"-"+(i+1),p:[cx,cy],u:[1/mag,dy/mag],family:family.familyName,
     type:family.types[i],panUp:!family.panCars.has(i+1)?null:(speed>0.1||!/留置|予備/.test(status||""))});
   }
   return out;
  }
  function stateForRun(run,unit,t){
   const q=actualAt(run,t),y=laneY(q.x,run.dir,run.service,run);
   const delay=plan?.signalStop?.tripId===run.tripId?(t<plan.signalStop.brakeStart?0:Math.min(plan.signalStop.totalDelay,Math.max(0,t-run.scheduledTimeAt(q.x)))):delayAt(run,q.x);
   const status=q.signalStop?"信号停止":q.held?"運転整理待避":q.v>0.1?"営業走行":"途中停車";
   return {unit,tripId:run.tripId,legId:run.id,service:run.service,dir:run.dir,p:[q.x,y],speed:q.v*3.6,accel:q.a||0,status,
    track:q.station?S.get(q.station).name+" "+trackIdAt(q.x,run.dir,run.service,run):trackIdAt(q.x,run.dir,run.service,run),
    trackId:trackIdAt(q.x,run.dir,run.service,run),station:q.station||null,delaySeconds:delay,
    waitReason:q.signalStop?"駅間信号停止":delay>0?"運転整理":"",
    cars:carsFor(unit,run.family,q.x,y,run.dir,q.v*3.6,status,run.service,run)};
  }
  function slotPosition(code,index){
   const d=depotRoads[code];
   const y=d.ys[index%d.ys.length];
   return {p:[d.baseX+d.side*165,y],track:"CB-"+code+"-G"+(index%d.ys.length+1)};
  }
  for(const r of reserves){
   const slot=slotPosition(r.terminal,slotRoadsNeeded[r.terminal]);
   r.p=slot.p;r.track=slot.track;
  }
  function jobsForUnit(day,unit){
   const role=roleForUnit(day,unit);
   if(role)return role.runs.map(run=>({run,role}));
   return runs.filter(r=>unitFor(day,r.id)===unit).map(run=>({run,role:null}));
  }
  function slotState(unit,role,t,jobs){
   if(jobs.some(j=>actualStart(j.run)<=t&&t<actualEnd(j.run)))return null;
   const prevIdx=jobs.map((j,i)=>actualEnd(j.run)<=t?i:-1).reduce((a,b)=>Math.max(a,b),-1);
   const prev=prevIdx>=0?jobs[prevIdx]:null;
   const next=jobs.find(j=>actualStart(j.run)>t);
   const terminal=prev?prev.run.events.at(-1).code:role.startTerminal;
   const key=!prev?role.id+"|start":next?role.id+"|mid"+prevIdx:role.id+"|end";
   const slot=slotPosition(terminal,slotColor.get(key)??0);
   const st=S.get(terminal);
   let p=slot.p,status=depotSpec[terminal].name+"留置",trackOverride=null;
   const move=180;
   // Balancing empty move: Seran (previous evening) -> Ira, 00:20-04:12.
   if(!prev&&role.id===balancingStartId&&t<BALANCE_MOVE.start+BALANCE_MOVE.duration){
    const fromSlot=slotPosition("0E",slotColor.get(balancingLinks[0].afterRole+"|end")??0);
    const seran=S.get("0E"),ira=S.get("05");
    if(t<BALANCE_MOVE.start){p=fromSlot.p;status="セラン中央車両基地留置";trackOverride="セラン中央車両基地 "+fromSlot.track}
    else{
     const f=(t-BALANCE_MOVE.start)/BALANCE_MOVE.duration;
     const x=seran.x+(ira.x-seran.x)*smooth(f);
     const y=f<0.02?fromSlot.p[1]+(4.2-fromSlot.p[1])*(f/0.02)
      :f>0.98?4.2+(slot.p[1]-4.2)*((f-0.98)/0.02):4.2;
     p=[x,y];status="回送（セラン中央→イラー中央）";trackOverride="湾岸線 回送";
    }
    return {unit,tripId:null,service:role.pool,dir:-1,p,
     speed:status.startsWith("回送")?80:0,accel:0,status,
     track:trackOverride,trackId:slot.track,station:terminal,
     delaySeconds:0,waitReason:"",
     cars:carsFor(unit,role.family,p[0],p[1],-1,status.startsWith("回送")?80:0,status,"")};
   }
   const throatX=depotRoads[terminal].baseX-depotRoads[terminal].side*160;
   const depotPath=(from,to,f)=>{
    // Along the storage road to the ladder, then diagonally to the
    // station track (and the reverse inbound), so a moving unit passes
    // stored units on adjacent roads at full road spacing.
    if(f<0.55){const g=smooth(f/0.55);return [from[0]+(throatX-from[0])*g,from[1]]}
    const g=smooth((f-0.55)/0.45);
    return [throatX+(to[0]-throatX)*g,from[1]+(to[1]-from[1])*g];
   };
   if(next&&t>=actualStart(next.run)-move&&t<actualStart(next.run)){
    const f=(t-(actualStart(next.run)-move))/move;
    const target=[st.x,laneY(st.x,next.run.dir,next.run.service,next.run)];
    p=depotPath(slot.p,target,f);status="出庫回送";
   }else if(prev&&t>=actualEnd(prev.run)){
    const shift=moveShift.get(key)||0,inStart=actualEnd(prev.run)+shift;
    const from=[st.x,laneY(st.x,prev.run.dir,prev.run.service,prev.run)];
    if(t<inStart){p=from;status="入庫待機"}
    else if(t<inStart+move){
     const f=(t-inStart)/move;
     p=depotPath(slot.p,from,1-f);status="入庫回送";
    }
   }
   return {unit,tripId:null,service:role.pool,dir:next?.run.dir||prev?.run.dir||1,p,
    speed:status.includes("回送")?8:0,accel:0,status,
    track:depotSpec[terminal].name+" "+slot.track,trackId:slot.track,station:terminal,
    delaySeconds:0,waitReason:"",
    cars:carsFor(unit,role.family,p[0],p[1],1,status.includes("回送")?8:0,status,"")};
  }
  function frame(t,day=0){
   const key=revision+":"+day+":"+t;
   if(frameCache.key===key)return frameCache.value;
   const out=[];
   for(const unit of allUnits){
    const reserve=reserves.find(r=>r.unit===unit);
    if(reserve){out.push({unit,tripId:null,service:"reserve",dir:1,p:reserve.p,speed:0,accel:0,status:reserve.status,
     track:reserve.location+" "+reserve.track,trackId:reserve.track,station:reserve.terminal,delaySeconds:0,waitReason:"",
     cars:carsFor(unit,reserve.family,reserve.p[0],reserve.p[1],1,0,reserve.status,"")});continue}
    const jobs=jobsForUnit(day,unit);if(!jobs.length)continue;
    let placed=false;
    for(const {run} of jobs){
     const dwellStart=run.entryArr+delayAt(run,run.nodes[0].x);
     if(t>=Math.min(dwellStart,actualStart(run))&&t<actualEnd(run)){out.push(stateForRun(run,unit,t));placed=true;break}
     if(t===actualEnd(run)&&run.events.at(-1).stop){out.push(stateForRun(run,unit,t));placed=true;break}
    }
    if(placed)continue;
    const role=roleForUnit(day,unit);
    if(role){const s=slotState(unit,role,t,jobs);if(s)out.push(s)}
   }
   frameCache.key=key;frameCache.value=out;return out;
  }
  function roster(day=0,t=0){
   const states=new Map(frame(t,day).map(s=>[s.unit,s]));
   return allUnits.map(unit=>{
    const s=states.get(unit),jobs=jobsForUnit(day,unit);
    const next=jobs.find(j=>actualStart(j.run)>t),prev=[...jobs].reverse().find(j=>actualEnd(j.run)<=t);
    const reserve=reserves.find(r=>r.unit===unit);
    let location=s?s.track:reserve?reserve.location:prev?prev.run.trip.events.at(-1).name:next?next.run.trip.events[0].name:"—";
    return {unit,trip:s?.tripId||null,status:s?s.status:reserve?"予備":"区間外待機",location,
     speed:s?s.speed:null,delay:s?s.delaySeconds:null,nextDeparture:next?actualStart(next.run):null,
     family:unit==="KI-03"?"KLV-7形300番台":"KLV-9形"};
   });
  }
  function mapPosition(day,t,trip){
   const legs=tripLegs.get(trip.id);if(!legs)return null;
   const unit=unitFor(day,trip.id);
   const s=frame(t,day).find(q=>q.unit===unit&&q.tripId===trip.id);
   if(!s)return null;
   const actual=actualTrip(trip),m=t/60;let at=null,from=null,to=null;
   for(let i=0;i<actual.events.length;i++){const e=actual.events[i];
    if(S.has(e.code)&&m>=e.arr&&m<e.dep&&e.stop)at=e.name;
    if(i<actual.events.length-1&&m>=e.dep&&m<actual.events[i+1].arr){from=e.name;to=actual.events[i+1].name}
   }
   const p=alignment.mapPoint(clamp(s.p[0],0,span),s.p[1]);
   return {x:p[0],y:p[1],at,from,to,next:actual.events.find(e=>e.stop&&e.dep>m)?.name,unit,speed:s.speed};
  }
  // Lightweight states for power sizing: position/speed/accel of active
  // runs only, without building vehicle geometry for every formation.
  function powerStates(t){
   const out=[];
   for(const run of runs){
    if(t<actualStart(run)||t>actualEnd(run))continue;
    const q=actualAt(run,t);
    out.push({tripId:run.tripId||run.id,legId:run.id,unit:"",p:[q.x,0],speed:q.v*3.6,accel:q.a||0});
   }
   return out;
  }
  function loadKw(state){
   const run=state.legId?runById.get(state.legId):null;
   const family=run?.family||families.klv;
   const v=state.speed/3.6,a=state.accel||0;
   const resistance=family.mass*9.80665*(0.003+gradeAt(clamp(state.p[0],0,span)))+6.5*v*v;
   const force=family.mass*a+resistance;
   const traction=force*v/1000/0.9;
   return clamp(traction,-family.continuousKw*0.55,family.continuousKw)+120;
  }

    const stationProfiles={"00":{scale:"hub",kind:"port"},"05":{scale:"hub",kind:"urban"},"0A":{scale:"city",kind:"coastal"},"0B":{scale:"city",kind:"coastal"},"0E":{scale:"hub",kind:"port"},"11":{scale:"hub",kind:"port"}};
  return {spec,stations,stationProfiles,sharedPremises,tracks,platforms,roads,nodes,stationPositions,observations,facilities,
   alignment,elevation,gradeAt,landscape,laneY,trackIdAt,sectionIndex,runs,runById,tripLegs,roles,allUnits,reserves,
   families,family:families.klv,coastUnitCount,slotCount,depotRoads,turnaround:TURNAROUND,balancingLinks,unitCycles,
   frame,roster,mapPosition,actualTrip,actualAt,actualTimeAt,actualStart,actualEnd,
   unitFor,roleForUnit,jobsForUnit,loadKw,powerStates,setPlan,
   get plan(){return plan},get revision(){return revision},
   hasTrip:id=>tripLegs.has(id),delayOf,delayAt,
   delaySegment:id=>({before:delayOf(id),after:delayOf(id)})};
 }
 return {create,traces,elevationKnots};
})();
if(typeof module!=="undefined")module.exports=CoastCorridor;
