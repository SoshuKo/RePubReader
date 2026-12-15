// Metro Line 1 scheduled physical formations and continuous track geometry.
function createMetro1(data,trips,options){
 "use strict";
 options=options||{};
 const D=data.line,S={...data.schedule,yardMoves:data.schedule.moves,initial_reserves:Object.keys(data.schedule.reserves),reserve_tracks:data.schedule.reserves},L=data.vehicle.length_over_couplers_mm/1000,N=data.vehicle.cars_per_unit,half=N*L/2,stations=new Map(D.stations.map(s=>[s.id,s])),nodes=new Map(),tracks=[],byTrip=new Map(),roles=new Map(),stationPath=new Map(),byRole=new Map(),yardPaths=new Map(),total=D.length_m;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,f)=>a+(b-a)*f;
 const vp=D.vertical_profile,vpSlopes=vp.slice(1).map((q,i)=>(q[1]-vp[i][1])/(q[0]-vp[i][0]));function elevation(x){const p=vp;let lo=0,hi=p.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(x>p[m][0])lo=m;else hi=m-1}const i=lo;let z=lerp(p[i][1],p[i+1][1],(x-p[i][0])/(p[i+1][0]-p[i][0])),h=D.vertical_curve_length_m/2;for(let j=Math.max(1,i);j<=Math.min(p.length-2,i+1);j++){const q=x-p[j][0];if(Math.abs(q)<h)z+=(vpSlopes[j]-vpSlopes[j-1])*(Math.max(0,q+h)**2/(4*h)-Math.max(q,0))}return z}
 const pt=(x,y,z=elevation(x))=>[x,y,z],cosine=f=>(1-Math.cos(Math.PI*clamp(f,0,1)))/2;
 function line(a,b){return [a,b]}
 function curve(a,b){const n=Math.max(2,Math.ceil(Math.abs(b[0]-a[0])/3));return Array.from({length:n+1},(_,i)=>{const f=i/n,x=lerp(a[0],b[0],f);return pt(x,lerp(a[1],b[1],cosine(f)),elevation(x))})}
 function join(...parts){return parts.flatMap((p,i)=>i?p.slice(1):p)}
 function path(points){const cum=[0];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];cum.push(cum[i-1]+Math.sqrt(dx*dx+dy*dy+dz*dz))}return {points,cum,length:cum.at(-1)}}
 function sample(p,d){let i=1;if(d<0)i=1;else if(d>=p.length)i=p.points.length-1;else{let lo=1,hi=p.cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(p.cum[m]<d)lo=m+1;else hi=m}i=lo}
  const a=p.points[i-1],b=p.points[i],len=p.cum[i]-p.cum[i-1],f=(d-p.cum[i-1])/len;return {p:[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)],u:[(b[0]-a[0])/len,(b[1]-a[1])/len,(b[2]-a[2])/len]}}
 function register(id,p,kind){tracks.push({id,kind,points:p});return p}
 for(const s of D.stations){for(let i=0;i<s.track_count;i++)nodes.set(s.id+"-P"+(i+1),pt(s.chainage_m,s.track_offsets_m[i]));}
 const trackIds=s=>Array.from({length:s.track_count},(_,i)=>s.id+"-P"+(i+1));
 const mainY=(x,y)=>y+5.2*(1-cosine((x-3350)/600));
 for(const [dir,y] of [["down",-2.1],["up",2.1]]){register("main-"+dir,Array.from({length:Math.ceil((total-440)/5)+1},(_,i)=>pt(220+(total-440)*i/Math.ceil((total-440)/5),mainY(220+(total-440)*i/Math.ceil((total-440)/5),y))),"main");}
 for(const terminal of [D.stations[0],D.stations.at(-1)]){
  const x=terminal.chainage_m,sign=x===0?1:-1;
  for(const id of trackIds(terminal)){const a=nodes.get(id),y=a[1];
   register(id,line(pt(x-85,y),pt(x+85,y)),"platform");
   for(const mainY of [-2.1,2.1])register(id+"-"+mainY,curve(pt(x+sign*85,y),pt(x+sign*220,mainY+(x===0?5.2:0))),"throat");
  }
 }
 function running(from,to,dir){const key=from+"|"+to+"|"+dir;if(stationPath.has(key))return stationPath.get(key);
  const a=nodes.get(from),b=nodes.get(to),sign=Math.sign(b[0]-a[0]),y=dir==="down"?-2.1:2.1;
  const parts=[],start= a[0]===0||a[0]===total,end=b[0]===0||b[0]===total;
  const left=start?pt(a[0]+sign*220,mainY(a[0]+sign*220,y)):a,right=end?pt(b[0]-sign*220,mainY(b[0]-sign*220,y)):b;
  if(start)parts.push(line(a,pt(a[0]+sign*85,a[1])),curve(pt(a[0]+sign*85,a[1]),left));
  const mid=Array.from({length:Math.ceil(Math.abs(right[0]-left[0])/5)+1},(_,i)=>{const x=lerp(left[0],right[0],i/Math.ceil(Math.abs(right[0]-left[0])/5));return pt(x,mainY(x,y))});
  parts.push(mid);if(end)parts.push(curve(right,pt(b[0]-sign*85,b[1])),line(pt(b[0]-sign*85,b[1]),b));
  const p=path(join(...parts));stationPath.set(key,p);return p;
 }
 const yardInfo=[];
 for(const site of data.sites){const terminal=stations.get(site.terminal),x=terminal.chainage_m,sign=x===0?-1:1,throat=pt(x+sign*220,0),fan=pt(throat[0]+sign*site.lead_length_m,0),endX=fan[0]+sign*220,ids=[...Array.from({length:site.storage_tracks},(_,i)=>site.id+"-S"+(i+1)),...Array.from({length:site.inspection_tracks},(_,i)=>site.id+"-I"+(i+1)),...Array.from({length:site.wash_tracks},(_,i)=>site.id+"-W"+(i+1))];
  register(site.id+"-lead",line(throat,fan),"yard");nodes.set(site.id+"-J",throat);nodes.set(site.id+"-F",fan);
  for(const id of trackIds(terminal)){const a=nodes.get(id);register(id+"-outer",curve(pt(x+sign*85,a[1]),throat),"yard_throat")}
  for(let i=0;i<ids.length;i++){const id=ids[i],y=(i-(ids.length-1)/2)*6,a=pt(endX,y),b=pt(endX+sign*site.track_effective_length_m,y);nodes.set(id,pt((a[0]+b[0])/2,y));register(id+"-fan",curve(fan,a),"yard_throat");register(id,line(a,b),id.includes("-I")?"inspection":id.includes("-W")?"wash":"storage");
   for(const p of trackIds(terminal)){const q=nodes.get(p),pp=path(join(line(q,pt(x+sign*85,q[1])),curve(pt(x+sign*85,q[1]),throat),line(throat,fan),curve(fan,a),line(a,nodes.get(id))));yardPaths.set(p+"|"+id,pp);yardPaths.set(id+"|"+p,path(pp.points.slice().reverse()))}
  }
  yardInfo.push({id:site.id,x,sign,fan,endX,ids,center:pt(endX+sign*70,0)});
 }
 // Shared four-track deck, with independent mainline rails.
 const hz=x=>{const p=data.bridge.mainline.vertical_profile;let i=0;while(i<p.length-2&&x>p[i+1][0])i++;let z=lerp(p[i][1],p[i+1][1],(x-p[i][0])/(p[i+1][0]-p[i][0])),h=50;for(let j=1;j<p.length-1;j++){const q=x-p[j][0];if(Math.abs(q)<h){const g0=(p[j][1]-p[j-1][1])/(p[j][0]-p[j-1][0]),g1=(p[j+1][1]-p[j][1])/(p[j+1][0]-p[j][0]);z+=(g1-g0)*(Math.max(0,q+h)**2/(4*h)-Math.max(q,0))}}return z};
 for(const [i,y] of data.bridge.mainline.track_offsets_m.entries()){const points=Array.from({length:1001},(_,i)=>{const x=i*5;return [x,y-42*cosine((x-3350)/1650)-40*(1-cosine(x/800)),hz(x)]});register("HV-bridge-"+i,points,"external");register("HV-TP-P"+(i+1),[[-80,points[0][1],8],points[0]],"external");register("HV-YL-P"+(i+1),[points.at(-1),[5080,points.at(-1)[1],4]],"external");}
 // Daley transfer: outward from the yard into the mainline, with independent elevation.
 const tr=data.transfer_link,dl=yardInfo[1],y=66,inner=pt(dl.fan[0]+300,y),junction=pt(inner[0]+440,y);
 nodes.set("DL-YARD",dl.fan);nodes.set("DL-TH",inner);nodes.set("DL-TL-J",junction);
 register("DL-transfer-access",curve(dl.fan,inner),"transfer");register("DL-TH",line(inner,pt(inner[0]-180,y)),"transfer");
 for(const [i,id] of ["DL-T1","DL-T2","DL-TB"].entries()){const yy=y+(i-1)*6,a=pt(inner[0]+100,yy),b=pt(a[0]+180,yy);nodes.set(id,pt((a[0]+b[0])/2,yy));register(id+"-west",curve(inner,a),"transfer");register(id,line(a,b),"transfer");register(id+"-east",curve(b,junction),"transfer")}
 function transferZ(k){const p=tr.vertical_profile;let i=0;while(i<p.length-2&&k>p[i+1][0])i++;let z=lerp(p[i][1],p[i+1][1],(k-p[i][0])/(p[i+1][0]-p[i][0])),h=tr.vertical_curve_length_m/2;for(let j=1;j<p.length-1;j++){const q=k-p[j][0];if(Math.abs(q)<h){const g0=(p[j][1]-p[j-1][1])/(p[j][0]-p[j-1][0]),g1=(p[j+1][1]-p[j][1])/(p[j+1][0]-p[j][0]);z+=(g1-g0)*(Math.max(0,q+h)**2/(4*h)-Math.max(q,0))}}return z}
 const at=k=>[junction[0]+tr.length_m-k,y,transferZ(k)],hv=at(0);nodes.set("HV-DL-J",hv);nodes.set("TL-P",at(tr.portal_chainage_m));nodes.set("TL-B",at(2200));
 for(let i=1;i<tr.vertical_profile.length;i++){const a=tr.vertical_profile[i-1][0],b=tr.vertical_profile[i][0],n=Math.ceil((b-a)/5);register("M1-TL-"+i,Array.from({length:n+1},(_,j)=>at(lerp(a,b,j/n))),"transfer")}
 const surf=(a,b)=>Array.from({length:Math.ceil(Math.abs(b[0]-a[0])/3)+1},(_,i)=>{const f=i/Math.ceil(Math.abs(b[0]-a[0])/3);return [lerp(a[0],b[0],f),lerp(a[1],b[1],cosine(f)),5]});
 const mainAt=(x,off)=>[x,y+off+10*cosine((hv[0]-x)/230),5];
 for(const [id,off] of [["HV-D",0],["HV-U",4.2]])register(id,Array.from({length:147},(_,i)=>mainAt(hv[0]-230+i*5,off)),"external");
 // The observation axis unfolds two independent routes. Mainline engineering
 // chainage is calibrated separately, preserving 8 km from Yila to the junction.
 const axisStart=5080,axisEnd=hv[0]-230,axisRatio=(tr.connection.chainage_from_yila_m-80-230)/(axisEnd-axisStart);
 const mainlineX=x=>x<=axisStart?x:x<=axisEnd?axisStart+(x-axisStart)*axisRatio:axisStart+(axisEnd-axisStart)*axisRatio+x-axisEnd;
 const mainlineAxis=x=>x<=axisStart?x:x<=mainlineX(axisEnd)?axisStart+(x-axisStart)/axisRatio:axisEnd+x-mainlineX(axisEnd);
 for(const [i,id] of ["HV-D","HV-U"].entries()){const a=tracks.find(t=>t.id==="HV-YL-P"+(i+1)).points.at(-1),b=tracks.find(t=>t.id===id).points[0],n=Math.ceil((b[0]-a[0])/10);register("HV-YL-LINK-"+i,Array.from({length:n+1},(_,j)=>{const x=lerp(a[0],b[0],j/n);return [x,lerp(a[1],b[1],cosine((x-15440)/(b[0]-15440))),lerp(a[2],b[2],cosine((x-a[0])/(b[0]-a[0]))) ]}),"external")}
 const mainlineSurface=x=>{if(x<0)return null;const ids=x<5000?["HV-bridge-0","HV-bridge-1"]:x<=axisStart?["HV-YL-P1","HV-YL-P2"]:x<=axisEnd?["HV-YL-LINK-0","HV-YL-LINK-1"]:x<=hv[0]+500?["HV-D","HV-U"]:["MD-main-HV-D","MD-main-HV-U"];const p=tracks.find(t=>t.id===ids[0])?.points;if(!p)return null;let lo=0,hi=p.length-1;while(hi-lo>1){const k=(lo+hi)>>1;if(p[k][0]<x)lo=k;else hi=k}const a=p[lo],b=p[hi],f=clamp((x-a[0])/(b[0]-a[0]),0,1);return [x,lerp(a[1],b[1],f),lerp(a[2],b[2],f)]};
 const r0=[hv[0]+110,y-5,5],r1=[hv[0]+310,y-5,5];register("HV-DL-R",line(r0,r1),"external");nodes.set("HV-DL-R",[hv[0]+210,y-5,5]);register("HV-reception",surf(hv,r0),"external");register("HV-reception-east",surf(r1,mainAt(hv[0]+410,0)),"external");register("HV-crossover",surf(hv,mainAt(hv[0]+100,4.2)),"external");
 function profile(distance,T,a,b,max){const k=1/a+1/b,disc=T*T-2*k*distance;if(disc<0)throw Error("Insufficient time");const v=2*distance/(T+Math.sqrt(disc));if(v*3.6>max+1e-6)throw Error("Speed limit");return {distance,T,a,b,v,ta:v/a,tb:v/b}}
 function travel(p,t){t=clamp(t,0,p.T);if(t<p.ta)return [p.a*t*t/2,p.a*t];if(t>p.T-p.tb){const r=p.T-t;return [p.distance-p.b*r*r/2,p.b*r]}return [p.v*(t-p.ta/2),p.v]}
 const tripMap=new Map(trips.filter(t=>t.line===D.name).map(t=>[t.id,t]));
 function add(actions,a){const prev=actions.at(-1);if(prev&&a.start<prev.end-1e-6)throw Error("Overlapping actions");actions.push(a)}
 const stationary=(start,end,node,kind,extra={})=>({start,end,node,kind,...extra});
 const moving=(start,end,p,kind,extra={})=>({start,end,path:p,kind,profile:profile(p.length,end-start,kind==="run"?1:.5,kind==="run"?10/9:.6,kind==="run"?D.max_speed_kmh:20),...extra});
 for(const u of S.units){
  const actions=[],moves=S.yardMoves.filter(m=>m.unit===u.id),first=moves[0],last=moves.at(-1);
  add(actions,stationary(0,first.start*60,first.from,"storage"));add(actions,moving(first.start*60,first.end*60,yardPaths.get(first.from+"|"+first.to),"shunt",{from:first.from,to:first.to,site:first.site}));
  for(const h of u.history){const t=tripMap.get(h.id);if(!t)throw Error("Missing trip "+h.id);const es=t.events,dir=h.from==="M1-0"?"down":"up",track=e=>e.code===h.from?h.tracks.departure:e.code===h.to?h.tracks.arrival:e.code+"-P"+(dir==="down"?1:2);
   const prev=actions.at(-1);if(prev.end<h.dep*60)add(actions,stationary(prev.end,h.dep*60,h.tracks.departure,"turn",{station:h.from}));
   for(let i=0;i<es.length-1;i++){const a=es[i],b=es[i+1],from=track(a),to=track(b);add(actions,moving(a.dep*60,b.arr*60,running(from,to,dir),"run",{tripId:h.id,dir,from,to,stationFrom:a.code,stationTo:b.code}));if(b.dep>b.arr)add(actions,stationary(b.arr*60,b.dep*60,to,"dwell",{tripId:h.id,dir,station:b.code}))}
   byTrip.set(h.id,u.id);
  }
  add(actions,stationary(actions.at(-1).end,last.start*60,last.from,"turn",{station:u.history.at(-1).to}));
  add(actions,moving(last.start*60,last.end*60,yardPaths.get(last.from+"|"+last.to),"shunt",{from:last.from,to:last.to,site:last.site}));add(actions,stationary(last.end*60,86400,last.to,"storage"));
  byRole.set(u.id,actions);roles.set(u.id,u.id);
 }
 for(const id of S.initial_reserves){byRole.set(id,[stationary(0,86400,S.reserve_tracks[id],"reserve")]);roles.set(id,id)}
 // Mainline continuation and Maridia general depot (local engineering axis).
 const md=data.maridia_depot;if(md){
 const x=hv[0]+md.mainline_chainage_from_transfer_junction_m,station=hv[0]+md.mainline_extension_to_maridia_m,zz=md.rail_elevation_m,Y=y;
 const p=(x,y)=>[x,y,zz],from=hv[0]+500;
 for(const [id,off] of [["HV-D",0],["HV-U",4.2]])register("MD-main-"+id,[p(from,Y+off),p(x,Y+off),p(station,Y+off),p(station+130,Y+off)],"external");
 const j=p(x,Y),fan=p(x+md.lead_m,24),entry=p(x+140,Y-5),h=p(x+20,66);
 nodes.set("MD-J",j);nodes.set("MD-F",fan);nodes.set("MD-H",surf(j,fan)[7]);nodes.set("MD-station",p(station,Y));
 register("MD-access",surf(j,fan),"external");register("MD-crossover",surf(p(x-130,Y+4.2),j),"external");// MD-access doubles as the headshunt; no duplicate rail on the storage fan.
 const specs=[...Array.from({length:md.reception_tracks},(_,i)=>["MD-R"+(i+1),md.reception_length_m,"storage"]),...Array.from({length:md.storage_tracks},(_,i)=>["MD-S"+(i+1),md.storage_length_m,"storage"]),...Array.from({length:md.inspection_tracks},(_,i)=>["MD-I"+(i+1),md.inspection_length_m,"inspection"]),["MD-W1",md.wash_length_m,"wash"],...Array.from({length:md.locomotive_tracks},(_,i)=>["MD-L"+(i+1),md.locomotive_length_m,"storage"])];
 for(const [i,[id,len,kind]] of specs.entries()){const yy=-24+i*6,a=p(fan[0]+300,yy),b=p(a[0]+len,yy);register(id+"-fan",surf(fan,a),"yard_throat");register(id,line(a,b),kind);nodes.set(id,p((a[0]+b[0])/2,yy))}
 // East-side double-ended access for the two overnight revenue roads.
 const exit=p(station-1380,-9),split=p(station-650,48);
 for(const id of ["MD-S1","MD-S2"]){const a=tracks.find(t=>t.id===id).points.at(-1);register(id+"-east",surf(a,exit),"yard_throat")}
 register("MD-east-lead",surf(exit,split),"external");
 register("MD-east-down",surf(split,p(station-250,Y)),"external");
 register("MD-east-up",surf(split,p(station-180,Y+4.2)),"external");
 // Electrified turnback siding on the north side of the east lead.
 const turnback=p(station-980,57),buffer=p(station-1160,57);
 register("MD-T1",[buffer,turnback],"storage");
 register("MD-T1-east",surf(turnback,split),"yard_throat");
 nodes.set("MD-T1",p(station-1070,57));
 nodes.set("MD-east-split",split);
 nodes.set("MD-center",p(fan[0]+420,18));
 }
 // Mainline yard on the island, separate from the metro depot.
 const htp=data.triport_mainline_depot;if(htp){
  const z=htp.rail_elevation_m,p=(x,y)=>[x,y,z],down=tracks.find(t=>t.id==="HV-TP-P1").points[0],up=tracks.find(t=>t.id==="HV-TP-P2").points[0],merge=p(-220,down[1]),tap=i=>p(-300-48*i,-65-6*i);
  function curve(a,b,s0,s1){const dx=b[0]-a[0],n=Math.ceil(Math.abs(dx)/2);return Array.from({length:n+1},(_,i)=>{const t=i/n,h=t*t*(3-2*t),y=a[1]+(b[1]-a[1])*h+s0*dx*t*(1-t)**2-s1*dx*t*t*(1-t);return p(lerp(a[0],b[0],t),y)})}
  register("HTP-down",line(down,merge),"external");register("HTP-up",curve(up,merge,0,0),"external");
  register("HTP-lead",curve(merge,tap(0),0,.125),"external");nodes.set("HTP-throat",merge);
  for(let i=0;i<htp.storage_tracks;i++){const id="HTP-S"+String(i+1).padStart(2,"0"),a=tap(i),b=p(a[0]-96,a[1]-6),c=p(b[0]-htp.track_length_m,b[1]);
   if(i<htp.storage_tracks-1)register("HTP-ladder-"+(i+1),line(a,tap(i+1)),"yard_throat");
   register(id+"-branch",curve(a,b,.125,0),"yard_throat");register(id,line(b,c),"storage");nodes.set(id,p((b[0]+c[0])/2,b[1]));
  }
  nodes.set("HTP-center",p(-850,-115));
 }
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
 return {data,tracks,nodes,byRole,byTrip,dayMaps,frame,blockStates,position,elevation,sample,yardInfo,cycleDays:dayMaps.length,transferZ,mainY,mainlineElevation:hz,mainlineX,mainlineAxis,mainlineSurface};
}
const Metro1Operation={create:createMetro1};
if(typeof module!=='undefined')module.exports=Metro1Operation;
