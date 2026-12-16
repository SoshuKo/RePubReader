// The existing 3-D model owns the detailed scene of every shared urban location.
const StationScene={
 sharedPlaces:{"20":"M1-0","05":"yila","22":"maridia"},
 // Station identities remain distinct even when the physical scene is shared.
 interchanges:[["20","M1-0"],["05","M1-1"],["27","M2-0"]],
 stationLabel(code,lines){const pair=StationScene.interchanges.find(p=>p.includes(code));if(!pair)return null;const find=id=>{const line=lines.find(l=>l.stations.some(s=>s[2]===id)),s=line?.stations.find(s=>s[2]===id);return s?{code:id,name:s[0],line:id.startsWith("M")?line.name:"幹線"}:null};const own=find(code),other=find(pair.find(id=>id!==code));return own&&other?{own,other}:null},
 sharedStations:{
  "05":"coast","0E":"coast","53":"kmrt","42":"seran","27":"seran",
  "0A":"coast","10":"coast","11":"coast","63":"kmrt","20":"metro1"
 },
 select(code,mode,a){
  if(a.shared){
   const interchange=StationScene.interchanges.find(pair=>pair.includes(code));
   const railway=interchange?.[0]||code;
   const key=StationScene.sharedStations[railway];
   if(key&&a[key])return {key,place:railway==="20"?"M1-0":railway,mainline:railway==="20"};
  }
  if(mode==="metro"){if(a.metro1&&/^M1-[0-6]$/.test(code))return {key:"metro1",place:code};if(a.metro2&&/^M2-[0-4]$/.test(code))return {key:"metro2",place:code};return null}
  // Normal display of a multi-line station uses the scene that shows
  // every serving line's tracks, platforms and actual trains in one
  // premises (shared-premises.js); a route filter still selects that
  // route's own scene, which likewise contains the other lines.
  if(a.seran&&(a.seranPreferred&&["0E","42","27"].includes(code)||["40","41","43","45"].includes(code)||code==="27"&&!a.trunkPreferred))return {key:"seran",place:code};
  if(code==="27"&&a.arkei&&a.metro2&&a.trunkPreferred)return {key:"metro2",place:"arkei"};
  if(a.kmrt&&(a.kmrtPreferred&&code==="53"||["60","61","42","62","63","64"].includes(code)))return {key:"kmrt",place:code};
  if(a.coast&&((a.coastPreferred||!a.trunkPreferred&&!a.tsapaPreferred&&!a.kirtPreferred&&!a.kmrtPreferred&&!a.seranPreferred)&&["05","0A","0E"].includes(code)||["00","01","02","03","04","06","07","08","09","0B","0C","0D","0F","10","11"].includes(code)))return {key:"coast",place:code};
  if(a.kirt&&(a.kirtPreferred&&code==="05"||["50","51","52","53","54","55","56","0E"].includes(code)))return {key:"kirt",place:code};
  const shared=code==="23"&&a.gij?"gijeikini":StationScene.sharedPlaces[code];if(shared&&a.metro1)return {key:"metro1",place:shared};
  if(a.border&&(a.urban&&["20","05"].includes(code)||["30","D0","31","32","33","34"].includes(code)||a.mountain&&["29","2A","2B","2C","2D","2E","2F"].includes(code)||a.central&&["22","23","24","25","26","27","28"].includes(code)))return {key:"border",place:code};
  if(a.rail&&["0A","70","71","72","73","74"].includes(code))return {key:"rail",place:code};
  const local={"29":"radeiki","30":"havareiki","34":"yashaan","D0":"darfley"}[code];return local&&a[local]?{key:local,place:"station"}:null;
 },
 sharedUrban(engine,model,trips){
  if(!model?.urban||!model?.central||!engine?.nodes.has("MD-station"))return null;
  const base=Math.round(model.spec.chainageKm*1000),origin=engine.nodes.get("MD-station"),end=model.urban.end,w=model.central,gij=w.stations?.find(s=>s.code==="23"),extension=!!(gij&&model.tracks&&model.elevation&&w.laneY),gijX=extension?gij.x-base:end,edge=extension?gijX+1800:end+100,drawEnd=edge+(extension?350:0);
  const toDetail=(x,y)=>[engine.mainlineAxis(x+base),y+origin[1]],toCommon=(x,y)=>[engine.mainlineX(x)-base,y-origin[1]],owns=x=>x<=edge;
  // Inherit existing central chainage/grade; the local urban elevation datum is
  // anchored at Maridia, rather than introducing a vertical step at the join.
  const datum=extension?model.elevation(end,0):0;
  const surfaceZ=x=>x<=end||!extension?engine.mainlineSurface(engine.mainlineAxis(x+base))[2]:origin[2]+model.elevation(x,0)-datum;
  const project=p=>[...toDetail(...p),surfaceZ(p[0])];
  const tracks=[];
  if(extension)for(const src of model.tracks.filter(q=>/^CE-[+-]?1-[01]$/.test(q.id))){
   const lane=Number(src.id.at(-1)),dir=src.id.startsWith("CE--")?-1:1,old=engine.tracks.find(q=>q.id==="MD-main-HV-"+(dir===1?"D":"U"));
   if(!lane&&!old)throw Error("Missing Maridia running track "+dir);
   const lo=lane?w.lo:toCommon(...old.points.at(-1))[0],points=[];
   for(let i=1;i<src.points.length;i++){const a=src.points[i-1],b=src.points[i],l=Math.max(lo,a[0]),h=Math.min(drawEnd,b[0]);if(h<=l)continue;
    const n=Math.ceil((h-l)/25);
    for(let j=0;j<=n;j++){if(j===0&&points.length)continue;const x=l+(h-l)*j/n,f=(x-a[0])/(b[0]-a[0]);points.push(project([x,a[1]+(b[1]-a[1])*f]))}
   }
   if(points.length>1)tracks.push({...src,kind:"external",points});
  }
  if(extension&&tracks.length!==4)throw Error("Incomplete central four-track geometry");
  const platforms=extension?model.platforms.filter(p=>String(p.id).startsWith("23-")).map(p=>({...p,x:toDetail(p.x,p.y)[0],y:p.y+origin[1],z:surfaceZ(p.x),length:p.length||model.spec.platformLength||340})):[],
   places={...StationScene.sharedPlaces,...(extension?{"23":"gijeikini"}:{})},
   maxX=engine.mainlineAxis(edge+base),detailStart=engine.mainlineAxis(end+base),detailEnd=engine.mainlineAxis(drawEnd+base),
   stationX=engine.mainlineAxis(gijX+base),centerY=origin[1]+2.1;
  function localZ(x){return surfaceZ(toCommon(x,centerY)[0])}
  function location(x){const v=toCommon(x,centerY)[0];return Math.abs(v-gijX)<180?"ギジェイキニ駅（幹線）":v<gijX?"ハヴァレイキ線 マリディア―ギジェイキニ":"ハヴァレイキ線 ギジェイキニ―ティナレイキ"}
  const signalSource=(x0,x1)=>extension&&model.control?(model.control.nearbySignals(toCommon(x0,0)[0],toCommon(x1,0)[0],false)||[]).filter(s=>(s.id.startsWith("CE-")&&s.x>=w.lo&&s.x<=drawEnd||s.urban)).map(s=>({...s,p:s.urban?[...toDetail(s.x,s.y),s.z]:project([s.x,s.y])})):[];
  let frameKey="",raw=[],signalKey="",signalCache=new Map();
  function source(day,t){const k=(model.control?.dispatchRevision?.()||0)+":"+day+":"+t;if(k!==frameKey){frameKey=k;raw=model.dispatch?.plan?.()?model.frame(t,day):w.frame(t,day)}return raw}
  function aspect(day,t,id){const k=(model.control?.dispatchRevision?.()||0)+":"+day+":"+Math.floor(t);if(k!==signalKey){signalKey=k;signalCache=new Map()}if(!signalCache.has(id))signalCache.set(id,model.control.liveAspect?model.control.liveAspect(id,Math.floor(t),model.control.snapshot?model.control.snapshot(day,t).states:source(day,Math.floor(t)),day).aspect:model.control.aspect(id,Math.floor(t)).aspect);return signalCache.get(id)}
  function supply(day,t,x,y){if(!extension||!model.control)return "";const [cx,cy]=toCommon(x,y);if(cx< -base&&y< -205)return "　｜　非電化貨物・保線構内（充電運用未設定）";const q=model.control.liveSupply?.(t,day,cx,cy);return q?"　｜　幹線給電 "+q.district+"　推定 "+Math.round(q.voltage)+" V・"+Math.round(q.kw)+" kW"+(q.ok===false?"（給電限界超過）":""):""}
  const byTrip=new Map(trips.map(t=>[t.id,t])),typeNames={local:"普通",semi:"区間特急",rapid:"急行",airport:"空港急行",limited:"特急"};
  function toState(s,t){
   const trip=byTrip.get(s.tripId),run=model.central.runs.find(r=>r.id===s.tripId),actual=model.dispatch?.plan?.()&&trip?model.actualTrip(trip):null,events=actual?.events||run?.events||trip?.events||[],delay=actual?0:trip?model.operatingDelay?.(trip)||0:0;
   const i=events.findIndex((e,i)=>i<events.length-1&&t>=e.arr*60+delay&&t<events[i+1].arr*60+delay),a=events[Math.max(0,i)],b=events[Math.max(0,i)+1];
   return {...s,mainline:true,physicalUnit:s.unit,kind:s.speed>.1?"run":"dwell",typeName:trip?.name||typeNames[trip?.type]||"幹線",from:a?.name||"マリディア",to:b?.name||"マリディア",delaySeconds:actual?s.delaySeconds||0:delay,actualDeparture:a?a.dep*60+delay:t,actualArrival:b?b.arr*60+delay:t,p:project(s.p),cars:s.cars.map((c,i)=>{const u=c.u,p=project(c.p),q=project([c.p[0]+u[0],c.p[1]+u[1]]),physicalU=[u[0],u[1],q[2]-p[2]];return {...c,p,physicalU,u:q.map((v,i)=>v-p[i]),family:"KLV-9",type:i===0||i===s.cars.length-1?"Mc":"M",flip:i===s.cars.length-1}})};
  }
  // Fill only Maridia's existing central handoff/dwell states, never replace a detailed state.
  function supplement(day,t,states){
   const used=new Set(states.map(s=>s.unit)),extra=[];
   for(const s of source(day,t)){if(s.p[0]<end-2960||s.p[0]>drawEnd||used.has(s.unit)||!s.tripId)continue;extra.push(toState(s,t));used.add(s.unit)}
   return states.concat(extra);
  }
  function outside(day,t,unit){const s=model.frame(t,day).find(q=>q.unit===unit);return s&&!owns(s.p[0])?s:null}
  return {end,edge,owns,toDetail,toCommon,supplement,outside,replayDetail:(day,t,source)=>model.dispatch?.replayDetail?model.dispatch.replayDetail(day,t,source):source(t,day),extension,places,maxX,detailStart,detailEnd,stationX,centerY,tracks,platforms,localZ,location,signalSource,aspect,supply,landscape:x=>model.landscape?.(toCommon(x,centerY)[0],0)};
 },
 sharedArkei(engine,model,design){
  const c=engine?.data.transfer_link?.connection,j=engine?.nodes.get("HV-MZ-J"),w=model?.central;
  if(!c||!j||!w||!design)return null;
  const st=w.stations.find(s=>s.code===c.to_station),from=w.stations.find(s=>s.code===c.from_station);if(!st||!from)return null;
  const base=Math.round(model.spec.chainageKm*1000),station=st.x-base,junction=from.x-base+c.chainage_from_naki_m;
  if(station-junction!==c.distance_before_arkei_central_m)throw Error("Arkei connection chainage mismatch");
  const down=engine.tracks.find(t=>t.id==="HV-D"),up=engine.tracks.find(t=>t.id==="HV-U");if(!down||!up)return null;
  const a=down.points[0][0],b=down.points.at(-1)[0],lo=junction-650,hi=station+600,owns=x=>x>=lo&&x<=hi,
   localX=x=>j[0]+x-junction,commonX=x=>junction+x-j[0],stationX=localX(station),minX=localX(lo),maxX=localX(hi),
   clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),smooth=f=>{f=clamp(f,0,1);return f*f*(3-2*f)};
  function downY(x){x=clamp(x,a,b);let l=0,h=down.points.length-1;while(h-l>1){const m=(h+l)>>1;if(down.points[m][0]<x)l=m;else h=m}const p=down.points[l],q=down.points[h],f=(x-p[0])/(q[0]-p[0]);return p[1]+(q[1]-p[1])*f}
  // Both scenes use increasing chainage and the same lateral orientation.
  // Anchor the offsets on the local down track to retain the existing junction.
  const datum=model.elevation(junction,0);
  function surfaceZ(x){const d=x<a?a-x:x>b?x-b:0;return (model.elevation(commonX(x),0)-datum)*smooth(d/200)}
  const toDetail=(x,y)=>[localX(x),downY(localX(x))+y,surfaceZ(localX(x))],toCommon=(x,y)=>[commonX(x),y-downY(x)];
  const tracks=[];
  function add(id,dir,lane,x0,x1){if(x1<=x0)return;const n=Math.ceil((x1-x0)/5);tracks.push({id,kind:"external",points:Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return toDetail(x,w.laneY(x,dir,lane))})})}
  for(const dir of [1,-1]){
   add("AK-"+dir+"-0-west",dir,0,lo-250,commonX(a));add("AK-"+dir+"-0-east",dir,0,commonX(b),hi+250);
   add("AK-"+dir+"-1",dir,1,lo-250,hi+250);
  }
  const platforms=model.platforms.filter(p=>String(p.id).startsWith(st.code+"-")).map(p=>({...p,x:localX(p.x),y:toDetail(p.x,p.y)[1],length:p.length||model.spec.platformLength||340,z:surfaceZ(localX(p.x))}));
  function car(c,i,s){const p=toDetail(...c.p),q=toDetail(c.p[0]+c.u[0],c.p[1]+c.u[1]),u=q.map((v,j)=>v-p[j]),mag=Math.hypot(...u)||1;return {...c,p,u:u.map(v=>v/mag),family:"KLV-9",type:i===0||i===s.cars.length-1?"Mc":"M",flip:i===s.cars.length-1,panUp:i===1}}
  let key="",raw=[];
  function source(day,t){const k=(model.control?.dispatchRevision?.()||0)+":"+day+":"+t;if(k!==key){key=k;raw=model.dispatch?.plan?.()?model.frame(t,day):w.frame(t,day)}return raw}
  function frame(day,t){return source(day,t).filter(s=>owns(s.p[0])||Math.abs(s.p[0]-lo)<150||Math.abs(s.p[0]-hi)<150).map(s=>({...s,p:toDetail(...s.p),mainline:true,kind:s.speed>.1?"run":"dwell",cars:s.cars.map((c,i)=>car(c,i,s))}))}
  function outside(day,t,unit){const s=model.frame(t,day).find(s=>s.unit===unit);return s&&!owns(s.p[0])?s:null}
  const signalSource=(x0,x1)=>(model.control?.nearbySignals(commonX(x0),commonX(x1),false)||[]).filter(s=>s.id.startsWith("CE-")).map(s=>({...s,p:toDetail(s.x,s.y)}));
  let signalKey="",signalStates=[],signalCache=new Map();
  function aspect(day,t,id){const k=(model.control?.dispatchRevision?.()||0)+":"+day+":"+Math.floor(t);if(k!==signalKey){signalKey=k;signalStates=model.control?.snapshot?model.control.snapshot(day,t).states:source(day,Math.floor(t));signalCache=new Map()}if(!signalCache.has(id))signalCache.set(id,model.control.liveAspect?model.control.liveAspect(id,Math.floor(t),signalStates,day).aspect:model.control.aspect(id,Math.floor(t)).aspect);return signalCache.get(id)}
  function supply(day,t,x,y){if(!model.control)return "";const [cx,cy]=toCommon(x,y),d=model.control.districtAt(cx,cy),q=model.control.liveSupply?.(t,day,cx,cy);return "幹線給電区 "+d.id+(q?"　推定 "+Math.round(q.voltage)+" V・"+Math.round(q.kw)+" kW":"")}
  return {station,junction,stationX,minX,maxX,lo,hi,owns,toDetail,toCommon,surfaceZ,tracks,platforms,frame,outside,signalSource,aspect,supply,design,centerY:x=>downY(x)+2.1,chainage:x=>(commonX(x)+base)/1000,landscape:x=>model.landscape?.(commonX(x),0)};
 }
};if(typeof module!=="undefined")module.exports=StationScene;
