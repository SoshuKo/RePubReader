// Shared stations use a single scene. Adjacent routes bring their own
// tracks, platforms, signals and physical cars into its coordinate system.
const RailSharedPremises=(()=>{
 const approach=2400,straight=360,ramp=740;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=f=>{f=clamp(f,0,1);return f*f*(3-2*f)};
 const radians=d=>d*Math.PI/180;
 const prefix=q=>"SH-"+q.code+"-"+q.other+"-";
 const palette={kirt:"#5754a3",kmrt:"#007f86",coast:"#244ca3",seran:"#bd3434",trunk:"#31834e",tsapa:"#9a7400"};
 const instance=new WeakMap();

 function transform(premise,origin){
  const angle=radians(premise.relDeg),sign=premise.forward|| (Math.cos(angle)<0?-1:1);
  const turn=angle-(sign<0?Math.sign(angle)*Math.PI:0);
  const step=10,transition=[[0,0]];
  for(let a=0;a<ramp;a+=step){
   const [x,y]=transition.at(-1),angle=turn*smooth((a+step/2)/ramp);
   transition.push([x+step*Math.cos(angle),y+step*Math.sin(angle)]);
  }
  function axis(a){
   const d=a*sign,direction=Math.sign(d),beyond=Math.abs(d)-straight;
   if(beyond<=0||premise.join&&d<0)return [d,0,0];
   const n=Math.min(transition.length-2,Math.floor(beyond/step));
   const f=Math.min(1,beyond/step-n);
   const [u,v]=transition[n], [x,y]=transition[n+1];
   const extra=Math.max(0,beyond-ramp);
   return [direction*(straight+u+(x-u)*f+extra*Math.cos(turn)),
    direction*(v+(y-v)*f+extra*Math.sin(turn)),turn*smooth(beyond/ramp)];
  }
  const point=([x,y])=>{
   const d=x-origin[0],offset=y-origin[1],[dx,dy,bearing]=axis(d);
   const widening=premise.junction?Math.max(0,1-Math.max(0,Math.abs(d)-straight)/720):0;
   // Keep the shared through pair at its physical track centres. Moving
   // outwards, give each line's refuge and platform roads their own space.
   const v=(offset+widening*(offset<0?offset*2.5:offset>4.2?(offset-4.2)*2.5:0))*sign;
   const rise=(premise.grade||0)*smooth((Math.abs(d)-straight)/280);
   return [premise.cx+dx-v*Math.sin(bearing),premise.yDown+dy+v*Math.cos(bearing),rise];
  };
  return {point,sign};
 }

 function transformState(state,premise,otherStation,projection){
  const origin=Array.isArray(otherStation)?otherStation:[otherStation,0];
  if(Math.abs(state.p[0]-origin[0])>approach+80)return null;
  const {point,sign}=projection||transform(premise,origin);
  const cars=(state.cars||[]).map(car=>{
   const p=point(car.p),q=point([car.p[0]+(car.u?.[0]??1),car.p[1]+(car.u?.[1]??0)]);
   const u=q.map((v,i)=>v-p[i]),l=Math.hypot(u[0],u[1])||1;
   return {...car,p,u:u.map(v=>v/l)};
  });
  return {...state,p:point(state.p),cars,dir:state.dir?state.dir*sign:state.dir,sharedPremise:premise.other};
 }

 function selectTracks(tracks,min,max,point,lead){
  const result=[];
  for(const source of tracks){
   if(source.otherLine||source.kind==="boundary")continue;
   const parts=[];
   let current=[];
   for(let i=1;i<source.points.length;i++){
    const a=source.points[i-1],b=source.points[i],dx=b[0]-a[0];
    if(Math.max(a[0],b[0])<min||Math.min(a[0],b[0])>max){
     if(current.length>1)parts.push(current);
     current=[];
     continue;
    }
    const range=dx?[(min-a[0])/dx,(max-a[0])/dx]:[0,1];
    const lo=clamp(Math.min(...range),0,1),hi=clamp(Math.max(...range),0,1);
    if(hi<=lo)continue;
    const n=Math.ceil(Math.hypot((hi-lo)*dx,(hi-lo)*(b[1]-a[1]))/16);
    for(let j=current.length?1:0;j<=n;j++){
     const f=lo+(hi-lo)*j/n;
     current.push(point([a[0]+f*dx,a[1]+f*(b[1]-a[1])]));
    }
   }
   if(current.length>1)parts.push(current);
   for(const [i,points] of parts.entries())result.push({...source,
    id:lead+source.id+(i?"-"+i:""),points,shared:true});
  }
  return result;
 }

 function sourceStation(model,key,code){
  const st=model?.stations.find(s=>s.code===code);
  if(!st)return null;
  if(key!=="trunk")return [st.x,0];
  const x=st.x-Math.round(model.spec.chainageKm*1000);
  return [x,(model.stationPositions?.[code]?.[1]??2.1)-2.1];
 }

 function tsapaSource(engine){
  if(!engine?.scene)return null;
  const st=engine.stations.get("0A"),km=st.km;
  const origin=km*1000;
  const convert=([x,y])=>[x-origin,y];
  const axis=Math.min(...st.tracks.map(t=>t.track_center_offset_m));
  const tracks=[];
  for(const edge of engine.edges.values()){
   const points=engine.scene.edgePoints(edge.a,edge.b);
   if(!points||points.every(p=>p[0]<origin-approach)||points.every(p=>p[0]>origin+approach))continue;
   tracks.push({id:edge.id,kind:edge.role==="single_main"?"main":"throat",points:points.map(convert),
    wire:false});
  }
  const platforms=st.tracks.map((t,i)=>({id:t.id,x:0,y:t.track_center_offset_m,
   edgeSide:i?1:-1,length:t.platform_effective_length_m}));
  const poly=(points,f)=>{
   const steps=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
   let d=f*steps.reduce((a,b)=>a+b,0);
   for(const [i,length] of steps.entries()){
    if(!length)continue;
    if(d<=length||i===steps.length-1){
     const a=points[i],b=points[i+1],u=[(b[0]-a[0])/length,(b[1]-a[1])/length];
     return {p:[a[0]+u[0]*d,a[1]+u[1]*d],u};
    }
    d-=length;
   }
   return {p:points[0],u:[1,0]};
  };
  function frame(t,day){
   const states=[];
   for(const s of engine.frame(day%engine.days.length,t)){
    const edge=s.a&&s.b&&Number.isFinite(s.f)&&engine.scene.edgePoints(s.a,s.b);
    const track=engine.scene.points.get(s.track||s.node);
    const dir=s.direction==="up"?-1:1;
    const pose=edge?poly(edge,s.f):track?{p:track,u:[dir,0]}:null;
    if(!pose||Math.abs(pose.p[0]-origin)>approach+100)continue;
    const p=convert(pose.p);
    const formation=engine.formations.get(s.unit);
    const cars=(formation?.carIds||[]).map((id,i)=>{
     const d=(i-(formation.carIds.length-1)/2)*20;
     return {id,p:[p[0]+pose.u[0]*d,p[1]+pose.u[1]*d],u:pose.u,
      family:"KLV-EV1",type:i===0||i===formation.carIds.length-1?"Mc":"M",panUp:!!s.charging};
    });
    states.push({...s,p,cars,dir,status:s.speed>.1?"営業走行":s.kind==="dwell"?"途中停車":"留置"});
   }
   return states;
  }
  return {stations:[{code:"0A",x:0}],tracks,platforms,frame,axis};
 }

 function install(models,tsapaEngine,tsapaDay){
  const sources={...models,tsapa:tsapaSource(tsapaEngine)};
  const raw={};
  for(const [key,model] of Object.entries(sources))if(model)raw[key]=model.frame.bind(model);
  const signalCache=new WeakMap();
  const stationRoutes={};
  for(const [key,model] of Object.entries(models)){
   if(!model?.sharedPremises?.length||instance.has(model))continue;
   const links=[];
   const legacy={
    kirt:/^KI-53-KMRT-[DU]$/,
    kmrt:/^KM-42-SERAN-/,
    coast:/^CB-(05-(HV|KIRT)|0E-(KIRT|SERAN)|0A-TSAPA)/,
    seran:/^SR-(0E-(COAST|KIRT)|42-KMRT|27-HV)/
   }[key];
   for(const track of model.tracks)if(legacy?.test(track.id))track.hiddenInScene=true;
   model.platforms.splice(0,model.platforms.length,...model.platforms.filter(p=>!p.lineColor));
   model.sharedSignals=[];
   model.sharedUnits=new Set();
   for(const premise of model.sharedPremises){
    const other=sources[premise.other],origin=sourceStation(other,premise.other,premise.code);
    if(!origin)continue;
    if(premise.other==="tsapa")origin[1]=other.axis;
    const sharedTrack=premise.code==="53";
    const samePlatform=key==="coast"&&(premise.other==="kirt"||
     premise.code==="05"&&premise.other==="trunk");
    const geometry={...premise,join:sharedTrack,junction:samePlatform,
     ...(samePlatform?{yDown:0,forward:1}:{}),
     grade:sharedTrack?0:(premise.other==="trunk"?15:8)};
    const projection=transform(geometry,origin);
    const samples=[];
    for(let d=-approach;d<=approach;d+=20){
     const p=[origin[0]+d,origin[1]+2.1];
     samples.push({point:projection.point(p),p,d});
    }
    const link={geometry,origin,projection,samples,key:premise.other};
    links.push(link);
    for(const unit of other.allUnits||[])model.sharedUnits.add(unit);
    (stationRoutes[premise.code]??=[]).push({host:key,...link});
    const lo=origin[0]-approach,hi=origin[0]+approach;
    const selected=other.tracks.filter(t=>!t.shared&&(!sharedTrack||
     t.kind==="main"||t.kind==="loop"&&t.id.includes("53")));
    const tracks=selectTracks(selected,lo,hi,projection.point,prefix(geometry));
    if(sharedTrack){
     // The two services share the platform leads at Bilaytsa, then split
     // toward their respective corridors on the far side of the turnout.
     for(const track of tracks){
      const originX=geometry.cx+(track.kind==="loop"?-950:straight);
      const east=track.points.filter(p=>p[0]>=originX);
      if(east.length<2)continue;
      if(track.kind==="loop"){
       // Common western loop is drawn by the host. The first divergence
       // lies beyond the shared platform and grows from its exact centre.
       const start=east.findIndex(p=>p[0]>=geometry.cx+straight);
       if(start>0)track.points=east.slice(start-1);
      }else track.points=east;
      model.tracks.push(track);
     }
    }else{
     if(samePlatform){
      const limits=[[lo,origin[0]-straight],[origin[0]+straight,hi]];
      model.tracks.push(...tracks.filter(t=>t.kind!=="main"));
      for(const [min,max] of limits)model.tracks.push(...selectTracks(
       selected.filter(t=>t.kind==="main"),min,max,projection.point,prefix(geometry)+(min===lo?"W-":"E-")));
     }else model.tracks.push(...tracks);
     for(const p of other.platforms){
      if(p.shared||Math.abs(p.x-origin[0])>240)continue;
      const [x,y,z]=projection.point([p.x,p.y]);
      if(samePlatform&&model.platforms.some(q=>Math.abs(q.x-x)<1&&Math.abs(q.y-y)<.15))continue;
      model.platforms.push({...p,id:prefix(geometry)+p.id,x,y,z,
       edgeSide:(p.edgeSide||1)*projection.sign,lineColor:palette[premise.other],shared:true});
     }
    }
    if(other.control?.nearbySignals&&!sharedTrack){
     for(const signal of other.control.nearbySignals(lo,hi,false)){
      const [x,y,z]=projection.point([signal.x,signal.y]);
      model.sharedSignals.push({...signal,id:prefix(geometry)+signal.id,x,y,z,
       aspect(t,day){
        const entry=signalCache.get(other);
        const sourceDay=premise.other==="trunk"?day%26:day;
        const states=entry?.t===t&&entry.day===sourceDay?entry.states:raw[premise.other](t,sourceDay);
        signalCache.set(other,{t,day:sourceDay,states});
        return other.control.liveAspect?
         other.control.liveAspect(signal.id,t,states,sourceDay).aspect:other.control.aspect(signal.id,t).aspect;
       }});
     }
    }
   }
   model.geometryRevision=(model.geometryRevision||0)+1;
   const own=raw[key];
   model.sceneFrame=(t,day)=>{
    const states=own(t,day),out=[...states],ownUnits=new Set(states.map(s=>s.unit)),trips=new Set(states.map(s=>s.tripId).filter(Boolean));
    const occupied=new Set(states.flatMap(s=>(s.cars||[]).map(c=>c.id)));
    for(const {geometry,origin,projection} of links){
     const sourceDay=geometry.other==="trunk"?day%26:geometry.other==="tsapa"&&tsapaDay?tsapaDay():day;
     for(const s of raw[geometry.other](t,sourceDay)){
      if(ownUnits.has(s.unit)||(s.tripId&&trips.has(s.tripId)))continue;
      const mapped=transformState(s,geometry,origin,projection);
      if(!mapped)continue;
      const cars=mapped.cars.filter(c=>!occupied.has(c.id));
      // A coupled state already contains both parts at their true offsets.
      if(mapped.cars.length&&!cars.length)continue;
      for(const car of cars)occupied.add(car.id);
      out.push({...mapped,cars});ownUnits.add(s.unit);
      if(s.tripId)trips.add(s.tripId);
     }
    }
    return out;
   };
   instance.set(model,links);
  }
  function exit(host,x,y){
   let nearest=null,gap=22;
   for(const routes of Object.values(stationRoutes))for(const link of routes){
    if(link.host!==host||Math.abs(link.geometry.cx-x)>approach)continue;
    for(const {point,p,d} of link.samples){
     if(Math.abs(d)<1050||link.geometry.join&&d<0&&host!=="kmrt")continue;
     const distance=Math.hypot(point[0]-x,point[1]-y);
     if(distance>=gap)continue;
     gap=distance;nearest={key:link.key,p};
    }
   }
   return nearest;
  }
  function chainage(link,x,y){
   let best=link.origin[0],gap=Infinity;
   for(let i=1;i<link.samples.length;i++){
    const a=link.samples[i-1],b=link.samples[i],dx=b.point[0]-a.point[0],dy=b.point[1]-a.point[1];
    const u=clamp(((x-a.point[0])*dx+(y-a.point[1])*dy)/(dx*dx+dy*dy),0,1);
    const d=Math.hypot(x-a.point[0]-u*dx,y-a.point[1]-u*dy);
    if(d<gap){gap=d;best=a.p[0]+u*(b.p[0]-a.p[0]);}
   }
   return best;
  }
  return {stationRoutes,raw,exit,chainage};
 }

 return {install,transform,transformState};
})();
if(typeof module!=="undefined")module.exports=RailSharedPremises;
