// KIRT passenger shortcut: Yila Central to Seran Central (316.22 km).
// The current timetable is authoritative.  Freight paths on the same line are
// deliberately excluded from this passenger stage; the freight lead at
// Bilaytsa is shown only as locked existing infrastructure.
const KirtCorridor=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Sampled from the blue-violet KIRT pixels of the canonical 1428x1005 map.
 // Map coordinates are native image pixels; engineering chainage below uses
 // the existing station distances, not an assumed uniform map scale.
 const traces=[
  [[452,262],[454,266],[454,270],[455,274],[457,276]],
  [[457,276],[459,280],[462,283],[465,287],[466,291],[468,294]],
  [[468,294],[468,298],[468,302],[468,306],[468,310],[468,314],[468,318],[468,322],[466,326]],
  [[466,326],[466,330],[466,334],[466,338],[466,342],[466,346],[466,350],[466,354],[466,358],[466,362],[465,366],[465,370],[464,374],[463,378],[462,382],[459,386],[456,389]],
  [[456,389],[453,392],[450,395],[446,398],[442,400],[438,402],[434,403],[430,404],[426,405],[422,407],[418,408],[414,410],[411,412]],
  [[411,412],[407,414],[403,416],[399,419],[395,421],[392,424],[389,427],[388,428]],
  [[388,428],[387,432],[384,436],[382,440],[380,444],[379,448],[379,452],[379,456],[379,460],[379,464],[378,468],[376,470]],
  [[376,470],[376,474],[374,478],[374,482],[373,486],[373,490],[373,494],[373,498],[375,502]]
 ];
 const elevationKnots=[[0,20],[12000,26],[39000,35],[60000,46],[80110,55],[100000,68],[119110,80],[140000,96],[159110,110],[180000,102],[198110,95],[220000,86],[238220,80],[260000,62],[277220,45],[300000,28],[316220,15]];

 function create(network,trips,fleet,klvDesign,lrpDesign){
  const line=network.lines.find(l=>l.name==="KIRT貨物短絡線");
  if(!line)throw Error("KIRT line is missing from rail-network.js");
  const stations=line.stations.map(([name,,code],i)=>({
   name,code,x:Math.round(line.segments.slice(0,i).reduce((s,a)=>s+a[0],0)*1000),
   elevation:elevationKnots.find(k=>k[0]===Math.round(line.segments.slice(0,i).reduce((s,a)=>s+a[0],0)*1000))?.[1]
  }));
  const S=new Map(stations.map(s=>[s.code,s])),marks=stations.map(s=>s.x),span=marks.at(-1);
  if(stations.length!==9||span!==316220)throw Error("KIRT station chainage mismatch: "+stations.length+" stations, "+span+" m");
  const spec={station:"kirt",name:"KIRT旅客短絡線",chainageKm:0,lengthM:span,gaugeMm:klvDesign.gauge_mm,voltage:klvDesign.voltage_v,throughTracks:2,explicitPlatforms:true,northUp:true,platformLength:160,clearance:30,designSpeedKmh:160,vertical:{datumM:0}};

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
  const alignment={traces,marks,mainPixels,mapScale,bounds,world,mapPoint,mainMap,nearestMap,mainHeading,stationMap:Object.fromEntries(stations.map((s,i)=>[s.code,i===stations.length-1?traces.at(-1).at(-1):traces[i][0]]))};

  function elevation(x){
   x=clamp(x,0,span);let i=1;while(elevationKnots[i][0]<x)i++;
   const a=elevationKnots[i-1],b=elevationKnots[i],f=smooth((x-a[0])/(b[0]-a[0]));return a[1]+(b[1]-a[1])*f;
  }
  const gradeAt=x=>(elevation(x+50)-elevation(x-50))/100;
  function landscape(x){
   if(stations.some(s=>Math.abs(x-s.x)<1200))return "station";
   if(x<25000)return "farmland";if(x<90000)return "farmland";if(x<150000)return "woodland";
   if(x<230000)return "upland";if(x<285000)return "farmland";return "valley";
  }

  // --- Track layout -------------------------------------------------------
  const bilaytsa=S.get("53").x;
  const tracks=[],platforms=[],roads=[],nodes={};
  const addTrack=(id,kind,points,extra={})=>{tracks.push({id,kind,points,...extra});return tracks.at(-1)};
  const curve=(x0,x1,y0,y1,n=36)=>Array.from({length:n+1},(_,i)=>{const f=i/n;return [x0+(x1-x0)*f,y0+(y1-y0)*smooth(f)]});
  addTrack("KI-D-main","main",[[-1200,0],[span+1200,0]]);
  addTrack("KI-U-main","main",[[-1200,4.2],[span+1200,4.2]]);
  function loopTracks(prefix,cx,half=950){
   addTrack(prefix+"-D-loop","loop",[...curve(cx-half,cx-half+650,0,-8),[cx+half-650,-8],...curve(cx+half-650,cx+half,-8,0).slice(1)]);
   addTrack(prefix+"-U-loop","loop",[...curve(cx-half,cx-half+650,4.2,12.2),[cx+half-650,12.2],...curve(cx+half-650,cx+half,12.2,4.2).slice(1)]);
  }
  loopTracks("KI-05",0);loopTracks("KI-53",bilaytsa);loopTracks("KI-0E",span);
  // Coast-line second refuge loops at the shared terminals, drawn so
  // Ira / Seran Central show the same physical station in both scenes.
  for(const cx of [0,span]){
   addTrack("KI-"+(cx?"0E":"05")+"-D-loop2","loop",[...curve(cx-950,cx-300,0,-16),[cx+300,-16],...curve(cx+300,cx+950,-16,0).slice(1)]);
   addTrack("KI-"+(cx?"0E":"05")+"-U-loop2","loop",[...curve(cx-950,cx-300,4.2,20.2),[cx+300,20.2],...curve(cx+300,cx+950,20.2,4.2).slice(1)]);
  }
  // Emergency crossovers at intermediate stations (locked in normal service).
  for(const st of stations.slice(1,-1)){if(st.code==="53")continue;
   addTrack("KI-"+st.code+"-XW","crossover",[[st.x-720,0],[st.x-560,4.2]],{locked:true});
   addTrack("KI-"+st.code+"-XE","crossover",[[st.x+560,4.2],[st.x+720,0]],{locked:true});
  }
  // Bilaytsa KMRT connection: down portion splits from the down loop,
  // up portion couples on the up loop.  Both connections are in service
  // from the KMRT Goneiki-line stage.
  addTrack("KI-53-KMRT-D","boundary",[...curve(bilaytsa-520,bilaytsa+80,-8,-17),[bilaytsa+760,-17]]);
  addTrack("KI-53-KMRT-U","boundary",[[bilaytsa+760,21.2],...curve(bilaytsa+80,bilaytsa-520,21.2,12.2).slice(1)]);
  // Existing Bilaytsa freight-station lead, locked for the passenger stage.
  addTrack("KI-53-FRT-lead","freight",[...curve(bilaytsa-900,bilaytsa-250,0,-30),[bilaytsa+900,-30]],{locked:true,wire:false,freight:true});
  addTrack("KI-53-FRT-2","freight",[[bilaytsa-250,-36],[bilaytsa+900,-36]],{locked:true,wire:false,freight:true});
  // Bilaytsa passenger depot: lead, six 300 m roads, inspection and washing.
  const depotX=bilaytsa+1050,depotRoadY=[28,34,40,46,52,58];
  addTrack("KI-53-depot-lead","throat",[...curve(bilaytsa+620,depotX,12.2,28),[depotX+330,28]]);
  depotRoadY.forEach((y,i)=>addTrack("KI-D"+(i+1),"storage",[[depotX,y],[depotX+330,y]]));
  for(let i=1;i<depotRoadY.length;i++)addTrack("KI-depot-ladder-"+i,"throat",curve(depotX-160+i*24,depotX+40,depotRoadY[i-1],depotRoadY[i],18));
  // Platforms.  Intermediate 160 m, terminals 220 m, Bilaytsa 300 m so the
  // future KMRT portion can be attached without rebuilding the station.
  for(const st of stations){
   const terminal=st.code==="05"||st.code==="0E",length=st.code==="53"?300:terminal?220:160;
   platforms.push({id:st.code+"-D",x:st.x,y:0,edgeSide:-1,length});
   platforms.push({id:st.code+"-U",x:st.x,y:4.2,edgeSide:1,length});
   if(terminal||st.code==="53"){
    platforms.push({id:st.code+"-D-loop",x:st.x,y:-8,edgeSide:1,length:st.code==="53"?300:180});
    platforms.push({id:st.code+"-U-loop",x:st.x,y:12.2,edgeSide:-1,length:st.code==="53"?300:180});
   }
   if(terminal){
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
  otherLine(0,"KI-05-XCOAST",27,80.3,"coast","05","#244ca3");
  otherLine(0,"KI-05-XHV",38.2,-37.0,"trunk","05","#31834e");
  otherLine(span,"KI-0E-XCOAST",27,-14.4,"coast","0E","#244ca3");
  otherLine(span,"KI-0E-XSERAN",-31.2,-101.8,"seran","0E","#bd3434");
  const stationPositions=Object.fromEntries(stations.map(s=>[s.code,[s.x,2.1]]));
  function addRoad(id,label,p){roads.push({id,label});nodes[id]=p}
  depotRoadY.forEach((y,i)=>addRoad("KI-D"+(i+1),"ビライツァ車両基地 "+(i+1)+"番線",[depotX+165,y]));
  addRoad("KI-05-D-loop","イラー中央 下り待避・折返し線",[0,-8]);
  addRoad("KI-05-U-loop","イラー中央 上り待避・折返し線",[0,12.2]);
  addRoad("KI-53-D-loop","ビライツァ 下り待避線",[bilaytsa,-8]);
  addRoad("KI-53-U-loop","ビライツァ 上り待避線",[bilaytsa,12.2]);
  addRoad("KI-0E-D-loop","セラン中央 下り待避・折返し線",[span,-8]);
  addRoad("KI-0E-U-loop","セラン中央 上り待避・折返し線",[span,12.2]);
  const observations=[
   {id:"KI-depot",label:"ビライツァ車両基地",p:[depotX+165,43]},
   {id:"KI-kmrt-boundary",label:"ビライツァ KMRTゴネイキ線接続",p:[bilaytsa+420,-19]},
   {id:"KI-freight",label:"ビライツァ貨物駅連絡線",p:[bilaytsa+250,-33]}
  ];
  for(const o of observations)nodes[o.id]=o.p;
  const facilities={
   surfaces:[
    {x:depotX-190,y:22,w:560,d:76,kind:"ballast"},
    {x:depotX-190,y:101,w:560,d:7,kind:"road"},
    {x:bilaytsa-320,y:-44,w:1240,d:18,kind:"ballast"},
    {x:bilaytsa-320,y:-50,w:1240,d:5,kind:"road"}
   ],
   buildings:[
    {x:depotX+20,y:66,w:250,d:17,h:8.5,kind:"workshop"},
    {x:depotX+20,y:86,w:250,d:8,h:6.5,kind:"shed"},
    {x:bilaytsa+80,y:-54,w:180,d:10,h:6,kind:"workshop"},
    {x:bilaytsa-40,y:-24,w:80,d:5,h:6,kind:"workshop"}
   ],
   equipment:[
    {x:depotX+345,y:30,w:34,d:22,h:9,kind:"gantry"},
    {x:depotX-120,y:62,w:18,d:8,h:3.2,kind:"charger"},
    {x:bilaytsa+620,y:-48,w:42,d:10,h:3,kind:"container"}
   ],
   sites:[{id:"KI-depot",switches:depotRoadY.map((y,i)=>({x:depotX-60+i*24,y}))}],
   stock:[]
  };
  facilities.equipment.push({kind:"metroEntrance",x:150,y:-26,w:14,d:6,lineColor:"#95539a"}); // 地下鉄1号線ナラター乗換入口

  function laneY(x,dir,service){
   const base=dir>0?0:4.2;
   // Bilaytsa is the only overtaking station: stopping KIRT and Alinar
   // trains use the loop while Duram / international trains pass on the main.
   if(service!=="kirt"&&service!=="alinar")return base;
   let f=smooth((x-(bilaytsa-950))/650)*smooth(((bilaytsa+950)-x)/650);
   if(service==="kirt")f=Math.max(f,smooth((950-x)/650),smooth((x-(span-950))/650));
   return base+(dir>0?-8:8)*f;
  }
  const trackIdAt=(x,dir,service)=>{
   if((service==="kirt"||service==="alinar")&&Math.abs(x-bilaytsa)<300)return dir>0?"KI-53-D-loop":"KI-53-U-loop";
   if(service==="kirt"&&x<300)return "KI-05-D-loop";
   if(service==="kirt"&&x>span-300)return "KI-0E-D-loop";
   return dir>0?"KI-D-main":"KI-U-main";
  };

  // --- Vehicle families and speed profiles --------------------------------
  const families={
   lrp:{design:lrpDesign,cars:lrpDesign.cars_per_unit,length:lrpDesign.length_m,mass:lrpDesign.loaded_mass_t*1000,accel:lrpDesign.service_accel_m_s2,brake:lrpDesign.service_brake_m_s2,cap:160/3.6,continuousKw:lrpDesign.motors*lrpDesign.continuous_motor_kw,types:lrpDesign.formation,panCars:new Set(lrpDesign.pantograph_cars)},
   klv:{design:klvDesign,cars:klvDesign.cars_per_unit,length:klvDesign.length_m,mass:klvDesign.loaded_mass_t*1000,accel:0.55,brake:0.65,cap:klvDesign.max_speed_kmh/3.6,continuousKw:klvDesign.motors*klvDesign.continuous_motor_kw,types:klvDesign.formation,panCars:new Set([2])}
  };
  function profile(D,T,v0,v1,fam){
   const a=fam.accel,b=fam.brake;
   function phases(v){const A=v>=v0?a:-b,B=v1>=v?a:-b,t1=(v-v0)/A,t3=(v1-v)/B,t2=T-t1-t3;return {t1,t2,t3,A,B,d:(v0+v)*t1/2+v*t2+(v+v1)*t3/2}}
   let lo=0,hi=Math.min(fam.cap,(T+v0/a+v1/b)/(1/a+1/b));
   if(phases(lo).t2<-1e-7||phases(hi).t2<-1e-7||phases(lo).d>D+1e-4||phases(hi).d<D-1e-4)
    throw Error("KIRT speed profile infeasible "+JSON.stringify({D,T,v0,v1}));
   for(let i=0;i<56;i++){const v=(lo+hi)/2;if(phases(v).d<D)lo=v;else hi=v}
   const v=(lo+hi)/2,{t1,t3,A,B}=phases(v);
   return {max:Math.max(v0,v1,v),peak:v,at(t){t=clamp(t,0,T);
    if(t<t1)return {d:v0*t+A*t*t/2,v:v0+A*t,a:A};
    if(t<T-t3)return {d:(v0+v)*t1/2+v*(t-t1),v,a:0};
    const left=T-t;return {d:D-v1*left+B*left*left/2,v:v1-B*left,a:B};
   },timeAt(d){let l=0,h=T;for(let i=0;i<42;i++){const m=(l+h)/2;if(this.at(m).d<d)l=m;else h=m}return (l+h)/2}};
  }
  const serviceOf=trip=>trip.service.startsWith("kirt-")?"kirt":trip.service.startsWith("duram-")?"duram":trip.service.startsWith("intl-")?"intl":trip.service.startsWith("alinar-")?"alinar":null;
  const passSpeed={duram:150/3.6,intl:152/3.6,alinar:148/3.6,kirt:0};
  const selected=trips.filter(t=>t.type!=="freight"&&serviceOf(t)&&t.events.some((e,i)=>i&&S.has(e.code)&&S.has(t.events[i-1].code)&&Math.abs(stations.findIndex(s=>s.code===e.code)-stations.findIndex(s=>s.code===t.events[i-1].code))===1));
  if(selected.length!==46)throw Error("KIRT passenger trip count mismatch: "+selected.length);
  const runs=selected.map(trip=>{
   const service=serviceOf(trip),family=service==="kirt"?families.lrp:families.klv;
   const events=trip.events.filter(e=>S.has(e.code));
   if(events.length!==9)throw Error("KIRT trip does not cover all stations: "+trip.id);
   const dir=Math.sign(S.get(events.at(-1).code).x-S.get(events[0].code).x);
   const nodes=events.map(e=>({code:e.code,x:S.get(e.code).x,arr:e.arr*60,dep:e.dep*60,stop:e.stop,v:e.stop?0:passSpeed[service]}));
   const parts=[];
   for(let i=1;i<nodes.length;i++){const a=nodes[i-1],b=nodes[i],D=Math.abs(b.x-a.x),T=b.arr-a.dep;
    parts.push({from:a.code,to:b.code,a,b,D,T,start:a.dep,end:b.arr,curve:profile(D,T,a.v,b.v,family)});}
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
     const n=p.b;if(target===b)return n.arr;
    }
    return nodes.at(-1).arr;
   };
   return run;
  });
  const runById=new Map(runs.map(r=>[r.id,r]));

  // --- Physical fleet roles -------------------------------------------------
  const roles=[
   {id:"KT-A",pool:"kirt",family:families.lrp,trips:["kirt-down-340","kirt-up-600","kirt-down-820","kirt-up-1080"],slot:{code:"05",x:-210,y:-8}},
   {id:"KT-B",pool:"kirt",family:families.lrp,trips:["kirt-up-360","kirt-down-580","kirt-up-840","kirt-down-1060"],slot:{code:"0E",x:span-210,y:-8}},
   {id:"KT-C",pool:"kirt",family:families.lrp,trips:["kirt-down-460","kirt-up-720","kirt-down-940","kirt-up-1200"],slot:{code:"05",x:210,y:-8}},
   {id:"KT-D",pool:"kirt",family:families.lrp,trips:["kirt-up-480","kirt-down-700","kirt-up-960","kirt-down-1180"],slot:{code:"0E",x:span+210,y:-8}},
   {id:"KD-A",pool:"duram",family:families.klv,trips:["duram-down-360","duram-up-750","duram-down-1080"]},
   {id:"KD-B",pool:"duram",family:families.klv,trips:["duram-up-390","duram-down-720","duram-up-1110"]},
   {id:"KD-C",pool:"duram",family:families.klv,trips:["duram-down-540","duram-up-930"]},
   {id:"KD-D",pool:"duram",family:families.klv,trips:["duram-up-570","duram-down-900"]},
   {id:"KI-A",pool:"intl",family:families.klv,trips:["intl-dulabay-out-540","intl-dulabay-in-1020"],slot:{code:"05",x:-210,y:12.2}},
   {id:"KI-B",pool:"intl",family:families.klv,trips:["intl-dulabay-in-600","intl-dulabay-out-960"],slot:{code:"05",x:210,y:12.2}}
  ];
  for(const role of roles)for(const id of role.trips)if(!runById.has(id))throw Error("KIRT role trip missing: "+id);
  const roleByTrip=new Map(roles.flatMap(r=>r.trips.map(id=>[id,r])));
  // Rotation cycles are ordered by overnight terminal: the role a unit
  // takes tomorrow starts where its role today finishes.
  const unitPools={
   kirt:[{roles:["KT-A","KT-C"],units:["KT-01","KT-02"]},{roles:["KT-B","KT-D"],units:["KT-03","KT-04"]}],
   duram:[{roles:["KD-A","KD-D","KD-B","KD-C"],units:["KD-01","KD-02","KD-03","KD-04"]}],
   intl:[{roles:["KI-A"],units:["KI-01"]},{roles:["KI-B"],units:["KI-02"]}]
  };
  function unitFor(day,tripId){
   const run=runById.get(tripId);if(!run)return null;
   if(run.service==="alinar")return fleet?.unitFor(day,tripId)||null;
   const role=roleByTrip.get(tripId);
   for(const cycle of unitPools[role.pool]){
    const ri=cycle.roles.indexOf(role.id);
    if(ri>=0)return cycle.units[(ri-day%cycle.units.length+cycle.units.length)%cycle.units.length];
   }
   return null;
  }
  function roleForUnit(day,unit){
   for(const cycles of Object.values(unitPools))for(const cycle of cycles){
    const ui=cycle.units.indexOf(unit);
    if(ui>=0)return roles.find(r=>r.id===cycle.roles[(ui+day)%cycle.roles.length]);
   }
   return null;
  }
  const reserves=[
   {unit:"KT-R01",family:families.lrp,p:[depotX+90,40],track:"KI-D3",status:"予備",location:"ビライツァ車両基地"},
   {unit:"KS-R01",family:families.klv,p:[420,12.2],track:"KI-05-U-loop",status:"予備",location:"イラー中央"}
  ];
  const allUnits=[...unitPools.kirt.flatMap(c=>c.units),"KT-R01",...unitPools.duram.flatMap(c=>c.units),...unitPools.intl.flatMap(c=>c.units),"KS-R01",
   ...((fleet?.units||[]).filter(u=>u.pool==="airport").map(u=>u.id)),
   ...((fleet?.reserves||[]).filter(u=>u.pool==="airport").map(u=>u.id))];

  // --- Dispatch plan hook (filled by kirt-dispatch.js) ----------------------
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
  const delaySegment=id=>{
   const run=runById.get(id),seg=run?delaySegmentsOf(run):null;
   if(!seg)return {before:0,after:0};
   const i=sectionIndex(bilaytsa-1);
   return {before:seg[i],after:seg[Math.min(sections-1,i+1)]};
  };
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
   const stop=plan?.signalStop;
   // Arrival uses the delay of the section before the station and
   // departure the section after it, so a station hold does not make
   // the arrival itself look late.
   let arrShift=0,depShift=0;
   return {...trip,events:trip.events.map(e=>{
    let ownArr,ownDep;
    if(stop&&stop.tripId===trip.id)ownArr=ownDep=S.has(e.code)&&(S.get(e.code).x-stop.x)*run.dir>0?stop.totalDelay:0;
    else if(S.has(e.code)){const x=S.get(e.code).x;ownArr=delayAt(run,x-run.dir);ownDep=delayAt(run,x+run.dir)}
    else ownArr=ownDep=delayOf(trip.id);
    arrShift=Math.max(arrShift,ownArr);depShift=Math.max(depShift,ownDep,arrShift);
    return {...e,arr:e.arr+arrShift/60,dep:e.dep+depShift/60};
   })};
  }

  function carsFor(unit,family,x,y,dir,speed,status){
   const out=[];
   for(let i=0;i<family.cars;i++){
    const cx=x+(i-(family.cars-1)/2)*family.length;
    const cy=y+(laneY(cx,dir,family===families.lrp?"kirt":"")-laneY(x,dir,family===families.lrp?"kirt":""));
    const dy=(laneY(cx+1,dir,family===families.lrp?"kirt":"")-laneY(cx-1,dir,family===families.lrp?"kirt":""))/2;
    const mag=Math.hypot(1,dy);
    out.push({id:unit+"-"+(i+1),p:[cx,cy],u:[1/mag,dy/mag],family:family===families.lrp?"LRP-20000-5000":"KLV-9",
     type:family.types[i],panUp:!family.panCars.has(i+1)?null:(speed>0.1||!/留置|予備/.test(status||""))});
   }
   return out;
  }
  let coupledProvider=null;
  function setCoupledProvider(provider){coupledProvider=provider;frameCache.key="";}
  function stateForRun(run,unit,t,day=0){
   const q=actualAt(run,t),y=laneY(q.x,run.dir,run.service);
   const delay=plan?.signalStop?.tripId===run.id?(t<plan.signalStop.brakeStart?0:Math.min(plan.signalStop.totalDelay,Math.max(0,t-run.scheduledTimeAt(q.x)))):delayAt(run,q.x);
   const status=q.signalStop?"信号停止":q.held?"運転整理待避":q.v>0.1?"営業走行":"途中停車";
   return {unit,tripId:run.id,service:run.service,dir:run.dir,p:[q.x,y],speed:q.v*3.6,accel:q.a||0,status,
    track:q.station?S.get(q.station).name+" "+trackIdAt(q.x,run.dir,run.service):trackIdAt(q.x,run.dir,run.service),
    trackId:trackIdAt(q.x,run.dir,run.service),station:q.station||null,delaySeconds:delay,
    waitReason:q.signalStop?"駅間信号停止":delay>0?"運転整理":"",
    cars:[...carsFor(unit,run.family,q.x,y,run.dir,q.v*3.6,status),
     ...(coupledProvider&&run.service==="alinar"?coupledProvider(run.id,day,t,q.x,y,run.dir):[])]};
  }
  function slotState(unit,role,t,jobs){
   const slot=role.slot;if(!slot)return null;
   const prev=[...jobs].reverse().find(j=>actualEnd(j.run)<=t),next=jobs.find(j=>actualStart(j.run)>t);
   const move=180;
   // The unit waits at the terminal where it actually is: the overnight
   // slot before the first / after the last trip, and the arrival
   // terminal's loop between trips.
   const code=!prev||!next?slot.code:prev.run.events.at(-1).code;
   const st=S.get(code),off=slot.x-S.get(slot.code).x;
   // International units wait on the second loop so they never share
   // the turnback loop slot with a KIRT local at the same terminal.
   const dirNext=(next?.run.dir||prev?.run.dir||1)>0;
   const loopY=role.pool==="intl"?(dirNext?-16:20.2):(dirNext?-8:12.2);
   const home=!prev||!next?[slot.x,slot.y]:[st.x+off,loopY];
   let p=home,status="折返し留置";
   if(next&&t>=actualStart(next.run)-move&&t<actualStart(next.run)){
    const f=smooth((t-(actualStart(next.run)-move))/move),target=[st.x,next.run.dir>0?0:4.2];
    p=[home[0]+(target[0]-home[0])*f,home[1]+(target[1]-home[1])*f];status="出庫回送";
   }else if(prev&&t>=actualEnd(prev.run)&&t<actualEnd(prev.run)+move){
    const f=smooth((t-actualEnd(prev.run))/move),from=[st.x,prev.run.dir>0?0:4.2];
    p=[from[0]+(home[0]-from[0])*f,from[1]+(home[1]-from[1])*f];status="入庫回送";
   }
   return {unit,tripId:null,service:role.pool,dir:next?.run.dir||prev?.run.dir||1,p,speed:status.includes("回送")?8:0,accel:0,status,
    track:st.name+" 折返し線",trackId:code+(home[1]<0?"-D-loop":"-U-loop"),station:code,delaySeconds:0,waitReason:"",
    cars:carsFor(unit,role.family,p[0],p[1],1,status.includes("回送")?8:0,status)};
  }
  function jobsForUnit(day,unit){
   const role=roleForUnit(day,unit);
   if(role)return role.trips.map(id=>({run:runById.get(id),role}));
   if(unit.startsWith("AL-"))return runs.filter(r=>r.service==="alinar"&&unitFor(day,r.id)===unit).map(run=>({run,role:null}));
   return [];
  }
  const frameCache={key:"",value:[]};
  function frame(t,day=0){
   const key=revision+":"+(coupledProvider?.revision??0)+":"+day+":"+t;
   if(frameCache.key===key)return frameCache.value;
   const out=[];
   for(const unit of allUnits){
    const reserve=reserves.find(r=>r.unit===unit);
    if(reserve){out.push({unit,tripId:null,service:"reserve",dir:1,p:reserve.p,speed:0,accel:0,status:reserve.status,
     track:reserve.location+" "+reserve.track,trackId:reserve.track,station:null,delaySeconds:0,waitReason:"",
     cars:carsFor(unit,reserve.family,reserve.p[0],reserve.p[1],1,0,reserve.status)});continue}
    const jobs=jobsForUnit(day,unit);if(!jobs.length)continue;
    let placed=false;
    for(const {run} of jobs){
     const dwellStart=run.entryArr+delayAt(run,run.nodes[0].x),start=actualStart(run),end=actualEnd(run);
     if(t>=Math.min(dwellStart,start)&&t<end){out.push(stateForRun(run,unit,t,day));placed=true;break}
     if(t===end&&run.events.at(-1).stop){out.push(stateForRun(run,unit,t,day));placed=true;break}
    }
    if(placed)continue;
    const role=roleForUnit(day,unit);
    if(role?.slot){const s=slotState(unit,role,t,jobs);if(s)out.push(s)}
   }
   frameCache.key=key;frameCache.value=out;return out;
  }
  function roster(day=0,t=0){
   const states=new Map(frame(t,day).map(s=>[s.unit,s]));
   return allUnits.map(unit=>{
    const s=states.get(unit),jobs=jobsForUnit(day,unit);
    const next=jobs.find(j=>actualStart(j.run)>t),prev=[...jobs].reverse().find(j=>actualEnd(j.run)<=t);
    const reserve=reserves.find(r=>r.unit===unit);
    let location=s?s.track:reserve?reserve.location:prev?prev.run.events.at(-1).name:next?next.run.events[0].name:"—";
    if(!s&&unit.startsWith("AL-"))location=prev?prev.run.trip.events.at(-1).name:next?next.run.trip.events[0].name:location;
    if(!s&&(unit.startsWith("KD-")))location=prev?prev.run.trip.events.at(-1).name:next?next.run.trip.events[0].name:location;
    return {unit,trip:s?.tripId||null,status:s?s.status:reserve?"予備":"区間外待機",location,
     speed:s?s.speed:null,delay:s?s.delaySeconds:null,nextDeparture:next?actualStart(next.run):null,
     family:unit.startsWith("KT-")?"LRP-20000形5000番台":"KLV-9形"};
   });
  }
  function mapPosition(day,t,trip){
   const run=runById.get(trip.id);if(!run)return null;
   const unit=unitFor(day,trip.id),s=frame(t,day).find(q=>q.unit===unit&&q.tripId===trip.id);
   if(!s)return null;
   const actual=actualTrip(trip),m=t/60;
   let at=null,from=null,to=null;
   for(let i=0;i<actual.events.length;i++){const e=actual.events[i];
    if(S.has(e.code)&&m>=e.arr&&m<e.dep&&e.stop)at=e.name;
    if(i<actual.events.length-1&&m>=e.dep&&m<actual.events[i+1].arr){from=e.name;to=actual.events[i+1].name}
   }
   const p=alignment.mapPoint(s.p[0],s.p[1]);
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
   const run=state.tripId?runById.get(state.tripId):null;
   const family=run?.family||(state.unit.startsWith("KT-")?families.lrp:families.klv);
   const v=state.speed/3.6,a=state.accel||0;
   const resistance=family.mass*9.80665*(0.003+gradeAt(state.p[0]))+6.5*v*v;
   const force=family.mass*a+resistance;
   const traction=force*v/1000/0.9;
   return clamp(traction,-family.continuousKw*0.55,family.continuousKw)+120;
  }

    const stationProfiles={"05":{scale:"hub",kind:"urban"},"53":{scale:"city",kind:"town"},"0E":{scale:"hub",kind:"urban"}};
  return {spec,stations,stationProfiles,sharedPremises,tracks,platforms,roads,nodes,stationPositions,observations,facilities,
   alignment,elevation,gradeAt,landscape,laneY,trackIdAt,runs,runById,roles,allUnits,reserves,
   families,frame,roster,mapPosition,actualTrip,actualAt,actualTimeAt,actualStart,actualEnd,
   unitFor,roleForUnit,jobsForUnit,loadKw,powerStates,setPlan,get plan(){return plan},get revision(){return revision},
   hasTrip:id=>runById.has(id),delayOf,delayAt,delaySegment,sectionIndex,setCoupledProvider};
 }
 return {create,traces,elevationKnots};
})();
if(typeof module!=="undefined")module.exports=KirtCorridor;
