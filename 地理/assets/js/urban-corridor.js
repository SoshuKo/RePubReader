function extendUrban(old,network,trips,fleet,mainline,engine){
 const base=Math.round(old.spec.chainageKm*1000),md=engine.nodes.get("MD-station"),mdX=engine.mainlineX(md[0]),start=-base,end=mdX-base,seam=end-3000,step=10,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),shift=p=>[engine.mainlineX(p[0])-base,p[1]-md[1]],rawX=x=>engine.mainlineAxis(x+base);
 const stations=network.lines.find(l=>l.name==="ハヴァレイキ線").stations.slice(0,2).map(([name,,code],i)=>({name,code,x:i*5000}));
 const traces=[[[410,233],[413,231],[416,231],[419,232],[422,232],[425,233],[428,234],[431,237],[434,240],[437,243],[440,246],[443,249],[445,252],[447,255],[449,258],[451,261],[452,262]],[[452,262],[455,259],[458,261],[461,263],[464,266],[467,268],[470,270],[473,273],[476,276],[477,277]]],marks=[start,start+5000,end];
 const paths=traces.map(ps=>{const cum=[0];for(let i=1;i<ps.length;i++)cum.push(cum.at(-1)+dist(ps[i],ps[i-1]));return {ps,cum,len:cum.at(-1)}});
 function map(x){if(x>=end)return old.alignment.mainMap(x);const i=x<marks[1]?0:1,q=paths[i],d=(x-marks[i])/(marks[i+1]-marks[i])*q.len;let j=1;while(j<q.cum.length-1&&q.cum[j]<d)j++;const a=q.ps[j-1],b=q.ps[j],f=(d-q.cum[j-1])/(q.cum[j]-q.cum[j-1]);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
 const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]),mix=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f,smooth=v=>{const u=clamp(v,0,1);return u*u*(3-2*u)},bearing=x=>angle(map(x-1800),map(x+1800)),angles=marks.map(bearing);
 function heading(x){if(x>=seam)return old.alignment.mainHeading(x);let a=bearing(x);for(let i=0;i<2;i++){const d=Math.abs(x-marks[i]);if(d<3300)a=mix(angles[i],a,smooth((d-1200)/2100))}return mix(old.alignment.mainHeading(seam),a,smooth((seam-x)/3000))}
 const origin=start-1800,count=Math.ceil((seam-origin)/step),table=[old.alignment.world(seam,0)];for(let i=1;i<=count;i++){const a=heading(seam-(i-.5)*step),p=table.at(-1);table.push([p[0]-step*Math.cos(a),p[1]-step*Math.sin(a)])}
 function world(x,y=0){if(x>=seam)return old.alignment.world(x,y);const z=clamp((seam-x)/step,0,count),i=Math.min(count-1,Math.floor(z)),f=z-i,a=table[i],b=table[i+1],theta=heading(x);return [a[0]+(b[0]-a[0])*f-Math.sin(theta)*y,a[1]+(b[1]-a[1])*f+Math.cos(theta)*y]}
 const surface=x=>{const q=engine.mainlineSurface(clamp(rawX(x),0,md[0]));return q||[0,-47.3,8]},center=x=>surface(x)[1]-md[1]+2.1,railHeight=x=>surface(x)[2];
 function mapPoint(x,y=0){if(x>=end)return old.alignment.mapPoint(x,y);const p=map(x),a=bearing(x),off=(y-center(x))/old.alignment.mapScale;return [p[0]-Math.sin(a)*off,p[1]+Math.cos(a)*off]}
 function nearestMap(p){let best=old.alignment.nearestMap(p);for(let j=0;j<paths.length;j++){const q=paths[j];for(let i=1;i<q.ps.length;i++){const a=q.ps[i-1],b=q.ps[i],dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1),d=Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);if(d<best.d){const x=marks[j]+(marks[j+1]-marks[j])*(q.cum[i-1]+u*(q.cum[i]-q.cum[i-1]))/q.len;best={d,x,y:center(x),branch:false}}}}return best}
 const a=old.alignment,alignment={...a,traces:[...traces,...a.traces],marks:[...marks.slice(0,-1),...a.marks],world,mapPoint,mainMap:map,nearestMap,mainHeading:heading,stationMap:{...a.stationMap,...Object.fromEntries(stations.map((s,i)=>[s.code,traces[i][0]]))},bounds:{...a.bounds,minX:Math.min(a.bounds.minX,410),minY:Math.min(a.bounds.minY,231)}};
 const tracks=old.tracks.slice(),platforms=old.platforms.slice(),roads=old.roads.slice(),nodes={...old.nodes},stationPositions={};
 // Reuse the already-designed western track geometry, not a second independent railway.
 for(const t of engine.tracks.filter(t=>/^(HV-|HTP-|MD-main-)/.test(t.id))){
  let points=t.points.map(shift);if(t.id.startsWith("MD-main-")){const y=points[0][1];points=[points[0],[seam,y]]}else if(points.some(p=>p[0]>seam))continue;
  const id=t.id.startsWith("MD-main-")?"UR-"+t.id:t.id;tracks.push({id,kind:t.kind==="external"?(t.id.startsWith("HV-")?"main":"throat"):t.kind==="yard_throat"?"throat":t.kind,points});
  if(t.kind==="storage"&&engine.nodes.has(t.id)){roads.push({id});nodes[id]=shift(engine.nodes.get(t.id))}
 }
 for(const [i,st] of stations.entries()){const x=st.x-base,key=i===0?"HV-TP":"HV-YL";stationPositions[st.code]=[x,center(x)];for(const j of [1,2]){const t=engine.tracks.find(t=>t.id===key+"-P"+j);platforms.push({id:t.id,x,y:shift(t.points[0])[1],edgeSide:j===1?-1:1,length:120})}}
 function convert(s,day){const unit=s.tripId?fleet.unitFor(day,s.tripId):s.unit;if(!unit)return null;return {...s,unit,p:shift(s.p),status:s.transferStatus||s.status||(s.speed>.1?"営業走行":"途中停車"),track:s.track||(s.p[0]<5000?"タネイ連絡鉄道橋":"イラー中央〜マリディア"),cars:s.cars.map((c,i)=>{const u=c.physicalU||c.u,l=Math.hypot(u[0],u[1])||1,sign=u[0]<0?-1:1;return {...c,id:unit+"-"+(i+1),p:shift(c.p),u:[sign*u[0]/l,sign*u[1]/l]}})}}
 function urbanFrame(t,day=0){return mainline.frame(t,day).concat(mainline.triportService?.frame(t,day)||[]).filter(s=>shift(s.p)[0]<end-2960).map(s=>convert(s,day)).filter(Boolean)}
 function frame(t,day=0){const current=old.frame(t,day),used=new Set(current.map(s=>s.unit));return current.concat(urbanFrame(t,day).filter(s=>!used.has(s.unit)))}
 let cacheKey="",cache=[];const job=new Map(fleet.jobs.map(j=>[j.id,j]));
 function maridiaArrival(trip){
  const recovery=mainline.maridiaRecovery?.get(trip.id);
  if(!recovery)return trip;
  const last=trip.events.at(-1),minutes=recovery/60;
  return {...trip,events:trip.events.slice(0,-1).concat({...last,arr:last.arr-minutes,dep:last.dep-minutes})};
 }
 function mapPosition(day,t,trip){const j=job.get(trip.id),m=(t-(j?.delay||0))/60,e=maridiaArrival(trip).events,i=e.findIndex((v,i)=>i<e.length-1&&m>=v.arr&&m<e[i+1].arr);if(m>=e.at(-1).arr&&e!==trip.events)return null;if(i>=0&&["20","05","22"].includes(e[i].code)&&["20","05","22"].includes(e[i+1].code)){const key=day+":"+t;if(cacheKey!==key){cacheKey=key;cache=frame(t,day)}const s=cache.find(v=>v.tripId===trip.id);if(s){const p=map(clamp(s.p[0],start,end)),a=e[i],b=e[i+1];return {x:p[0],y:p[1],from:a.name,to:b.name,at:m<a.dep?a.name:undefined,next:e.slice(i+1).find(v=>v.stop)?.name,unit:s.unit,speed:s.speed}}}return old.mapPosition(day,t,trip)}
 const elevation=(x,y=0)=>x>=seam?old.elevation(x,y):railHeight(x)+old.elevation(seam,0)-railHeight(seam),landscape=(x,y=0)=>x>=seam?old.landscape(x,y):x>=start+800&&x<=start+2600?"bridge":marks.slice(0,2).some(m=>Math.abs(x-m)<450)?"station":"valley";
 return {...old,stations:[...stations,...old.stations],tracks,platforms,roads,nodes,stationPositions,alignment,frame,mapPosition,maridiaArrival,elevation,landscape,urban:{start,end,seam,center,railHeight,frame:urbanFrame,bridge:[start+800,start+2600],bridgeDepth:engine.data.bridge.deck_depth_m,bridgeWidth:engine.data.bridge.deck_width_m}};
}
const UrbanCorridor={extend:extendUrban};if(typeof module!=="undefined")module.exports=UrbanCorridor;
