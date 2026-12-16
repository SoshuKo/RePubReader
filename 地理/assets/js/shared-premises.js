"use strict";
// Shared-station premises linkage: the other line's actual trains run on
// the other-line track pair drawn inside each host scene, at the same
// time and with the same physical unit/car ids as in their own scene.
// Host models declare sharedPremises ({code, other, cx, yDown, relDeg});
// relDeg is the other line's down heading minus the host's, measured on
// the source map, so the pair bends away from the platforms toward the
// other line's true compass direction and continues into the
// inter-station sections instead of ending as a decorative stub.
const RailSharedPremises=(()=>{
 // Lateral bend capped at premises scale: the pair leaves toward the
 // other line's true side without crossing host platforms.
 const bend=(relDeg,d)=>12*Math.sin(relDeg*Math.PI/180)*Math.tanh(Math.max(0,Math.abs(d)-400)/700)*Math.sign(d);
 function transformState(s,premise,otherStationX){
  const dx=s.p[0]-otherStationX;
  if(Math.abs(dx)>1600)return null;
  const rel=premise.relDeg*Math.PI/180,dirSign=Math.cos(rel)<0?-1:1;
  const point=p=>{
   const d=p[0]-otherStationX;
   return [premise.cx+d*dirSign,premise.yDown+Math.max(-16,Math.min(20.2,p[1]))+bend(premise.relDeg,d)];
  };
  const f=Math.min(1,Math.max(0,(Math.abs(dx)-300)/700));
  const cars=(s.cars||[]).map(c=>{
   const ang=Math.atan2(c.u?.[1]||0,c.u?.[0]??1)+rel*f;
   return {...c,p:point(c.p),u:[Math.cos(ang),Math.sin(ang)]};
  });
  return {...s,p:point(s.p),cars,sharedPremise:premise.other};
 }
 function otherLineTracks(premise,id,lineColor){
  const rel=premise.relDeg*Math.PI/180,cos=Math.cos(rel),tracks=[],platforms=[];
  const dirSign=Math.cos(rel)<0?-1:1;
  for(const [suffix,y] of [["D",premise.yDown],["U",premise.yDown+4.2],["D-loop",premise.yDown-8],["U-loop",premise.yDown+12.2]]){
   const points=[];
   for(let h=-1500;h<=1500;h+=75)points.push([premise.cx+h,y+bend(premise.relDeg,h*dirSign)]);
   tracks.push({id:id+"-"+suffix,kind:"boundary",points,locked:true,otherLine:premise.other});
  }
  platforms.push({id:id+"-D-plat",x:premise.cx,y:premise.yDown,edgeSide:-1,length:220,lineColor});
  platforms.push({id:id+"-U-plat",x:premise.cx,y:premise.yDown+4.2,edgeSide:1,length:220,lineColor});
  return {tracks,platforms};
 }
 let installed=false,coastAtDarigi=null;
 function install(models,tsapaEngine){
  if(installed)return;installed=true;
  const raw={};
  for(const [key,model] of Object.entries(models))if(model)raw[key]=model.frame.bind(model);
  // Synthetic Tsapa states in chainage metres from Dariginasei, from the
  // Tsapa operation engine itself (same units, cars, times).
  const tsapaStationX=0;
  raw.tsapa=(t,day)=>{
   if(!tsapaEngine)return [];
   const darigiKm=tsapaEngine.stations.get("0A").km,out=[];
   for(const s of tsapaEngine.frame(day,t)){
    if(s.km===undefined||s.km===null)continue;
    const dx=(s.km-darigiKm)*1000;
    if(Math.abs(dx)>1600)continue;
    const dir=s.direction==="up"?-1:1;
    // Tsapa tracks at Dariginasei are 3/4番線 (coast interface is
    // 1/2番線 in the Tsapa data); lateral from the actual track offset.
    const trackOff=s.track?tsapaEngine.stations.get("0A").tracks.find(t=>t.id===s.track)?.track_center_offset_m:undefined;
    const y=trackOff!==undefined?trackOff+2.1:s.direction==="up"?4.2:0;
    const cars=(s.cars||[]).map((id,i)=>({id,p:[dx+(i-(s.cars.length-1)/2)*20*dir,y],u:[dir,0],family:"KLV-EV1"}));
    out.push({unit:s.unit,tripId:s.tripId,p:[dx,y],cars,speed:s.speed||0,
     status:s.kind==="dwell"?"停車中":s.speed>0.1?"走行中":"留置中"});
   }
   return out;
  };
  const stationX=(key,code)=>{
   if(key==="tsapa")return tsapaStationX;
   return models[key]?.stations.find(s=>s.code===code)?.x;
  };
  for(const [key,model] of Object.entries(models)){
   if(!model?.sharedPremises?.length)continue;
   const own=raw[key],premises=model.sharedPremises;
   model.frame=(t,day)=>{
    const states=own(t,day),seen=new Set(states.map(s=>s.unit)),
     seenTrips=new Set(states.map(s=>s.tripId).filter(Boolean)),out=[...states];
    for(const premise of premises){
     const source=raw[premise.other],xs=stationX(premise.other,premise.code);
     if(!source||xs===undefined)continue;
     for(const s of source(t,day)){
      if(seen.has(s.unit)||(s.tripId&&seenTrips.has(s.tripId)))continue;
      const q=transformState(s,premise,xs);
      if(q){out.push(q);seen.add(s.unit);if(s.tripId)seenTrips.add(s.tripId)}
     }
    }
    return out;
   };
  }
  // Coast trains inside the Tsapa diorama at Dariginasei (reverse link).
  if(models.coast&&tsapaEngine){
   const darigi=models.coast.stations.find(s=>s.code==="0A");
   coastAtDarigi=(t,day)=>{
    const premise={code:"0A",other:"coast",cx:tsapaEngine.stations.get("0A").km*1000,yDown:-18,relDeg:-162.6};
    return raw.coast(t,day).map(s=>transformState(s,premise,darigi.x)).filter(Boolean);
   };
  }
 }
 return {install,transformState,otherLineTracks,bend,
  coastAtDarigi:(t,day)=>coastAtDarigi?coastAtDarigi(t,day):[]};
})();
if(typeof module!=="undefined")module.exports=RailSharedPremises;
