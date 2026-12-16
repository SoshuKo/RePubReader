// Display the already-authored SVG layers on both sides of a shared
// approach. The split is fixed to the track, not to the active renderer.
const SharedSceneOverlap=(()=>{
 const ns="http://www.w3.org/2000/svg";
 function affine(source,target){
  const [a,b,c]=source,[p,q,r]=target;
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
  const ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],d=ux*vy-vx*uy;
  if(Math.abs(d)<1e-6)return null;
  const m=[(ax*vy-bx*uy)/d,(ay*vy-by*uy)/d,(bx*ux-ax*vx)/d,(by*ux-ay*vx)/d,0,0];
  if(m.some(n=>!Number.isFinite(n)||Math.abs(n)>20))return null;
  m[4]=p[0]-m[0]*a[0]-m[2]*a[1];m[5]=p[1]-m[1]*a[0]-m[3]*a[1];
  return m;
 }
 function rectangle([x,y,w,h]){
  return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 }
 function clipSide(points,a,b,side){
  const dx=b[0]-a[0],dy=b[1]-a[1],sign=Math.sign(dx*(side[1]-a[1])-dy*(side[0]-a[0]));
  if(!sign)return null;
  const value=p=>sign*(dx*(p[1]-a[1])-dy*(p[0]-a[0]));
  const result=[];
  for(let i=0;i<points.length;i++){
   const p=points[i],q=points[(i+1)%points.length],u=value(p),v=value(q);
   if(u>=0)result.push(p);
   if((u<0)!==(v<0)){const w=u/(u-v);result.push(p.map((a,j)=>a+(q[j]-a)*w))}
  }
  return result;
 }
 function sidePolygon(box,a,b,side){return clipSide(rectangle(box),a,b,side)}
 function branchPolygon(box,a,b,toward){
  const center=a.map((v,i)=>(v+b[i])/2);
  const forward=toward.map((v,i)=>(v-center[i])/8);
  const across=a.map((v,i)=>(b[i]-v)/24);
  // Only the departing corridor owns this part of the scene. Leave
  // neighbouring tracks and buildings on the station drawing.
  let area=sidePolygon(box,a,b,toward);
  for(const sign of [-1,1]){
   const edge=center.map((v,i)=>v+sign*32*across[i]);
   const end=edge.map((v,i)=>v+forward[i]+sign*.20*across[i]);
   area=area&&clipSide(area,edge,end,toward);
  }
  return area;
 }
 function mount(doc,host,observe){
  const make=(tag,attrs={})=>{
   const node=doc.createElementNS(ns,tag);
   for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
   return node;
  };
  // Only the original, active SVG is interactive. Keep its dimensions and
  // event targets during composition so dragging and clicking still work.
  const display=make("svg",{id:"sharedSceneJoined","aria-hidden":"true",focusable:"false"}),defs=make("defs");
  const sheets=["station","approach"].map(key=>{
   const id="shared-scene-clip-"+key,path=make("clipPath",{id}),polygon=make("path",{"clip-rule":"evenodd"}),region=make("g",{"clip-path":"url(#"+id+")"}),layers=make("g");
   path.append(polygon);defs.append(path);region.append(layers);
   return {polygon,region,layers,refs:[]};
  });
  const gradient=make("linearGradient",{id:"shared-scene-ground-fade",gradientUnits:"userSpaceOnUse"});
  gradient.append(make("stop",{offset:0,"stop-color":"black"}),make("stop",{offset:1,"stop-color":"white"}));
  const groundMask=make("mask",{id:"shared-scene-ground-mask",maskUnits:"userSpaceOnUse",maskContentUnits:"userSpaceOnUse"});
  const groundRect=make("rect",{fill:"url(#shared-scene-ground-fade)"});
  groundMask.append(groundRect);defs.append(gradient,groundMask);
  const back=make("g"),join=make("g",{mask:"url(#shared-scene-ground-mask)"}),approachGround=make("g");
  join.append(approachGround);
  const ground=[{layers:back,refs:[]},{layers:approachGround,refs:[]}];
  const single={layers:make("g"),refs:[]};
  display.append(defs,single.layers,back,join,...sheets.map(s=>s.region));host.append(display);display.setAttribute("hidden","");
  let serial=0,current=null;
  const ids=new WeakMap();
  function layers(sheet,root,mode="all",count=2){
   const groups=Array.from(root.children).filter(n=>n.localName==="g");
   const source=mode==="ground"?groups.slice(0,count):mode==="detail"?groups.slice(count):groups;
   const refs=source.map(n=>{
    if(!ids.has(n)){n.id||="scene-source-"+ ++serial;ids.set(n,n.id)}
    return ids.get(n);
   });
   if(refs.length===sheet.refs.length&&refs.every((id,i)=>id===sheet.refs[i]))return;
   sheet.layers.replaceChildren(...refs.map(id=>make("use",{href:"#"+id})));sheet.refs=refs;
  }
  function reset(){
   if(current)current.style.removeProperty("opacity");
   current=null;display.setAttribute("hidden","");
  }
  function update(active){
   const q=active&&observe(active);
   if(!q)return reset();
   const {primary,station,approach,section,branch}=q;
   const box=primary.root.getAttribute("viewBox")?.trim().split(/[ ,]+/).map(Number);
   if(!box||box.length!==4||box.some(n=>!Number.isFinite(n)))return reset();
   function reveal(){
    if(current!==primary.root){reset();current=primary.root}
    display.setAttribute("viewBox",box.join(" "));
    display.removeAttribute("hidden");current.style.opacity="0";
   }
   function standalone(){
    reveal();
    display.dataset.overlap="false";
    single.layers.style.display="";
    layers(single,primary.root);
    for(const s of sheets)s.region.style.display="none";
    back.style.display=join.style.display="none";
   }
   if(!station||!approach)return standalone();
   const draw=q.primarySide==="station"?station:approach;
   const a=draw.screen(section[0]),b=draw.screen(section[1]);
   const toward=draw.screen(section[3]);
   const stationSide=sidePolygon(box,a,b,draw.screen(section[2]));
   const approachSide=branch?branchPolygon(box,a,b,toward):sidePolygon(box,a,b,toward);
   if([stationSide,approachSide].some(p=>!p||p.length<3))return standalone();
   const source=section.slice(0,3);
   const matrix=affine(source.map(q=>(draw===station?approach:station).screen(q)),source.map(q=>draw.screen(q)));
   if(!matrix)return standalone();
   reveal();
   display.dataset.overlap="true";
   single.layers.style.display="none";
   back.style.display=join.style.display="";
   const tx=b[0]-a[0],ty=b[1]-a[1],length=Math.hypot(tx,ty)||1;
   const sign=Math.sign(tx*(toward[1]-a[1])-ty*(toward[0]-a[0]))||1;
   const fade=box[2]*.19;
   const end=[a[0]-ty/length*sign*fade,a[1]+tx/length*sign*fade];
   for(const [k,v] of Object.entries({x:box[0],y:box[1],width:box[2],height:box[3]})){
    groundMask.setAttribute(k,String(v));groundRect.setAttribute(k,String(v));
   }
   for(const [k,v] of Object.entries({x1:a[0],y1:a[1],x2:end[0],y2:end[1]}))gradient.setAttribute(k,String(v));
   const transform=frame=>frame===draw?"matrix(1 0 0 1 0 0)":"matrix("+matrix.join(" ")+")";
   const outline=ps=>"M"+ps.map(p=>p.join(",")).join("L")+"Z";
   const outlines=[branch?outline(rectangle(box))+outline(approachSide):outline(stationSide),outline(approachSide)];
   for(const [i,sheet] of sheets.entries()){
    const frame=i===0?station:approach,count=frame.root.id==="metro1Root"?1:2;
    sheet.region.style.display="";
    layers(ground[i],frame.root,"ground",count);
    ground[i].layers.setAttribute("transform",transform(frame));
    layers(sheet,frame.root,"detail",count);
    sheet.polygon.setAttribute("d",outlines[i]);
    sheet.layers.setAttribute("transform",transform(frame));
   }
  }
  return {update,reset};
 }
 return {mount,affine,sidePolygon,branchPolygon};
})();
if(typeof module!=="undefined")module.exports=SharedSceneOverlap;
