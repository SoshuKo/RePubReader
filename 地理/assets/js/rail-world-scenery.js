const RailWorldScenery=(()=>{
 const {mesh,rectangle,add,mix,color}=RailWorldRenderer;
 const groundColors={station:"#b9bbac",farmland:"#bbc39d",valley:"#a7b698",coast:"#aabca7",
  woodland:"#a6b39a",upland:"#afa989",mountain:"#aca890",steppe:"#bdaf88",desert:"#c2b68c",bridge:"#7094a1"};
 function raised(points,h){return points.map(p=>add(p,h))}
 function inside(p,x,y){return Math.floor(p[0]/RailWorldLayout.tileSize)===x&&Math.floor(p[1]/RailWorldLayout.tileSize)===y}
 function frameBox(out,fp,h,body,roof,steps=13){
  const [a,b,c,d]=fp;
  for(const [p,q] of [[a,b],[d,c]]){
   const count=Math.max(1,Math.floor(Math.hypot(p[0]-q[0],p[1]-q[1])/steps));
   for(let i=0;i<=count;i++){const v=mix(p,q,i/count);out.beam(v,add(v,h-.2),.26,body)}
  }
  out.box(raised(fp,h-.22),.22,body,roof);
 }
 function relatedSurface(out,o){
  const fp=o.points,p=o.kind;
  switch(p){
   case "platform":{
    const [a,b,c,d]=fp;
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/9));
    for(let i=0;i<n;i++){
     const f=i/n,g=(i+1)/n;
     const q=[mix(a,b,f),mix(a,b,g),mix(d,c,g),mix(d,c,f)];
     out.box(q,o.h,"#a6aaa0","#dadad0");
     for(const [u,v] of [[q[0],q[1]],[q[3],q[2]]])out.beam(add(u,o.h+.025),add(v,o.h+.025),.15,o.lineColor||"#cca653");
    }
    if(o.canopy){
     const roof=[mix(a,b,.35),mix(a,b,.65),mix(d,c,.65),mix(d,c,.35)];
     frameBox(out,raised(roof,o.h),2.9,"#6b8075","#8ca097");
    }
    break;
   }
   case "station":
   case "house":
   case "workshop":
   case "shed":
   case "metroEntrance":
   case "container":{
    const roof=p==="station"?"#667e73":p==="container"?"#a08965":"#778a81";
    const body=p==="container"?"#ad987a":"#d8d2bd";
    if(p==="shed"){frameBox(out,fp,o.h,"#6c8077",roof);break}
    out.box(fp,o.h,body,roof);
    if(p==="container")break;
    const [a,b,c,d]=fp;
    if(p==="station"){
     const left=mix(a,d,.5),right=mix(b,c,.5);
     out.poly([add(a,o.h),add(b,o.h),add(right,o.h+1.45),add(left,o.h+1.45)],"#778e80");
     out.poly([add(left,o.h+1.45),add(right,o.h+1.45),add(c,o.h),add(d,o.h)],"#5e766a");
     out.poly([add(a,o.h),add(d,o.h),add(left,o.h+1.45)],body);
     out.poly([add(b,o.h),add(c,o.h),add(right,o.h+1.45)],body);
    }
    for(let i=0;i<4;i++){
     const a=fp[i],b=fp[(i+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
     const count=Math.floor(len/3.6);
     if(o.h<3)continue;
     const center=fp.reduce((v,q)=>[v[0]+q[0]/4,v[1]+q[1]/4],[0,0]);
     const outward=p=>{
      const dx=p[0]-center[0],dy=p[1]-center[1],d=Math.hypot(dx,dy)||1;
      return [p[0]+.09*dx/d,p[1]+.09*dy/d,p[2]];
     };
     for(let k=0;k<count;k++)for(let z=1.12;z+1<o.h-.15;z+=2.25){
      const l=outward(mix(a,b,(k+.30)/count)),r=outward(mix(a,b,(k+.70)/count));
      out.poly([add(l,z),add(r,z),add(r,z+1),add(l,z+1)],"#586f71");
     }
    }
    break;
   }
   case "gantry":
   case "crane":{
    frameBox(out,fp,o.h,"#838c80",p==="crane"?"#a38b54":"#6e8277",60);
    const p=fp.reduce((a,b)=>a.map((v,i)=>v+b[i]/4),[0,0,0]);
    out.beam(add(p,o.h-.4),add(p,Math.max(2.5,o.h-8)),.13,"#4f5852");
    break;
   }
   case "footbridge":{
    out.box(raised(fp,o.h-.4),.4,"#74857c","#b0bdb5");
    for(const [a,b] of [[fp[0],fp[3]],[fp[1],fp[2]]]){
     out.beam(add(a,o.h+.9),add(b,o.h+.9),.13,"#5f7268");
     const n=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5));
     for(let i=0;i<=n;i++){
      const p=mix(a,b,i/n);out.beam(add(p,o.h),add(p,o.h+.9),.11,"#61756b");
     }
    }
    const {route,routeX,routeY0,routeY1}=o;
    for(const [y,sign] of [[routeY0,-1],[routeY1,1]]){
     const at=(a,b,z)=>route.point([routeX+a,y+sign*b,z]);
     const step=1.03;
     for(let i=0;i<12;i++){
      const x=i*step,z=o.h*(1-i/12);
      out.box([at(-1.12,x,z-.35),at(1.12,x,z-.35),at(1.12,x+step,z-.35),at(-1.12,x+step,z-.35)],.35,"#73877d","#aab9af");
     }
     for(const a of [-1,1])out.beam(at(a,0,o.h+.85),at(a,12*step,1),.14,"#697d73");
     out.beam(at(-.8,0,0),at(-.8,0,o.h-.35),.29,"#71867a");
     out.beam(at(.8,0,0),at(.8,0,o.h-.35),.29,"#71867a");
    }
    break;
   }
   default:out.box(fp,Math.max(.3,o.h),"#9eaa9d","#81968b");
  }
 }
 function track(out,q,detail){
  const {p,q:b,track,route,river}=q;
  const width=1.8,gauge=route.metro?route.model.data.line.gauge_mm/1000:route.model.spec.gaugeMm/1000;
  const len=Math.hypot(b[0]-p[0],b[1]-p[1]);
  const dx=(b[0]-p[0])/len,dy=(b[1]-p[1])/len,n=[-dy,dx];
  const off=(p,y,z)=>[p[0]+n[0]*y,p[1]+n[1]*y,p[2]+z];
  if(river){
   out.box(rectangle(add(p,-1.25),add(b,-1.25),2.2),1.08,"#929c92","#b0b7ab");
   // Stable pile spacing in map coordinates, independent of tile/zoom.
   const axis=Math.abs(dx)>Math.abs(dy)?0:1,step=47;
   for(let k=Math.ceil(Math.min(p[axis],b[axis])/step)*step;k<Math.max(p[axis],b[axis]);k+=step){
    const v=mix(p,b,(k-p[axis])/(b[axis]-p[axis]));
    const foot=add(v,-6);
    out.box(rectangle([foot[0]-1.1,foot[1],foot[2]],[foot[0]+1.1,foot[1],foot[2]],.9),4.95,"#8d9b92");
   }
  }
  out.poly(rectangle(add(p,-.16),add(b,-.16),width),"#898c81");
  {
   const step=detail?.82:2.65;
   const phase=Math.abs(p[0]*dx+p[1]*dy)%step;
   for(let x=(step-phase)%step;x<len;x+=step){
    const v=mix(p,b,x/len);out.beam(off(v,-1.25,-.075),off(v,1.25,-.075),.13,"#66665c");
   }
  }
  for(const side of [-1,1]){
   out.beam(off(p,side*gauge/2,0),off(b,side*gauge/2,0),.09,"#454e4a");
   if(detail)out.beam(off(p,side*gauge/2,.04),off(b,side*gauge/2,.04),.04,"#b2b8ae");
  }
  if(route.metro||track.wire===false||track.kind!=="main")return;
  if(detail)out.beam(add(p,5.13),add(b,5.13),.036,"#59645e");
  const axis=Math.abs(dx)>Math.abs(dy)?0:1,step=38;
  for(let k=Math.ceil(Math.min(p[axis],b[axis])/step)*step;k<Math.max(p[axis],b[axis]);k+=step){
   const v=mix(p,b,(k-p[axis])/(b[axis]-p[axis]));
   const side=/(?:^|-)U(?:-|$)|-up$/.test(track.id)?1:-1;
   const foot=off(v,side*2.9,-.12);
   out.beam(foot,add(foot,6.06),.19,"#69796e");
   out.beam(add(foot,5.5),add(v,5.15),.105,"#68746b");
  }
 }
 function terrain(out,tile){
  for(const a of tile.terrain){
   if(a.tile!==tile.id)continue;
   const {p,q,zone,river,position}=a;
   const width=zone==="station"?147:122;
   const c=river?"#7098a4":groundColors[zone]||groundColors.farmland;
   out.poly(rectangle(add(p,river?-5.6:-.24),add(q,river?-5.6:-.24),width),c);
   if(river||zone==="station"||zone==="desert"||position<0||Math.floor(position/40)%3||Math.floor(position/40)%4===0)continue;
   const len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=[-(q[1]-p[1])/len,(q[0]-p[0])/len];
   for(const y of [-53,46,83]){
    const j=Math.sin(position*.029+y)*12,b=mix(p,q,.4);
    const at=[b[0]+n[0]*(y+j),b[1]+n[1]*(y+j),b[2]];
    // Avoid planting inside a neighboring railway or footprint.
    if(tile.tracks.some(t=>Math.hypot((t.p[0]+t.q[0])/2-at[0],(t.p[1]+t.q[1])/2-at[1])<13))continue;
    out.beam(at,add(at,3.1),.18,"#756b51");
    const p0=add(at,2.4),p1=add(at,4.7),r=1.8;
    const a0=[p0[0]-r,p0[1],p0[2]],b0=[p0[0],p0[1]-r,p0[2]],c0=[p0[0]+r,p0[1],p0[2]],d0=[p0[0],p0[1]+r,p0[2]];
    out.poly([a0,b0,p1],"#6f8966");out.poly([b0,c0,p1],"#78926d");
    out.poly([c0,d0,p1],"#66835e");out.poly([d0,a0,p1],"#63815e");
   }
  }
  for(const r of tile.surfaces)if(r.tile===tile.id)
   out.poly(raised(r.points,.035),r.kind==="water"?"#6f96a3":r.kind==="road"?"#999b90":r.kind==="quay"?"#b1ae9f":"#b9b5a6");
 }
 function tile(tile,detail){
  const ground=mesh(),geometry=mesh(),below=mesh(),aperture=mesh(),walls=[];
  terrain(ground,tile);
  for(const q of tile.tracks)if(q.tile===tile.id)track(q.surface?geometry:below,q,detail);
  for(const r of tile.objects)if(r.tile===tile.id)relatedSurface(r.underground?below:geometry,r);
  for(const {p} of tile.signals)if(inside(p,tile.x,tile.y)){
   geometry.beam(p,add(p,3.65),.19,"#67756e");
   geometry.box(rectangle(add([p[0]-.20,p[1],p[2]],3.03),add([p[0]+.20,p[1],p[2]],3.03),.19),.88,"#3d4843");
  }
  for(const section of tile.sections){
   if(section.tile!==tile.id)continue;
   const [a,b,c,d]=section.points;
   const depthA=section.depthA+RailWorldRenderer.cutawayDrop,depthB=section.depthB+RailWorldRenderer.cutawayDrop;
   below.poly(raised(section.points,-.23),"#858f89");
   // Keep the viewer-side wall open. The far lining and the exposed
   // concrete ceiling edge stay behind the real platforms and trains.
   function wall(u,v){
    const side=mesh();
    side.poly([u,v,add(v,6.25),add(u,6.25)],"#9ea9a2");
    side.poly([add(u,6.25),add(v,6.25),add(v,6.8),add(u,6.8)],"#616f68");
    if(Math.min(depthA,depthB)>7){
     side.poly([add(u,6.8),add(v,6.8),add(v,depthB-.9),add(u,depthA-.9)],"#9b8b74");
     side.poly([add(u,depthA-.9),add(v,depthB-.9),add(v,depthB),add(u,depthA)],"#6d775e");
    }
    side.position=mix(u,v,.5);
    return side;
   }
   walls.push([wall(a,b),wall(d,c)]);
   aperture.poly(raised(section.points,depthA+2),"#ffffff");
   aperture.poly(section.points,"#ffffff");
   const top=section.points.map((p,i)=>add(p,(i===0||i===3?depthA:depthB)+2));
   aperture.poly([a,b,top[1],top[0]],"#ffffff");
   aperture.poly([d,c,top[2],top[3]],"#ffffff");
   aperture.poly([a,d,top[3],top[0]],"#ffffff");
   aperture.poly([b,c,top[2],top[1]],"#ffffff");
  }
  return {ground,geometry,below,aperture,walls};
 }
 function car(out,p,tail,nose,car,state){
  const {length,width,height,body,roof,glass,trim,design}=stockStyle(car,state);
  const dx=nose[0]-tail[0],dy=nose[1]-tail[1],len=Math.hypot(dx,dy)||1;
  const vx=dx/len,vy=dy/len,grade=(nose[2]-tail[2])/len;
  const long=Math.hypot(nose[0]-tail[0],nose[1]-tail[1])/2||length/2;
  const at=(x,y,z)=>[p[0]+x*vx-y*vy,p[1]+x*vy+y*vx,p[2]+z+x*grade];
  const cab=["mc","tc"].includes((car.type||"").toLowerCase()),sign=car.flip?-1:1;
  if(design){
   const factor=long*2/design.length_m;
   const project=v=>at(v[0]*factor*sign,v[1]*sign,v[2]);
   for(const face of RailStockRenderer.passengerMesh(design,cab,car.panUp??null)){
    if(face.fill!=="none")out.poly(face.pts.map(project),face.fill);
    for(const p of face.details)if(!p.image){
     const vertices=p.pts.map(project);
     if(p.open){for(let i=1;i<vertices.length;i++)out.beam(vertices[i-1],vertices[i],p.sw,p.stroke)}
     else if(p.fill!=="none")out.poly(vertices,p.fill);
    }
   }
  }
  const H=half=>[[half,-width*.39,.7],[half,-width*.5,1.1],
   [half,-width*.5,height-.52],[half,-width*.42,height-.14],[half,-width*.29,height],
   [half,width*.29,height],[half,width*.42,height-.14],[half,width*.5,height-.52],
   [half,width*.5,1.1],[half,width*.39,.7]];
  const x0=-long+.15,x1=long-.15,sections=cab?[
   [x0,sign>0?.78:1],[x0+long*.13,1],[x1-long*.13,1],[x1,sign<0?.78:1]
  ]:[[x0,1],[x1,1]];
  const rings=sections.map(([x,w])=>H(x).map(([a,b,h])=>at(a,b*w,h-(w<1&&h>height-.6?.18:0))));
  if(!design)for(let k=1;k<rings.length;k++)for(let i=0;i<10;i++){
   const j=(i+1)%10;
   out.poly([rings[k-1][i],rings[k][i],rings[k][j],rings[k-1][j]],i>=2&&i<=6?roof:body);
  }
  if(!design){out.poly(rings[0],body);out.poly(rings.at(-1),body)}
  const visibleSpan=long*(cab?.72:.85);
  for(const side of [-1,1]){
   const y=side*(width/2+.02);
   for(let j=0;j<7;j++){
    const a=-visibleSpan+j*(visibleSpan*2/7),b=a+visibleSpan*.21;
    out.poly([at(a,y,2.06),at(b,y,2.06),at(b,y,3.09),at(a,y,3.09)],glass);
   }
   out.poly([at(-visibleSpan,y,1.35),at(visibleSpan,y,1.35),at(visibleSpan,y,1.57),at(-visibleSpan,y,1.57)],trim);
  }
  if(cab&&!design){
   const x=sign*(x0-.01),half=width*.32;
   out.poly([at(x,-half,2.43),at(x,half,2.43),at(x,half*.86,height-.48),at(x,-half*.86,height-.48)],glass);
   for(const y of [-half*.86,half*.86])out.poly([at(x,y-.12,1.54),at(x,y+.12,1.54),at(x,y+.12,1.67),at(x,y-.12,1.67)],"#f4ebc8");
  }
  for(const span of [-.53,.53])for(const side of [-1,1]){
   const x=long*span,y=side*width*.27;
   out.box([at(x-.96,y-.24,0),at(x+.96,y-.24,0),at(x+.96,y+.24,0),at(x-.96,y+.24,0)],.81,"#505a53");
  }
  if(!design)for(const x of [-long*.42,long*.42]){
   out.box([at(x-.8,-.69,height-.01),at(x+.8,-.69,height-.01),at(x+.8,.69,height-.01),at(x-.8,.69,height-.01)],.16,"#a0ada6","#c7d0c9");
  }
  if(car.panUp&&!design){
   out.beam(at(-.8,-.42,height+.12),at(.38,-.28,height+.62),.1,"#4c5f55");
   out.beam(at(.38,-.28,height+.62),at(-.21,0,height+1.04),.1,"#4c5f55");
   out.beam(at(-.21,-.72,height+1.04),at(-.21,.72,height+1.04),.10,"#40534b");
  }
 }
 function stockStyle(car,s){
  const family=car.family;
  const design=car.design||s.metro||family==="KLV-EV1"?null:
   family==="KLV-F12"&&typeof KLVF12Design!=="undefined"?KLVF12Design:
   family==="LRP-20000-5000"&&typeof LRP20000Design!=="undefined"?LRP20000Design:
   family==="KLV-7-300"&&typeof KLV7Design!=="undefined"?KLV7Design:
   typeof KLV9Design!=="undefined"?KLV9Design:null;
  const body=design?.livery.body||car.design?.livery?.body||(s.metro?(s.metro==="metro1"?"#e9eddf":"#e1e9e9"):
   family==="KLV-F12"?"#e4ece7":family==="LRP-20000-5000"?"#e8e8dc":"#e7ebe5");
  const trim=s.metro==="metro1"?"#95539a":s.metro==="metro2"?"#268081":
   family==="KLV-F12"?"#299285":family==="LRP-20000-5000"?"#688b72":"#b99851";
  return {length:design?.length_m||car.design?.length||20,width:design?.width_m||car.design?.width||2.9,
   height:design?.roof_m||car.design?.height||4,body,trim,roof:"#ccd7d0",glass:"#35565f",design};
 }
 return {tile,car};
})();
