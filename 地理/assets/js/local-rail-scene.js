function stableAttributes(el,attrs){const previous=el._railAttributes||(el._railAttributes=Object.create(null));for(const [key,value] of Object.entries(attrs)){const v=String(value);if(previous[key]!==v){el.setAttribute(key,v);previous[key]=v}}}
function stableOrder(layer,nodes){const old=layer._railOrder||[];if(old.length===nodes.length&&old.every((n,i)=>n===nodes[i]))return;if(typeof layer.insertBefore==="function"&&typeof layer.removeChild==="function"){const wanted=new Set(nodes);for(const n of old)if(!wanted.has(n)&&n.parentNode===layer)layer.removeChild(n);for(let i=0;i<nodes.length;i++){const n=nodes[i],at=layer.children[i]||null;if(at!==n)layer.insertBefore(n,at)}}else layer.replaceChildren(...nodes);layer._railOrder=nodes.slice()}
// The body silhouette is painted before individual shaded panels, so SVG
// antialiasing cannot expose scenery through the closed skin at panel seams.
function stockHull(points){
 const ps=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 function half(q){const o=[];for(const p of q){while(o.length>=2&&cross(o.at(-2),o.at(-1),p)<=1e-9)o.pop();o.push(p)}return o.slice(0,-1)}
 return half(ps).concat(half(ps.reverse()));
}
function stockView(A,B,C){
 const v=[B[0]*C[1]-C[0]*B[1],C[0]*A[1]-A[0]*C[1],A[0]*B[1]-B[0]*A[1]];
 return v[2]<0?v.map(x=>-x):v;
}
// Dimensioned solid KLV-9 shell; immutable geometry and cached projected faces.
const klvMeshes=new WeakMap();
function buildKLV9Mesh(design,mc,panUp=true){
 const L=design.length_m,W=design.width_m,H=design.roof_m,B=W/2,lo=-L/2+.2,hi=L/2-.2,body=design.livery.body,glass=design.livery.window,gold=design.livery.gold,mask=design.livery.front;
 const faces=[],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
 function face(id,pts,fill,stroke="none",sw=.015,details=[],layer=1){const n=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));const f={id,pts,n,fill,stroke,sw,details,layer};faces.push(f);return f}
 const poly=(pts,fill,stroke="none",sw=.015)=>({pts,fill,stroke,sw}),line=(pts,stroke,sw=.025)=>({pts,stroke,sw,fill:"none",open:true});
 const ring=(x,b,h)=>[[x,-b*.78,1.1],[x,-b,1.4],[x,-b,h-.46],[x,-b*.91,h-.23],[x,-b*.70,h-.075],[x,-b*.38,h],[x,b*.38,h],[x,b*.70,h-.075],[x,b*.91,h-.23],[x,b,h-.46],[x,b,1.4],[x,b*.78,1.1]];
 const sections=mc?[ring(lo,B*.79,H-.33),ring(lo+.48,B*.94,H-.10),ring(lo+1.55,B,H),ring(hi,B,H)]:[ring(lo,B,H),ring(hi,B,H)];
 const shade=["#bbc5bd",body,"#c5cec7","#d3dcd4","#dfe5df","#e5eae5","#d5ddd7","#c5cfc7","#b4c0b7","#e0e5df","#a3ada6","#a0a9a3"];
 const texture=(asset,origin,x,y,w,h)=>({image:asset,origin,u:[1,0,0],v:[0,0,-1],x,y,w,h});
 for(let k=0;k<sections.length-1;k++)for(let j=0;j<12;j++){
  const a=sections[k],b=sections[k+1],q=(j+1)%12,f=face("shell-"+k+"-"+j,[a[j],b[j],b[q],a[q]],shade[j]);
  if(j!==1&&j!==9)continue;const sign=j===1?-1:1;
  if(k===sections.length-2)f.details.push(texture("klv-9-"+(mc?"mc":"m")+"-detail-body.svg",[0,sign*(B+.003),0],-L/2,-4.5,L,3.4));
  else if(mc){const A=a[j],C=b[j],D=b[q],E=a[q],uv=(u,v)=>A.map((_,i)=>(1-u)*((1-v)*A[i]+v*E[i])+u*((1-v)*C[i]+v*D[i])),lower=j===1?.48:.14,upper=j===1?.93:.54;
    f.details.push(poly([uv(.08,lower),uv(.94,lower),uv(.94,upper),uv(.08,upper)],mask,gold,.045),poly([uv(.16,lower+.055),uv(.88,lower+.055),uv(.88,upper-.055),uv(.16,upper-.055)],glass,"#80999b",.018),line([uv(.18,j===1?upper-.09:lower+.09),uv(.85,j===1?upper-.09:lower+.09)],"#9db5b5",.024));
  }
 }
 for(const [i,x] of [[0,lo],[sections.length-1,hi]]){
  const r=sections[i],front=mc&&i===0,pts=i===0?r:r.slice().reverse(),f=face(front?"cab-front":"gangway-end-"+i,pts,front?body:"#b7c1b9"),b=Math.abs(r[2][1]),h=r[5][2],p=(y,z)=>[x,y,z],P=ys=>ys.map(q=>p(q[0],q[1]));
  if(front){
   f.details.push(poly(P([[-b*.93,2.50],[-b*.92,h-.53],[-b*.65,h-.17],[b*.65,h-.17],[b*.92,h-.53],[b*.93,2.50]]),mask),poly(P([[-b*.75,2.61],[-b*.78,h-.54],[-b*.51,h-.26],[b*.51,h-.26],[b*.78,h-.54],[b*.75,2.61]]),glass,gold,.042),line(P([[0,2.64],[0,h-.28]]),"#52666b",.046),line(P([[-b*.64,h-.52],[b*.65,h-.52]]),"#9bb8b9",.038),poly(P([[-.28,h-.16],[.28,h-.16],[.28,h-.07],[-.28,h-.07]]),"#253331"),line(P([[-.46,2.70],[-.12,3.00]]),"#26383b",.036),line(P([[.46,2.70],[.12,3.00]]),"#26383b",.036));
   for(const s of [-1,1])f.details.push(poly(P([[s*.98,2.41],[s*.35,2.18],[s*.79,1.99]]),gold,"#8f723d",.02),poly(P([[s*.95,2.32],[s*.55,2.18],[s*.80,2.10]]),"#303b3b"),poly(P([[s*.88,2.29],[s*.65,2.21],[s*.80,2.17]]),"#f0ede0","#90958b",.012));
   f.details.push(poly(P([[-.66,1.30],[-.75,1.62],[-.55,1.99],[0,2.05],[.55,1.99],[.75,1.62],[.66,1.30]]),"#eef1ec","#a1aba2",.024),line(P([[0,1.30],[0,2.05]]),"#a0aaa1",.016));
  }else{
   f.details.push(poly(P([[-.68,1.13],[.68,1.13],[.68,3.38],[-.68,3.38]]),"#303a38","#65716b",.035),poly(P([[-.48,1.22],[.48,1.22],[.48,3.25],[-.48,3.25]]),"#586460","#909c93",.025),poly(P([[-.30,1.30],[.30,1.30],[.30,3.09],[-.30,3.09]]),"#a6b0a9","#626e68",.018),poly(P([[-.20,2.22],[.20,2.22],[.20,2.86],[-.20,2.86]]),glass));
   for(const s of [-1,1])for(let j=0;j<3;j++)f.details.push(line(P([[s*(.54+j*.045),1.25],[s*(.54+j*.045),3.26]]),"#222d2a",.025));
  }
 }
 function box(id,x0,x1,y0,y1,z0,z1,top,side,end,details=[],layer=0){
  face(id+"-top",[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],top,"#75837a",.018,details,layer);
  face(id+"-left",[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],side,"none",0,[],layer);
  face(id+"-right",[[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],side,"none",0,[],layer);
  face(id+"-front",[[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],end,"none",0,[],layer);
  face(id+"-back",[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],end,"none",0,[],layer);
 }
 // Wheel tread is on the rail datum, with the existing axle positions.
 for(const s of [-1,1]){const y=s*(design.gauge_mm/2000+.065);face("bogie-"+s,s>0?[[hi,y,0],[lo,y,0],[lo,y,1.10],[hi,y,1.10]]:[[lo,y,0],[hi,y,0],[hi,y,1.10],[lo,y,1.10]],"none","none",0,[texture("klv-9-underframe-detail.svg",[0,y,0],-L/2,-1.1,L,1.1)],0)}
 for(const [i,x] of [-4.7,-1.4,1.8].entries())box("underfloor-"+i,x,x+2.8,-.68,.68,.43,1.08,"#656f69","#444e49","#303d37");
 // Preserve the two air-conditioning locations from the original roof plan.
 for(const [i,x] of [-5.5,3.5].entries()){
  const z=H+.09,ds=[];for(let q=x+.16;q<x+2.68;q+=.14)ds.push(line([[q,-.73,z],[q,.73,z]],"#75837d",.028));
  box("hvac-"+i,x,x+2.8,-.84,.84,H-.045,z,"#c0c9c3","#9ca9a0","#89968e",ds,2);
 }
 if(!mc){const x=.25,z=H+.10,head=panUp?(design.visual_geometry?.pantograph_contact_height_m??5.1):z+.27,knee=panUp?H+.57:z+.18;box("pan-base",x-1.0,x+1.25,-.78,.78,H-.03,z,"#aab8ae","#84968b","#718379",[],2);
  const f=face("pan-frame",[[x-1.0,-.73,z],[x+1.25,-.73,z],[x+1.25,.73,z],[x-1.0,.73,z]],"none","none",0,[],3);
  for(const s of [-1,1]){f.details.push(line([[x-.88,s*.55,z],[x+.55,s*.32,knee],[x-.28,s*.20,head]],"#46584e",.065));f.details.push(line([[x+.78,s*.55,z],[x+.55,s*.32,knee]],"#64766b",.045))}
  f.details.push(line([[x-.28,-.79,head],[x-.28,.79,head]],"#35463d",.085),line([[x-.37,-.79,head],[x-.37,.79,head]],"#8b9991",.045));
 }
 for(const [i,x] of [[0,lo],[1,hi]]){const a=i?x:x-.2,b=i?x+.2:x;box("coupler-"+i,a,b,-.24,.24,.72,.94,"#717b73","#343e39","#29352f");if(!mc||i===1)box("bellows-"+i,a,b,-.66,.66,1.12,3.36,"#59635d","#333d39","#48544c",[],1)}
 return faces;
}
function paintKLV9(g,svg,at,type,flip,design,panUp=true){
 let cache=klvMeshes.get(design);if(!cache){cache={};klvMeshes.set(design,cache)}const mc=type.toLowerCase()==="mc",variant=mc?"mc":panUp?"m-up":"m-down",mesh=cache[variant]||(cache[variant]=buildKLV9Mesh(design,mc,panUp));
 const s=flip?-1:1,O=at(0,0,0),X=at(s,0,0),Y=at(0,s,0),Z=at(0,0,1),A=X.map((v,i)=>v-O[i]),B=Y.map((v,i)=>v-O[i]),C=Z.map((v,i)=>v-O[i]);
 stableAttributes(g,{transform:"translate("+O.map(v=>v.toFixed(6)).join(" ")+")","data-stock-model":"klv9-solid-v2","data-pantograph":mc?"none":panUp?"raised":"lowered"});
 const key=[...A,...B,...C].map(v=>v.toFixed(6)).join("|")+"|"+variant+"|"+flip;if(g._meshKey===key)return g;g._meshKey=key;
 const view=stockView(A,B,C);
 const dot=(a,b)=>a.reduce((v,q,i)=>v+q*b[i],0),project=p=>[A[0]*p[0]+B[0]*p[1]+C[0]*p[2],A[1]*p[0]+B[1]*p[1]+C[1]*p[2]],fmt=p=>p.map(v=>v.toFixed(5)).join(" "),nodes=g._meshNodes||(g._meshNodes=new Map()),visible=[];
 let skin=nodes.get("closed-skin");
 if(!skin){skin=svg("polygon");nodes.set("closed-skin",skin);}
 const skinSource=mesh.filter(f=>f.id.startsWith("shell-")||f.id==="cab-front"||f.id.startsWith("gangway-end-"));
 stableAttributes(skin,{points:stockHull(skinSource.flatMap(f=>f.pts.map(project))).map(fmt).join(" "),fill:design.livery.body,
  "fill-opacity":1,"data-stock-shell":"opaque"});
 visible.push({group:skin,layer:.5,depth:0,id:"closed-skin"});
 for(const f of mesh){if(dot(f.n,view)<=1e-7)continue;let group=nodes.get(f.id);if(!group){group=svg("g");nodes.set(f.id,group);stableAttributes(group,{"data-part":f.id});group.parts=[]}
  const parts=[f,...f.details];for(let i=0;i<parts.length;i++){const p=parts[i],tag=p.image?"image":p.open?"polyline":"polygon";let node=group.parts[i];if(!node){node=svg(tag);group.parts[i]=node;group.append(node)}
   if(p.image)stableAttributes(node,{href:"assets/railway/"+p.image,x:p.x,y:p.y,width:p.w,height:p.h,preserveAspectRatio:"none",transform:"matrix("+fmt([...project(p.u),...project(p.v),...project(p.origin)])+")"});
   else {
    const solid=i===0&&p.fill!=="none",seal=solid&&p.stroke==="none";
    stableAttributes(node,{points:p.pts.map(q=>fmt(project(q))).join(" "),fill:p.fill,stroke:seal?p.fill:p.stroke,
     "fill-opacity":1,"stroke-width":(seal?.022:p.sw)*Math.hypot(...C),"stroke-linecap":"round","stroke-linejoin":"round"});
   }
  }
  visible.push({group,layer:f.layer,depth:f.pts.reduce((v,p)=>v+dot(p,view),0)/f.pts.length,id:f.id});
 }
 visible.sort((a,b)=>a.layer-b.layer||a.depth-b.depth||a.id.localeCompare(b.id));stableOrder(g,visible.map(v=>v.group));return g;
}
const RailStockRenderer={attributes:stableAttributes,order:stableOrder,paintKLV9,hull:stockHull,view:stockView};
// Physical rail/overhead assembly shared by the Tsapa and local dioramas.
const RailTrackAssembly=(()=>{
 const ballast="#8c8d82",sleeper="#5d5e56",steel="#424b49",head="#b9bcb5",
       contact="#626c66",messenger="#8a9288",dropper="#92988f",mast="#65736c",brace="#87938b";
 function section(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  if(!Number.isFinite(length)||length<1e-7)return null;
  const ux=dx/length,uy=dy/length;
  const point=(d,side=0,z=0)=>[a[0]+ux*d-uy*side,a[1]+uy*d+ux*side,z];
  const pair=(side,z,lo=0,hi=length)=>[point(lo,side,z),point(hi,side,z)];
  return {length,point,pair,bed:[point(0,-1.7,-.16),point(length,-1.7,-.16),point(length,1.7,-.16),point(0,1.7,-.16)],
   // Wire ends at both faces of an unwired loading bay, even for a segment
   // straddling the boundary or digitized in the reverse direction.
   wired(loadZone){
    if(!loadZone)return [[0,length]];
    const [x0,x1]=loadZone;
    if(Math.abs(ux)<1e-9)return a[0]>=x0&&a[0]<=x1?[]:[[0,length]];
    const q=(x0-a[0])/ux,r=(x1-a[0])/ux,lo=Math.max(0,Math.min(q,r)),hi=Math.min(length,Math.max(q,r));
    if(lo>=hi)return [[0,length]];
    return [[0,lo],[hi,length]].filter(([l,h])=>h-l>1e-7);
   }
  };
 }
 return Object.freeze({section,ballast,sleeper,steel,head,contact,messenger,dropper,mast,brace});
})();
// Shared Tsapa-style local railway renderer; existing model coordinates are preserved.
const klv9ConfirmedDesign={length_m:20,width_m:2.9,roof_m:4,gauge_mm:1468.5,livery:{body:"#e8e9e6",front:"#414747",gold:"#c49338",window:"#33555e"}};
function mountLocal(model,fleet,els,cfg){
 const root=els.root,ns="http://www.w3.org/2000/svg",svg=(tag,attrs={},content)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(content!==undefined)e.textContent=content;return e},add=(g,tag,attrs,content)=>{const e=svg(tag,attrs,content);g.append(e);return e},group=()=>svg("g"),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=p=>p.map(v=>v.toFixed(3)).join(",");
 const pts=model.tracks.flatMap(t=>t.points),lo=Math.min(...pts.map(p=>p[0]))-45,hi=Math.max(...pts.map(p=>p[0]))+45,yl=Math.min(-42,...pts.map(p=>p[1]))-(cfg.stations?48:8),yh=Math.max(42,...pts.map(p=>p[1]))+18;
 const aspect=960/350,baseW=460,gauge=model.spec.gaugeMm/1000,continuous=!!cfg.stations,alignment=continuous&&model.alignment;let x=0,y=15,z=1,view="oblique",target="",last="",latest=[0,0,false],P,rolling,minZoom,windowBounds=null,signalLamps=[],branchMode=false,overviewCenter=null;const carNodes=new Map();const trackBounds=model.tracks.map(t=>({t,lo:Math.min(...t.points.map(p=>p[0])),hi:Math.max(...t.points.map(p=>p[0]))}));
 const choices=new Map([["station",[0,15]],["west",cfg.west],["lead",cfg.lead],...model.roads.map(r=>[r.id,model.nodes[r.id]])]);if(cfg.east)choices.set("east",cfg.east);if(continuous){for(const o of model.observed||[])choices.set(o.id,o.p);for(const st of cfg.stations)choices.set(st.code,[st.x-cfg.km*1000,7]);for(const o of [...(model.spec.branch.observation||[{id:"DT-East",p:model.nodes["DT-East"]}]),...(model.spec.south?.observation||[])])choices.set(o.id,o.p);}
 function option(e,v,t){if(!e)return;const o=document.createElement("option");o.value=v;o.textContent=t;e.append(o)}
 if(continuous){for(const st of cfg.stations)option(els.place,st.code,st.name+"駅");for(const o of [...(model.spec.branch.observation||[{id:"DT-East",label:"デルタイ・テンカン国方面"}]),...(model.spec.south?.observation||[])])option(els.place,o.id,o.label);for(const o of model.observed||[])option(els.place,o.id,o.label);for(const r of model.roads)option(els.place,r.id,r.id+" 留置線")}else{option(els.place,"station","駅構内");option(els.place,"west",cfg.westName+"方面");if(cfg.east)option(els.place,"east",cfg.eastName+"方面");option(els.place,"lead","車庫連絡線");for(const [i,r] of model.roads.entries())option(els.place,r.id,"留置"+(i+1)+"番線");}option(els.place,"free","自由移動");
 option(els.follow,"","自由移動");for(const u of [...fleet.units,...fleet.reserves].filter(u=>u.pool==="domestic"))option(els.follow,u.id,u.id);for(const u of model.followUnits||[])option(els.follow,u.id,u.name||u.id);
 if(els.position){els.position.min=String(lo);els.position.max=String(hi)}if(els.km){els.km.min=String(cfg.km+lo/1000);els.km.max=String(cfg.km+hi/1000)}
 function polygon(g,ps,fill,stroke="none"){add(g,"polygon",{points:ps.map(p=>fmt(P(...p))).join(" "),fill,stroke,"stroke-width":.18})}
 function line(g,ps,stroke,sw){add(g,"polyline",{points:ps.map(p=>fmt(P(...p))).join(" "),stroke,"stroke-width":sw,fill:"none","stroke-linejoin":"round","stroke-linecap":"round"})}
 function ground(g,a,b,c,d,h,fill,stroke){polygon(g,[[a,b,h],[c,b,h],[c,d,h],[a,d,h]],fill,stroke)}
 function box(g,a,b,w,d,h,roof="#8c9b91",wall="#e4dfd0"){polygon(g,[[a,b,0],[a,b+d,0],[a,b+d,h],[a,b,h]],"#b7b3a4","#74776b");polygon(g,[[a,b+d,0],[a+w,b+d,0],[a+w,b+d,h],[a,b+d,h]],wall,"#74776b");ground(g,a,b,a+w,b+d,h,roof,"#74776b")}
 function desiredWindow(){const width=baseW/z,overview=continuous&&width>3500,half=overview?hi-lo:Math.max(640,width/2+Math.abs(yh-yl)*.35+240);return {lo:continuous?Math.max(lo,x-half):lo,hi:continuous?Math.min(hi,x+half):hi,overview,center:x,half,branch:alignment?branchMode&&x>=model.spec.branch.turnouts[0].x+2050:continuous&&y< -90&&x>model.spec.branch.turnouts[0].x+2500&&x<=model.spec.branch.endX+45}}
 function clippedTracks(w){if(!continuous||w.overview)return model.tracks;const out=[];for(const {t,lo,hi} of trackBounds){if(hi<w.lo||lo>w.hi)continue;if(lo>=w.lo&&hi<=w.hi){out.push(t);continue}let part=[],origin=0,walked=0;function flush(){if(part.length>1)out.push({...t,points:part,distanceOrigin:origin});part=[]}for(let i=1;i<t.points.length;i++){const a=t.points[i-1],b=t.points[i],dx=b[0]-a[0],len=Math.hypot(dx,b[1]-a[1]),prev=walked;walked+=len;let l=0,h=1;if(Math.abs(dx)<1e-9){if(a[0]<w.lo||a[0]>w.hi){flush();continue}}else{const f=(w.lo-a[0])/dx,g=(w.hi-a[0])/dx;l=Math.max(0,Math.min(f,g));h=Math.min(1,Math.max(f,g));if(h<=l){flush();continue}}const p=f=>[a[0]+dx*f,a[1]+(b[1]-a[1])*f],u=p(l),v=p(h);if(part.length&&Math.hypot(part.at(-1)[0]-u[0],part.at(-1)[1]-u[1])>1e-6)flush();if(!part.length){origin=prev+l*len;part.push(u)}part.push(v);if(h<1)flush()}flush()}return out}
 function rebuild(){
  const o=view==="overhead"?.34:.65,d=view==="overhead"?.94:.63,s=view==="overhead"?.06:.14,h=view==="overhead"?.66:1,overview=desiredWindow().overview;
  const ref=alignment?alignment.mainHeading(0):0,cos=Math.cos(ref),sin=Math.sin(ref),project=(a,b,c=0)=>[a+o*b,-s*a+d*b-h*c];
  P=(a,b,c=0)=>{if(alignment&&overview){const p=alignment.mapPoint(a,b);return [p[0]*alignment.mapScale,p[1]*alignment.mapScale]}const q=alignment?alignment.world(a,b):[a,b],u=q[0]*cos+q[1]*sin,v=-q[0]*sin+q[1]*cos;return project(u,v,c+(continuous&&model.elevation?model.elevation(a,b)-model.spec.vertical.datumM:0))};P.height=h;
  const corners=alignment?[[alignment.bounds.minX*alignment.mapScale,alignment.bounds.minY*alignment.mapScale],[alignment.bounds.maxX*alignment.mapScale,alignment.bounds.maxY*alignment.mapScale]]:[[lo,yl],[hi,yl],[lo,yh],[hi,yh]].map(p=>P(...p));minZoom=baseW/Math.max(Math.max(...corners.map(p=>p[0]))-Math.min(...corners.map(p=>p[0]))+2000,(Math.max(...corners.map(p=>p[1]))-Math.min(...corners.map(p=>p[1]))+2000)*aspect,alignment?model.spec.lengthM+1000:0);
  const board=group(),land=group(),rails=group(),furniture=group(),stock=rolling||group(),front=group();rolling=stock;const layers=[board,land,rails,furniture,stock,front];function installLayers(){if(continuous&&root.children.length===6&&typeof root.replaceChild==="function"){for(let i=0;i<layers.length;i++)if(root.children[i]!==layers[i])root.replaceChild(layers[i],root.children[i])}else root.replaceChildren(...layers)}signalLamps=[];windowBounds=desiredWindow();const w=windowBounds,xlo=w.lo,xhi=w.hi,near=(a,b=0)=>a+b>=xlo&&a-b<=xhi;const branchFocus=w.branch;const junction=alignment&&Math.abs(x-(model.spec.branch.turnouts[0].x+1000))<2400;const terminal=model.terminal,atPort=!!terminal&&terminal.bounds.lo<xhi&&terminal.bounds.hi>xlo;const renderY0=branchFocus?-225:atPort?Math.min(-50,terminal.bounds.lowY):alignment&&!junction?-50:alignment?Math.max(yl,-89):yl,renderY1=branchFocus?-130:yh;
  if(alignment&&w.overview){const scale=alignment.mapScale,bb=alignment.bounds;add(board,"rect",{x:(bb.minX-4)*scale,y:(bb.minY-4)*scale,width:(bb.maxX-bb.minX+8)*scale,height:(bb.maxY-bb.minY+8)*scale,fill:"#a8b298"});for(const points of [...alignment.traces,alignment.east,alignment.south])add(rails,"polyline",{points:points.map(p=>fmt(p.map(v=>v*scale))).join(" "),fill:"none",stroke:"#424b49","stroke-width":Math.max(3.1,baseW/z/960*1.6),"stroke-linejoin":"round","stroke-linecap":"round"});installLayers();return}
  polygon(board,[[xlo,renderY1,-.25],[xhi,renderY1,-.25],[xhi,renderY1,-2.6],[xlo,renderY1,-2.6]],"#a39a83","#706955");if(!continuous||w.overview||!model.landscape)ground(board,xlo,renderY0,xhi,renderY1,-.25,"#a8b298","#777e69");else{const colors={valley:["#a4b496","#80956c"],farmland:["#bdc49b","#a1ad79"],woodland:["#9ba98e","#73896a"],upland:["#aca78e","#8c8972"],dry:["#c8b491","#ad956f"],desert:["#dabd90","#b4976e"],station:["#b7b7a4","#a4aa93"]};for(let a=Math.floor(xlo/32)*32;a<xhi;a+=32){const l=Math.max(xlo,a),r=Math.min(xhi,a+32),b=model.landscape((l+r)/2,branchFocus?-178:0),[groundColor,sideColor]=colors[b];ground(land,l,renderY0,r,renderY1,-.25,groundColor);for(const side of branchFocus?[-222,-134]:[-44,Math.min(renderY1-8,94)]){const edge=side+(side<0?-3:3),height=b==="upland"?4.2:b==="woodland"?2.4:b==="farmland"?.3:b==="desert"?.32:b==="dry"?.55:.8;polygon(land,[[l,side,-.25],[r,side,-.25],[r,edge,height],[l,edge,height]],sideColor)}}}if(w.overview){for(const t of model.tracks)add(rails,"polyline",{points:t.points.map(p=>fmt(P(...p))).join(" "),fill:"none",stroke:t.kind==="branch"?"#526e5b":"#424b49","stroke-width":Math.max(3.1,baseW/z/960*1.2),"stroke-linejoin":"round"});installLayers();return}
  if(!continuous){ground(land,xlo,-34,xhi,-22,-.22,"#c8c8bb");for(let a=xlo+5;a<xhi;a+=12)line(land,[[a,-28,-.18],[a+5,-28,-.18]],"#e5dfc9",.24)}
  const centers=continuous?(branchFocus?[]:cfg.stations.map(st=>st.x-cfg.km*1000).filter(a=>near(a,150))):[0];for(const center of centers)for(let a=center-110;a<center+110;a+=33){box(land,a,-20,19,8,4.8,"#79877d");for(let b=a+2;b<a+17;b+=4)polygon(land,[[b,-11.98,1],[b+1.5,-11.98,1],[b+1.5,-11.98,2.4],[b,-11.98,2.4]],"#52696d","#f1ede1")}
  for(let a=Math.ceil(xlo/24)*24;a<xhi;a+=24){if(centers.some(v=>Math.abs(a-v)<130)||continuous&&a>model.spec.branch.turnouts[0].x-60&&a<model.nodes["DT-East"][0]+350)continue;const ty=branchFocus?-216:-38,zone=continuous&&model.landscape?model.landscape(a,branchFocus?-178:0):"woodland";if(zone==="desert"||zone==="dry"||(zone==="farmland"&&Math.round(a/24)%4!==0))continue;const p=P(a,ty,3);line(land,[[a,ty,0],[a,ty,3.5]],"#74674e",.3);add(land,"ellipse",{cx:p[0],cy:p[1],rx:2.2,ry:1.6,fill:"#647f60",stroke:"#51694c","stroke-width":.16});add(land,"ellipse",{cx:p[0]-.5,cy:p[1]-.5,rx:1.4,ry:1,fill:"#849873"})}
  if(!w.overview&&!branchFocus){
   model.scenery?.draw(land,P,xlo,xhi,{lowY:renderY0,highY:renderY1});
   if(atPort)terminal.draw(land,P,xlo,xhi,{layer:"ground",lowY:renderY0,highY:renderY1,detail:z});
   for(const r of model.westernWater||[]){
    const l=r.x-r.width/2,h=r.x+r.width/2;
    if(h<xlo||l>xhi)continue;
    polygon(land,[[l-11,renderY0,-1],[h-11,renderY0,-1],[h+13,renderY1,-1],[l+13,renderY1,-1]],"#829e9b","#617c78");
    for(const q of [.14,.43,.78])line(land,[[l+r.width*q,renderY0,-.95],[l+r.width*q+12,renderY1,-.95]],"#a3b6aa",.24);
    for(let a=l+8;a<h;a+=27){
      polygon(land,[[a-1.8,1.0,-1.55],[a+1.8,1.0,-1.55],[a+1.8,1.0,-.20],[a-1.8,1.0,-.20]],"#9c9e8d","#85958d");
      polygon(land,[[a+1.8,1.0,-1.55],[a+1.8,3.8,-1.55],[a+1.8,3.8,-.20],[a+1.8,1.0,-.20]],"#87968e","#79877e");
    }
    ground(land,l-4,-1.75,h+4,5.95,-.15,"#a3a99b","#838a7a");
    for(const y of [-1.75,5.95]){line(furniture,[[l-4,y,.12],[h+4,y,.12]],"#626e6a",.27);line(furniture,[[l-4,y,.72],[h+4,y,.72]],"#58675f",.20);
      for(let a=l-3;a<=h+4;a+=5.4)line(furniture,[[a,y,.08],[a,y,.72]],"#677b70",.13);}
   }
   if(typeof HavareikiEquipmentView!=="undefined"){
    if(model.passengerFacilities)HavareikiEquipmentView.drawPassenger(model.passengerFacilities,furniture,xlo,xhi,{ground,box,line});
    if(model.facilities)HavareikiEquipmentView.drawFacilities(model.facilities.filter(f=>!atPort||f.id!=="TP-F"),furniture,xlo,xhi,{ground,box,line});
   }
   if(atPort)terminal.draw(furniture,P,xlo,xhi,{layer:"furniture",lowY:renderY0,highY:renderY1,detail:z});
  }
  const A=RailTrackAssembly, paths={ballast:[],sleepers:[],steel:[],contact:[],messenger:[],droppers:[],poles:[],braces:[]},shown=[],poleKeys=new Set(),mod=(x,m)=>(x%m+m)%m;
  const seg=(key,a,b)=>paths[key].push("M"+fmt(P(...a))+"L"+fmt(P(...b)));
  for(const t of clippedTracks(w)){
   if(branchFocus&&t.kind!=="branch")continue;
   if(alignment&&!branchFocus&&t.kind==="branch"&&t.points[0][0]>model.spec.branch.turnouts[0].x+3500)continue;
   const ps=continuous&&model.elevation?t.points.flatMap((p,i)=>{
    if(!i)return [p];
    const a=t.points[i-1],n=Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1])/12);
    return Array.from({length:n},(_,j)=>[a[0]+(p[0]-a[0])*(j+1)/n,a[1]+(p[1]-a[1])*(j+1)/n]);
   }):t.points;
   if(ps.length<2)continue;
   shown.push(t.id);
   let chain=t.distanceOrigin||0;
   const sky=(t.contactHeightM??model.spec.contactHeightM??5.1),step=z>1.7?1.15:1.7;
   for(let i=1;i<ps.length;i++){
    const a=ps[i-1],b=ps[i],g=A.section(a,b);
    if(!g)continue;
    const l=g.length,p=g.point;
    paths.ballast.push("M"+g.bed.map(q=>fmt(P(...q))).join("L")+"Z");
    for(let d=mod(.45-chain,step);d<l;d+=step)seg("sleepers",p(d,-1.21,-.045),p(d,1.21,-.045));
    for(const side of [-gauge/2,gauge/2])seg("steel",...g.pair(side,0));
    if(t.electrified!==false){
     const ranges=g.wired(t.loadZone);
     const powered=d=>ranges.some(([lo,hi])=>d>=lo&&d<hi);
     for(const [lo,hi] of ranges){
      seg("contact",...g.pair(0,sky,lo,hi));seg("messenger",...g.pair(0,sky+.65,lo,hi));
     }
     for(let d=mod(4-chain,8);d<l;d+=8)if(powered(d))seg("droppers",p(d,0,sky),p(d,0,sky+.65));
     for(let d=mod(17-chain,35);d<l;d+=35)if(powered(d)){
      const base=p(d,-3.3,0),key=base.slice(0,2).map(x=>Math.round(x*2)).join("|");
      if(poleKeys.has(key))continue;poleKeys.add(key);
      seg("poles",base,p(d,-3.3,sky+1));
      seg("poles",p(d,-3.3,sky+.85),p(d,0,sky+.35));
      seg("braces",p(d,-3.3,sky+.2),p(d,0,sky+.65));
     }
    }
    chain+=l;
   }
   if(t.kind==="storage"&&(!continuous||trackBounds.some(q=>q.t.id===t.id&&Math.abs(q.t.points.at(-1)[0]-ps.at(-1)[0])<1e-6))){
    const b=ps.at(-1);line(furniture,[[b[0]-1,b[1]-1,.7],[b[0]-1,b[1]+1,.7]],"#9b5e3b",.6);
   }
  }
  rails.setAttribute("data-edges",[...new Set(shown)].join(" "));
  add(rails,"path",{d:paths.ballast.join(""),fill:A.ballast,"data-rail-part":"ballast"});
  for(const [key,stroke,sw,part] of [["sleepers",A.sleeper,.24,"sleepers"],["steel",A.steel,.30,"steel"],["steel",A.head,.085,"rail-head"]]){
   add(rails,"path",{d:paths[key].join(""),fill:"none",stroke,"stroke-width":sw,"stroke-linecap":"round","data-rail-part":part});
  }
  for(const p of model.platforms){
   const cx=p.x||0;if(branchFocus||!near(cx,180))continue;
   const side=p.edgeSide||1,edge=p.y+side*(p.edgeOffsetM??1.8),outer=edge+side*(p.widthM??2.4),min=Math.min(edge,outer),max=Math.max(edge,outer),
    h=p.heightM??1.1,half=(p.lengthM??model.spec.platformLength??340)/2,a=cx-half,b=cx+half;
   const body=group(),roof=group();
   for(const [key,value] of Object.entries({"data-platform":p.id,"data-edge-m":edge,"data-track-y":p.y,"data-length-m":b-a,"data-height-m":h}))body.setAttribute(key,String(value));
   furniture.append(body);
   box(body,a,min,b-a,max-min,h,"#dad9ce","#b1b0a4");
   ground(body,a,Math.min(edge,edge+side*.26),b,Math.max(edge,edge+side*.26),h+.015,"#d3ad55");
   for(let q=a+3;q<b;q+=6)if(q>=xlo&&q<=xhi)line(body,[[q,edge+side*.45,h+.018],[q,edge+side*.85,h+.018]],"#b6b4a6",.18);
   // The western station-specific shelter owns the two main platform roofs;
   // loops and native depots have the same dimensioned canopies as Tsapa.
   const covered=/-P[12]$/.test(p.id)&&model.passengerFacilities?.some(st=>st.x===cx);
   if(!covered){
    const cap=Math.min(half*.65,p.canopyLengthM??65);
    for(let q=cx-cap+3;q<cx+cap;q+=12)line(body,[[q,outer-side*.36,h],[q,outer-side*.36,h+2.9]],"#65756b",.23);
    for(const q of [cx-cap*.5,cx+cap*.5])line(body,[[q,outer-side*.45,h+.40],[q+2,outer-side*.45,h+.40]],"#886f53",.40);
    roof.setAttribute("data-platform-roof",p.id);
    roof.setAttribute("opacity",side>0?".48":".95");
    ground(roof,cx-cap,Math.min(edge+side*.3,outer-side*.05),cx+cap,Math.max(edge+side*.3,outer-side*.05),h+2.9,"#8c9b91","#69776d");
    (side>0?front:furniture).append(roof);
   }
  }
  if(continuous){const [cx,cy]=model.spec.branch.crossing;if(near(cx,10)){for(const off of [-.99,.99])line(furniture,[[cx-4,cy+off,.015],[cx+4,cy+off,.015]],"#56615a",.13)}for(const b of [...model.spec.branch.signals,...(model.spec.branch.boundarySignal?[model.spec.branch.boundarySignal]:[]),...(model.spec.south?.signals||[])]){if(!near(b.x,10))continue;line(furniture,[[b.x,b.y,0],[b.x,b.y,3.7]],"#4e5b55",.22);const p=P(b.x,b.y,3.7);add(furniture,"circle",{cx:p[0],cy:p[1],r:.22,fill:"#b93530",stroke:"#303d36","stroke-width":.10})}}
  if(continuous&&model.control){
   for(const s of model.control.nearbySignals(xlo,xhi,branchFocus)){
    const sx=s.x,sy=s.y,h=3.9;
    line(furniture,[[sx,sy,0],[sx,sy,h]],"#5c6863",.18);
    const q=P(sx,sy,h),head=add(furniture,"rect",{x:q[0]-.18,y:q[1]-.54,width:.36,height:1.08,rx:.14,fill:"#263432",stroke:"#5d6b64","stroke-width":.06});
    const lamps=["red","yellow","green"].map((a,i)=>add(furniture,"circle",{cx:q[0],cy:q[1]-.34+i*.34,r:.115,fill:"#39443e","data-signal":s.id,"data-aspect":a}));
    signalLamps.push({s,lamps});
   }
   for(const d of model.control.nearSubstations(xlo,xhi,branchFocus)){
    const a=d.x-9,b=d.y-5;ground(furniture,a-2,b-2,a+20,b+13,.05,"#c1beb0");box(furniture,a,b,12,9,3.8,"#8b9690","#d8d5c9");
    for(let i=0;i<d.units;i++){const u=a+13+(i%3)*2.1,v=b+1+Math.floor(i/3)*3.2;box(furniture,u,v,1.7,2.1,1.7,"#929d97","#aab2aa");for(let j=0;j<3;j++)line(furniture,[[u+.35+j*.47,v+1,.2],[u+.35+j*.47,v+1,2.1]],"#64776b",.10)}
   }
  }
  if(model.spec.throughTracks===2&&!model.spec.explicitPlatforms)box(furniture,-170,-5.9,340,4.1,1.1,"#dad9ce","#b1b0a4");
  for(const [key,stroke,sw] of [["poles",A.mast,.28],["contact",A.contact,.15],["messenger",A.messenger,.12],["droppers",A.dropper,.085],["braces",A.brace,.14]]){
   add(front,"path",{d:paths[key].join(""),fill:"none",stroke,"stroke-width":sw,"stroke-linecap":"round","data-rail-part":key});
  }
  installLayers();
 }
 function camera(){if(continuous){const w=desiredWindow();if(!windowBounds||w.overview!==windowBounds.overview||w.branch!==windowBounds.branch||!w.overview&&(Math.abs(x-windowBounds.center)>Math.max(50,windowBounds.half-baseW/z/2-Math.abs(yh-yl)*.35-65)||w.half>windowBounds.half*1.25))rebuild()}const p=alignment&&windowBounds?.overview&&overviewCenter?overviewCenter:P(x,y),w=baseW/z,h=w/aspect;RailStockRenderer.attributes(root,{"viewBox":[p[0]-w/2,p[1]-h/2,w,h].join(" "),"data-camera-x":x,"data-camera-y":y,"data-zoom":z});if(els.position){const b=continuous&&model.branchKm&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45;els.position.min=String(b?model.spec.branch.turnouts[0].x:lo);els.position.max=String(b?model.spec.branch.endX:hi);els.position.value=String(Math.round(x))}if(els.km&&continuous&&model.branchKm){const b=y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45;els.km.min=String(b?1:cfg.km+lo/1000);els.km.max=String(b?model.spec.branch.lengthM/1000:cfg.km+hi/1000)}if(els.km&&document.activeElement!==els.km)els.km.value=(continuous&&model.branchKm&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45?model.branchKm(x)/1000:cfg.km+x/1000).toFixed(3);if(els.location){const branch=continuous&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=(model.spec.branch.endX||model.nodes["DT-East"][0])+45;const km=branch&&model.branchKm?model.branchKm(x)/1000:cfg.km+x/1000;els.location.textContent=(branch?model.spec.branch.name:continuous&&model.spec.south&&x>model.spec.lengthM?model.spec.south.name:cfg.name)+"　｜　"+km.toFixed(3)+" km"+(continuous&&model.elevation?"　｜　標高 "+Math.round(model.elevation(x,y))+" m":"")}}
 function car(c,i,s){let g=carNodes.get(c.id);if(!g){g=group();g.setAttribute("data-car",c.id);g.setAttribute("data-unit",s.unit);g.addEventListener("click",()=>follow(s.unit));carNodes.set(c.id,g)}const u=c.u[0]<0?c.u.map(v=>-v):c.u,n=[-u[1],u[0]],at=(a,b,h)=>P(c.p[0]+a*u[0]+b*n[0],c.p[1]+a*u[1]+b*n[1],h),design=typeof KLV9Design!=="undefined"?KLV9Design:klv9ConfirmedDesign;if(c.design&&typeof HavareikiEquipmentView!=="undefined")return HavareikiEquipmentView.paint(g,svg,at,c.design);return RailStockRenderer.paintKLV9(g,svg,at,i===0||i===s.cars.length-1?"mc":"m",i===s.cars.length-1,design,i===1&&(s.speed>.1||!/留置|予備|待機/.test(s.status||"留置")))}
 function paint(day,t,visible=true){latest=[day,t,visible];if(!visible)return;const states=model.frame(t,day),s=states.find(q=>q.unit===target);if(s){branchMode=false;overviewCenter=null;x=s.p[0];y=s.p[1]}camera();model.control?.refresh?.(t,day,states);if(model.control){for(const {s,lamps} of signalLamps){const a=model.control.liveAspect?model.control.liveAspect(s.id,t,states).aspect:model.control.aspect(s.id,t).aspect;for(const [i,lamp] of lamps.entries())RailStockRenderer.attributes(lamp,{fill:["red","yellow","green"][i]===a?["#d33d38","#e6ba45","#4cb86c"][i]:"#39443e"})}}const p=P(x,y),w=baseW/z,h=w/aspect,items=(windowBounds?.branch&&!windowBounds.overview?[]:states).flatMap(s=>s.cars.map((c,i)=>({s,c,i,p:P(...c.p)}))).filter(q=>Math.abs(q.p[0]-p[0])<w/2+30&&Math.abs(q.p[1]-p[1])<h/2+20).sort((a,b)=>a.p[1]-b.p[1]);if(windowBounds?.overview){const markers=[];for(const s of states){const p=P(...s.p);let marker=carNodes.get("overview:"+s.unit);if(!marker){marker=svg("circle",{"data-unit":s.unit});marker.addEventListener("click",()=>{z=1;follow(s.unit)});carNodes.set("overview:"+s.unit,marker)}RailStockRenderer.attributes(marker,{cx:p[0],cy:p[1],r:Math.max(2,baseW/z/960*3),fill:"#375b50",stroke:"#e4e9e1","stroke-width":baseW/z/960});markers.push(marker)}RailStockRenderer.order(rolling,markers)}else RailStockRenderer.order(rolling,items.map(q=>car(q.c,q.i,q.s)));
  const key=day+":"+Math.floor(t)+":"+target+":"+Math.floor(x/250)+":"+Math.floor(y/50);if(key!==last){last=key;els.status.textContent="営業走行・回送 "+states.filter(s=>s.tripId).length+"編成　｜　留置・予備 "+states.filter(s=>["留置","予備"].includes(s.status)).length+"編成　｜　構内入出庫 "+states.filter(s=>/入庫回送|出庫回送/.test(s.status)).length+"編成";if(continuous&&model.control){const d=model.control.districtAt(x,y),near=model.control.nearbySignals(x-250,x+250,!!windowBounds?.branch),counts={red:0,yellow:0,green:0};for(const s of near)counts[model.control.aspect(s.id,t).aspect]++;const q=model.control.liveSupply?.(t,day,x,y);els.status.textContent+="　｜　閉塞信号 進行 "+counts.green+"・注意 "+counts.yellow+"・停止 "+counts.red+"　｜　給電区 "+d.id+(d.installedKw==null?"":"（"+d.installedKw/1000+" MW"+(q?"・"+Math.round(q.voltage)+" V":"")+"）")}if(els.caption)els.caption.textContent=items.length?states.filter(s=>items.some(q=>q.s===s)).map(s=>s.unit+" "+s.status+" "+s.speed.toFixed(1)+" km/h").join("　／　"):"表示範囲に車両はありません";els.rows.replaceChildren();for(const s of states){const tr=document.createElement("tr");for(const [i,v] of [s.unit,s.status,s.track,s.speed.toFixed(1)+" km/h",...(model.showDelay?[[s.delayMinutes>=1?"+"+Math.floor(s.delayMinutes)+"分":"",s.waitReason].filter(Boolean).join("　")||"—"]:[])].entries()){const td=document.createElement(i===0?"th":"td");if(i===0)td.scope="row";td.textContent=v;tr.append(td)}tr.addEventListener("click",()=>follow(s.unit));els.rows.append(tr)}}}
 let anchor=null,raf=null;function stop(){anchor=null;if(raf!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=null;latest[2]=false}
 function animate(now){raf=null;if(!anchor)return;const t=Math.min(86399.999,Math.max(latest[0]===anchor.day?latest[1]:0,anchor.t+Math.max(0,(now-anchor.now)/1000)*anchor.rate));paint(anchor.day,t,true);raf=requestAnimationFrame(animate)}
 function sync(day,t,visible=true,rate=0,sampledAt,automatic=false){if(!visible){stop();return}if(rate<=0||typeof requestAnimationFrame!=="function"){stop();paint(day,t,true);return}const continuing=automatic&&anchor&&anchor.day===day&&anchor.rate===rate;anchor={day,t,rate,now:sampledAt??performance.now()};if(!continuing)paint(day,t,true);if(raf===null)raf=requestAnimationFrame(animate)}
 const refresh=()=>{last="";camera();paint(...latest)},follow=id=>{target=id;els.follow.value=id;refresh()},manual=(a,b=y)=>{target="";els.follow.value="";overviewCenter=null;if(alignment&&branchMode){x=clamp(a,model.spec.branch.turnouts[0].x+1750,model.spec.branch.endX);y=clamp(b,-225,-105)}else{x=clamp(a,lo,hi);y=clamp(b,alignment&&model.terminal&&x>=model.terminal.bounds.lo&&x<=model.terminal.bounds.hi?Math.min(-88,model.terminal.bounds.lowY):alignment?-88:yl,yh)}els.place.value="free";refresh()};
 function place(id){target="";els.follow.value="";if(id==="overview"){branchMode=false;x=(lo+hi)/2;y=0;z=minZoom;overviewCenter=alignment?[(alignment.bounds.minX+alignment.bounds.maxX)*alignment.mapScale/2,(alignment.bounds.minY+alignment.bounds.maxY)*alignment.mapScale/2]:null;if(els.zoom)els.zoom.value="1"}else if(choices.has(id)){[x,y]=choices.get(id);branchMode=!!alignment&&id.startsWith("DT-");overviewCenter=null;z=1;if(els.zoom)els.zoom.value="1"}els.place.value=id;refresh()}
 rebuild();camera();els.place.value=continuous?cfg.stations[0].code:"station";els.place.addEventListener("change",()=>place(els.place.value));els.follow.addEventListener("change",()=>follow(els.follow.value));els.position?.addEventListener("input",()=>manual(Number(els.position.value)));els.km?.addEventListener("change",()=>{const v=Number(els.km.value);if(continuous&&model.branchKm&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45){const bx=model.branchX(clamp(v*1000,1950+model.spec.branch.branchExcessM,model.spec.branch.lengthM));manual(bx,-177.9)}else manual((v-cfg.km)*1000)});els.camera?.addEventListener("change",()=>{view=els.camera.value;rebuild();refresh()});els.zoom?.addEventListener("change",()=>{z=Number(els.zoom.value)||1;if(alignment&&overviewCenter&&baseW/z<=3500){const q=alignment.nearestMap(overviewCenter.map(v=>v/alignment.mapScale));branchMode=q.branch;overviewCenter=null;manual(q.x,q.y)}else refresh()});els.jump?.addEventListener("click",()=>{const a=model.frame(latest[1],latest[0]).slice().sort((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-y)-Math.hypot(b.p[0]-x,b.p[1]-y));if(a[0])follow(a[0].unit)});
 if(typeof SceneGestures!=="undefined")SceneGestures.install(root,g=>{const old=z,next=clamp(z*g.scale,minZoom,8),ratio=next/old,[dx,dy]=SceneGestures.shift(root,g,ratio);z=next;if(els.zoom){if(next>=1)SceneGestures.setZoom(els.zoom,next);else els.zoom.value="1";}if(target&&!g.dx&&!g.dy){refresh();return}if(alignment&&windowBounds?.overview){const oldCenter=overviewCenter||P(x,y),p=[oldCenter[0]+dx,oldCenter[1]+dy];target="";els.follow.value="";els.place.value="free";if(baseW/z>3500){overviewCenter=p;refresh();return}const near=alignment.nearestMap(p.map(v=>v/alignment.mapScale));branchMode=near.branch;overviewCenter=null;manual(near.x,near.y);return}const o=P(x,y),px=P(x+1,y),py=P(x,y+1),a=[px[0]-o[0],px[1]-o[1]],b=[py[0]-o[0],py[1]-o[1]],det=a[0]*b[1]-a[1]*b[0];if(Math.abs(det)<1e-6){manual(x+dx,y+dy);return}manual(x+(dx*b[1]-dy*b[0])/det,y+(a[0]*dy-a[1]*dx)/det)},()=>place(continuous?cfg.stations[0].code:"station"),true);
 return {sync,place,stop};
}
const LocalRailScene={mount:mountLocal,trackAssembly:RailTrackAssembly,stock:RailStockRenderer};if(typeof module!=="undefined")module.exports=LocalRailScene;
