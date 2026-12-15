// RePubS fictional line: one observation axis from Triport to Yashaan.
// The eastern survey/scene is composed, not regenerated.
const HavareikiFullLine = (() => {
 "use strict";
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,f)=>a+(b-a)*f;
 const radians=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const blend=(a,b,f)=>a+wrap(b-a)*clamp(f,0,1);
 const shift=(p,at)=>[p[0]+at,p[1]], atX=(v,at)=>({...v,x:v.x+at});
 const positive=x=>Math.max(0,x);
 const smooth=f=>f*f*(3-2*f);
 const signalAspect={stop:"red",caution:"yellow",proceed:"green",red:"red",yellow:"yellow",green:"green"};
 function makeAlignment(network,stations,east,offset){
  const west=stations.filter(s=>s.x<=offset),line=network.lines.find(l=>l.name==="ハヴァレイキ線");
  const traces=west.slice(1).map((b,i)=>{
   const a=west[i], A=network.ST[a.code], B=b.x===offset?east.alignment.mainMap(0):network.ST[b.code];
   const C=network.BT[line.segments[i][1]];
   return C?[A,C,B]:[A,B];
  });
  const paths=traces.map(ps=>({ps,v:ps.slice(1).map((q,i)=>Math.hypot(q[0]-ps[i][0],q[1]-ps[i][1]))}));
  const E=east.alignment, span=stations.at(-1).x;
  function westernMap(x){
   let i=west.findIndex((s,i)=>i&&x<=s.x);if(i<1)i=west.length-1;
   const a=west[i-1], b=west[i], p=paths[i-1],f=(x-a.x)/(b.x-a.x);
   let d=f*p.v.reduce((s,n)=>s+n,0),j=0;
   while(j<p.v.length-1&&d>p.v[j])d-=p.v[j++];
   return [lerp(p.ps[j][0],p.ps[j+1][0],d/p.v[j]),lerp(p.ps[j][1],p.ps[j+1][1],d/p.v[j])];
  }
  const source=x=>x>=offset?E.mainMap(x-offset):westernMap(x);
  const heading=x=>{
   if(x>=offset)return E.mainHeading(x-offset);
   const a=radians(westernMap(x-1000),westernMap(x+1000));
   return blend(a,E.mainHeading(0),smooth(clamp(1-(offset-x)/3600,0,1)));
  };
  const step=20,n=Math.ceil((offset+3000)/step), world=[E.world(0,0)];
  for(let i=0;i<n;i++){
   const a=heading(offset-(i+.5)*step),p=world[i];
   world.push([p[0]-step*Math.cos(a),p[1]-step*Math.sin(a)]);
  }
  function project(x,y=0){
   if(x>=offset)return E.world(x-offset,y);
   const q=clamp((offset-x)/step,0,world.length-1),i=Math.min(world.length-2,Math.floor(q));
   const p=[lerp(world[i][0],world[i+1][0],q-i),lerp(world[i][1],world[i+1][1],q-i)], a=heading(x);
   return [p[0]-Math.sin(a)*y,p[1]+Math.cos(a)*y];
  }
  function mapPoint(x,y=0){
   if(x>=offset)return E.mapPoint(x-offset,y);
   const p=westernMap(x),a=heading(x),off=(y-2.1)/E.mapScale;
   return [p[0]-Math.sin(a)*off,p[1]+Math.cos(a)*off];
  }
  const all=traces.flat().concat(E.traces.flat(),E.east,E.south),bounds={minX:Math.min(...all.map(p=>p[0])),maxX:Math.max(...all.map(p=>p[0])),minY:Math.min(...all.map(p=>p[1])),maxY:Math.max(...all.map(p=>p[1]))};
  function nearestMap(p){
   const e=E.nearestMap(p);let best={...e,x:e.x+offset};
   for(const [i,t] of traces.entries()){
    let walked=0,total=paths[i].v.reduce((s,v)=>s+v,0);
    for(let j=1;j<t.length;j++){
     const a=t[j-1],b=t[j],vx=b[0]-a[0],vy=b[1]-a[1],d=paths[i].v[j-1],f=clamp(((p[0]-a[0])*vx+(p[1]-a[1])*vy)/(d*d),0,1),distance=Math.hypot(p[0]-a[0]-vx*f,p[1]-a[1]-vy*f);
     if(distance<best.d){best={d:distance,x:lerp(west[i].x,west[i+1].x,(walked+d*f)/total),y:2.1,branch:false};}
     walked+=d;
    }
   }
   return best;
  }
  return {world:project,mapPoint,mainMap:source,mainHeading:heading,nearestMap,stationMap:Object.fromEntries(stations.map(s=>[s.code,s.x<offset?network.ST[s.code]:E.stationMap[s.code]])),traces:traces.concat(E.traces),east:E.east,south:E.south,mapScale:E.mapScale,bounds,span};
 }
 function create(network,passenger,fleet,vehicle,east,freight,maintenance=null,signals=null,sceneryFactory=null){
  const stations=freight.stationList, index=new Map(stations.map(s=>[s.code,s])),offset=index.get("30").x;
  const alignment=makeAlignment(network,stations,east,offset),xend=stations.at(-1).x;
  const baseKnots=[[0,13],[5000,18],[38000,68],[76000,90],[118200,160],[160100,214],[199900,279],[232200,325],[249900,365],[275300,410],[304300,462],[347900,510],[396000,590],[434300,650],[459400,680],[481300,695],[514300,720]];
  function elevation(x,y=0){if(x>=offset)return east.elevation(x-offset,y);let i=1;while(i<baseKnots.length-1&&x>baseKnots[i][0])i++;const [a,h]=baseKnots[i-1],[b,j]=baseKnots[i];return lerp(h,j,smooth(clamp((x-a)/(b-a),0,1)));}
  const spec={...east.spec,station:"havareiki-mainline",chainageKm:0,lengthM:xend,vertical:{...east.spec.vertical,datumM:720},branch:{...east.spec.branch},south:{...east.spec.south}};
  for(const key of ["branch","south"]){
   const o=spec[key];
   for(const k of ["endX"])if(Number.isFinite(o[k]))o[k]+=offset;
   for(const k of ["boundarySignal"])if(o[k])o[k]=atX(o[k],offset);
   for(const k of ["signals","turnouts"])if(o[k])o[k]=o[k].map(v=>atX(v,offset));
   for(const k of ["crossing","domesticBoundary"])if(o[k])o[k]=shift(o[k],offset);
   for(const k of ["observation"])if(o[k])o[k]=o[k].map(q=>({...q,p:shift(q.p,offset)}));
  }
  const tracks=east.tracks.map(t=>({...t,points:t.points.map(p=>shift(p,offset))}));
  for(const [i,s] of stations.entries()){
   if(s.x>=offset)break;
   for(const y of [0,4.2])tracks.push({id:"HV-W-"+s.code+"-"+y,kind:"main",points:[[i===0?-650:s.x,y],[stations[i+1].x-(stations[i+1].x===offset?1350:0),y]]});
  }
  const platforms=east.platforms.map(p=>({...p,x:(p.x||0)+offset}));
  for(const s of stations.filter(s=>s.x<offset)){
   platforms.push({id:s.code+"-P1",x:s.x,y:0,edgeSide:-1},{id:s.code+"-P2",x:s.x,y:4.2,edgeSide:1});
   if(!freight.passing.has(s.code))continue;
   for(const [lane,y] of [[0,-11],[4.2,15.2]]){
    const x=s.x,pts=[[-630,lane],[-510,lane],[-395,y],[-180,y],[180,y],[395,y],[510,lane],[630,lane]].map(p=>shift(p,x));
    tracks.push({id:s.code+"-loop-"+lane,kind:"loop",points:pts});
    platforms.push({id:s.code+"-loop-platform-"+lane,x,y,edgeSide:lane?1:-1});
   }
  }
  const bases=(maintenance?.bases||[]).map(b=>({...b,x:(b.xM??index.get(b.station)?.x??0)+(b.vehicles?.[0]?.home?.[0]??0),y:b.vehicles?.[0]?.home?.[1]??-36,maintenance:true})),yards=freight.yards;
  const facilities=yards.concat(bases), nodes=Object.fromEntries(Object.entries(east.nodes).map(([id,p])=>[id,shift(p,offset)]));
  for(const f of facilities){
   if(Number.isFinite(f.x))nodes[f.id]=[f.x,f.y];
   if(Array.isArray(f.tracks))for(const t of f.tracks)if(Array.isArray(t.points))tracks.push(t.worldPoints?{...t,points:t.worldPoints}:t);
  }
  const roads=east.roads, observed=facilities.filter(f=>nodes[f.id]).map(f=>({id:f.id,label:f.name,p:nodes[f.id]}));
  const delays=new Map(fleet.jobs.map(j=>[j.id,j.delay||0])),L=vehicle.length_m,N=vehicle.cars_per_unit;
  const westTrips=passenger.filter(t=>t.line==="ハヴァレイキ線"||t.line==="Á-Lĭnar").map(t=>{
   const events=t.events.filter(e=>index.has(e.code)).map(e=>({...e,x:index.get(e.code).x,arr:e.arr*60+(delays.get(t.id)||0),dep:e.dep*60+(delays.get(t.id)||0)}));
   return {t,events};
  }).filter(x=>x.events.length>1&&x.events.some(e=>e.x<offset));
  function westFrame(t,day){
   const out=[];
   for(const {t:trip,events} of westTrips){
    if(t<events[0].arr||t>=events.at(-1).arr)continue;
    for(let i=0;i<events.length-1;i++){
     const a=events[i],b=events[i+1],dir=a.x<b.x?1:-1;
     if(t<a.arr||t>=b.arr||Math.abs(index.get(a.code).index-index.get(b.code).index)!==1)continue;
     const f=clamp((t-a.dep)/(b.arr-a.dep),0,1),x=lerp(a.x,b.x,f);if(x>=offset)break;
     const unit=fleet.unitFor(day,trip.id);
     if(!unit)break;
     const y=dir>0?0:4.2,speed=t<a.dep?0:Math.abs(b.x-a.x)/(b.arr-a.dep)*3.6;
     out.push({unit,tripId:trip.id,p:[x,y],speed,status:t<a.dep?"停車":"営業走行",track:t<a.dep?a.name:a.name+" → "+b.name,cars:Array.from({length:N},(_,j)=>({id:unit+"-"+(j+1),p:[x+(j-(N-1)/2)*L,y],u:[1,0]}))});
     break;
    }
   }
   return out;
  }
  function frame(t,day=0){
   const eastStates=east.frame(t,day).map(s=>({...s,p:shift(s.p,offset),cars:s.cars.map(c=>({...c,p:shift(c.p,offset)}))}));
   const ids=new Set(eastStates.map(s=>s.unit));
   const activeMaintenance=maintenance?.frame(t/60,day);
   const service=(activeMaintenance?.vehicles||[]).map(v=>{
    const p=[v.xM,v.sideM],u=[v.direction===-1?-1:1,0],g=v.geometry;
    return {unit:v.id,p,speed:v.speed,status:v.status,track:v.track,tripId:v.tripId,
     cars:[{id:v.id,p,u,design:{name:g.name,length:g.lengthM,width:g.widthM,height:3.2,color:g.body,roof:g.roof,type:v.type,pieces:g.pieces,tools:g.tools,deck:g.deck}}]};
   });
   return eastStates.concat(westFrame(t,day).filter(s=>!ids.has(s.unit)),freight.frame(t/60,day),service);
  }
  const scenery=sceneryFactory?.create(stations,{eastLandscape:(x,y)=>east.landscape(x-offset,y)});
  const landscape=scenery?.landscape||((x,y)=>x>=offset?east.landscape(x-offset,y):"woodland");
  const native=east.control, byNative=new Set(native?.signals?.map(x=>x.id)||[]);
  for(const s of native?.stationSignals||[])byNative.add(s.id);
  let snapTime=null,snapDay=0,lastFrame=null,signalRefs=new Map();
  function refresh(t,day=snapDay){const key=Math.floor(t)+":"+day;if(key!==snapTime){snapTime=key;snapDay=day;const M=maintenance?.frame(t/60,day);lastFrame=signals?.frame(t/60+1440*day,{possessions:M?.possessions||[],workStates:M?.vehicles||[]});signalRefs=new Map(lastFrame?.blocks.map(s=>[s.id,s])||[]);}return lastFrame;}
  const control={
   nearbySignals(lo,hi,branch){
    const a=native?.nearbySignals(lo-offset,hi-offset,branch).map(s=>atX(s,offset))||[];
    if(!branch&&signals&&lo<offset){
     const seen=new Set(a.map(s=>s.id));
     for(const s of signals.nearbySignals(lo/1000,Math.min(hi,offset-1)/1000,0)){
      if(seen.has(s.id))continue;
      a.push({id:s.id,x:s.entryKm*1000,y:s.direction==="down"?-3:7.2});
     }
    }
    return a.sort((a,b)=>a.x-b.x);
   },
   nearSubstations(lo,hi,b){return native?.nearSubstations(lo-offset,hi-offset,b).map(s=>atX(s,offset))||[];},
   districtAt(x,y){return x>=offset&&native?native.districtAt(x-offset,y):{id:"西部・中部",installedKw:null};},
   liveSupply(t,d,x,y){return x>=offset&&native?native.liveSupply(t,d,x-offset,y):null;},
   aspect(id,t){const f=refresh(t);if(byNative.has(id)){
    const own=signalRefs.get(id);
    if(own?.reason&&["stop","red"].includes(own.aspect))return {aspect:"red"};
    return native.aspect(id,t);
   }return {aspect:signalAspect[signalRefs.get(id)?.aspect]||"red"};},
   liveAspect(id,t,states){const b=this.aspect(id,t);if(!byNative.has(id)||b.aspect==="red")return b;
    if(translatedStates!==states){translatedStates=states;memoStates=states.filter(s=>s.p[0]>=offset).map(s=>({...s,p:shift(s.p,-offset)}));}
    return native.liveAspect(id,t,memoStates);
   },
   refresh
  };
  let translatedStates=null,memoStates=[];
  return {spec,stations,tracks,platforms,nodes,roads,observed,alignment,elevation,landscape,scenery,facilities,yards,frame,control,signals,freight,maintenance,
   branchKm:x=>east.branchKm(x-offset),branchX:k=>east.branchX(k)+offset};
 }
 return {create,makeAlignment};
})();
if(typeof module!=="undefined")module.exports=HavareikiFullLine;
