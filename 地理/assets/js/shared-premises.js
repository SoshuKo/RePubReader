// Shared stations use a single scene. Adjacent routes bring their own
// tracks, platforms, signals and physical cars into its coordinate system.
const RailSharedPremises=(()=>{
 const approach=3400;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=f=>{f=clamp(f,0,1);return f*f*(3-2*f)};
 const radians=d=>d*Math.PI/180;
 const prefix=q=>"SH-"+q.code+"-"+q.other+"-";
 const palette={kirt:"#5754a3",kmrt:"#007f86",coast:"#244ca3",seran:"#bd3434",trunk:"#31834e",tsapa:"#9a7400"};
 const instance=new WeakMap();

 function transform(premise,origin){
  const straight=premise.straight??440,ramp=premise.ramp??820;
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
   const v=offset*sign;
   const distance=premise.raiseSide?d*sign*premise.raiseSide:Math.abs(d);
   const crest=premise.riseStart?1420:1140;
   const rise=(premise.grade||0)*smooth((distance-(premise.riseStart??260))/(premise.riseLength??610))*
    (1-smooth((distance-crest)/620));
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
    const n=Math.max(1,Math.ceil(Math.hypot((hi-lo)*dx,(hi-lo)*(b[1]-a[1]))/8));
    const start=point([a[0]+lo*dx,a[1]+lo*(b[1]-a[1])]);
    if(current.length&&Math.hypot(start[0]-current.at(-1)[0],start[1]-current.at(-1)[1])>.001){
     if(current.length>1)parts.push(current);
     current=[];
    }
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

 function tsapaSource(engine,wholeLine=false){
  if(!engine?.scene)return null;
  const st=engine.stations.get("0A"),km=st.km;
  const origin=km*1000;
  const convert=([x,y])=>[x-origin,y];
  const axis=Math.min(...st.tracks.map(t=>t.track_center_offset_m));
  const tracks=[];
  for(const edge of engine.edges.values()){
   const points=engine.scene.edgePoints(edge.a,edge.b);
   if(!points||!wholeLine&&(points.every(p=>p[0]<origin-approach)||points.every(p=>p[0]>origin+approach)))continue;
   const bufferAt=edge.a.endsWith("-B")?"start":edge.b.endsWith("-B")?"end":undefined;
   tracks.push({id:edge.id,kind:edge.role==="single_main"?"main":"throat",points:points.map(convert),
    wire:false,bufferAt});
  }
  const locations=wholeLine?[...engine.stations.values()]:[st];
  const platforms=locations.flatMap(s=>s.tracks.map((t,i)=>({id:t.id,x:s.km*1000-origin,y:t.track_center_offset_m,
   edgeSide:i?1:-1,length:t.platform_effective_length_m})));
  const poly=(points,f)=>{
   const steps=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
   const total=steps.reduce((a,b)=>a+b,0);
   let d=f*total;
   for(const [i,length] of steps.entries()){
    if(!length)continue;
    if(d<=length||i===steps.length-1){
     const a=points[i],b=points[i+1],u=[(b[0]-a[0])/length,(b[1]-a[1])/length];
     return {p:[a[0]+u[0]*d,a[1]+u[1]*d],u,length:total};
    }
    d-=length;
   }
   return {p:points[0],u:[1,0]};
  };
  function frame(t,day){
   const states=[];
   day%=engine.days.length;
   for(const s of engine.frame(day,t)){
    const edge=s.a&&s.b&&Number.isFinite(s.f)&&engine.scene.edgePoints(s.a,s.b);
    const track=engine.scene.points.get(s.track||s.node);
    const dir=s.direction==="up"?-1:1;
    const pose=edge?poly(edge,s.f):track?{p:track,u:[dir,0]}:null;
    if(!pose||!wholeLine&&Math.abs(pose.p[0]-origin)>approach+100)continue;
    const p=convert(pose.p),direction=pose.u[0]<0?-1:1;
    const action=edge&&engine.plan?.(day)?.byUnit.get(s.unit)?.find(a=>t>=a.actualStart&&t<a.actualEnd);
    const sourceTime=action&&action.start+t-action.actualStart;
    const path=action?.kind==="run"?action.path:action?.kind==="shunt"?
     action.plan.find(q=>sourceTime>=q.start&&sourceTime<=q.end)?.path:null;
    const span=path?.spans.find(q=>q.a===s.a&&q.b===s.b);
    const formation=engine.formations.get(s.unit);
    const cars=(formation?.carIds||[]).map((id,i)=>{
     const d=(i-(formation.carIds.length-1)/2)*20;
     let car=edge?poly(edge,s.f+d*direction/pose.length):{p:[pose.p[0]+d,pose.p[1]],u:[1,0]};
     if(span){
      const m=span.start+(span.end-span.start)*s.f+d*direction;
      const target=path.spans.find(q=>m<=q.end)||path.spans.at(-1);
      const points=engine.scene.edgePoints(target.a,target.b);
      if(points)car=poly(points,(m-target.start)/(target.end-target.start));
     }
     return {id,p:convert(car.p),u:car.u.map(v=>v*direction),flip:i===formation.carIds.length-1,
      family:"KLV-EV1",type:i===0||i===formation.carIds.length-1?"Mc":"M",panUp:!!s.charging};
    });
    states.push({...s,p,cars,dir,status:s.speed>.1?"営業走行":s.kind==="dwell"?"途中停車":"留置"});
   }
   return states;
  }
  const area=engine.scene.yardAreas.find(q=>q.id==="D");
  const depot=area&&{
   outline:[[area.min,area.y0],[area.max,area.y0],[area.max,area.y1],[area.min,area.y1]].map(convert),
   roads:area.site.tracks.map(r=>{
    const [x,y]=convert(engine.scene.points.get(r.id));
    return {...r,x,y};
   })};
  return {stations:locations.map(s=>({code:s.id,name:s.name,x:s.km*1000-origin,xy:s.map_xy})),
   tracks,platforms,frame,axis,depot,allUnits:[...engine.formations.keys()]};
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
    kmrt:/^KM-(42-SERAN-|53-KIRT-[DU]$)/,
    coast:/^CB-(05-(HV|KIRT)|0E-(KIRT|SERAN)|0A-TSAPA)/,
    seran:/^SR-(0E-(COAST|KIRT)|42-KMRT|27-HV)/
   }[key];
   for(const track of model.tracks)if(legacy?.test(track.id))track.hiddenInScene=true;
   model.platforms.splice(0,model.platforms.length,...model.platforms.filter(p=>!p.lineColor));
   model.sharedSignals=[];
   model.sharedUnits=new Set();
   model.sharedDepots=[];
   for(const premise of model.sharedPremises){
    const other=sources[premise.other],origin=sourceStation(other,premise.other,premise.code);
    if(!origin)continue;
    if(premise.other==="tsapa")origin[1]=other.axis;
    const sharedTrack=premise.code==="53"||key==="coast"&&premise.other==="kirt";
    const terminalSide=(premise.other==="kirt"&&premise.code==="05"||
     premise.other==="seran"&&premise.code==="0E"||premise.other==="kmrt"&&premise.code==="53")?1:
     (premise.other==="kirt"&&premise.code==="0E"||premise.other==="seran"&&premise.code==="27")?-1:0;
    const geometry={...premise,join:premise.code==="53",terminalSide,
     ...(sharedTrack?{yDown:0,forward:1,straight:950,ramp:Math.abs(premise.relDeg)>50?2200:1600,
      riseStart:950,riseLength:370,raiseSide:terminalSide||1}:{}),
     grade:sharedTrack?10:14,...(premise.other==="tsapa"?{raiseSide:1}:{})};
    const projection=transform(geometry,origin);
    if(other.depot)model.sharedDepots.push({...other.depot,point:projection.point});
    const samples=[];
    for(let d=-approach;d<=approach;d+=20){
     const p=[origin[0]+d,origin[1]+2.1];
     samples.push({point:projection.point(p),p,d});
    }
    const link={geometry,origin,projection,samples,key:premise.other,landscape:other.landscape};
    links.push(link);
    for(const unit of other.allUnits||[])model.sharedUnits.add(unit);
    (stationRoutes[premise.code]??=[]).push({host:key,...link});
    // The main shared scene already contains all three routes here.
    // A third copy on a secondary approach duplicates a junction in
    // a different coordinate frame and produces crossings that do not exist.
    if(key==="kirt"&&(premise.other==="trunk"||premise.other==="seran")||
       key==="seran"&&premise.code==="0E"&&premise.other==="kirt"){
     links.pop();continue;
    }
    const lo=origin[0]-approach,hi=origin[0]+approach;
    const selected=other.tracks.filter(t=>!t.shared&&!t.hiddenInScene&&!/^KM-53-KIRT-[DU]$/.test(t.id));
    if(sharedTrack){
     // Native and guest platform leads are the same physical track.
     // Only the approaches beyond the last common turnout are imported.
     const main=selected.filter(t=>t.kind==="main");
     const split=origin[0]+(terminalSide||1)*geometry.straight;
     model.tracks.push(...selectTracks(main,terminalSide<0?lo:split,terminalSide<0?split:hi,
      projection.point,prefix(geometry)));
     if(key==="kmrt"&&premise.other==="kirt")model.tracks.push(...selectTracks(main,lo,origin[0]-1200,
      projection.point,prefix(geometry)+"WEST-"));
     if(premise.code==="53")model.tracks.push(...selectTracks(
      selected.filter(t=>t.kind==="storage"||t.kind==="throat"||t.kind==="crossover"&&t.id.includes("depot")),
      split,hi,projection.point,prefix(geometry)));
    }else{
     const tracks=selectTracks(selected.filter(t=>t.kind!=="main"),lo,hi,projection.point,prefix(geometry));
     const min=terminalSide>0?origin[0]-1200:lo,max=terminalSide<0?origin[0]+1200:hi;
     const main=selectTracks(selected.filter(t=>t.kind==="main"),min,max,projection.point,prefix(geometry));
     tracks.push(...main);
     for(const t of tracks)if(t.kind==="main"&&terminalSide)t.bufferAt=terminalSide>0?"start":"end";
     model.tracks.push(...tracks);
     for(const p of other.platforms){
      if(p.shared||Math.abs(p.x-origin[0])>240)continue;
      const [x,y,z]=projection.point([p.x,p.y]);
      model.platforms.push({...p,id:prefix(geometry)+p.id,x,y,z,
       edgeSide:(p.edgeSide||1)*projection.sign,lineColor:palette[premise.other],shared:true});
     }
    }
    if(other.control?.nearbySignals&&!sharedTrack){
     for(const signal of other.control.nearbySignals(terminalSide>0?origin[0]-1000:lo,
      terminalSide<0?origin[0]+1000:hi,false)){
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
   model.approachTerrain=(x,y)=>{
    let result=null;
    for(const link of links){
     if(!link.landscape||Math.abs(x-link.geometry.cx)>approach)continue;
     const [a,b]=inverse(link,x,y).p,d=a-link.origin[0],side=link.geometry.terminalSide;
     if(Math.abs(d)<1050||Math.abs(d)>approach||side&&d*side<0)continue;
     const offset=Math.abs(b-link.origin[1]-2.1);
     const weight=smooth((Math.abs(d)-1050)/580)*(1-smooth((offset-100)/130));
     if(weight>(result?.weight||0))result={zone:link.landscape(a,b),weight};
    }
    return result;
   };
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
  function inverse(link,x,y){
   let a=link.origin[0],b=link.origin[1]+2.1,gap=Infinity;
   for(let i=1;i<link.samples.length;i++){
    const p=link.samples[i-1],q=link.samples[i],dx=q.point[0]-p.point[0],dy=q.point[1]-p.point[1];
    const f=clamp(((x-p.point[0])*dx+(y-p.point[1])*dy)/(dx*dx+dy*dy),0,1);
    const distance=Math.hypot(x-p.point[0]-f*dx,y-p.point[1]-f*dy);
    if(distance<gap){gap=distance;a=p.p[0]+f*(q.p[0]-p.p[0]);}
   }
   const {point}=link.projection;
   for(let i=0;i<5;i++){
    const p=point([a,b]),u=point([a+.1,b]),v=point([a,b+.1]);
    const ax=(u[0]-p[0])*10,ay=(u[1]-p[1])*10,bx=(v[0]-p[0])*10,by=(v[1]-p[1])*10;
    const det=ax*by-ay*bx,dx=x-p[0],dy=y-p[1];
    if(Math.abs(det)<.05)break;
    a+=(dx*by-dy*bx)/det;b+=(dy*ax-dx*ay)/det;
   }
   return {p:[a,b],gap};
  }
  function exit(host,x,y){
   let nearest=null,gap=85;
   for(const routes of Object.values(stationRoutes))for(const link of routes){
    if(link.host!==host||Math.abs(link.geometry.cx-x)>approach+90)continue;
    const candidate=inverse(link,x,y),d=candidate.p[0]-link.origin[0],side=link.geometry.terminalSide;
    if(Math.abs(d)<1750||Math.abs(d)>approach-170||side&&d*side<0||
       link.geometry.join&&d<0&&host!=="kmrt")continue;
    // At a diverging junction the native corridor still owns its side
    // of the scene, even if the other line lies inside the camera margin.
    if(candidate.gap>=gap||candidate.gap>=Math.abs(y-2.1)-8&&!(link.geometry.join&&d<0))continue;
    gap=candidate.gap;nearest={key:link.key,p:candidate.p,link};
   }
   return nearest;
  }
  function chainage(link,x,y){
   return inverse(link,x,y).p[0];
  }
  return {stationRoutes,raw,exit,chainage,inverse};
 }

 return {install,transform,transformState,tsapaSource};
})();
if(typeof module!=="undefined")module.exports=RailSharedPremises;
