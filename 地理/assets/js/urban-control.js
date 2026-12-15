function extendUrbanControl(old,model,mainline,engine,vehicle){
 const u=model.urban,base=Math.round(model.spec.chainageKm*1000),originY=engine.nodes.get("MD-station")[1],blocks=[],signals=[],byId=new Map(),reservationMap=new Map(),groups=[],half=vehicle.length_m*vehicle.cars_per_unit/2;
 for(const q of mainline.reservations){if(!reservationMap.has(q.key))reservationMap.set(q.key,[]);reservationMap.get(q.key).push(q)}
 const stop=v=>v*2+v*v/(2*(vehicle.brake_m_s2-.02*9.81)),speed=d=>{const b=vehicle.brake_m_s2-.02*9.81;return Math.max(0,-2*b+Math.sqrt(4*b*b+2*b*d))*3.6};
 for(const [key,path] of Object.entries(mainline.paths)){
  const [seg,dir]=key.split(":"),n=Math.ceil(path.length/500),group=[];
  for(let i=0;i<n;i++){
   const a=engine.sample(path,i*path.length/n).p,b=engine.sample(path,(i+1)*path.length/n).p,id="UR-"+seg.replace(",","-")+"-"+dir+"-"+i;
   const q={id,entry:a[0]-base,exit:b[0]-base,y:a[1]-originY,dir:dir==="down"?1:-1,length:path.length/n,index:i,group,reservations:(reservationMap.get(key+":"+i)||[]).slice().sort((a,b)=>a.start-b.start),path};
   group.push(q);byId.set(id,q);if(q.entry<=u.seam){blocks.push(q);signals.push({id,x:q.entry,y:q.y+(q.dir>0?-2.4:2.4),dir:q.dir,branch:false})}
  }groups.push(group);
 }
 // Exact track lateral coordinate from existing physical path, not straight interpolation across the bridge curves.
 function laneY(b,x){const ps=b.path.points,d=b.dir;let l=0,h=ps.length-1;while(h-l>1){const m=(l+h)>>1;if(d*(ps[m][0]-base-x)<0)l=m;else h=m}const a=ps[l],c=ps[h],f=Math.max(0,Math.min(1,(x+base-a[0])/(c[0]-a[0]||1)));return a[1]+(c[1]-a[1])*f-originY}
 function occupied(b,t,states){if(b.reservations.some(r=>r.start<=t&&t<r.end))return true;return !!states?.some(s=>s.cars?.some(c=>c.p[0]+10>Math.min(b.entry,b.exit)&&c.p[0]-10<Math.max(b.entry,b.exit)&&Math.abs(c.p[1]-laneY(b,c.p[0]))<1.5))}
 function aspect(id,t,states){const b=byId.get(id);if(!b)return states?old.liveAspect(id,t,states):old.aspect(id,t);let distance=0;for(let j=b.index;j<Math.min(b.group.length,b.index+6);j++){const q=b.group[j];if(occupied(q,t,states))break;distance+=q.length}if(!distance)return {aspect:"red",permitted:0,reason:"閉塞占有"};return {aspect:distance>=stop(vehicle.max_speed_kmh/3.6)+500?"green":"yellow",permitted:Math.min(vehicle.max_speed_kmh,speed(distance)),reason:"既存閉塞予約・実在線"}}
 // Bound the power envelope using each existing trip's reservation interval per district.
 const count=Math.ceil((u.seam-u.start)/2500),districts=Array.from({length:count},(_,i)=>{const start=u.start+(u.seam-u.start)*i/count,end=u.start+(u.seam-u.start)*(i+1)/count;return {id:"UR-"+String(i+1).padStart(2,"0"),line:"HV",start,end,center:(start+end)/2,unitKw:3000}});
 const peakPerTrain=mainline.report.peakPower/.9+120;
 for(const d of districts){const ranges=new Map();for(const b of blocks){if(Math.min(b.entry,b.exit)>=d.end||Math.max(b.entry,b.exit)<=d.start)continue;for(const r of b.reservations){const q=ranges.get(r.id)||[Infinity,-Infinity];q[0]=Math.min(q[0],r.start);q[1]=Math.max(q[1],r.end);ranges.set(r.id,q)}}let active=0,max=0;for(const [t,n] of [...ranges.values()].flatMap(([a,b])=>[[a,1],[b,-1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])){active+=n;max=Math.max(active,max)}d.concurrent=max;
  // Triport has 20 existing parking roads; conservatively allow auxiliaries and two simultaneous shunts.
  d.peakKw=max*peakPerTrain+(d.start===u.start?20*120+2*1000:2*120);d.designKw=Math.ceil(d.peakKw*1.25/100)*100;d.units=Math.ceil(d.designKw/d.unitKw)+1;d.installedKw=d.units*d.unitKw;d.nMinusOneKw=(d.units-1)*d.unitKw;d.worstVoltage=old.voltageAt(d,d.designKw);if(!d.worstVoltage.ok)throw Error("Urban voltage "+d.id+" "+d.worstVoltage.voltage)}
 const districtFor=x=>districts[Math.max(0,Math.min(count-1,Math.floor((x-u.start)/(u.seam-u.start)*count)))];
 let cacheKey="",loads=new Map();function liveSupply(t,day,x,y){if(x>=u.seam)return old.liveSupply(t,day,x,y);const key=day+":"+Math.floor(t);if(key!==cacheKey){cacheKey=key;loads=new Map();const now=Math.floor(t),prev=new Map(model.frame(Math.max(0,now-1),day).map(s=>[s.unit,s]));for(const s of model.frame(now,day)){if(s.p[0]>=u.seam)continue;const v=s.speed/3.6,p=prev.get(s.unit),a=p?Math.max(-vehicle.brake_m_s2,Math.min(vehicle.accel_m_s2,v-p.speed/3.6)):0,g=p&&Math.abs(s.p[0]-p.p[0])>.01?(model.elevation(s.p[0],s.p[1])-model.elevation(p.p[0],p.p[1]))/Math.abs(s.p[0]-p.p[0]):0,kw=Math.max(0,vehicle.loaded_mass_t*(a+9.81*(.003+g))*v)/.9+120,d=districtFor(s.p[0]);loads.set(d.id,(loads.get(d.id)||0)+kw)}}const d=districtFor(x),kw=loads.get(d.id)||0;return {district:d.id,kw,...old.voltageAt(d,kw)}}
 return {...old,blocks:old.blocks.concat(blocks),signals:old.signals.concat(signals),districts:old.districts.concat(districts),aspect:(id,t)=>aspect(id,t),liveAspect:(id,t,states)=>aspect(id,t,states),districtAt:(x,y)=>x<u.seam?districtFor(x):old.districtAt(x,y),liveSupply,nearbySignals:(lo,hi,branch)=>old.nearbySignals(lo,hi,branch).concat(branch?[]:signals.filter(s=>s.x>=lo&&s.x<=hi)),nearSubstations:(lo,hi,branch)=>old.nearSubstations(lo,hi,branch).concat(branch?[]:districts.filter(d=>d.center>=lo&&d.center<=hi).map(d=>({...d,x:d.center,y:u.center(d.center)+28}))),urban:{blocks,signals,districts,groups,peakPerTrain,laneY}};
}
const UrbanControl={extend:extendUrbanControl};if(typeof module!=="undefined")module.exports=UrbanControl;
