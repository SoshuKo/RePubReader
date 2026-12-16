// Map registration for the continuous railway scene. Model chainage remains
// independent of the common map coordinates used by the camera and renderer.
const RailWorldLayout=(()=>{
 const metresPerPixel=850,tileSize=240;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u)};
 const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const cell=(x,y)=>Math.floor(x/tileSize)+":"+Math.floor(y/tileSize);
 const bounds=points=>points.reduce(([l,b,r,t],p)=>[
  Math.min(l,p[0]),Math.min(b,p[1]),Math.max(r,p[0]),Math.max(t,p[1])],[Infinity,Infinity,-Infinity,-Infinity]);
 function segment(a,b,maxStep,fn){
  const steps=Math.max(1,Math.ceil(distance(a,b)/maxStep));
  for(let i=0;i<steps;i++)fn(mix(a,b,i/steps),mix(a,b,(i+1)/steps));
 }
 function stationAlignment(stations){
  return {
   mainMap(x){
    let i=1;while(i<stations.length-1&&x>stations[i].x)i++;
    const a=stations[i-1],b=stations[i];
    return mix(a.xy,b.xy,(x-a.x)/(b.x-a.x));
   },
   traces:[stations.map(s=>s.xy)]
  };
 }
 function create(models,shared,metro=[]){
  const routes=new Map(),stations=new Map(),tiles=new Map();
  function addTile(kind,parts,points){
   const [l,b,r,t]=bounds(points);
   parts.tile=cell((l+r)/2,(b+t)/2);
   const x0=Math.floor(l/tileSize),x1=Math.floor(r/tileSize),y0=Math.floor(b/tileSize),y1=Math.floor(t/tileSize);
   for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
    const id=x+":"+y;
    let tile=tiles.get(id);
    if(!tile){tile={id,x,y,tracks:[],terrain:[],surfaces:[],objects:[],signals:[],sections:[]};tiles.set(id,tile)}
    tile[kind].push(parts);
   }
  }
  for(const [key,model] of Object.entries(models)){
   if(!model?.alignment?.mainMap)continue;
   const base=(model.spec.chainageKm||0)*1000;
   const st=model.stations.map(s=>({...s,x:s.x-base}));
   const route={key,model,stations:st,base,name:model.spec.name,min:0,max:base+model.spec.lengthM,links:[]};
   route.sample=(x,y=2.1,z=0)=>{
    const p=model.alignment.mainMap(x),a=model.alignment.mainMap(x-130),b=model.alignment.mainMap(x+130);
    const h=Math.atan2(b[1]-a[1],b[0]-a[0]),off=y-(model.urban&&x<model.urban.end?model.urban.center(x):2.1);
    return [p[0]*metresPerPixel-Math.sin(h)*off,p[1]*metresPerPixel+Math.cos(h)*off,(model.elevation?.(x,y)||0)+z];
   };
   routes.set(key,route);
  }
  const owners={"05":"coast","0E":"coast","53":"kmrt","42":"seran","27":"seran","0A":"coast"};
  for(const [code,links] of Object.entries(shared?.stationRoutes||{})){
   const owner=owners[code];
   for(const link of links){
    if(link.host!==owner||!routes.has(link.key)||!routes.has(owner))continue;
    const route=routes.get(link.key);
    route.links.push({...link,owner:routes.get(owner),same:code==="53"||owner==="coast"&&link.key==="kirt"});
   }
  }
  // A kilometre near an interchange uses its one engineered station plan.
  // Farther out each running line returns to its own source-map alignment.
  for(const route of routes.values()){
   route.linkAt=x=>route.links.find(l=>Math.abs(x-l.origin[0])<6600);
   route.point=([x,y=2.1,z=0])=>{
    const native=route.sample(x,y,z),link=route.linkAt(x);
    if(!link)return native;
    const d=x-link.origin[0],w=1-smooth((Math.abs(d)-2000)/4600);
    const p=link.projection.point([x,y]);
    const host=link.owner.sample(p[0],p[1],p[2]+z);
    return mix(native,host,w);
   };
   route.hidden=(x,y)=>{
    const link=route.linkAt(x);
    return !!link?.same&&Math.abs(x-link.origin[0])<(link.geometry.code==="53"?930:948)&&Math.abs(y-2.1)<22;
   };
   for(const s of route.stations){
    const p=route.model.stationPositions?.[s.code]||[s.x,2.1];
    const record={...s,route,point:route.point(p)};
    if(!stations.has(s.code)||owners[s.code]===route.key)stations.set(s.code,record);
   }
  }
  for(const entry of metro){
   if(!entry.engine)continue;
   const {engine,key,point}=entry,data=engine.data;
   const route={key,model:engine,base:0,min:0,max:data.line.length_m,name:entry.name,
    point:p=>point(p,(key,q)=>routes.get(key).point(q)),metro:true,depth:entry.depth,
    stations:data.line.stations.map(s=>({...s,code:s.id,x:s.chainage_m}))};
   routes.set(key,route);
   for(const s of route.stations)stations.set(s.code,{...s,route,point:route.point([s.x,0,engine.elevation(s.x)])});
  }
  function registerTracks(route,tracks){
   for(const track of tracks){
    if(track.hiddenInScene||track.shared||track.kind==="boundary"||route.metro&&track.kind==="external")continue;
    // The dedicated branch connector is represented by the regular route
    // path where it joins the network, not by a second set of rails.
    if(/KM-53-KIRT-[DU]$/.test(track.id))continue;
    const raw=track.points.map(p=>[p[0],p[1],p[2]||0]);
    for(let i=1;i<raw.length;i++)segment(raw[i-1],raw[i],26,(a,b)=>{
     if(route.hidden?.((a[0]+b[0])/2,(a[1]+b[1])/2))return;
     const p=route.point(a),q=route.point(b);
     if(distance(p,q)<.015)return;
     const river=route.model.waterCrossings?.some(([start,end,slope])=>{
      const x=(a[0]+b[0]-slope*(a[1]+b[1]))/2;return x>=start&&x<=end;
     });
     const surface=!route.metro||!route.underground((a[0]+b[0])/2,(a[2]+b[2])/2);
     addTile("tracks",{route,track,p,q,a,b,surface,river},[p,q]);
    });
   }
  }
  function rect(route,x,y,w,d,z=0){
   return [[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]].map(route.point);
  }
  function object(route,r){
   const points=rect(route,r.x,r.y,r.w,r.d,r.z||0);
   addTile("objects",{...r,route,points},points);
  }
  for(const route of routes.values()){
   const model=route.model;
   if(route.metro){
    const entry=metro.find(item=>item.key===route.key);
    route.underground=(x,z=model.elevation(x))=>entry.depth(x)+model.elevation(x)-z>3;
    registerTracks(route,model.tracks);
    for(const s of route.stations){
     const edge=(s.platform_edge_mm||1600)/1000;
     const ys=s.track_offsets_m;
     const pairs=ys.length>2?ys.slice(0,-1).flatMap((y,i)=>
      ys[i+1]-y>edge*2+2?[[y+edge,ys[i+1]-edge]]:[]):[[ys[0]-edge-(s.platform_width_m||4),ys[0]-edge],[ys[1]+edge,ys[1]+edge+(s.platform_width_m||4)]];
     for(const [a,b] of pairs)object(route,{x:s.x-s.platform_length_m/2,y:a,w:s.platform_length_m,d:b-a,z:model.elevation(s.x),h:(s.platform_height_mm||1050)/1000,kind:"platform",underground:route.underground(s.x)});
    }
    const cuts=new Set();
    for(let a=0;a<=route.max;a+=24)cuts.add(a);
    for(const s of route.stations)for(const d of [-s.platform_length_m/2,s.platform_length_m/2])cuts.add(s.x+d);
    const marks=[...cuts].sort((a,b)=>a-b);
    for(let i=1;i<marks.length;i++){
     const a=marks[i-1],b=marks[i],m=(a+b)/2;
     if(!route.underground(m))continue;
     const st=route.stations.find(s=>Math.abs(s.x-m)<s.platform_length_m/2),w=(st?.station_box_internal_width_m||9)/2;
     const y=entry.center?.(m)||0;
     const p=route.point([a,y-w,model.elevation(a)]),q=route.point([b,y-w,model.elevation(b)]),
      r=route.point([b,y+w,model.elevation(b)]),s=route.point([a,y+w,model.elevation(a)]);
     addTile("sections",{points:[p,q,r,s],route,depthA:entry.depth(a),depthB:entry.depth(b)},[p,q,r,s]);
    }
    continue;
   }
   registerTracks(route,model.tracks);
   const start=route.stations[0].x,end=route.stations.at(-1).x;
   for(let a=start-150;a<end+150;a+=40){
    const b=Math.min(end+150,a+40),x=(a+b)/2;
    const mid=m=>model.urban&&m<model.urban.end?model.urban.center(m):2.1;
    const p=route.point([a,mid(a)]),q=route.point([b,mid(b)]);
    const river=model.waterCrossings?.some(([l,r])=>x>=l&&x<r);
    addTile("terrain",{route,p,q,river,zone:model.landscape?.(x)||"farmland",position:x},[p,q]);
   }
   for(const p of model.platforms||[]){
    if(p.shared||route.hidden(p.x||0,p.y))continue;
    const edge=p.y+(p.edgeSide||1)*1.8,far=edge+(p.edgeSide||1)*2.4,length=p.length||model.spec.platformLength||180;
    object(route,{kind:"platform",x:(p.x||0)-length/2,y:Math.min(edge,far),w:length,d:Math.abs(far-edge),
     h:1.1,z:p.z||0,lineColor:p.lineColor,canopy:!String(p.id).includes("loop")});
   }
   for(const site of [model.facilities,model.freight,model.maintenance].filter(Boolean)){
    for(const r of site.surfaces||[]){
     const points=rect(route,r.x,r.y,r.w,r.d,-.18);addTile("surfaces",{...r,points},points);
    }
    for(const r of site.buildings||[])object(route,{...r});
    for(const r of site.equipment||[])object(route,{...r,h:r.h||2.8});
   }
   for(const st of route.stations){
    if(stations.get(st.code)?.route!==route)continue;
    const y=(model.stationPositions?.[st.code]?.[1]??2.1);
    const ys=(model.platforms||[]).filter(p=>Math.abs((p.x||0)-st.x)<180&&!p.shared).map(p=>p.y);
    const front=Math.min(y-22,...ys.map(v=>v-12));
    const hub=model.stationProfiles?.[st.code]?.scale==="hub"||st.mark==="hub";
    const w=hub?44:25;
    object(route,{kind:"station",x:st.x-w/2,y:front-14,w,d:12,h:hub?7:5,code:st.code});
    if(hub&&ys.length>=2){
     const center=st.x+76,min=Math.min(...ys)-6,max=Math.max(...ys)+6;
     object(route,{kind:"footbridge",x:center-1.2,y:min,w:2.4,d:max-min,h:7,platforms:ys,
      routeX:center,routeY0:min,routeY1:max});
    }
    const shops=hub?7:3;
    for(let i=0;i<shops;i++)for(const [j,offset] of [28,46].entries()){
     const a=st.x+(i-(shops-1)/2)*24-7+(j*6);
     const h=3.9+((i*7+j*3+Math.round(st.x/1000))%6)*.7;
     object(route,{kind:"house",x:a,y:front-offset,w:17,d:9,h});
    }
   }
   for(const s of model.control?.nearbySignals?.(route.stations[0].x-500,route.stations.at(-1).x+500,false)||[]){
    if(route.hidden(s.x,s.y))continue;
    const p=route.point([s.x,s.y,s.z||0]);
    addTile("signals",{p,route,signal:s},[p]);
   }
  }
  for(const tile of tiles.values()){
   for(const route of routes.values()){
    if(!route.metro){
     // Keep foreground buildings out of routes that physically cross the
     // station, including tracks contributed by other operators.
     tile.objects=tile.objects.filter(o=>{
      if(!["house","station","workshop","container","metroEntrance"].includes(o.kind)||o.route!==route)return true;
      const [l,b,r,t]=bounds(o.points);
      return !tile.tracks.some(q=>q.surface&&Math.min(q.p[2],q.q[2])<o.points[0][2]+o.h+.5&&
       segmentHits(q.p,q.q,[l-1.7,b-1.7,r+1.7,t+1.7]));
     });
    }
   }
  }
  return {routes,stations,tiles,cell,bounds};
 }
 function segmentHits(p,q,[l,b,r,t]){
  let lo=0,hi=1;
  for(const [axis,min,max] of [[0,l,r],[1,b,t]]){
   const d=q[axis]-p[axis];
   if(!d){if(p[axis]<min||p[axis]>max)return false;continue;}
   const a=(min-p[axis])/d,c=(max-p[axis])/d;
   lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));
  }
  return lo<=hi;
 }
 return {create,stationAlignment,metresPerPixel,tileSize,distance,mix};
})();
if(typeof module!=="undefined")module.exports=RailWorldLayout;
