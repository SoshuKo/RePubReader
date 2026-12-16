// KMRT Goneiki line: Bilaytsa to Goneiki (341.57 km).
// The current timetable is authoritative.  Express units are physical
// KLV-F12 portions that split from / couple to Alinar at Bilaytsa; they are
// not independent trains that merely share the station clock.
const KmrtCorridor=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Sampled from the teal (0,159,159) pixels of the canonical 1428x1005 map.
 // Station endpoints are the existing ST coordinates; engineering chainage
 // uses the existing station distances, not a uniform map scale.
 const traces=[
  [[456,389],[455,393],[454,398],[452,403],[450,408],[448,413],[448,418],[448,423],[451,428],[452,429]],
  [[452,429],[457,429],[462,431],[467,431],[472,432],[477,432],[482,432],[483,433]],
  [[483,433],[485,438],[486,443],[488,448],[489,453],[489,458],[489,463],[489,468],[489,473],[489,478],[489,483],[489,488],[489,493],[489,498],[489,503],[489,508],[487,513],[488,516]],
  [[488,516],[491,522],[495,526],[499,530],[502,534],[505,538],[509,542],[512,547],[516,551],[518,553]],
  [[518,553],[518,558],[519,563],[519,568],[520,573],[520,578],[520,583],[520,588],[520,593],[520,598],[520,603],[520,608],[521,613],[523,618],[527,622],[530,627]],
  [[530,627],[534,633],[539,634],[544,635],[549,637],[554,639],[559,641],[564,642],[569,644],[574,645],[579,645],[584,646],[589,646],[594,646],[599,646],[604,646],[609,646],[614,646],[619,646],[624,646],[628,642],[629,641]]
 ];
 const elevationKnots=[[0,110],[40000,128],[78960,150],[110000,182],[140010,220],[158000,292],[177100,380],[201000,512],[225680,650],[248000,812],[269920,980],[305000,918],[341570,860]];

 function create(network,trips,kirtModel,klvDesign,f12Design){
  const line=network.lines.find(l=>l.name==="KMRTゴネイキ線");
  if(!line)throw Error("KMRT line is missing from rail-network.js");
  const stations=line.stations.map(([name,,code],i)=>({
   name,code,x:Math.round(line.segments.slice(0,i).reduce((s,a)=>s+a[0],0)*1000)
  }));
  for(const st of stations)st.elevation=elevationKnots.find(k=>k[0]===st.x)?.[1];
  const S=new Map(stations.map(s=>[s.code,s])),marks=stations.map(s=>s.x),span=marks.at(-1);
  if(stations.length!==7||span!==341570)throw Error("KMRT station chainage mismatch: "+stations.length+" stations, "+span+" m");
  const spec={station:"kmrt",name:"KMRTゴネイキ線",chainageKm:0,lengthM:span,gaugeMm:f12Design.gauge_mm,
   voltage:f12Design.voltage_v,throughTracks:2,explicitPlatforms:true,northUp:true,platformLength:180,clearance:30,
   designSpeedKmh:120,vertical:{datumM:0}};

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
   if(x<70000)return "farmland";if(x<140010)return "woodland";
   if(x<201000)return "valley";if(x<248000)return "upland";
   if(x<310000)return "mountain";return "valley";
  }

  // --- Track layout -------------------------------------------------------
  // Bilaytsa is the same physical station as in the KIRT scene: KMRT trains
  // use the 300 m down loop (y=-8) and up loop (y=12.2), with the KIRT
  // through mains (y=0 / 4.2) between them.  The down portion splits from
  // Alinar on the down loop; the up portion waits on the up loop and couples
  // to the next Alinar.  No second Bilaytsa is invented.
  const tracks=[],platforms=[],roads=[],nodes={};
  const addTrack=(id,kind,points,extra={})=>{tracks.push({id,kind,points,...extra});return tracks.at(-1)};
  const curve=(x0,x1,y0,y1,n=36)=>Array.from({length:n+1},(_,i)=>{const f=i/n;return [x0+(x1-x0)*f,y0+(y1-y0)*smooth(f)]});
  addTrack("KM-D-main","main",[[-1200,0],[span+1200,0]]);
  addTrack("KM-U-main","main",[[-1200,4.2],[span+1200,4.2]]);
  // Bilaytsa shared station: KIRT through mains west, KMRT loop connections.
  addTrack("KM-53-D-loop","loop",[...curve(-950,-300,-8,-8),[300,-8],...curve(300,950,-8,0).slice(1)]);
  addTrack("KM-53-U-loop","loop",[...curve(-950,-300,12.2,12.2),[300,12.2],...curve(300,950,12.2,4.2).slice(1)]);
  addTrack("KM-53-KIRT-D","external",[[-1600,0],[-950,0]]);
  addTrack("KM-53-KIRT-U","external",[[-1600,4.2],[-950,4.2]]);
  addTrack("KM-53-FRT","freight",[...curve(-900,-250,-30,-30),[900,-30]],{locked:true,wire:false,freight:true});
  // Passing / turnback loops at the junction and express stations.
  function loopTracks(prefix,cx,half=800){
   addTrack(prefix+"-D-loop","loop",[...curve(cx-half,cx-half+550,0,-8),[cx+half-550,-8],...curve(cx+half-550,cx+half,-8,0).slice(1)]);
   addTrack(prefix+"-U-loop","loop",[...curve(cx-half,cx-half+550,4.2,12.2),[cx+half-550,12.2],...curve(cx+half-550,cx+half,12.2,4.2).slice(1)]);
  }
  loopTracks("KM-42",S.get("42").x);
  const sharedPremises=[{code:"42",other:"seran",cx:S.get("42").x,yDown:0,relDeg:-75.1},{code:"53",other:"kirt",cx:0,yDown:0,relDeg:26.9}];loopTracks("KM-62",S.get("62").x);loopTracks("KM-63",S.get("63").x);
  loopTracks("KM-64",span,950);
  for(const st of stations.slice(1,-1)){
   addTrack("KM-"+st.code+"-XW","crossover",[[st.x-720,0],[st.x-560,4.2]],{locked:true});
   addTrack("KM-"+st.code+"-XE","crossover",[[st.x+560,4.2],[st.x+720,0]],{locked:true});
  }
  // Seran-line junction boundary at Marianei (unlocked in the Seran stage; no
  // Seran train or timetable is created here).
  const marianei=S.get("42").x;
  // Stubs diverge from the loop tracks outside the platform area; the
  // shared station tracks themselves carry the Seran-line connection.
  addTrack("KM-42-SERAN-DW","boundary",curve(marianei-1500,marianei-400,-34,-8,24));
  addTrack("KM-42-SERAN-UW","boundary",curve(marianei-1500,marianei-400,-29.8,-3.8,24));
  addTrack("KM-42-SERAN-DE","boundary",curve(marianei+400,marianei+1500,12.2,38,24));
  addTrack("KM-42-SERAN-UE","boundary",curve(marianei+400,marianei+1500,16.4,42.2,24));
  // Goneiki depot: lead, six storage roads, inspection / washing / charging.
  const depotX=span+1050,depotRoadY=[28,34,40,46,52,58];
  addTrack("KM-64-depot-lead","throat",[...curve(span+620,depotX,12.2,28),[depotX+330,28]]);
  depotRoadY.forEach((y,i)=>addTrack("KM-G"+(i+1),"storage",[[depotX,y],[depotX+330,y]]));
  for(let i=1;i<depotRoadY.length;i++)addTrack("KM-depot-ladder-"+i,"throat",curve(depotX-160+i*24,depotX+40,depotRoadY[i-1],depotRoadY[i],18));
  // Bilaytsa shared depot roads (existing KIRT depot, shown for KMRT
  // overnight units; not a second depot).
  const bilDepotX=1050;
  [34,40].forEach((y,i)=>addTrack("KM-B"+(i+1),"storage",[[bilDepotX,y],[bilDepotX+330,y]]));
  addTrack("KM-53-depot-lead","throat",curve(620,bilDepotX,12.2,34,24));
  // Same Bilaytsa premises as the KIRT scene: full six-road depot and
  // the freight station south of the passenger tracks, so switching
  // route filter never shows a different station.
  [28,46,52,58].forEach((y,i)=>addTrack("KM-BX"+(i+1),"storage",[[bilDepotX,y],[bilDepotX+330,y]]));
  addTrack("KM-53-FRT-lead","freight",[...curve(-900,-250,0,-30),[900,-30]],{locked:true,wire:false,freight:true});
  addTrack("KM-53-FRT-2","freight",[[-250,-36],[900,-36]],{locked:true,wire:false,freight:true});
  for(const st of stations){
   const length=st.code==="53"?300:st.code==="64"?220:["62","63"].includes(st.code)?200:st.code==="42"?180:160;
   const dy=st.code==="53"?-8:0,uy=st.code==="53"?12.2:4.2;
   platforms.push({id:st.code+"-D",x:st.x,y:dy,edgeSide:-1,length});
   platforms.push({id:st.code+"-U",x:st.x,y:uy,edgeSide:1,length});
   if(st.code==="53"){
    platforms.push({id:"53-D-main",x:st.x,y:0,edgeSide:-1,length:300});
    platforms.push({id:"53-U-main",x:st.x,y:4.2,edgeSide:1,length:300});
   }
   if(["42","62","63","64"].includes(st.code)){
    platforms.push({id:st.code+"-D-loop",x:st.x,y:-8,edgeSide:1,length:180});
    platforms.push({id:st.code+"-U-loop",x:st.x,y:12.2,edgeSide:-1,length:180});
   }
  }
  const stationPositions=Object.fromEntries(stations.map(s=>[s.code,[s.x,2.1]]));
  function addRoad(id,label,p){roads.push({id,label});nodes[id]=p}
  depotRoadY.forEach((y,i)=>addRoad("KM-G"+(i+1),"ゴネイキ車両基地 "+(i+1)+"番線",[depotX+165,y]));
  addRoad("KM-B1","ビライツァ車両基地（KIRT共用） KMRT留置1",[bilDepotX+165,34]);
  addRoad("KM-B2","ビライツァ車両基地（KIRT共用） KMRT留置2",[bilDepotX+165,40]);
  addRoad("KM-53-D-loop","ビライツァ 下り待避線（分割）",[0,-8]);
  addRoad("KM-53-U-loop","ビライツァ 上り待避線（併結）",[0,12.2]);
  addRoad("KM-64-D-loop","ゴネイキ 下り折返し線",[span,-8]);
  addRoad("KM-64-U-loop","ゴネイキ 上り折返し線",[span,12.2]);
  const observations=[
   {id:"KM-goneiki-depot",label:"ゴネイキ車両基地",p:[depotX+165,43]},
   {id:"KM-bilaytsa-depot",label:"ビライツァ車両基地（KIRT共用）",p:[bilDepotX+165,37]},
   {id:"KM-seran-boundary",label:"マリアネイ セラン線接続",p:[marianei,2.1]},
   {id:"KM-kirati-brt",label:"キラティ BRT接続境界",p:[S.get("63").x,-28]}
  ];
  for(const o of observations)nodes[o.id]=o.p;
  const facilities={
   surfaces:[
    {x:depotX-190,y:22,w:560,d:76,kind:"ballast"},
    {x:depotX-190,y:101,w:560,d:7,kind:"road"},
    {x:bilDepotX-190,y:22,w:560,d:76,kind:"ballast"},
    {x:bilDepotX-190,y:101,w:560,d:7,kind:"road"},
    {x:-320,y:-44,w:1240,d:18,kind:"ballast"},
    {x:-320,y:-50,w:1240,d:5,kind:"road"},
    {x:S.get("63").x-260,y:-46,w:520,d:18,kind:"road"},
    {x:S.get("63").x-300,y:-30,w:600,d:9,kind:"road"},
    {x:S.get("63").x-90,y:-21,w:180,d:3,kind:"quay"},
    {x:marianei-320,y:-44,w:640,d:14,kind:"ballast"}
   ],
   buildings:[
    {x:depotX+20,y:66,w:250,d:17,h:8.5,kind:"workshop"},
    {x:depotX+20,y:86,w:250,d:8,h:6.5,kind:"shed"},
    {x:S.get("63").x-120,y:-42,w:160,d:10,h:5,kind:"shed"},
    {x:S.get("63").x-30,y:-24.5,w:60,d:3.5,h:3.4,kind:"shed"},
    {x:bilDepotX+20,y:66,w:250,d:17,h:8.5,kind:"workshop"},
    {x:bilDepotX+20,y:86,w:250,d:8,h:6.5,kind:"shed"},
    {x:80,y:-54,w:180,d:10,h:6,kind:"workshop"},
    {x:-40,y:-24,w:80,d:5,h:6,kind:"workshop"}
   ],
   equipment:[
    {x:depotX+345,y:30,w:34,d:22,h:9,kind:"gantry"},
    {x:depotX-120,y:62,w:18,d:8,h:3.2,kind:"charger"},
    {x:bilDepotX+345,y:30,w:34,d:22,h:9,kind:"gantry"},
    {x:bilDepotX-120,y:62,w:18,d:8,h:3.2,kind:"charger"},
    {x:620,y:-48,w:42,d:10,h:3,kind:"container"}
   ],
   sites:[{id:"KM-goneiki-depot",switches:depotRoadY.map((y,i)=>({x:depotX-60+i*24,y}))}],
   stock:[]
  };

  function laneY(x,dir,service){
   const base=dir>0?0:4.2;
   // Bilaytsa loops are the express coupling tracks; locals use the
   // through mains there so a waiting portion never blocks a local.
   // Goneiki loops are turnbacks for both services.
   const fB=service==="express"?smooth((950-x)/650):0;
   const fG=smooth((x-(span-950))/650);
   const f=Math.max(fB,fG);
   return base+(dir>0?-8:8)*f;
  }
  const trackIdAt=(x,dir,service)=>{
   if(Math.abs(x)<300&&service==="express")return dir>0?"KM-53-D-loop":"KM-53-U-loop";
   if(Math.abs(x)<300)return dir>0?"KM-D-main":"KM-U-main";
   if(Math.abs(x-span)<300)return dir>0?"KM-64-D-loop":"KM-64-U-loop";
   return dir>0?"KM-D-main":"KM-U-main";
  };

  // --- Vehicle family and speed profiles ----------------------------------
  const family={design:f12Design,cars:f12Design.cars_per_unit,length:f12Design.length_m,
   mass:f12Design.loaded_mass_t*1000,accel:f12Design.service_accel_m_s2,brake:f12Design.service_brake_m_s2,
   cap:f12Design.line_speed_kmh/3.6,continuousKw:f12Design.motors*f12Design.continuous_motor_kw,
   types:f12Design.formation,panCars:new Set(f12Design.pantograph_cars)};
  const klvFamily={design:klvDesign,cars:klvDesign.cars_per_unit,length:klvDesign.length_m,
   types:klvDesign.formation,panCars:new Set([2])};
  function profile(D,T,v0,v1){
   const a=family.accel,b=family.brake;
   function phases(v){const A=v>=v0?a:-b,B=v1>=v?a:-b,t1=(v-v0)/A,t3=(v1-v)/B,t2=T-t1-t3;return {t1,t2,t3,A,B,d:(v0+v)*t1/2+v*t2+(v+v1)*t3/2}}
   let lo=0,hi=Math.min(family.cap,(T+v0/a+v1/b)/(1/a+1/b));
   if(phases(lo).t2<-1e-7||phases(hi).t2<-1e-7||phases(lo).d>D+1e-4||phases(hi).d<D-1e-4)
    throw Error("KMRT speed profile infeasible "+JSON.stringify({D,T,v0,v1}));
   for(let i=0;i<56;i++){const v=(lo+hi)/2;if(phases(v).d<D)lo=v;else hi=v}
   const v=(lo+hi)/2,{t1,t3,A,B}=phases(v);
   return {max:Math.max(v0,v1,v),peak:v,at(t){t=clamp(t,0,T);
    if(t<t1)return {d:v0*t+A*t*t/2,v:v0+A*t,a:A};
    if(t<T-t3)return {d:(v0+v)*t1/2+v*(t-t1),v,a:0};
    const left=T-t;return {d:D-v1*left+B*left*left/2,v:v1-B*left,a:B};
   },timeAt(d){let l=0,h=T;for(let i=0;i<42;i++){const m=(l+h)/2;if(this.at(m).d<d)l=m;else h=m}return (l+h)/2}};
  }
  const serviceOf=trip=>trip.service.startsWith("km-local-")?"local":trip.service.startsWith("km-express-")?"express":null;
  const selected=trips.filter(t=>serviceOf(t));
  if(selected.length!==20)throw Error("KMRT trip count mismatch: "+selected.length);
  const runs=selected.map(trip=>{
   const service=serviceOf(trip),events=trip.events.filter(e=>S.has(e.code));
   if(events.length!==7)throw Error("KMRT trip does not cover all stations: "+trip.id);
   const dir=Math.sign(S.get(events.at(-1).code).x-S.get(events[0].code).x);
   const passSpeed=112/3.6;
   const nodes=events.map(e=>({code:e.code,x:S.get(e.code).x,arr:e.arr*60,dep:e.dep*60,stop:e.stop,v:e.stop?0:passSpeed}));
   const parts=[];
   for(let i=1;i<nodes.length;i++){const a=nodes[i-1],b=nodes[i],D=Math.abs(b.x-a.x),T=b.arr-a.dep;
    parts.push({from:a.code,to:b.code,a,b,D,T,start:a.dep,end:b.arr,curve:profile(D,T,a.v,b.v)});}
   const run={id:trip.id,trip,service,family,dir,events,nodes,parts,start:nodes[0].dep,end:nodes.at(-1).arr,
    entryArr:nodes[0].arr,exitDep:nodes.at(-1).dep,maxSpeed:Math.max(...parts.map(p=>p.curve.max))*3.6};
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
    const target=dir*(x-nodes[0].x);
    if(target<=0)return nodes[0].dep;if(target>=span)return nodes.at(-1).arr;
    for(const p of parts){const a=dir*(p.a.x-nodes[0].x),b=dir*(p.b.x-nodes[0].x);
     if(target<=b)return p.start+p.curve.timeAt(target-a);
    }
    return nodes.at(-1).arr;
   };
   return run;
  });
  const runById=new Map(runs.map(r=>[r.id,r]));

  // --- Alinar coupling plan -------------------------------------------------
  // Down: the portion arrives coupled.  Some departures split 6 minutes
  // after arrival; others wait on the down loop for the next path, exactly
  // as the current timetable lays out.  Up: the portion arrives, waits on
  // the up loop, couples to the next Alinar and brake-tests for 8 minutes.
  const alinarTrips=trips.filter(t=>t.service.startsWith("alinar-"));
  const bilEvent=trip=>trip.events.find(e=>e.code==="53");
  const couplings=[];
  for(const run of runs.filter(r=>r.service==="express")){
   if(run.dir>0){
    const depMin=run.start/60;
    const al=[...alinarTrips.filter(t=>t.service==="alinar-down"&&bilEvent(t).arr<=depMin)]
     .sort((a,b)=>bilEvent(b).arr-bilEvent(a).arr)[0];
    if(!al)throw Error("No Alinar portion source for "+run.id);
    couplings.push({runId:run.id,dir:1,alinarTripId:al.id,
     alinarArr:bilEvent(al).arr*60,alinarDep:bilEvent(al).dep*60,
     splitSeconds:run.start-bilEvent(al).arr*60,bufferSeconds:run.start-bilEvent(al).dep*60});
   }else{
    const arrMin=run.end/60;
    const al=alinarTrips.filter(t=>t.service==="alinar-up"&&bilEvent(t).arr>=arrMin)
     .sort((a,b)=>bilEvent(a).arr-bilEvent(b).arr)[0];
    // Last up express couples to the first Alinar next morning.
    const nextDay=!al;
    const chosen=al||alinarTrips.filter(t=>t.service==="alinar-up").sort((a,b)=>bilEvent(a).arr-bilEvent(b).arr)[0];
    const offset=nextDay?86400:0;
    couplings.push({runId:run.id,dir:-1,alinarTripId:chosen.id,nextDay,
     alinarArr:bilEvent(chosen).arr*60+offset,alinarDep:bilEvent(chosen).dep*60+offset,
     waitSeconds:bilEvent(chosen).arr*60+offset-run.end,
     bufferSeconds:bilEvent(chosen).dep*60+offset-(run.end+480)});
   }
  }
  const couplingByRun=new Map(couplings.map(c=>[c.runId,c]));

  // --- Physical fleet roles -------------------------------------------------
  // Effective job bounds include the coupled Alinar leg to/from Triport.
  const roles=[
   {id:"KM-A",trips:["km-express-down-390","km-local-up-720","km-local-down-1050"]},
   {id:"KM-B",trips:["km-local-down-330","km-express-up-600","km-express-down-1110"]},
   {id:"KM-C",trips:["km-local-up-360","km-local-down-690","km-express-up-960"]},
   {id:"KM-D",trips:["km-express-up-420"]},
   {id:"KM-E",trips:["km-express-down-570","km-local-up-900"]},
   {id:"KM-F",trips:["km-local-down-510","km-express-up-780"]},
   {id:"KM-G",trips:["km-local-up-540","km-local-down-870","km-express-up-1140"]},
   {id:"KM-H",trips:["km-express-down-750","km-local-up-1080"]},
   {id:"KM-I",trips:["km-express-down-930"]}
  ];
  for(const role of roles)for(const id of role.trips)if(!runById.has(id))throw Error("KMRT role trip missing: "+id);
  const roleByTrip=new Map(roles.flatMap(r=>r.trips.map(id=>[id,r])));
  function effectiveStart(run){
   const c=couplingByRun.get(run.id);
   if(c&&run.dir>0)return c.alinarArr-79*60; // coupled from Triport departure
   return run.start;
  }
  function effectiveEnd(run){
   const c=couplingByRun.get(run.id);
   if(c&&run.dir<0)return c.alinarDep+79*60; // coupled to Triport arrival
   return run.end;
  }
  function startTerminal(run){const c=couplingByRun.get(run.id);return c&&run.dir>0?"20":run.events[0].code}
  function endTerminal(run){const c=couplingByRun.get(run.id);return c&&run.dir<0?"20":run.events.at(-1).code}
  for(const role of roles){
   role.startTerminal=startTerminal(runById.get(role.trips[0]));
   role.endTerminal=endTerminal(runById.get(role.trips.at(-1)));
  }
  const unitCycles=[
   {roles:["KM-A","KM-C"],units:["KM-01","KM-02"]},
   {roles:["KM-B","KM-G","KM-E"],units:["KM-03","KM-04","KM-05"]},
   {roles:["KM-I","KM-D"],units:["KM-06","KM-07"]},
   {roles:["KM-H","KM-F"],units:["KM-08","KM-09"]}
  ];
  const slotMap={"KM-A":{"64":3,"53":0},"KM-B":{"53":0,"64":0},"KM-C":{"64":1,"53":0},
   "KM-D":{"64":0},"KM-E":{"64":2,"53":0},"KM-F":{"53":1,"64":0},"KM-G":{"64":2},
   "KM-H":{"64":0,"53":1},"KM-I":{"64":1}};
  function unitFor(day,tripId){
   const role=roleByTrip.get(tripId);if(!role)return null;
   for(const cycle of unitCycles){
    const ri=cycle.roles.indexOf(role.id);
    if(ri>=0)return cycle.units[((ri-day)%cycle.units.length+cycle.units.length)%cycle.units.length];
   }
   return null;
  }
  function roleForUnit(day,unit){
   for(const cycle of unitCycles){
    const ui=cycle.units.indexOf(unit);
    if(ui>=0)return roles.find(r=>r.id===cycle.roles[(ui+day)%cycle.roles.length]);
   }
   return null;
  }
  const reserves=[{unit:"KM-R01",family,p:[depotX+90,52],track:"KM-G5",status:"予備",location:"ゴネイキ車両基地"}];
  const allUnits=[...unitCycles.flatMap(c=>c.units),"KM-R01"];

  // --- Dispatch plan hook ---------------------------------------------------
  let plan=null,revision=0;
  function setPlan(next){plan=next;revision++;frameCache.key="";}
  const sections=stations.length-1;
  const sectionIndex=x=>{let i=0;while(i<sections-1&&x>=stations[i+1].x)i++;return i};
  const delaySegmentsOf=run=>plan?.delaySegments?.get(run.id)||null;
  function delayAt(run,x){
   const seg=delaySegmentsOf(run);if(!seg)return 0;
   return seg[sectionIndex(clamp(x,0,spec.lengthM-1))];
  }
  const delayOf=id=>{
   const run=runById.get(id);if(!run)return 0;
   const seg=delaySegmentsOf(run);return seg?Math.max(0,...seg):0;
  };
  const delaySegment=id=>({before:delayOf(id),after:delayOf(id)});
  function actualAt(run,t){
   const stop=plan?.signalStop;
   if(stop&&stop.tripId===run.id){
    if(t<stop.brakeStart)return run.scheduledAt(t);
    if(t<stop.stopStart){const tau=t-stop.brakeStart;return {x:stop.x-stop.brakeDist+stop.passSpeed*tau-.5*stop.brake*tau*tau,v:Math.max(0,stop.passSpeed-stop.brake*tau),a:-stop.brake,ats:true}}
    if(t<stop.stopEnd)return {x:stop.x,v:0,a:0,ats:true,signalStop:true};
    if(t<stop.accelEnd){const tau=t-stop.stopEnd;return {x:stop.x+.5*stop.accel*tau*tau,v:stop.accel*tau,a:stop.accel,ats:true}}
    return run.scheduledAt(t-stop.totalDelay);
   }
   const seg=delaySegmentsOf(run);
   if(!seg)return run.scheduledAt(t);
   for(let i=1;i<run.nodes.length;i++){
    const node=run.nodes[i];
    const secBefore=sectionIndex(clamp(node.x-run.dir*1,0,spec.lengthM-1));
    const secAfter=sectionIndex(clamp(node.x+run.dir*1,0,spec.lengthM-1));
    const hold=seg[secAfter]-seg[secBefore];
    if(hold>0){
     const holdStart=node.arr+seg[secBefore],holdEnd=node.dep+seg[secBefore]+hold;
     if(t>=holdStart&&t<holdEnd)return {x:node.x,v:0,a:0,station:node.code,held:true};
    }
   }
   let tau=t-seg[sectionIndex(clamp(run.nodes[0].x,0,spec.lengthM-1))];
   for(let k=0;k<3;k++){const q=run.scheduledAt(tau);tau=t-delayAt(run,q.x)}
   return run.scheduledAt(tau);
  }
  function actualTimeAt(run,x){
   const stop=plan?.signalStop;
   if(stop&&stop.tripId===run.id){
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
  const actualEnd=run=>run.end+(plan?.signalStop?.tripId===run.id?plan.signalStop.totalDelay:delayAt(run,run.nodes.at(-1).x-run.dir*1));
  function actualTrip(trip){
   const run=runById.get(trip.id);if(!run)return trip;
   let arrShift=0,depShift=0;
   return {...trip,events:trip.events.map(e=>{
    let ownArr,ownDep;
    if(S.has(e.code)){const x=S.get(e.code).x;ownArr=delayAt(run,x-run.dir);ownDep=delayAt(run,x+run.dir)}
    else ownArr=ownDep=delayOf(trip.id);
    arrShift=Math.max(arrShift,ownArr);depShift=Math.max(depShift,ownDep,arrShift);
    return {...e,arr:e.arr+arrShift/60,dep:e.dep+depShift/60};
   })};
  }

  function carsFor(unit,fam,x,y,dir,speed,status,familyName,service){
   const out=[];
   for(let i=0;i<fam.cars;i++){
    const cx=x+(i-(fam.cars-1)/2)*fam.length;
    const cy=y+(laneY(cx,dir,service)-laneY(x,dir,service));
    const dy=(laneY(cx+1,dir,service)-laneY(cx-1,dir,service))/2,mag=Math.hypot(1,dy);
    out.push({id:unit+"-"+(i+1),p:[cx,cy],u:[1/mag,dy/mag],family:familyName,
     type:fam.types[i],panUp:!fam.panCars.has(i+1)?null:(speed>0.1||!/留置|予備/.test(status||""))});
   }
   return out;
  }
  const kmCars=(unit,x,y,dir,speed,status,service)=>carsFor(unit,family,x,y,dir,speed,status,"KLV-F12",service);
  function alinarUnit(day,coupling){
   return kirtModel?.unitFor?.(day+(coupling.nextDay?1:0),coupling.alinarTripId)||"AL-01";
  }
  function couplingState(run,unit,t,day){
   const c=couplingByRun.get(run.id);if(!c)return null;
   const d=delayOf(run.id),alUnit=alinarUnit(day,c);
   if(run.dir>0){
    const arr=c.alinarArr+d,dep=run.start+d,alDep=c.alinarDep+d;
    if(t<arr-180||t>=dep)return null;
    // Combined arrival, split work, Alinar departure, KMRT departure.
    const approach=t<arr?smooth((t-(arr-180))/180):1;
    const kmX=-320*(1-approach);
    const alOffset=t<alDep?80:80+420*smooth((t-alDep)/180);
    const status=t<arr?"併結到着":t<alDep?"分割作業":"分割完了・発車待機";
    const cars=[...kmCars(unit,kmX,-8,1,t<arr?18:0,status),
     ...(t<alDep+180?carsFor(alUnit,klvFamily,kmX+alOffset,-8,1,t<arr?18:t>=alDep?18:0,status,"KLV-9"):[])];
    return {unit,tripId:run.id,service:run.service,dir:1,p:[kmX,-8],speed:t<arr?18:0,accel:0,status,
     track:"ビライツァ KM-53-D-loop",trackId:"KM-53-D-loop",station:"53",delaySeconds:d,
     waitReason:"Á-Lĭnar "+alUnit+" 分割",coupledUnit:alUnit,cars};
   }
   const arr=run.end+d,alArr=c.alinarArr,alDep=c.alinarDep+Math.max(0,d-c.bufferSeconds);
   if(t<arr||t>=alDep+180)return null;
   let alX=null,status;
   if(t<alArr-180)status="併結待機";
   else if(t<alArr){alX=-400+320*smooth((t-(alArr-180))/180);status="Á-Lĭnar到着待機"}
   else if(t<alDep){alX=-80;status=t<alArr+240?"併結作業":"ブレーキ試験"}
   else status="併結発車";
   const depart=t>=alDep?smooth((t-alDep)/180):0;
   const kmX=-420*depart;
   const cars=[...kmCars(unit,kmX,12.2,-1,t>=alDep?18:0,status)];
   if(alX!==null||t>=alArr)cars.push(...carsFor(alUnit,klvFamily,(alX??-80)-420*depart,12.2,-1,t>=alDep?18:0,status,"KLV-9"));
   return {unit,tripId:run.id,service:run.service,dir:-1,p:[kmX,12.2],speed:t>=alDep?18:0,accel:0,status,
    track:"ビライツァ KM-53-U-loop",trackId:"KM-53-U-loop",station:"53",delaySeconds:d,
    waitReason:"Á-Lĭnar "+alUnit+" 併結",coupledUnit:alUnit,cars};
  }
  function stateForRun(run,unit,t){
   const q=actualAt(run,t),y=laneY(q.x,run.dir,run.service);
   const delay=plan?.signalStop?.tripId===run.id?(t<plan.signalStop.brakeStart?0:Math.min(plan.signalStop.totalDelay,Math.max(0,t-run.scheduledTimeAt(q.x)))):delayAt(run,q.x);
   const status=q.signalStop?"信号停止":q.v>0.1?"営業走行":"途中停車";
   return {unit,tripId:run.id,service:run.service,dir:run.dir,p:[q.x,y],speed:q.v*3.6,accel:q.a||0,status,
    track:q.station?S.get(q.station).name+" "+trackIdAt(q.x,run.dir,run.service):trackIdAt(q.x,run.dir,run.service),
    trackId:trackIdAt(q.x,run.dir,run.service),station:q.station||null,delaySeconds:delay,
    waitReason:q.signalStop?"駅間信号停止":delay>0?"運転整理":"",cars:kmCars(unit,q.x,y,run.dir,q.v*3.6,status,run.service)};
  }
  const slotPositions={
   "64":[[depotX+90,28],[depotX+90,34],[depotX+90,40],[depotX+90,46]],
   "53":[[bilDepotX+90,34],[bilDepotX+90,40]]
  };
  function jobsForUnit(day,unit){
   const role=roleForUnit(day,unit);
   return role?role.trips.map(id=>({run:runById.get(id),role})):[];
  }
  function slotState(unit,role,t,jobs,day){
   if(jobs.some(j=>effectiveStart(j.run)<=t&&t<effectiveEnd(j.run)))return null;
   const prev=[...jobs].reverse().find(j=>effectiveEnd(j.run)+delayOf(j.run.id)<=t);
   const next=jobs.find(j=>effectiveStart(j.run)+delayOf(j.run.id)>t);
   const terminal=prev?endTerminal(prev.run):role.startTerminal;
   if(terminal==="20")return null; // coupled portion is at Triport, outside this scene
   const idx=slotMap[role.id]?.[terminal]??0;
   const p=slotPositions[terminal][idx%slotPositions[terminal].length];
   let status=terminal==="64"?"ゴネイキ車両基地留置":"ビライツァ車両基地留置";
   let pos=p,speed=0;
   const move=180,st=S.get(terminal);
   const throatX=terminal==="64"?depotX-160:bilDepotX-160;
   const depotPath=(from,to,f)=>{
    if(f<0.55){const g=smooth(f/0.55);return [from[0]+(throatX-from[0])*g,from[1]]}
    const g=smooth((f-0.55)/0.45);
    return [throatX+(to[0]-throatX)*g,from[1]+(to[1]-from[1])*g];
   };
   if(next&&startTerminal(next.run)===terminal&&t>=effectiveStart(next.run)+delayOf(next.run.id)-move&&t<effectiveStart(next.run)+delayOf(next.run.id)){
    const f=(t-(effectiveStart(next.run)+delayOf(next.run.id)-move))/move;
    pos=depotPath(p,[st.x,laneY(st.x,next.run.dir,next.run.service)],f);status="出庫回送";speed=8;
   }else if(prev&&endTerminal(prev.run)===terminal&&t>=effectiveEnd(prev.run)+delayOf(prev.run.id)&&t<effectiveEnd(prev.run)+delayOf(prev.run.id)+move){
    const f=(t-(effectiveEnd(prev.run)+delayOf(prev.run.id)))/move;
    pos=depotPath(p,[st.x,laneY(st.x,prev.run.dir,prev.run.service)],1-f);status="入庫回送";speed=8;
   }
   return {unit,tripId:null,service:"reserve",dir:1,p:pos,speed,accel:0,status,
    track:(terminal==="64"?"ゴネイキ車両基地 KM-G":"ビライツァ車両基地 KM-B")+(idx+1),
    trackId:(terminal==="64"?"KM-G":"KM-B")+(idx+1),station:terminal,delaySeconds:0,waitReason:"",
    cars:kmCars(unit,pos[0],pos[1],1,speed,status)};
  }
  const frameCache={key:"",value:[]};
  function frame(t,day=0){
   const key=revision+":"+day+":"+t;
   if(frameCache.key===key)return frameCache.value;
   const out=[];
   for(const unit of allUnits){
    const reserve=reserves.find(r=>r.unit===unit);
    if(reserve){out.push({unit,tripId:null,service:"reserve",dir:1,p:reserve.p,speed:0,accel:0,status:reserve.status,
     track:reserve.location+" "+reserve.track,trackId:reserve.track,station:"64",delaySeconds:0,waitReason:"",
     cars:kmCars(unit,reserve.p[0],reserve.p[1],1,0,reserve.status)});continue}
    const jobs=jobsForUnit(day,unit);let placed=false;
    for(const {run} of jobs){
     const cs=couplingState(run,unit,t,day);
     if(cs){out.push(cs);placed=true;break}
     if(t>=actualStart(run)&&t<actualEnd(run)){out.push(stateForRun(run,unit,t));placed=true;break}
     if(t===actualEnd(run)){out.push(stateForRun(run,unit,t));placed=true;break}
    }
    if(placed)continue;
    const role=roleForUnit(day,unit);
    if(role){const s=slotState(unit,role,t,jobs,day);if(s)out.push(s)}
   }
   frameCache.key=key;frameCache.value=out;return out;
  }
  function roster(day=0,t=0){
   const states=new Map(frame(t,day).map(s=>[s.unit,s]));
   return allUnits.map(unit=>{
    const s=states.get(unit),jobs=jobsForUnit(day,unit);
    const next=jobs.find(j=>actualStart(j.run)>t),prev=[...jobs].reverse().find(j=>actualEnd(j.run)<=t);
    const reserve=reserves.find(r=>r.unit===unit);
    let location=s?s.track:reserve?reserve.location:"タネイ・トライポート（Á-Lĭnar併結）";
    if(!s&&prev&&endTerminal(prev.run)!=="20")location=S.get(endTerminal(prev.run)).name;
    if(!s&&!prev&&jobs.length&&startTerminal(jobs[0].run)!=="20")location=S.get(startTerminal(jobs[0].run)).name;
    return {unit,trip:s?.tripId||null,status:s?s.status:reserve?"予備":"併結区間外待機",location,
     speed:s?s.speed:null,delay:s?s.delaySeconds:null,nextDeparture:next?actualStart(next.run):null,
     family:"KLV-F12形",coupledUnit:s?.coupledUnit||null};
   });
  }
  function mapPosition(day,t,trip){
   const run=runById.get(trip.id);if(!run)return null;
   const unit=unitFor(day,trip.id),s=frame(t,day).find(q=>q.unit===unit&&q.tripId===trip.id);
   if(!s)return null;
   const actual=actualTrip(trip),m=t/60;let at=null,from=null,to=null;
   for(let i=0;i<actual.events.length;i++){const e=actual.events[i];
    if(m>=e.arr&&m<e.dep&&e.stop)at=e.name;
    if(i<actual.events.length-1&&m>=e.dep&&m<actual.events[i+1].arr){from=e.name;to=actual.events[i+1].name}
   }
   if(s.station==="53")at="ビライツァ";
   const p=alignment.mapPoint(clamp(s.p[0],0,span),s.p[1]);
   return {x:p[0],y:p[1],at,from,to,next:actual.events.find(e=>e.stop&&e.dep>m)?.name,unit,speed:s.speed};
  }
  // Cars appended to the Alinar state in the KIRT scene while coupled.
  function coupledCarsForKirt(tripId,day,t,alinarCenterX,alinarY,dir){
   const c=couplings.find(q=>q.alinarTripId===tripId);
   if(!c)return [];
   const run=runById.get(c.runId);
   // Down portion is coupled until Bilaytsa arrival; up portion from the
   // Bilaytsa coupling departure.  Outside those windows it is separate.
   const bilaytsaKirtX=159110;
   if(c.dir>0&&alinarCenterX>bilaytsaKirtX+80)return [];
   if(c.dir<0&&alinarCenterX>bilaytsaKirtX-80)return [];
   const unit=unitFor(day,run.id);
   const offset=c.dir>0?-80:80; // portion trails the Alinar unit
   return kmCars(unit,alinarCenterX+offset,alinarY,dir,dir>0?60:60,"併結走行")
    .map(car=>({...car,coupledUnit:unit}));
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
   const resistance=family.mass*9.80665*(0.003+gradeAt(clamp(state.p[0],0,span)))+5.5*v*v;
   const force=family.mass*a+resistance;
   const traction=force*v/1000/0.9;
   return clamp(traction,-family.continuousKw*0.55,family.continuousKw)+90;
  }

    const stationProfiles={"53":{scale:"city",kind:"town"},"42":{scale:"town",kind:"mountain"},"62":{scale:"town",kind:"mountain"},"63":{scale:"town",kind:"mountain"},"64":{scale:"city",kind:"mountain"}};
  return {spec,stations,stationProfiles,sharedPremises,tracks,platforms,roads,nodes,stationPositions,observations,facilities,
   alignment,elevation,gradeAt,landscape,laneY,trackIdAt,runs,runById,roles,allUnits,reserves,
   families:{f12:family,klv:klvFamily},family,couplings,couplingByRun,
   effectiveStart,effectiveEnd,startTerminal,endTerminal,
   frame,roster,mapPosition,actualTrip,actualAt,actualTimeAt,actualStart,actualEnd,
   unitFor,roleForUnit,jobsForUnit,loadKw,powerStates,setPlan,coupledCarsForKirt,
   get plan(){return plan},get revision(){return revision},
   hasTrip:id=>runById.has(id),delayOf,delayAt,delaySegment,sectionIndex};
 }
 return {create,traces,elevationKnots};
})();
if(typeof module!=="undefined")module.exports=KmrtCorridor;
