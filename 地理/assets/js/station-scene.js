// The existing 3-D model owns the detailed scene of every shared urban location.
const StationScene={
 sharedPlaces:{"20":"M1-0","05":"yila","22":"maridia"},
 select(code,mode,a){
  if(mode==="metro"){if(a.metro1&&/^M1-[0-6]$/.test(code))return {key:"metro1",place:code};if(a.metro2&&/^M2-[0-4]$/.test(code))return {key:"metro2",place:code};return null}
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
 }
};if(typeof module!=="undefined")module.exports=StationScene;
