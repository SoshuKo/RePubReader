// Seran line (Seran-sen): Seran Central to Arkei Central (237.02 km,
// 7 passenger stations plus the Kinono desert signal box).  The source
// lists the Haria--Giridiunei section as 50.16 km on each side of the
// signal box (237.02 km in total).  A map-trace audit (2026-12-16,
// calibrated against the Havareiki/Tsapa sections) confirmed the source
// total matches the canonical map scale (0.725 km/px vs the calibration
// median 0.698), while the former network total of 186.86 km did not
// (0.572 km/px, and 0.445 km/px on the Haria--Giridiunei section), so
// the map-based source distance is modelled.  Ordinary trains only, formed
// of the domestic-common KLV-9 four-car units (SR pool).
const SeranCorridor=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Sampled from the pure-red (255,0,0) pixels of the canonical 1428x1005
 // map; the red component is exactly this line.  Station endpoints are
 // the existing ST coordinates; engineering chainage uses the existing
 // station distances, not a uniform map scale.
 const traces=[
  [[375, 502], [380, 502], [385, 502], [390, 502], [395, 502], [400, 502], [405, 502], [410, 501], [415, 500], [420, 499], [425, 498], [429, 495], [432, 492]],
  [[432, 492], [437, 490], [442, 489], [447, 490], [450, 494], [452, 499], [453, 504], [456, 509], [460, 513]],
  [[460, 513], [465, 513], [470, 515], [475, 515], [480, 516], [485, 516], [488, 516]],
  [[488, 516], [493, 516], [498, 516], [503, 516], [508, 516], [513, 516], [518, 516], [523, 516], [528, 516], [533, 516], [538, 513], [540, 511]],
  [[540, 511], [543, 506], [547, 502], [551, 499], [556, 497], [561, 495], [566, 493], [571, 491], [576, 488], [581, 486], [585, 483], [589, 480], [594, 477], [596, 475], [601, 473], [606, 470], [611, 467], [615, 464], [620, 461], [624, 457], [628, 453], [632, 449]],
  [[632, 449], [635, 445], [639, 441], [642, 437], [645, 432], [646, 427], [647, 424]]
 ];
 // Design elevations (not source values): Seran 15 m matches the KIRT /
 // coast design, Marianei 380 m matches the KMRT design and Arkei 150 m
 // matches the Havareiki design datum.
 const elevationKnots=[[0,15],[42400,60],[63200,140],[85000,380],[116300,430],
  [166460,470],[216620,320],[237020,150]];
 const signalBox={code:"44",name:"キノノ砂漠信号場",x:166460};

 function create(network,trips,klvDesign){
  const line=network.lines.find(l=>l.name==="セラン線");
  if(!line)throw Error("Seran line is missing from rail-network.js");
  const stations=line.stations.map(([name,mark,code],i)=>({
   name,mark,code,x:Math.round(line.segments.slice(0,i).reduce((s,a)=>s+a[0],0)*1000)
  }));
  for(const st of stations)st.elevation=elevationKnots.find(k=>k[0]===st.x)?.[1];
  const S=new Map(stations.map(s=>[s.code,s])),marks=stations.map(s=>s.x),span=marks.at(-1);
  if(stations.length!==7||span!==237020)throw Error("Seran station chainage mismatch: "+stations.length+" stations, "+span+" m");
  const spec={station:"seran",name:"セラン線",chainageKm:0,lengthM:span,gaugeMm:klvDesign.gauge_mm,
   voltage:klvDesign.voltage_v,throughTracks:2,explicitPlatforms:true,northUp:true,platformLength:180,clearance:30,
   designSpeedKmh:100,vertical:{datumM:0}};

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
   if(Math.abs(x-signalBox.x)<900)return "station";
   if(x<63200)return "farmland";       // wet coastal plain inland from Seran
   if(x<116300)return "woodland";      // rising inland belt toward Marianei
   if(x<216620)return "desert";        // Kinono desert section
   return "steppe";                    // dry inland approach to Arkei
  }

  // --- Vehicle family and speed profiles ---------------------------------
  const family={design:klvDesign,cars:klvDesign.cars_per_unit,length:klvDesign.length_m,
   mass:klvDesign.loaded_mass_t*1000,accel:0.55,brake:0.65,cap:100/3.6,
   continuousKw:klvDesign.motors*klvDesign.continuous_motor_kw,
   types:klvDesign.formation,panCars:new Set([2]),familyName:"KLV-9"};
  function profile(D,T,v0,v1){
   const a=family.accel,b=family.brake;
   function phases(v){const A=v>=v0?a:-b,B=v1>=v?a:-b,t1=(v-v0)/A,t3=(v1-v)/B,t2=T-t1-t3;return {t1,t2,t3,A,B,d:(v0+v)*t1/2+v*t2+(v+v1)*t3/2}}
   let lo=0,hi=Math.min(family.cap,(T+v0/a+v1/b)/(1/a+1/b));
   if(phases(lo).t2<-1e-7||phases(hi).t2<-1e-7||phases(lo).d>D+1e-4||phases(hi).d<D-1e-4)
    throw Error("Seran speed profile infeasible "+JSON.stringify({D,T,v0,v1}));
   for(let i=0;i<56;i++){const v=(lo+hi)/2;if(phases(v).d<D)lo=v;else hi=v}
   const v=(lo+hi)/2,{t1,t3,A,B}=phases(v);
   return {max:Math.max(v0,v1,v),peak:v,at(t){t=clamp(t,0,T);
    if(t<t1)return {d:v0*t+A*t*t/2,v:v0+A*t,a:A};
    if(t<T-t3)return {d:(v0+v)*t1/2+v*(t-t1),v,a:0};
    const left=T-t;return {d:D-v1*left+B*left*left/2,v:v1-B*left,a:B};
   },timeAt(d){let l=0,h=T;for(let i=0;i<42;i++){const m=(l+h)/2;if(this.at(m).d<d)l=m;else h=m}return (l+h)/2}};
  }

  // --- Runs: every current Seran-line ordinary train, whole line ---------
  const runs=[],tripLegs=new Map();
  for(const trip of trips){
   if(trip.line!=="セラン線"||trip.type==="freight")continue;
   const events=trip.events;
   const dir=Math.sign(S.get(events.at(-1).code).x-S.get(events[0].code).x);
   const nodes=events.map(e=>({code:e.code,x:S.get(e.code).x,arr:e.arr*60,dep:e.dep*60,
    stop:e.stop,v:e.stop?0:0}));
   const parts=[];
   for(let i=1;i<nodes.length;i++){const a=nodes[i-1],b=nodes[i],D=Math.abs(b.x-a.x),T=b.arr-a.dep;
    parts.push({from:a.code,to:b.code,a,b,D,T,start:a.dep,end:b.arr,curve:profile(D,T,a.v,b.v)});}
   const run={id:trip.id+"#0",tripId:trip.id,trip,service:"seran",family,dir,events,nodes,parts,
    legIndex:0,start:nodes[0].dep,end:nodes.at(-1).arr,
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
   tripLegs.set(trip.id,[run]);
  }
  const runById=new Map(runs.map(r=>[r.id,r]));
  if(tripLegs.size!==10||runs.length!==10)
   throw Error("Seran trip count mismatch: "+tripLegs.size+" trips, "+runs.length+" runs");

  // --- Physical fleet: minimum chain cover at 10 minute turnarounds ------
  const jobs=[...runs].sort((a,b)=>a.start-b.start);
  const TURNAROUND=600;
  const nextJobs=jobs.map(job=>jobs.map((other,j)=>j)
   .filter(j=>jobs[j].events[0].code===job.events.at(-1).code&&job.end+TURNAROUND<=jobs[j].start)
   .sort((a,b)=>jobs[a].start-jobs[b].start));
  const matchedFrom=new Array(jobs.length).fill(-1);
  function augment(u,seen){
   for(const v of nextJobs[u]){if(seen[v])continue;seen[v]=1;
    if(matchedFrom[v]<0||augment(matchedFrom[v],seen)){matchedFrom[v]=u;return true}}
   return false;
  }
  for(let i=0;i<jobs.length;i++)augment(i,new Array(jobs.length).fill(0));
  const matchedTo=new Array(jobs.length).fill(-1);
  matchedFrom.forEach((u,v)=>{if(u>=0)matchedTo[u]=v});
  const chains=[];
  jobs.forEach((job,i)=>{
   if(matchedFrom[i]>=0)return;
   const chain=[];let j=i;
   while(j>=0){chain.push(jobs[j]);j=matchedTo[j]}
   chains.push(chain);
  });
  chains.sort((a,b)=>a[0].start-b[0].start);
  const roles=chains.map((chain,i)=>({
   id:"SR-"+String.fromCharCode(65+i),pool:"seran",family,
   trips:chain.map(r=>r.tripId),runs:chain,
   startTerminal:chain[0].events[0].code,endTerminal:chain.at(-1).events.at(-1).code
  }));
  const roleByTrip=new Map(roles.flatMap(r=>r.trips.map(id=>[id,r])));
  // Pair roles into day cycles: tomorrow's role starts where today's ends.
  const cycleOf=new Map(),unitCycles=[],roleSuccessor=new Map();
  {
   const successor=new Map(),usedStart=new Set();
   for(const code of ["0E","27"]){
    const ending=roles.filter(r=>r.endTerminal===code);
    const starting=roles.filter(r=>r.startTerminal===code);
    ending.forEach((r,i)=>{if(starting[i]){successor.set(r.id,starting[i]);usedStart.add(starting[i].id)}});
   }
   if(successor.size!==roles.length)throw Error("Seran role successor mismatch");
   successor.forEach((v,k)=>roleSuccessor.set(k,v));
   const seen=new Set();
   for(const role of roles){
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
   cycleUnits.set(cycle,cycle.map(()=>"SR-"+String(++unitSerial).padStart(2,"0")));
  const unitCount=unitSerial;
  function unitFor(day,id){
   const run=runById.get(id)||tripLegs.get(id)?.[0];
   if(!run)return null;
   const role=roleByTrip.get(run.tripId);if(!role)return null;
   const cycle=cycleOf.get(role.id),units=cycleUnits.get(cycle);
   const ri=cycle.indexOf(role);
   return units[((ri-day)%units.length+units.length)%units.length];
  }
  function roleForUnit(day,unit){
   for(const cycle of unitCycles){
    const units=cycleUnits.get(cycle),ui=units.indexOf(unit);
    if(ui>=0)return cycle[(ui+day)%cycle.length];
   }
   return null;
  }
  // Overnight / layover slots per terminal, coloured so that two units
  // never share a storage road at the same time; the overnight interval
  // merges a role's end with its successor role's start.
  const terminals=["0E","27"];
  const slotCount=Object.fromEntries(terminals.map(code=>[code,Math.max(
   roles.filter(r=>r.startTerminal===code).length,
   roles.filter(r=>r.endTerminal===code).length)]));
  const layovers=[];
  for(const role of roles){
   const rr=role.runs;
   layovers.push({key:role.id+"|start",terminal:role.startTerminal,
    arcs:[[0,Math.min(86400,rr[0].start+1800)]],inAt:null,outAt:rr[0].start});
   rr.forEach((run,i)=>{
    if(i+1<rr.length)layovers.push({key:role.id+"|mid"+i,
     terminal:run.events.at(-1).code,arcs:[[run.end,Math.min(86400,rr[i+1].start+1800)]],
     inAt:run.end,outAt:rr[i+1].start});
   });
   layovers.push({key:role.id+"|end",terminal:role.endTerminal,
    arcs:[[rr.at(-1).end,86400]],inAt:rr.at(-1).end,outAt:null});
  }
  const parent=new Map(layovers.map(l=>[l.key,l.key]));
  const findRoot=k=>{while(parent.get(k)!==k){parent.set(k,parent.get(parent.get(k)));k=parent.get(k)}return k};
  for(const role of roles){
   const succ=roleSuccessor.get(role.id);
   if(succ&&succ.startTerminal===role.endTerminal)
    parent.set(findRoot(role.id+"|end"),findRoot(succ.id+"|start"));
  }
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
  // Depot throat moves (180 s in / out) are serialised per terminal.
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
   {unit:"SR-R01",family,terminal:"0E",status:"予備",location:"セラン中央車両基地"}
  ];
  const allUnits=[...Array.from({length:unitCount},(_,i)=>"SR-"+String(i+1).padStart(2,"0")),"SR-R01"];

  // --- Track layout --------------------------------------------------------
  // Directional double track, left-hand running: dir>0 (toward Arkei)
  // y=0, dir<0 y=4.2.  The source makes directional operation the
  // condition for the timetable, so this is not a single-track exchange
  // layout.  Passing loops at the two terminals, Bipan, Marianei and
  // Giridiunei, and refuge loops at the Kinono desert signal box for
  // exchange / time adjustment (maximum five minutes in the source).
  const tracks=[],platforms=[],roads=[],nodes={};
  const addTrack=(id,kind,points,extra={})=>{tracks.push({id,kind,points,...extra});return tracks.at(-1)};
  const curve=(x0,x1,y0,y1,n=36)=>Array.from({length:n+1},(_,i)=>{const f=i/n;return [x0+(x1-x0)*f,y0+(y1-y0)*smooth(f)]});
  addTrack("SR-D-main","main",[[-1600,0],[span+1600,0]]);
  addTrack("SR-U-main","main",[[-1600,4.2],[span+1600,4.2]]);
  const loopStations=["0E","40","42","45","27"];
  function loopTracks(code,cx,half=950){
   addTrack("SR-"+code+"-D-loop","loop",[...curve(cx-half,cx-half+650,0,-8),[cx+half-650,-8],...curve(cx+half-650,cx+half,-8,0).slice(1)]);
   addTrack("SR-"+code+"-U-loop","loop",[...curve(cx-half,cx-half+650,4.2,12.2),[cx+half-650,12.2],...curve(cx+half-650,cx+half,12.2,4.2).slice(1)]);
  }
  for(const code of loopStations)loopTracks(code,S.get(code).x);
  loopTracks(signalBox.code,signalBox.x);
  // Terminals have a second directional loop: originating trains depart
  // from it, terminating trains arrive into the first loop.
  for(const code of terminals){
   const cx=S.get(code).x;
   addTrack("SR-"+code+"-D-loop2","loop",[...curve(cx-950,cx-300,0,-16),[cx+300,-16],...curve(cx+300,cx+950,-16,0).slice(1)]);
   addTrack("SR-"+code+"-U-loop2","loop",[...curve(cx-950,cx-300,4.2,20.2),[cx+300,20.2],...curve(cx+300,cx+950,20.2,4.2).slice(1)]);
  }
  for(const st of stations.slice(1,-1)){
   addTrack("SR-"+st.code+"-XW","crossover",[[st.x-720,0],[st.x-560,4.2]],{locked:true});
   addTrack("SR-"+st.code+"-XE","crossover",[[st.x+560,4.2],[st.x+720,0]],{locked:true});
  }
  addTrack("SR-44-XW","crossover",[[signalBox.x-720,0],[signalBox.x-560,4.2]],{locked:true});
  addTrack("SR-44-XE","crossover",[[signalBox.x+560,4.2],[signalBox.x+720,0]],{locked:true});
  // Connection boundaries.  The coast-line and KMRT junctions are in
  // service as physical connections (their locked boundary tracks were
  // released in this phase); the KIRT and Havareiki/metro-2 scenes keep
  // their own detailed layouts, so those boundaries stay locked here.
  const seranX=S.get("0E").x,mariaX=S.get("42").x,arkeiX=S.get("27").x;
  addTrack("SR-0E-COAST-D","boundary",curve(seranX-320,seranX-1700,-16,-38,24));
  addTrack("SR-0E-COAST-U","boundary",curve(seranX-320,seranX-1700,-11.8,-33.8,24));
  addTrack("SR-0E-KIRT-D","boundary",curve(seranX+300,seranX-1500,-8,-30,24),{locked:true});
  addTrack("SR-0E-KIRT-U","boundary",curve(seranX+300,seranX-1500,12.2,24,24),{locked:true});
  addTrack("SR-42-KMRT-DW","boundary",curve(mariaX-1500,mariaX-400,-34,-8,24));
  addTrack("SR-42-KMRT-UW","boundary",curve(mariaX-1500,mariaX-400,-29.8,-3.8,24));
  addTrack("SR-42-KMRT-DE","boundary",curve(mariaX+400,mariaX+1500,12.2,38,24));
  addTrack("SR-42-KMRT-UE","boundary",curve(mariaX+400,mariaX+1500,16.4,42.2,24));
  addTrack("SR-27-HV-D","boundary",curve(arkeiX-300,arkeiX+1500,-8,-30,24),{locked:true});
  addTrack("SR-27-HV-U","boundary",curve(arkeiX-300,arkeiX+1500,12.2,34,24),{locked:true});
  // Stabling at both terminals, sharing the existing Seran Central depot
  // (coast phase) and the Arkei Central facilities (Havareiki phase);
  // the roads drawn here are the Seran-line allocation of those sites.
  const depotSpec={
   "0E":{name:"セラン中央車両基地",side:-1,extra:2},
   "27":{name:"アーケイ中央留置線",side:1,extra:2}
  };
  const depotRoads={};
  for(const code of terminals){
   const st=S.get(code),d=depotSpec[code];
   const count=slotCount[code]+d.extra;
   const baseX=st.x+d.side*1250;
   const ys=Array.from({length:count},(_,i)=>28+i*6);
   depotRoads[code]={baseX,ys,count,name:d.name,side:d.side};
   addTrack("SR-"+code+"-depot-lead","throat",
    [...curve(st.x+d.side*620,baseX,12.2,28,24),[baseX+d.side*330,28]]);
   ys.forEach((y,i)=>{
    const x0=d.side>0?baseX:baseX-330,x1=d.side>0?baseX+330:baseX;
    addTrack("SR-"+code+"-G"+(i+1),"storage",[[x0,y],[x1,y]]);
   });
   for(let i=1;i<ys.length;i++)
    addTrack("SR-"+code+"-ladder-"+i,"throat",curve(baseX-d.side*(160-i*12),baseX+d.side*40,ys[i-1],ys[i],18));
  }
  for(const st of stations){
   const length=st.mark==="hub"?220:st.mark==="rapid"?200:st.code==="42"?180:160;
   platforms.push({id:st.code+"-D",x:st.x,y:0,edgeSide:-1,length});
   platforms.push({id:st.code+"-U",x:st.x,y:4.2,edgeSide:1,length});
   if(loopStations.includes(st.code)){
    platforms.push({id:st.code+"-D-loop",x:st.x,y:-8,edgeSide:1,length:180});
    platforms.push({id:st.code+"-U-loop",x:st.x,y:12.2,edgeSide:-1,length:180});
   }
   if(terminals.includes(st.code)){
    platforms.push({id:st.code+"-D-loop2",x:st.x,y:-16,edgeSide:1,length:180});
    platforms.push({id:st.code+"-U-loop2",x:st.x,y:20.2,edgeSide:-1,length:180});
   }
  }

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
  otherLine(0,"SR-0E-XCOAST",27,87.4,"coast","0E","#244ca3");
  otherLine(0,"SR-0E-XKIRT",-31.2,101.8,"kirt","0E","#5754a3");
  otherLine(span,"SR-27-XHV",27,86.6,"trunk","27","#31834e");
  sharedPremises.push({code:"42",other:"kmrt",cx:mariaX,yDown:0,relDeg:75.1});
  const stationPositions=Object.fromEntries(stations.map(s=>[s.code,[s.x,2.1]]));
  function addRoad(id,label,p){roads.push({id,label});nodes[id]=p}
  for(const code of terminals){
   const d=depotRoads[code];
   d.ys.forEach((y,i)=>addRoad("SR-"+code+"-G"+(i+1),d.name+" "+(i+1)+"番線",
    [d.baseX+d.side*165,y]));
  }
  addRoad("SR-44-D-loop","キノノ砂漠信号場 下り待避線",[signalBox.x,-8]);
  addRoad("SR-44-U-loop","キノノ砂漠信号場 上り待避線",[signalBox.x,12.2]);
  for(const code of ["40","45"]){
   addRoad("SR-"+code+"-D-loop",S.get(code).name+" 下り待避線",[S.get(code).x,-8]);
   addRoad("SR-"+code+"-U-loop",S.get(code).name+" 上り待避線",[S.get(code).x,12.2]);
  }
  const observations=[
   ...terminals.map(code=>({id:"SR-depot-"+code,label:depotSpec[code].name,
    p:[depotRoads[code].baseX+depotRoads[code].side*165,28+depotRoads[code].count*3]})),
   {id:"SR-signalbox",label:"キノノ砂漠信号場",p:[signalBox.x,2.1]},
   {id:"SR-seran-boundary",label:"セラン中央 湾岸線接続・KIRT接続境界",p:[seranX,2.1]},
   {id:"SR-maria-boundary",label:"マリアネイ KMRTゴネイキ線接続",p:[mariaX,2.1]},
   {id:"SR-arkei-boundary",label:"アーケイ中央 ハヴァレイキ線・地下鉄2号線接続境界",p:[arkeiX,2.1]}
  ];
  for(const o of observations)nodes[o.id]=o.p;
  const facilities={surfaces:[],buildings:[],equipment:[],sites:[],stock:[]};
  facilities.equipment.push({kind:"metroEntrance",x:span+150,y:-26,w:14,d:6,lineColor:"#ca6531"}); // 地下鉄2号線マラゼイ乗換入口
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
   facilities.sites.push({id:"SR-depot-"+code,
    switches:d.ys.map((y,i)=>({x:d.baseX-d.side*(60-i*12),y}))});
  }
  facilities.surfaces.push({x:signalBox.x-320,y:-30,w:640,d:14,kind:"ballast"});
  facilities.buildings.push({x:signalBox.x-40,y:20,w:80,d:10,h:5,kind:"shed"});
  facilities.equipment.push({x:signalBox.x+120,y:20,w:16,d:8,h:3.2,kind:"charger"});
  facilities.surfaces.push({x:mariaX-320,y:-44,w:640,d:14,kind:"ballast"});

  const sectionIndex=x=>clamp(Math.floor(stations.findIndex((s,i)=>i===stations.length-1||x<stations[i+1].x)),0,5);
  function laneY(x,dir,service,run){
   const base=dir>0?0:4.2;
   let f=0;
   // At a terminal, originating trains depart from the second loop and
   // terminating trains arrive into the first loop.  Intermediate stops
   // use the main line; a train held by dispatch at a loop station (or
   // the signal box) clears into the loop.
   const originCode=run?.events?.[0]?.code,destCode=run?.events?.at(-1)?.code;
   for(const code of terminals){
    const st=S.get(code);if(st.code!==destCode&&st.code!==originCode)continue;
    const d=Math.abs(x-st.x);if(d<950)f=Math.max(f,(st.code===originCode?2:1)*smooth((950-d)/650));
   }
   const seg=run?delaySegmentsOf(run):null;
   if(seg){
    const loopPoints=[...loopStations.filter(c=>!terminals.includes(c)).map(c=>S.get(c).x),signalBox.x];
    for(const lx of loopPoints){
     const d=Math.abs(x-lx);if(d>=950)continue;
     const before=seg[sectionIndex(clamp(lx-dir*1,0,span-1))];
     const after=seg[sectionIndex(clamp(lx+dir*1,0,span-1))];
     if(after>before)f=Math.max(f,smooth((950-d)/650));
    }
   }
   return base+(dir>0?-8:8)*f;
  }
  const trackIdAt=(x,dir,service,run)=>{
   const y=laneY(x,dir,service,run);
   if(Math.abs(y-(dir>0?0:4.2))>4){
    const points=[...stations.map(s=>({code:s.code,x:s.x})),{code:signalBox.code,x:signalBox.x}];
    const st=points.reduce((best,s)=>Math.abs(s.x-x)<Math.abs(best.x-x)?s:best);
    const second=Math.abs(y-(dir>0?0:4.2))>12;
    return "SR-"+st.code+(dir>0?"-D-loop":"-U-loop")+(second?"2":"");
   }
   return dir>0?"SR-D-main":"SR-U-main";
  };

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
   for(let i=1;i<run.nodes.length;i++){
    const node=run.nodes[i];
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
    const rel=(x-stop.x)*run.dir;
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
   let arrShift=0,depShift=0;
   return {...trip,events:trip.events.map(e=>{
    if(S.has(e.code)){const x=S.get(e.code).x,run=legs[0];
     arrShift=Math.max(arrShift,delayAt(run,x-run.dir)/60);
     depShift=Math.max(depShift,delayAt(run,x+run.dir)/60,arrShift);}
    return {...e,arr:e.arr+arrShift,dep:e.dep+depShift};
   })};
  }

  function carsFor(unit,x,y,dir,speed,status,run){
   const out=[];
   for(let i=0;i<family.cars;i++){
    const cx=x+(i-(family.cars-1)/2)*family.length;
    const cy=y+(laneY(cx,dir,"seran",run)-laneY(x,dir,"seran",run));
    const dy=(laneY(cx+1,dir,"seran",run)-laneY(cx-1,dir,"seran",run))/2,mag=Math.hypot(1,dy);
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
    cars:carsFor(unit,q.x,y,run.dir,q.v*3.6,status,run)};
  }
  function slotPosition(code,index){
   const d=depotRoads[code];
   const y=d.ys[index%d.ys.length];
   return {p:[d.baseX+d.side*165,y],track:"SR-"+code+"-G"+(index%d.ys.length+1)};
  }
  for(const r of reserves){
   const slot=slotPosition(r.terminal,slotRoadsNeeded[r.terminal]);
   r.p=slot.p;r.track=slot.track;
  }
  function jobsForUnit(day,unit){
   const role=roleForUnit(day,unit);
   if(role)return role.runs.map(run=>({run,role}));
   return [];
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
   let p=slot.p,status=depotSpec[terminal].name+"留置";
   const move=180;
   const throatX=depotRoads[terminal].baseX-depotRoads[terminal].side*160;
   const depotPath=(from,to,f)=>{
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
    cars:carsFor(unit,p[0],p[1],1,status.includes("回送")?8:0,status,null)};
  }
  function frame(t,day=0){
   const key=revision+":"+day+":"+t;
   if(frameCache.key===key)return frameCache.value;
   const out=[];
   for(const unit of allUnits){
    const reserve=reserves.find(r=>r.unit===unit);
    if(reserve){out.push({unit,tripId:null,service:"reserve",dir:1,p:reserve.p,speed:0,accel:0,status:reserve.status,
     track:reserve.location+" "+reserve.track,trackId:reserve.track,station:reserve.terminal,delaySeconds:0,waitReason:"",
     cars:carsFor(unit,reserve.p[0],reserve.p[1],1,0,reserve.status,null)});continue}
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
     family:"KLV-9形"};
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
   const v=state.speed/3.6,a=state.accel||0;
   const resistance=family.mass*9.80665*(0.003+gradeAt(clamp(state.p[0],0,span)))+6.5*v*v;
   const force=family.mass*a+resistance;
   const traction=force*v/1000/0.9;
   return clamp(traction,-family.continuousKw*0.55,family.continuousKw)+120;
  }

    const stationProfiles={"0E":{scale:"hub",kind:"urban"},"40":{scale:"town",kind:"farmland"},"42":{scale:"town",kind:"mountain"},"45":{scale:"town",kind:"steppe"},"27":{scale:"hub",kind:"urban"}};
  return {spec,stations,stationProfiles,sharedPremises,signalBox,tracks,platforms,roads,nodes,stationPositions,observations,facilities,
   alignment,elevation,gradeAt,landscape,laneY,trackIdAt,sectionIndex,runs,runById,tripLegs,roles,allUnits,reserves,
   family,unitCount,slotCount,slotRoadsNeeded,depotRoads,turnaround:TURNAROUND,unitCycles,
   frame,roster,mapPosition,actualTrip,actualAt,actualTimeAt,actualStart,actualEnd,
   unitFor,roleForUnit,jobsForUnit,loadKw,powerStates,setPlan,
   get plan(){return plan},get revision(){return revision},
   hasTrip:id=>tripLegs.has(id),delayOf,delayAt,
   delaySegment:id=>({before:delayOf(id),after:delayOf(id)})};
 }
 return {create,traces,elevationKnots,signalBox};
})();
if(typeof module!=="undefined")module.exports=SeranCorridor;
