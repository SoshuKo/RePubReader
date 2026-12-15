// Metro Line 2 scheduled physical formations and continuous track geometry.
function createMetro2(data,trips,options){
 "use strict";
 options=options||{};
 const D=data.line,S=data.schedule,L=data.vehicle.length_over_couplers_mm/1000,N=data.vehicle.cars_per_unit,half=N*L/2,stations=new Map(D.stations.map(s=>[s.id,s])),nodes=new Map(),tracks=[],byTrip=new Map(),roles=new Map(),stationPath=new Map(),byRole=new Map(),yardPaths=new Map(),total=D.length_m;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,f)=>a+(b-a)*f;
 function elevation(x){const p=D.vertical_profile;let i=0;while(i<p.length-2&&x>p[i+1][0])i++;let z=lerp(p[i][1],p[i+1][1],(x-p[i][0])/(p[i+1][0]-p[i][0])),h=D.vertical_curve_length_m/2;for(let j=Math.max(1,i);j<=Math.min(p.length-2,i+1);j++){const q=x-p[j][0];if(Math.abs(q)<h){const g0=(p[j][1]-p[j-1][1])/(p[j][0]-p[j-1][0]),g1=(p[j+1][1]-p[j][1])/(p[j+1][0]-p[j][0]);z+=(g1-g0)*(Math.max(0,q+h)**2/(4*h)-Math.max(q,0))}}return z}
 const pt=(x,y,z=elevation(x))=>[x,y,z],cosine=f=>(1-Math.cos(Math.PI*clamp(f,0,1)))/2;
 function line(a,b){return [a,b]}
 function curve(a,b){const n=Math.max(2,Math.ceil(Math.abs(b[0]-a[0])/3));return Array.from({length:n+1},(_,i)=>{const f=i/n,x=lerp(a[0],b[0],f);return pt(x,lerp(a[1],b[1],cosine(f)),elevation(x))})}
 function join(...parts){return parts.flatMap((p,i)=>i?p.slice(1):p)}
 function path(points){const cum=[0];for(let i=1;i<points.length;i++)cum.push(cum[i-1]+Math.hypot(...points[i].map((v,j)=>v-points[i-1][j])));return {points,cum,length:cum.at(-1)}}
 function sample(p,d){let i=1;if(d<0)i=1;else if(d>=p.length)i=p.points.length-1;else{let lo=1,hi=p.cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(p.cum[m]<d)lo=m+1;else hi=m}i=lo}
  const a=p.points[i-1],b=p.points[i],len=p.cum[i]-p.cum[i-1],f=(d-p.cum[i-1])/len;return {p:a.map((v,j)=>lerp(v,b[j],f)),u:b.map((v,j)=>(v-a[j])/len)}}
 function register(id,p,kind){tracks.push({id,kind,points:p});return p}
 for(const s of D.stations)for(let i=0;i<s.track_ids.length;i++)nodes.set(s.track_ids[i],pt(s.chainage_m,s.track_offsets_m[i]));
 for(const [dir,y] of [["down",-2.1],["up",2.1]]){register("main-"+dir,Array.from({length:Math.ceil((total-440)/5)+1},(_,i)=>pt(220+(total-440)*i/Math.ceil((total-440)/5),y)),"main");}
 for(const terminal of [D.stations[0],D.stations.at(-1)]){
  const x=terminal.chainage_m,sign=x===0?1:-1;
  for(const id of terminal.track_ids){const a=nodes.get(id),y=a[1];
   register(id,line(pt(x-85,y),pt(x+85,y)),"platform");
   for(const mainY of [-2.1,2.1])register(id+"-"+mainY,curve(pt(x+sign*85,y),pt(x+sign*220,mainY)),"throat");
  }
 }
 function running(from,to,dir){const key=from+"|"+to+"|"+dir;if(stationPath.has(key))return stationPath.get(key);
  const a=nodes.get(from),b=nodes.get(to),sign=Math.sign(b[0]-a[0]),y=dir==="down"?-2.1:2.1;
  const parts=[],start= a[0]===0||a[0]===total,end=b[0]===0||b[0]===total;
  const left=start?pt(a[0]+sign*220,y):a,right=end?pt(b[0]-sign*220,y):b;
  if(start)parts.push(line(a,pt(a[0]+sign*85,a[1])),curve(pt(a[0]+sign*85,a[1]),left));
  const mid=Array.from({length:Math.ceil(Math.abs(right[0]-left[0])/5)+1},(_,i,arr)=>pt(lerp(left[0],right[0],i/Math.ceil(Math.abs(right[0]-left[0])/5)),y));
  parts.push(mid);if(end)parts.push(curve(right,pt(b[0]-sign*85,b[1])),line(pt(b[0]-sign*85,b[1]),b));
  const p=path(join(...parts));stationPath.set(key,p);return p;
 }
 const yardInfo=[];
 for(const site of data.sites){const terminal=stations.get(site.terminal),x=terminal.chainage_m,sign=x===0?-1:1,throat=pt(x+sign*220,0),fan=pt(throat[0]+sign*site.lead_length_m,0),endX=fan[0]+sign*220,ids=[...Array.from({length:site.storage_tracks},(_,i)=>site.id+"-S"+(i+1)),...Array.from({length:site.inspection_tracks},(_,i)=>site.id+"-I"+(i+1)),...Array.from({length:site.wash_tracks},(_,i)=>site.id+"-W"+(i+1))];
  register(site.id+"-lead",line(throat,fan),"yard");nodes.set(site.id+"-J",throat);nodes.set(site.id+"-F",fan);
  for(const id of terminal.track_ids){const a=nodes.get(id);register(id+"-outer",curve(pt(x+sign*85,a[1]),throat),"yard_throat")}
  for(let i=0;i<ids.length;i++){const id=ids[i],y=(i-(ids.length-1)/2)*6,a=pt(endX,y),b=pt(endX+sign*site.track_effective_length_m,y);nodes.set(id,pt((a[0]+b[0])/2,y));register(id+"-fan",curve(fan,a),"yard_throat");register(id,line(a,b),id.includes("-I")?"inspection":id.includes("-W")?"wash":"storage");
   for(const p of terminal.track_ids){const q=nodes.get(p),pp=path(join(line(q,pt(x+sign*85,q[1])),curve(pt(x+sign*85,q[1]),throat),line(throat,fan),curve(fan,a),line(a,nodes.get(id))));yardPaths.set(p+"|"+id,pp);yardPaths.set(id+"|"+p,path(pp.points.slice().reverse()))}
  }
  yardInfo.push({id:site.id,x,sign,fan,endX,ids,center:pt(endX+sign*70,0)});
 }
 // The non-revenue branch has its own station-side junction and tracks.
 // Its horizontal coordinates are a locally defined engineering alignment.
 const tr=data.transfer_link;
 if(tr){const y=66,mz=yardInfo[0],inner=pt(mz.fan[0]-300,y),outer=pt(inner[0]-180-200,y),junction=pt(outer[0]-160,y),z0=-stations.get("M2-0").rail_depth_m;
  nodes.set("MZ-YARD",mz.fan);nodes.set("MZ-TH",inner);nodes.set("MZ-TL-J",junction);
  register("MZ-transfer-access",curve(mz.fan,inner),"transfer");register("MZ-TH",line(inner,pt(inner[0]+180,y)),"transfer");
  for(const [i,id] of ["MZ-T1","MZ-T2","MZ-TB"].entries()){const yy=y+(i-1)*6,a=pt(inner[0]-100,yy),b=pt(a[0]-180,yy);nodes.set(id,pt((a[0]+b[0])/2,yy));register(id+"-east",curve(inner,a),"transfer");register(id,line(a,b),"transfer");register(id+"-west",curve(b,junction),"transfer")}
  const tz=k=>{const p=tr.vertical_profile;let i=0;while(i<p.length-2&&k>p[i+1][0])i++;let z=lerp(p[i][1],p[i+1][1],(k-p[i][0])/(p[i+1][0]-p[i][0])),h=tr.vertical_curve_length_m/2;for(let j=Math.max(1,i);j<=Math.min(p.length-2,i+1);j++){const q=k-p[j][0];if(Math.abs(q)<h){const g0=(p[j][1]-p[j-1][1])/(p[j][0]-p[j-1][0]),g1=(p[j+1][1]-p[j][1])/(p[j+1][0]-p[j][0]);z+=(g1-g0)*(Math.max(0,q+h)**2/(4*h)-Math.max(q,0))}}return z};const at=k=>[junction[0]-(tr.length_m-k),y,tz(k)];const pts=tr.vertical_profile.map(([k])=>at(k));for(const [i,id] of ["HV-MZ-J","TL-P","TL-B","MZ-TL-J"].entries())nodes.set(id,pts[i]);
  for(let i=1;i<pts.length;i++){const a=tr.vertical_profile[i-1][0],b=tr.vertical_profile[i][0],n=Math.ceil((b-a)/5);register("M2-TL-"+i,Array.from({length:n+1},(_,j)=>at(lerp(a,b,j/n))),"transfer");}
  const hv=pts[0],downOffset=-4.2,upOffset=0;
  const mainAt=(x,off)=>[x,y+off-20*cosine((x-hv[0])/230),0];
  // Mainline chainage increases to the east. The down track is on its left,
  // and the existing reception and transfer junction connects to the up track.
  for(const [id,off] of [["HV-D",downOffset],["HV-U",upOffset]]){
   register(id,Array.from({length:147},(_,i)=>mainAt(hv[0]-500+i*5,off)),"external");
   nodes.set(id,mainAt(hv[0],off));
  }
  const receptionWest=[hv[0]-310,y+5,0],receptionEast=[hv[0]-110,y+5,0];
  register("HV-MZ-R",line(receptionWest,receptionEast),"external");
  nodes.set("HV-MZ-R",[hv[0]-210,y+5,0]);
  const surfaceCurve=(a,b)=>{
   const count=Math.ceil(Math.abs(b[0]-a[0])/3);
   return Array.from({length:count+1},(_,i)=>[lerp(a[0],b[0],i/count),lerp(a[1],b[1],cosine(i/count)),0]);
  };
  register("HV-reception-west",surfaceCurve(mainAt(hv[0]-410,upOffset),receptionWest),"external");
  register("HV-crossover",surfaceCurve(mainAt(hv[0]-65,downOffset),hv),"external");
  register("HV-reception",surfaceCurve(receptionEast,hv),"external");
 }
 function profile(distance,T,a,b,max){const k=1/a+1/b,disc=T*T-2*k*distance;if(disc<0)throw Error("Insufficient time");const v=2*distance/(T+Math.sqrt(disc));if(v*3.6>max+1e-6)throw Error("Speed limit");return {distance,T,a,b,v,ta:v/a,tb:v/b}}
 function travel(p,t){t=clamp(t,0,p.T);if(t<p.ta)return [p.a*t*t/2,p.a*t];if(t>p.T-p.tb){const r=p.T-t;return [p.distance-p.b*r*r/2,p.b*r]}return [p.v*(t-p.ta/2),p.v]}
 const tripMap=new Map(trips.filter(t=>t.line===D.name).map(t=>[t.id,t]));
 function add(actions,a){const prev=actions.at(-1);if(prev&&a.start<prev.end-1e-6)throw Error("Overlapping actions");actions.push(a)}
 const stationary=(start,end,node,kind,extra={})=>({start,end,node,kind,...extra});
 const moving=(start,end,p,kind,extra={})=>({start,end,path:p,kind,profile:profile(p.length,end-start,kind==="run"?1:.5,kind==="run"?10/9:.6,kind==="run"?D.max_speed_kmh:20),...extra});
 for(const u of S.units){
  const actions=[],moves=S.yardMoves.filter(m=>m.unit===u.id),first=moves[0],last=moves.at(-1);
  add(actions,stationary(0,first.start*60,first.from,"storage"));add(actions,moving(first.start*60,first.end*60,yardPaths.get(first.from+"|"+first.to),"shunt",{from:first.from,to:first.to,site:first.site}));
  for(const h of u.history){const t=tripMap.get(h.id);if(!t)throw Error("Missing trip "+h.id);const es=t.events,dir=h.from==="M2-0"?"down":"up",track=e=>e.code===h.from?h.tracks.departure:e.code===h.to?h.tracks.arrival:e.code+"-P"+(dir==="down"?1:2);
   const prev=actions.at(-1);if(prev.end<h.dep*60)add(actions,stationary(prev.end,h.dep*60,h.tracks.departure,"turn",{station:h.from}));
   for(let i=0;i<es.length-1;i++){const a=es[i],b=es[i+1],from=track(a),to=track(b);add(actions,moving(a.dep*60,b.arr*60,running(from,to,dir),"run",{tripId:h.id,dir,from,to,stationFrom:a.code,stationTo:b.code}));if(b.dep>b.arr)add(actions,stationary(b.arr*60,b.dep*60,to,"dwell",{tripId:h.id,dir,station:b.code}))}
   byTrip.set(h.id,u.id);
  }
  add(actions,stationary(actions.at(-1).end,last.start*60,last.from,"turn",{station:u.history.at(-1).to}));
  add(actions,moving(last.start*60,last.end*60,yardPaths.get(last.from+"|"+last.to),"shunt",{from:last.from,to:last.to,site:last.site}));add(actions,stationary(last.end*60,86400,last.to,"storage"));
  byRole.set(u.id,actions);roles.set(u.id,u.id);
 }
 for(const id of S.initial_reserves){byRole.set(id,[stationary(0,86400,S.reserve_tracks[id],"reserve")]);roles.set(id,id)}
 // Preserve route order and compute departure lower bounds before running.
 const incident=options.incident||null,actualEvents=new Map(),routeLocks=[],dispatchReport={affectedTrips:0,maxDelaySeconds:0,heldMovements:0};
 if(incident){
  if(!Number.isInteger(incident.seconds)||incident.seconds<1||incident.seconds>300)throw Error("Incident range");
  const moves=[],links=[],bySegment=new Map(),byPlatform=new Map(),byThroat=new Map(),byYard=new Map(),addTo=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
  const constraint=(a,b,offset,reason)=>{if(a!==b)links.push({a,b,offset,reason})};
  const terminal=id=>id?.startsWith("M2-0-")||id?.startsWith("M2-4-");
  for(const [role,aa] of byRole){let previous=null;for(let i=0;i<aa.length;i++){const a=aa[i];if(!a.path)continue;
    const v={a,role,i,planned:a.start,start:a.start,duration:a.end-a.start,reason:""};moves.push(v);
    if(previous){const gap=a.start-previous.a.end,minimum=a.kind==="run"&&previous.a.kind==="run"&&a.tripId!==previous.a.tripId?D.signaling.minimum_turn_min*60:gap;
     constraint(previous,v,previous.duration+minimum,"折返し・停車時間");
     const node=a.from;if(node&&previous.a.to===node&&node.startsWith("M2-"))addTo(byPlatform,node,{arr:previous,dep:v,begin:previous.a.end-60,end:a.start+60});
    }
    if(a.kind==="run"){
     addTo(bySegment,a.stationFrom+"|"+a.stationTo,v);
     if(terminal(a.from))addTo(byThroat,a.stationFrom,{v,type:"dep",track:+a.from.at(-1),lo:-5,hi:60});
     if(terminal(a.to))addTo(byThroat,a.stationTo,{v,type:"arr",track:+a.to.at(-1),lo:v.duration-60,hi:v.duration-6});
    }else addTo(byYard,a.site,v);
    previous=v;
  }}
  for(const list of [...bySegment.values(),...byYard.values()]){list.sort((a,b)=>a.planned-b.planned);for(let i=1;i<list.length;i++)constraint(list[i-1],list[i],list[i-1].duration+(list[i].a.kind==="run"?30:0),"先行列車・進路待ち")}
  for(const list of byPlatform.values()){list.sort((a,b)=>a.begin-b.begin);for(let i=1;i<list.length;i++){const a=list[i-1],b=list[i];constraint(a.dep,b.arr,120-b.arr.duration,"到着番線待ち")}}
  for(const [id,list] of byThroat){list.sort((a,b)=>a.v.planned+a.lo-b.v.planned-b.lo);for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j],dep=a.type==="dep"?a:b,arr=a.type==="arr"?a:b,independent=a.type!==b.type&&(id==="M2-0"?dep.track<arr.track:dep.track>arr.track);
   if(!independent)constraint(a.v,b.v,a.hi-b.lo,"終端進路待ち");
  }}
  for(const l of links)if(l.b.planned<l.a.planned+l.offset)throw Error("Baseline route conflict "+l.reason+" "+l.a.a.from+" "+l.b.a.from);
  const target=moves.find(v=>v.a.tripId===incident.tripId&&v.a.stationFrom===incident.station);
  if(!target)throw Error("Unknown incident");
  target.start+=incident.seconds;target.reason="車両点検";
  for(let i=0;i<=moves.length;i++){let changed=false;for(const l of links){const t=l.a.start+l.offset;if(t>l.b.start){l.b.start=t;l.b.reason=l.reason;changed=true}}if(!changed)break;if(i===moves.length)throw Error("Route dependency cycle")}
  for(const l of links)if(l.b.start<l.a.start+l.offset)throw Error("Unresolved reservation");
  for(const v of moves){v.actual={...v.a,start:v.start,end:v.start+v.duration,delaySeconds:v.start-v.planned,waitReason:v.reason};if(v.start>v.planned)dispatchReport.heldMovements++}
  for(const [role,aa] of byRole){const ms=moves.filter(v=>v.role===role);if(!ms.length)continue;const out=[];
   for(let j=0;j<ms.length;j++){const v=ms[j],prev=ms[j-1],old=aa[v.i-1],start=prev?prev.actual.end:0;
    if(start>v.start)throw Error("Movement overlap");
    if(start<v.start){const sameTrip=prev?.a.tripId&&prev.a.tripId===v.a.tripId,delayed=v.start>v.planned;
     out.push({...old,start,end:v.start,node:v.a.from,kind:sameTrip?"dwell":old.kind,tripId:sameTrip?v.a.tripId:null,dir:sameTrip?v.a.dir:null,station:sameTrip?v.a.stationFrom:old.station,delaySeconds:Math.max(0,start-(old?.start||0)),holdFrom:Math.max(start,v.planned),waitReason:delayed?v.reason:null});
    }
    out.push(v.actual);
   }
   const last=ms.at(-1).actual;if(last.end>=86400)throw Error("Overnight recovery not possible");out.push({...aa.at(-1),start:last.end});byRole.set(role,out);
  }
  for(const v of moves){if(v.a.kind!=="run")continue;const a=v.actual;let ev=actualEvents.get(a.tripId);if(!ev){ev=tripMap.get(a.tripId).events.map(x=>({...x}));actualEvents.set(a.tripId,ev)}const from=ev.find(x=>x.code===a.stationFrom),to=ev.find(x=>x.code===a.stationTo);from.dep=a.start/60;to.arr=a.end/60;if(from===ev[0])from.arr=from.dep;if(to===ev.at(-1))to.dep=to.arr}
  for(const [id,ev] of actualEvents){const orig=tripMap.get(id).events,delay=Math.max(...ev.map((e,i)=>Math.max(e.arr-orig[i].arr,e.dep-orig[i].dep)*60));if(delay>1e-6)dispatchReport.affectedTrips++;dispatchReport.maxDelaySeconds=Math.max(dispatchReport.maxDelaySeconds,delay)}
  for(const [id,list] of byThroat)for(const l of list)routeLocks.push({terminal:id,track:l.track,type:l.type,role:l.v.role,start:l.v.start+l.lo,end:l.v.start+l.hi});
 }
 function actualTrip(trip){const events=actualEvents.get(trip.id);return events?{...trip,events}:trip}
 const dayMaps=[new Map(roles)];let cur=dayMaps[0];for(let i=1;i<=504;i++){const next=new Map();for(const [role,unit] of cur)next.set(S.next_day_role[role]||role,unit);if([...next].every(([k,v])=>dayMaps[0].get(k)===v))break;dayMaps.push(next);cur=next}
 const dayMap=day=>dayMaps[((day%dayMaps.length)+dayMaps.length)%dayMaps.length];
 function active(actions,t){let lo=0,hi=actions.length-1;while(lo<hi){const m=(lo+hi)>>1;if(actions[m].end<=t)lo=m+1;else hi=m}return actions[lo]}
 let cachedDay=null,cachedTime=null,cachedFrame=null;
 function frame(day,t){t=clamp(t,0,86399.999999);if(cachedDay===day&&cachedTime===t)return cachedFrame;cachedDay=day;cachedTime=t;return cachedFrame=[...dayMap(day)].map(([role,unit])=>{const a=active(byRole.get(role),t),q=a.path?travel(a.profile,t-a.start):[0,0],center=a.path?sample(a.path,q[0]):{p:nodes.get(a.node),u:[1,0,0]},cars=Array.from({length:N},(_,i)=>{const off=(i-(N-1)/2)*L,sign=center.u[0]<0?-1:1,k=a.path?sample(a.path,q[0]+off*sign):{p:[center.p[0]+off,center.p[1],center.p[2]],u:[1,0,0]};if(k.u[0]<0)k.u=k.u.map(v=>-v);return {id:unit+"-"+(i+1),type:i===0||i===N-1?"Tc":"M",flip:i===N-1,p:k.p,u:k.u}});
   return {unit,role,kind:a.kind,tripId:a.tripId||null,dir:a.dir||null,station:a.station||null,stationFrom:a.stationFrom||null,stationTo:a.stationTo||null,node:a.node||null,from:a.from||null,to:a.to||null,p:center.p,speed:q[1]*3.6,cars,action:a,delaySeconds:a.path?(a.delaySeconds||0):Math.max(a.delaySeconds||0,a.holdFrom!==undefined?t-a.holdFrom:0),waitReason:!a.path&&a.holdFrom!==undefined&&t>=a.holdFrom?a.waitReason:null,progress:a.path?q[0]/a.path.length:0}
  })}
 function blockStates(states){const occupied=new Map();for(const s of states){if(s.kind!=="run"&&s.kind!=="dwell")continue;for(const c of s.cars){const x=c.p[0];if(x+L/2<220||x-L/2>total-220)continue;for(const b of [Math.floor(Math.max(220,x-L/2)/500),Math.floor(Math.min(total-220,x+L/2)/500)]){if(b<0||b>=total/500)continue;const key=s.dir+":"+b;if(occupied.has(key)&&occupied.get(key)!==s.unit)throw Error("Block overlap "+key);occupied.set(key,s.unit)}}}
  return ["down","up"].flatMap(dir=>Array.from({length:total/500},(_,i)=>{const next=i+(dir==="down"?1:-1),next2=next+(dir==="down"?1:-1),unit=occupied.get(dir+":"+i);return {dir,index:i,start:Math.max(220,i*500),end:Math.min(total-220,(i+1)*500),unit:unit||null,aspect:unit?"stop":occupied.has(dir+":"+next)?"caution":"proceed",next2}}))
 }
 function position(day,t,trip){const s=frame(day,t).find(s=>s.tripId===trip.id);if(!s)return null;const a=trip.events.find(e=>e.code===s.stationFrom),b=trip.events.find(e=>e.code===s.stationTo),dwell=trip.events.find(e=>e.code===s.station);
  const xy=dwell?dwell.xy:a&&b?[lerp(a.xy[0],b.xy[0],s.progress),lerp(a.xy[1],b.xy[1],s.progress)]:null;if(!xy)return null;
  return {x:xy[0],y:xy[1]+(s.dir==="down"?-5:5),speed:s.speed,unit:s.unit,delaySeconds:s.delaySeconds,waitReason:s.waitReason,at:dwell?.name,from:a?.name,to:b?.name,next:b?.name}
 }
 return {data,tracks,nodes,byRole,byTrip,dayMaps,frame,blockStates,position,elevation,sample,yardInfo,cycleDays:dayMaps.length,actualTrip,dispatchReport,routeLocks,incident};
}
const Metro2Operation={create:createMetro2};
if(typeof module!=='undefined')module.exports=Metro2Operation;
