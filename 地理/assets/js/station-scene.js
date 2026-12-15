// The existing 3-D model owns the detailed scene of every shared urban location.
const StationScene={
 sharedPlaces:{"20":"M1-0","05":"yila","22":"maridia"},
 // Station identities remain distinct even when the physical scene is shared.
 interchanges:[["20","M1-0"],["05","M1-1"],["27","M2-0"]],
 stationLabel(code,lines){const pair=StationScene.interchanges.find(p=>p.includes(code));if(!pair)return null;const find=id=>{const line=lines.find(l=>l.stations.some(s=>s[2]===id)),s=line?.stations.find(s=>s[2]===id);return s?{code:id,name:s[0],line:id.startsWith("M")?line.name:"幹線"}:null};const own=find(code),other=find(pair.find(id=>id!==code));return own&&other?{own,other}:null},
 select(code,mode,a){
  if(mode==="metro"){if(a.metro1&&/^M1-[0-6]$/.test(code))return {key:"metro1",place:code};if(a.metro2&&/^M2-[0-4]$/.test(code))return {key:"metro2",place:code};return null}
  if(code==="27"&&a.arkei&&a.metro2)return {key:"metro2",place:"arkei"};
  const shared=StationScene.sharedPlaces[code];if(shared&&a.metro1)return {key:"metro1",place:shared};
  if(a.border&&(a.urban&&["20","05"].includes(code)||["30","D0","31","32","33","34"].includes(code)||a.mountain&&["29","2A","2B","2C","2D","2E","2F"].includes(code)||a.central&&["22","23","24","25","26","27","28"].includes(code)))return {key:"border",place:code};
  if(a.rail&&["0A","70","71","72","73","74"].includes(code))return {key:"rail",place:code};
  const local={"29":"radeiki","30":"havareiki","34":"yashaan","D0":"darfley"}[code];return local&&a[local]?{key:local,place:"station"}:null;
 },
 sharedUrban(engine,model,trips){
  if(!model?.urban||!model?.central||!engine?.nodes.has("MD-station"))return null;
  const base=Math.round(model.spec.chainageKm*1000),origin=engine.nodes.get("MD-station"),end=model.urban.end,edge=end+100;
  const toDetail=(x,y)=>[engine.mainlineAxis(x+base),y+origin[1]],toCommon=(x,y)=>[engine.mainlineX(x)-base,y-origin[1]],owns=x=>x<=edge;
  const byTrip=new Map(trips.map(t=>[t.id,t])),typeNames={local:"普通",semi:"区間特急",rapid:"急行",airport:"空港急行",limited:"特急"};
  function toState(s,t){
   const trip=byTrip.get(s.tripId),run=model.central.runs.find(r=>r.id===s.tripId),events=run?.events||trip?.events||[],delay=trip?model.operatingDelay?.(trip)||0:0;
   const i=events.findIndex((e,i)=>i<events.length-1&&t>=e.arr*60+delay&&t<events[i+1].arr*60+delay),a=events[Math.max(0,i)],b=events[Math.max(0,i)+1];
   const project=p=>{const [x,y]=toDetail(...p);return [x,y,engine.mainlineSurface(x)[2]]};
   return {...s,mainline:true,physicalUnit:s.unit,kind:s.speed>.1?"run":"dwell",typeName:trip?.name||typeNames[trip?.type]||"幹線",from:a?.name||"マリディア",to:b?.name||"マリディア",delaySeconds:delay,actualDeparture:a?a.dep*60+delay:t,actualArrival:b?b.arr*60+delay:t,p:project(s.p),cars:s.cars.map((c,i)=>{const u=c.u,physicalU=[u[0],u[1],0],p=project(c.p);return {...c,p,physicalU,u:[engine.mainlineAxis(c.p[0]+base+u[0])-p[0],u[1],0],family:"KLV-9",type:i===0||i===s.cars.length-1?"Mc":"M",flip:i===s.cars.length-1}})};
  }
  // Fill only Maridia's existing central handoff/dwell states, never replace a detailed state.
  function supplement(day,t,states){
   const used=new Set(states.map(s=>s.unit)),extra=[];
   for(const s of model.central.frame(t,day)){if(s.p[0]<end-2960||!owns(s.p[0])||used.has(s.unit)||!s.tripId)continue;extra.push(toState(s,t));used.add(s.unit)}
   return states.concat(extra);
  }
  function outside(day,t,unit){const s=model.frame(t,day).find(q=>q.unit===unit);return s&&!owns(s.p[0])?s:null}
  return {end,edge,owns,toDetail,toCommon,supplement,outside};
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
  // Retain the existing transfer junction datum and exact two running tracks.
  // The central corridor supplies the additional lanes, station and actual trains.
  const datum=model.elevation(junction,0);
  function surfaceZ(x){const d=x<a?a-x:x>b?x-b:0;return (model.elevation(commonX(x),0)-datum)*smooth(d/200)}
  const toDetail=(x,y)=>[localX(x),downY(localX(x))-y,surfaceZ(localX(x))],toCommon=(x,y)=>[commonX(x),downY(x)-y];
  const tracks=[];
  function add(id,dir,lane,x0,x1){if(x1<=x0)return;const n=Math.ceil((x1-x0)/5);tracks.push({id,kind:"external",points:Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return toDetail(x,w.laneY(x,dir,lane))})})}
  for(const dir of [1,-1]){
   add("AK-"+dir+"-0-west",dir,0,lo-250,commonX(a));add("AK-"+dir+"-0-east",dir,0,commonX(b),hi+250);
   add("AK-"+dir+"-1",dir,1,lo-250,hi+250);
  }
  const platforms=model.platforms.filter(p=>String(p.id).startsWith(st.code+"-")).map(p=>({...p,x:localX(p.x),y:downY(localX(p.x))-p.y,edgeSide:-(p.edgeSide||1),length:p.length||model.spec.platformLength||340,z:surfaceZ(localX(p.x))}));
  function car(c,i,s){const p=toDetail(...c.p),q=toDetail(c.p[0]+c.u[0],c.p[1]+c.u[1]),u=q.map((v,j)=>v-p[j]),mag=Math.hypot(...u)||1;return {...c,p,u:u.map(v=>v/mag),family:"KLV-9",type:i===0||i===s.cars.length-1?"Mc":"M",flip:i===s.cars.length-1,panUp:i===1}}
  let key="",raw=[];
  function source(day,t){const k=day+":"+t;if(k!==key){key=k;raw=w.frame(t,day)}return raw}
  function frame(day,t){return source(day,t).filter(s=>owns(s.p[0])||Math.abs(s.p[0]-lo)<150||Math.abs(s.p[0]-hi)<150).map(s=>({...s,p:toDetail(...s.p),mainline:true,kind:s.speed>.1?"run":"dwell",cars:s.cars.map((c,i)=>car(c,i,s))}))}
  function outside(day,t,unit){const s=model.frame(t,day).find(s=>s.unit===unit);return s&&!owns(s.p[0])?s:null}
  const signalSource=(x0,x1)=>(model.control?.nearbySignals(commonX(x0),commonX(x1),false)||[]).filter(s=>s.id.startsWith("CE-")).map(s=>({...s,p:toDetail(s.x,s.y)}));
  let signalKey="",signalStates=[],signalCache=new Map();
  function aspect(day,t,id){const k=day+":"+Math.floor(t);if(k!==signalKey){signalKey=k;signalStates=source(day,Math.floor(t));signalCache=new Map()}if(!signalCache.has(id))signalCache.set(id,model.control.liveAspect?model.control.liveAspect(id,Math.floor(t),signalStates).aspect:model.control.aspect(id,Math.floor(t)).aspect);return signalCache.get(id)}
  function supply(day,t,x,y){if(!model.control)return "";const [cx,cy]=toCommon(x,y),d=model.control.districtAt(cx,cy),q=model.control.liveSupply?.(t,day,cx,cy);return "幹線給電区 "+d.id+(q?"　推定 "+Math.round(q.voltage)+" V・"+Math.round(q.kw)+" kW":"")}
  return {station,junction,stationX,minX,maxX,lo,hi,owns,toDetail,toCommon,surfaceZ,tracks,platforms,frame,outside,signalSource,aspect,supply,design,centerY:x=>downY(x)-2.1,chainage:x=>(commonX(x)+base)/1000};
 }
};if(typeof module!=="undefined")module.exports=StationScene;
