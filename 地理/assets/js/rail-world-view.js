const RailWorldView=(()=>{
 const ns="http://www.w3.org/2000/svg",aspect=960/350;
 const {metresPerPixel,tileSize,distance,mix}=RailWorldLayout;
 const fit=(x,a,b)=>Math.max(a,Math.min(b,x));
 const xml=(doc,tag,attrs={})=>{const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e};
 const pts=ps=>ps.map(p=>p.map(v=>v.toFixed(2)).join(",")).join(" ");
 function mount(doc,host,layout,frameSource,onChange,gestures){
  const {routes,stations,tiles}=layout;
  const root=doc.createElement("div");root.className="rail-world";
  Object.assign(root.style,{position:"relative",width:"100%",aspectRatio:"960 / 350",overflow:"hidden",touchAction:"none"});
  root.dataset.worldRoutes=[...routes.keys()].join(" ");
  const canvas=doc.createElement("canvas");canvas.setAttribute("aria-hidden","true");
  Object.assign(canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",display:"block"});
  const gestureRoot=xml(doc,"svg",{viewBox:"0 0 960 350",role:"img",tabindex:0,"aria-label":"全路線を共有する鉄道情景"});
  Object.assign(gestureRoot.style,{position:"absolute",inset:"0",width:"100%",height:"100%"});
  root.append(canvas,gestureRoot);host.append(root);
  const renderer=RailWorldRenderer.create(canvas);
  root.dataset.depthRenderer=renderer.mode;
  const overview=xml(doc,"g",{"data-world-overview":""}),labels=xml(doc,"g"),markers=xml(doc,"g");
  const scale=metresPerPixel,colors={border:"#31584d",coast:"#375eaf",kirt:"#72609b",kmrt:"#17838a",seran:"#b55d56",tsapa:"#8d7138",metro1:"#95539a",metro2:"#268081"};
  overview.append(xml(doc,"rect",{x:0,y:0,width:1428*scale,height:1005*scale,fill:"#a5b299"}),xml(doc,"image",{
   href:"assets/maps/地形図.PNG",x:0,y:0,width:1428*scale,height:1005*scale,opacity:.82
  }));
  const routeCenters=[];
  for(const route of routes.values()){
   const key=route.key,rail=key==="tsapa"?"rail":key;
   const st=route.stations[0],last=route.stations.at(-1);
   const p=[];
   for(let x=st.x;x<last.x;x+=2500)p.push(route.point([x,route.metro?0:2.1,route.metro?route.model.elevation(x):0]).slice(0,2));
   p.push(route.point([last.x,route.metro?0:2.1,route.metro?route.model.elevation(last.x):0]).slice(0,2));
   routeCenters.push(...p);
   overview.append(xml(doc,"polyline",{"data-world-route":key,points:pts(p),fill:"none",stroke:colors[key],"stroke-width":1200,
    "stroke-linejoin":"round","stroke-linecap":"round"}));
  }
  for(const s of stations.values()){
   const e=xml(doc,"circle",{cx:s.point[0],cy:s.point[1],r:s.route.metro?1100:1900,fill:"#f4f0e4",stroke:"#465a51","stroke-width":500});
   e.addEventListener("click",()=>place(s.route.key,s.code));
   labels.append(e);
  }
  overview.append(labels,markers);gestureRoot.append(overview);
  const [l,b,r,t]=routeCenters.reduce(([a,b,c,d],p)=>[Math.min(a,p[0]),Math.min(b,p[1]),Math.max(c,p[0]),Math.max(d,p[1])],
   [Infinity,Infinity,-Infinity,-Infinity]);
  const entire=[(l+r)/2,(b+t)/2,0],overviewWidth=Math.max(r-l+26000,(t-b+23000)*aspect);
  const meshes=new Map(),staged=new Map();
  let center=entire.slice(),zoom=1,camera="oblique",wide=true,overviewSpan=overviewWidth,active="",routeKey="trunk",target="",captured=null,
   navMeters=0,view=null,shown=true,raf=null,clock={t:0,now:0,rate:0},lastDraw=0,caption="",meterRead=0,activeStates=[],cutawayHeading=0;
  function span(){return wide?overviewSpan:camera==="cutaway"?Math.max(215,460/zoom):460/zoom}
  function resize(){
   const ratio=Math.min(2,globalThis.devicePixelRatio||1),w=Math.max(1,Math.round(root.clientWidth*ratio)),h=Math.max(1,Math.round(root.clientHeight*ratio));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;return true}
   return false;
  }
  function setMode(){
   root.dataset.camera=camera;root.dataset.zoom=String(zoom);
   canvas.style.display=wide?"none":"block";
   overview.style.display=wide?"block":"none";
  }
  function pointFor(route,x,y){
   return route.point([x,y??(route.metro?0:route.model.urban&&x<route.model.urban.end?route.model.urban.center(x):2.1),
    route.metro?route.model.elevation(x):0]);
  }
  function overviewAt(){
   center=entire.slice();wide=true;overviewSpan=overviewWidth;target="";captured=null;zoom=1;draw();onChange();
  }
  function alongSection(){
   let best=null,gap=Infinity;
   for(const tile of coordinates(span()))for(const q of tile.tracks){
    if(q.surface||!q.route.metro)continue;
    const d=distance(center,mix(q.p,q.q,.5));
    if(d<gap){gap=d;best=q}
   }
   if(best){
    let a=best.p,b=best.q;if(a[0]>b[0]){a=best.q;b=best.p}
    cutawayHeading=Math.atan2(b[1]-a[1],b[0]-a[0]);
   }
  }
  function place(key,code){
   if(key==="rail")key="tsapa";
  if(key==="border")key="trunk";
   const station=stations.get(code),route=station?.route.metro?station.route:routes.get(key);
   if(code==="overview"){if(route)routeKey=key;overviewAt();return true;}
   if(!route&&!station)return false;
   const own=route?.stations.find(s=>s.code===code);
   let p=station?.point;
   if(route?.metro&&own)p=pointFor(route,own.x);
   if(!p&&route?.model.nodes?.[code])p=route.point(route.model.nodes[code]);
   if(!p)return false;
   routeKey=route?.key||station.route.key;
   if(own)navMeters=own.x+route.base;
   target="";captured=null;wide=false;zoom=Math.max(1.5,zoom);
   center=p.slice();
   if(route?.metro&&route.underground(own?.x||0)){
    camera="cutaway";center[2]+=Math.min(37,route.depth(own?.x||0));alongSection();
   }
   draw();onChange();return true;
  }
  function seek(m){
   const route=routes.get(routeKey);if(!route)return;
   target="";captured=null;wide=false;zoom=Math.max(1.5,zoom);
   navMeters=fit(m,route.min,route.max);
   const x=navMeters-route.base;
   center=pointFor(route,x).slice();
   if(route.metro&&route.underground(x)){camera="cutaway";center[2]+=Math.min(37,route.depth(x));alongSection()}
   draw();onChange();
  }
  function choice(key,value){
   if(key==="camera"){camera=value;if(camera==="cutaway"&&wide){
    wide=false;zoom=1.5;const st=stations.get("05");if(st)center=st.point.slice();
   }if(camera==="cutaway")alongSection()}
   if(key==="zoom"){
    const next=Number(value)||1;
    if(next<=1){overviewAt();return}
    zoom=next;wide=false;
   }
   if(key==="follow"){target=value;captured=null;if(target&&wide){wide=false;zoom=1.5}}
   draw();onChange();
  }
  function coordinates(width){
   const radius=width*.68+130,grid=tileSize;
   const x0=Math.floor((center[0]-radius)/grid),x1=Math.floor((center[0]+radius)/grid),
    y0=Math.floor((center[1]-radius)/grid),y1=Math.floor((center[1]+radius)/grid);
   const list=[];
   for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const tile=tiles.get(x+":"+y);if(tile)list.push(tile)}
   return list;
  }
  function nearest(list,groundOnly=false){
   let best=null,bestDist=Infinity;
   for(const tile of list)for(const q of tile.tracks){
    if(!q.surface&&(groundOnly||camera!=="cutaway"))continue;
    if(q.track.kind==="storage"||q.track.kind==="throat")continue;
    const [a,b]=[q.p,q.q],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
    const f=length?fit(((center[0]-a[0])*dx+(center[1]-a[1])*dy)/length,0,1):0;
    const p=mix(a,b,f),d=distance(p,center);
    const cost=d+(q.route.key===routeKey?0:7)+(q.route.metro&&camera!=="cutaway"?35:0);
    if(cost<bestDist){best={route:q.route,p,m:q.a[0]+f*(q.b[0]-q.a[0])+q.route.base,dist:d};bestDist=cost}
   }
   return best;
  }
  function queryTime(){
   return Math.max(0,Math.min(86399.99,clock.t+(clock.rate?Math.max(0,performance.now()-clock.now)*clock.rate/1000:0)));
  }
  function updateStates(t,routeSet){
   const result=[],occupied=new Set();
   const sources=frameSource(t,routeSet);
   // A coupled formation is the authoritative source for the cars it contains.
   sources.sort((a,b)=>(!!b.state.coupledUnit-!!a.state.coupledUnit)||((!!b.state.tripId)-(!!a.state.tripId)));
   for(const {key,state} of sources){
    const route=routes.get(key);
    if(!route)continue;
    const p=route.point(state.p),cars=[];
    for(const c of state.cars||[]){
     if(occupied.has(c.id))continue;
     const u=c.u||[1,0,0],half=9.7;
     const extension=d=>route.point(c.p.map((v,i)=>v+(u[i]||0)*d));
     const q=route.point(c.p),underground=route.metro&&route.underground(c.p[0],c.p[2]);
     cars.push({car:c,p:q,nose:extension(half),tail:extension(-half),underground});
     occupied.add(c.id);
    }
    if(cars.length)result.push({...state,p,cars,route,metro:route.metro?key:null});
   }
   activeStates=result;
  }
  function cameraTarget(t,routeSet){
   if(!target)return;
   const match=activeStates.find(s=>s.unit===target||s.cars.some(q=>q.car.id.startsWith(target+"-")));
   if(!match)return;
   if(captured&&captured.tripId!==match.tripId&&distance(captured.p,match.p)>320)return;
   if(captured&&distance(captured.p,match.p)>Math.max(85,speedAlong(match)*(t-captured.time)+35))return;
   function speedAlong(s){return Math.max(6,s.speed/3.6)*1.8}
   match.time=t;
   captured=match;routeKey=match.route.key;center=match.p.slice();
   navMeters=match.chainage??navMeters;
   if(match.metro&&match.cars.some(c=>c.underground)&&camera!=="cutaway"){camera="cutaway";alongSection()}
  }
  function draw(){
   if(!shown)return;
   const width=span(),height=width/aspect;
   setMode();
   if(wide){
    RailStockRenderer.order(gestureRoot,[overview]);
    const timestamp=queryTime();
    if(Math.floor(timestamp/8)!==meterRead||!markers.children.length){
     meterRead=Math.floor(timestamp/8);updateStates(timestamp,new Set(routes.keys()));
     markers.replaceChildren(...activeStates.filter(s=>s.tripId).map(s=>{
      const node=xml(doc,"circle",{cx:s.p[0],cy:s.p[1],r:1600,fill:colors[s.route.key]||"#385548",stroke:"#f1eee0","stroke-width":500,"data-unit":s.unit});
      node.addEventListener("click",()=>choice("follow",s.unit));return node;
     }));
    }
    gestureRoot.setAttribute("viewBox",[center[0]-width/2,center[1]-height/2,width,height].join(" "));
    caption="全路線";
    return;
   }
   resize();
   const stamp=queryTime();
   let list=coordinates(width);
   const near=nearest(list);
   if(near&&!target){
    routeKey=near.route.key;navMeters=near.m;
   }
   const routeSet=new Set(list.flatMap(t=>t.tracks.map(q=>q.route.key)));
   if(target)for(const key of routes.keys())routeSet.add(key);
   updateStates(stamp,routeSet);
   if(target){cameraTarget(stamp,routeSet);list=coordinates(width)}
   const cutaway=camera==="cutaway";
   view=RailWorldRenderer.projection(camera,fit((1200-width)/720,0,1),cutaway?cutawayHeading:0);
   const eye=center.slice();
   if(cutaway)eye[2]-=captured?.metro?0:20;
   const cp=view.screen(eye);
   const pos=[cp[0]-width/2,cp[1]-height/2,width,height];
   gestureRoot.setAttribute("viewBox",pos.join(" "));
   const stock=RailWorldRenderer.mesh(),metroStock=RailWorldRenderer.mesh(),selectable=[],visible=[];
   for(const s of activeStates){
    let shows=false;
    for(const c of s.cars){
     if(c.underground&&!cutaway)continue;
     const drop=c.underground?RailWorldRenderer.cutawayDrop:0;
     const lower=v=>RailWorldRenderer.add(v,-drop);
     const p=view.screen(lower(c.p));
     if(Math.abs(p[0]-cp[0])>width/2+26||Math.abs(p[1]-cp[1])>height/2+19)continue;
     RailWorldScenery.car(c.underground?metroStock:stock,c.p,c.tail,c.nose,c.car,s);shows=true;
     selectable.push({p,c,unit:s.unit,depth:view.depth(lower(c.p))});
    }
    if(shows)visible.push(s.unit+" "+(s.status||({run:"営業走行",dwell:"停車",shunt:"入換",storage:"留置",reserve:"予備"}[s.kind]||"運用中"))+" "+s.speed.toFixed(1)+" km/h");
   }
   caption=visible.join(" ／ ")||"表示範囲に車両はありません";
   const detail=width<260;
   const live=new Set(),tiled=list.map(tile=>{
    const key=(detail?"near:":"far:")+tile.id;
    live.add(key);
    let mesh=meshes.get(key);
    if(!mesh){mesh=RailWorldScenery.tile(tile,detail);meshes.set(key,mesh)}
    return mesh;
   });
   // Keep tiles around the last few views. The camera moves continuously
   // across tile boundaries and never resets when another line appears.
   if(meshes.size>150)for(const [k,m] of meshes)if(!live.has(k)){renderer.dispose(m);meshes.delete(k);if(meshes.size<=120)break}
   renderer.present({center:eye,width,height,view,tiles:tiled,stock,metroStock,cutaway});
   const ids=new Set(),nodes=[overview];
   selectable.sort((a,b)=>a.depth-b.depth);
   for(const {p,c,unit} of selectable){
    const id=c.car.id;ids.add(id);
    let n=staged.get(id);
    if(!n){
     n=xml(doc,"ellipse",{"data-car":id,fill:"transparent",ry:2.1,rx:7,"pointer-events":"fill"});
     n.addEventListener("click",()=>choice("follow",n.dataset.unit));staged.set(id,n);
    }
    const a=view.screen(c.tail),b=view.screen(c.nose);
    n.dataset.unit=unit;
    RailStockRenderer.attributes(n,{transform:"translate("+p.join(" ")+") rotate("+
     Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+")"});
    nodes.push(n);
   }
   for(const [id,n] of staged)if(!ids.has(id)&&n.parentNode===gestureRoot)n.remove();
   RailStockRenderer.order(gestureRoot,nodes);
   root.dataset.worldX=String(center[0]);root.dataset.worldY=String(center[1]);
   root.dataset.nearbyRoutes=[...routeSet].join(" ");
   root.dataset.cutawaySections=String(cutaway?list.reduce((n,t)=>n+t.sections.length,0):0);
  }
  function animate(now){
   raf=null;
   if(!shown||!clock.rate)return;
   if(now-lastDraw>=85){lastDraw=now;draw();onChange()}
   raf=requestAnimationFrame(animate);
  }
  function sync(t,rate,now){
   const changed=Math.abs(t-clock.t)>.00001||!!rate!==!!clock.rate;
   clock={t,rate:rate||0,now:now??performance.now()};
   if(!shown)return;
   if(changed&&(!clock.rate||raf===null)){draw();onChange()}
   if(clock.rate&&raf===null&&typeof requestAnimationFrame==="function")raf=requestAnimationFrame(animate);
   if(!clock.rate&&raf!==null){cancelAnimationFrame(raf);raf=null}
  }
  function activate(key,on){
   if(key===active&&on===shown)return;
   active=key;shown=on;root.hidden=!on;
   if(on){draw();onChange()}
   else if(raf!==null){cancelAnimationFrame(raf);raf=null}
  }
  gestures.install(gestureRoot,g=>{
   const old=span(),newWidth=fit(old/g.scale,camera==="cutaway"?215:460/8,overviewWidth*1.08);
   const wasWide=wide;
   wide=newWidth>=1200;
   if(wide)overviewSpan=newWidth;
   zoom=wide?1:460/newWidth;
   const w=span(),ratio=old/w,[dx,dy]=gestures.shift(gestureRoot,g,ratio);
   if(g.dx||g.dy){target="";captured=null}
   const [x,y]=wasWide?[dx,dy]:view.shift(dx,dy);
   center=[fit(center[0]+x,l-20000,r+20000),fit(center[1]+y,b-20000,t+20000),center[2]];
   if(wasWide&&!wide){
    const grade=nearest(coordinates(newWidth),true);
    if(grade)center[2]=grade.p[2];
   }
   if(!wide&&!target&&(g.dx||g.dy)){
    const grade=nearest(coordinates(w),true);
    const step=Math.hypot(x,y)*.13;
    if(grade&&grade.dist<225)center[2]+=fit(grade.p[2]-center[2],-step,step);
   }
   draw();onChange();
  },overviewAt,true);
  function jump(){
   const s=activeStates.reduce((a,v)=>!a||distance(v.p,center)<distance(a.p,center)?v:a,null);
   if(s)choice("follow",s.unit);
  }
  function state(){
   const route=routes.get(routeKey);
   return {meters:navMeters,maxMeters:route?.max||0,lineLabel:route?.name||"",routeKey,zoom,camera,target,caption,overview:wide,
    units:[...new Set(activeStates.map(s=>s.unit).concat(target?[target]:[]))].sort()};
  }
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{if(shown&&resize())draw()}).observe(root);
  return {root,gestureRoot,activate,sync,choice,seek,place,jump,state,supports:key=>routes.has(key==="rail"?"tsapa":key==="border"?"trunk":key)};
 }
 return {mount};
})();
