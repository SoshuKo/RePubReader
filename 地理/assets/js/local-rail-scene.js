function stableAttributes(el,attrs){const previous=el._railAttributes||(el._railAttributes=Object.create(null));for(const [key,value] of Object.entries(attrs)){const v=String(value);if(previous[key]!==v){el.setAttribute(key,v);previous[key]=v}}}
function stableOrder(layer,nodes){const old=layer._railOrder||[];if(old.length===nodes.length&&old.every((n,i)=>n===nodes[i]))return;if(typeof layer.insertBefore==="function"&&typeof layer.removeChild==="function"){const wanted=new Set(nodes);for(const n of old)if(!wanted.has(n)&&n.parentNode===layer)layer.removeChild(n);for(let i=0;i<nodes.length;i++){const n=nodes[i],at=layer.children[i]||null;if(at!==n)layer.insertBefore(n,at)}}else layer.replaceChildren(...nodes);layer._railOrder=nodes.slice()}
// Dimensioned solid KLV-9 shell; immutable geometry and cached projected faces.
const klvMeshes=new WeakMap();
let passengerClipId=0;
function buildPassengerMesh(design,mc,panUp=true){
 const L=design.length_m,W=design.width_m,H=design.roof_m,B=W/2,lo=-L/2+.2,hi=L/2-.2,body=design.livery.body,glass=design.livery.window,gold=design.livery.gold,mask=design.livery.front;
 const faces=[],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
 function face(id,pts,fill,stroke="none",sw=.015,details=[],layer=1){const n=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));const f={id,pts,n,fill,stroke,sw,details,layer};faces.push(f);return f}
 const poly=(pts,fill,stroke="none",sw=.015)=>({pts,fill,stroke,sw}),line=(pts,stroke,sw=.025)=>({pts,stroke,sw,fill:"none",open:true});
 const ring=(x,b,h)=>[[x,-b*.78,1.1],[x,-b,1.4],[x,-b,h-.46],[x,-b*.91,h-.23],[x,-b*.70,h-.075],[x,-b*.38,h],[x,b*.38,h],[x,b*.70,h-.075],[x,b*.91,h-.23],[x,b,h-.46],[x,b,1.4],[x,b*.78,1.1]];
 const visual=design.visual_geometry||{},tip=visual.cab_tip_width_ratio??.79,drop=visual.cab_tip_roof_drop_m??.33,transition=visual.cab_transition_m??1.55;const sections=mc?[ring(lo,B*tip,H-drop),ring(lo+transition*.31,B*.94,H-.10),ring(lo+transition,B,H),ring(hi,B,H)]:[ring(lo,B,H),ring(hi,B,H)];
 const shade=design.livery.shade||["#bbc5bd",body,"#c5cec7","#d3dcd4","#dfe5df","#e5eae5","#d5ddd7","#c5cfc7","#b4c0b7","#e0e5df","#a3ada6","#a0a9a3"];
 const texture=(asset,origin,x,y,w,h)=>({image:asset,origin,u:[1,0,0],v:[0,0,-1],x,y,w,h});
 for(let k=0;k<sections.length-1;k++)for(let j=0;j<12;j++){
  const a=sections[k],b=sections[k+1],q=(j+1)%12,f=face("shell-"+k+"-"+j,[a[j],b[j],b[q],a[q]],shade[j]);
  if(j!==1&&j!==9)continue;const sign=j===1?-1:1;
  if(k===sections.length-2)f.details.push(texture(design.assets?.[mc?"mc_body":"m_body"]||"klv-9-"+(mc?"mc":"m")+"-detail-body.svg",[0,sign*(B+.003),0],-L/2,-4.5,L,3.4));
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
 for(const s of [-1,1]){const y=s*(design.gauge_mm/2000+.065);face("bogie-"+s,s>0?[[hi,y,0],[lo,y,0],[lo,y,1.10],[hi,y,1.10]]:[[lo,y,0],[hi,y,0],[hi,y,1.10],[lo,y,1.10]],"none","none",0,[texture(design.assets?.underframe||"klv-9-underframe-detail.svg",[0,y,0],-L/2,-1.1,L,1.1)],0)}
 for(const [i,x] of [-4.7,-1.4,1.8].entries())box("underfloor-"+i,x,x+2.8,-.68,.68,.43,1.08,"#656f69","#444e49","#303d37");
 // Preserve the two air-conditioning locations from the original roof plan.
 for(const [i,x] of [-5.5,3.5].entries()){
  const z=H+.09,ds=[];for(let q=x+.16;q<x+2.68;q+=.14)ds.push(line([[q,-.73,z],[q,.73,z]],"#75837d",.028));
  box("hvac-"+i,x,x+2.8,-.84,.84,H-.045,z,"#c0c9c3","#9ca9a0","#89968e",ds,2);
 }
 if(!mc&&panUp!==null){const x=.25,z=H+.10,head=panUp?(design.visual_geometry?.pantograph_contact_height_m??5.1):z+.27,knee=panUp?H+.57:z+.18;box("pan-base",x-1.0,x+1.25,-.78,.78,H-.03,z,"#aab8ae","#84968b","#718379",[],2);
  const f=face("pan-frame",[[x-1.0,-.73,z],[x+1.25,-.73,z],[x+1.25,.73,z],[x-1.0,.73,z]],"none","none",0,[],3);
  for(const s of [-1,1]){f.details.push(line([[x-.88,s*.55,z],[x+.55,s*.32,knee],[x-.28,s*.20,head]],"#46584e",.065));f.details.push(line([[x+.78,s*.55,z],[x+.55,s*.32,knee]],"#64766b",.045))}
  f.details.push(line([[x-.28,-.79,head],[x-.28,.79,head]],"#35463d",.085),line([[x-.37,-.79,head],[x-.37,.79,head]],"#8b9991",.045));
 }
 for(const [i,x] of [[0,lo],[1,hi]]){const a=i?x:x-.2,b=i?x+.2:x;box("coupler-"+i,a,b,-.24,.24,.72,.94,"#717b73","#343e39","#29352f");if(!mc||i===1)box("bellows-"+i,a,b,-.66,.66,1.12,3.36,"#59635d","#333d39","#48544c",[],1)}
 return faces;
}
function paintPassenger(g,svg,at,type,flip,design,panUp=true){
 let cache=klvMeshes.get(design);if(!cache){cache={};klvMeshes.set(design,cache)}const mc=type.toLowerCase()==="mc",variant=mc?"mc":panUp===null?"m-none":panUp?"m-up":"m-down",mesh=cache[variant]||(cache[variant]=buildPassengerMesh(design,mc,panUp));
 const s=flip?-1:1,O=at(0,0,0),X=at(s,0,0),Y=at(0,s,0),Z=at(0,0,1),A=X.map((v,i)=>v-O[i]),B=Y.map((v,i)=>v-O[i]),C=Z.map((v,i)=>v-O[i]);
 stableAttributes(g,{transform:"translate("+O.map(v=>v.toFixed(6)).join(" ")+")","data-stock-model":design.type_id==="KLV-9"?"klv9-solid-v2":(design.type_id||"passenger").toLowerCase()+"-solid","data-pantograph":mc||panUp===null?"none":panUp?"raised":"lowered"});
 const key=[...A,...B,...C].map(v=>v.toFixed(6)).join("|");
 if(g._meshKey===key&&g._mesh===mesh)return g;
 if(g._meshDesign!==design||g._hasCab!==mc){
  g.replaceChildren();g._railOrder=[];g._meshNodes=null;g._meshDesign=design;g._hasCab=mc;
 }
 g._meshKey=key;g._mesh=mesh;
 const view=[B[0]*C[1]-C[0]*B[1],C[0]*A[1]-A[0]*C[1],A[0]*B[1]-B[0]*A[1]];if(view[2]<0)for(let i=0;i<3;i++)view[i]=-view[i];
 const dot=(a,b)=>a.reduce((v,q,i)=>v+q*b[i],0),project=p=>[A[0]*p[0]+B[0]*p[1]+C[0]*p[2],A[1]*p[0]+B[1]*p[1]+C[1]*p[2]],fmt=p=>p.map(v=>v.toFixed(5)).join(" "),nodes=g._meshNodes||(g._meshNodes=new Map()),visible=[];
 for(const f of mesh){if(dot(f.n,view)<=1e-7)continue;let group=nodes.get(f.id);if(!group){group=svg("g");nodes.set(f.id,group);stableAttributes(group,{"data-part":f.id});group.parts=[]}
  const parts=[f,...f.details];for(let i=0;i<parts.length;i++){const p=parts[i],tag=p.image?"image":p.open?"polyline":"polygon";let node=group.parts[i];if(!node){
   node=svg(tag);group.parts[i]=node;
   if(p.image){const wrapper=svg("g");wrapper.append(node);group.append(wrapper);node._wrapper=wrapper}
   else group.append(node);
  }
   if(p.image){
    // Clip side/underframe artwork to the shell face: the rectangular
    // texture otherwise protrudes past the tapered cab and roof edge,
    // making the cab look detached from the body at high zoom.
    if(!group._clip){group._clip=svg("clipPath");group._clipPoly=svg("polygon");group._clip.append(group._clipPoly);group.append(group._clip);
     group._clipId="rail-stock-clip-"+(++passengerClipId);
     stableAttributes(group._clip,{id:group._clipId})}
    stableAttributes(group._clipPoly,{points:f.pts.map(q=>fmt(project(q))).join(" ")});
    stableAttributes(node._wrapper,{"clip-path":"url(#"+group._clipId+")"});
    stableAttributes(node,{href:"assets/railway/"+p.image,x:p.x,y:p.y,width:p.w,height:p.h,preserveAspectRatio:"none",transform:"matrix("+fmt([...project(p.u),...project(p.v),...project(p.origin)])+")"});
   }
   else stableAttributes(node,{points:p.pts.map(q=>fmt(project(q))).join(" "),fill:p.fill,stroke:p.stroke,"stroke-width":p.sw*Math.hypot(...C),"stroke-linecap":"round","stroke-linejoin":"round"});
  }
  visible.push({group,layer:f.layer,depth:f.pts.reduce((v,p)=>v+dot(p,view),0)/f.pts.length,id:f.id});
 }
 visible.sort((a,b)=>a.layer-b.layer||a.depth-b.depth||a.id.localeCompare(b.id));stableOrder(g,visible.map(v=>v.group));return g;
}
function paintFreightL16(g,svg,at,d){
 const O=at(0,0,0),A=at(1,0,0).map((v,i)=>v-O[i]),B=at(0,1,0).map((v,i)=>v-O[i]),C=at(0,0,1).map((v,i)=>v-O[i]),normal=[B[0]*C[1]-C[0]*B[1],C[0]*A[1]-A[0]*C[1],A[0]*B[1]-B[0]*A[1]];if(normal[2]<0)for(let i=0;i<3;i++)normal[i]*=-1;
 stableAttributes(g,{transform:"translate("+O.map(v=>v.toFixed(6)).join(" ")+")","data-stock-model":d.id});const k=[...A,...B,...C].join("|");if(g._l16Key===k)return g;g._l16Key=k;
 const W=d.width/2,L=d.length/2,p=(a,b,c)=>at(a,b,c).map((v,i)=>v-O[i]),matrix=(a,b,o)=>"matrix("+[...a,...b,...o].map(v=>v.toFixed(7)).join(" ")+")",neg=C.map(v=>-v),side=normal[1]<0?-W:W,end=normal[0]<0?-L+.2:L-.2;
 const parts=[{file:d.assets.underframe,x:-L,y:-1.1,w:2*L,h:1.1,tr:matrix(A,neg,p(0,side*.65,0))},{file:d.assets.body,x:-L,y:-4.5,w:2*L,h:3.4,tr:matrix(A,neg,p(0,side,0))},{file:d.assets.front,x:-W,y:-4.5,w:2*W,h:4.5,tr:matrix(B,neg,p(end,0,0))},{file:d.assets.roof,x:-L,y:-W,w:2*L,h:2*W,tr:matrix(A,B,p(0,0,d.height))}];
 const nodes=g._l16Nodes||(g._l16Nodes=parts.map(()=>svg("image")));for(let i=0;i<parts.length;i++){const q=parts[i];stableAttributes(nodes[i],{href:"assets/railway/"+q.file,x:q.x,y:q.y,width:q.w,height:q.h,transform:q.tr,preserveAspectRatio:"none"})}stableOrder(g,nodes);return g;
}
function paintFreightStock(g,svg,at,d){
 if(d.kind==="locomotive")return paintFreightL16(g,svg,at,d);
 const O=at(0,0,0),A=at(1,0,0).map((v,i)=>v-O[i]),B=at(0,1,0).map((v,i)=>v-O[i]),C=at(0,0,1).map((v,i)=>v-O[i]),key=[...A,...B,...C,d.id].join("|");
 stableAttributes(g,{transform:"translate("+O.map(v=>v.toFixed(6)).join(" ")+")","data-stock-model":d.id});if(g._supportKey===key)return g;g._supportKey=key;
 const pr=p=>[A[0]*p[0]+B[0]*p[1]+C[0]*p[2],A[1]*p[0]+B[1]*p[1]+C[1]*p[2]],fmt=p=>p.map(v=>v.toFixed(5)).join(","),faces=[],L=d.length/2,W=d.width/2,H=d.height,normal=[B[0]*C[1]-C[0]*B[1],C[0]*A[1]-A[0]*C[1],A[0]*B[1]-B[0]*A[1]];
 if(normal[2]<0)for(let i=0;i<3;i++)normal[i]*=-1;
 const dot=(a,b)=>a.reduce((v,q,i)=>v+q*b[i],0),poly=(ps,color,stroke="#49534d",sw=.022,layer=1)=>faces.push({ps,color,stroke,sw,layer}),line=(ps,color,sw=.035,layer=2)=>faces.push({ps,color:"none",stroke:color,sw,layer,open:true});
 function solid(a,b,c,e,h0,h1,color,top,end=color,layer=1){poly([[a,c,h1],[b,c,h1],[b,e,h1],[a,e,h1]],top,"#65716a",.018,layer);if(normal[1]<0)poly([[a,c,h0],[b,c,h0],[b,c,h1],[a,c,h1]],color,undefined,undefined,layer);else poly([[a,e,h0],[a,e,h1],[b,e,h1],[b,e,h0]],color,undefined,undefined,layer);if(normal[0]<0)poly([[a,c,h0],[a,c,h1],[a,e,h1],[a,e,h0]],end,undefined,undefined,layer);else poly([[b,c,h0],[b,e,h0],[b,e,h1],[b,c,h1]],end,undefined,undefined,layer)}
 solid(-L+.25,L-.25,-W*.85,W*.85,.65,1.04,"#4b5650","#788279","#38423d",0);
 for(const x of d.axles)for(const s of [-1,1]){const y=s*(d.gauge/2000+.06);const ps=Array.from({length:20},(_,i)=>{const a=i*Math.PI/10;return [x+.43*Math.cos(a),y,.43+.43*Math.sin(a)]});poly(ps,"#303735","#72796f",.03,0);poly(ps.map(p=>[x+(p[0]-x)*.46,y+s*.015,.43+(p[2]-.43)*.46]),"#858d85","#535d55",.025,0)}
 for(const s of [-1,1])solid(s<0?-L:-L+.1+(2*L-.3),s<0?-L+.2:L,-.22,.22,.7,.94,"#303b37","#7b847a","#303b37",0);
 // A 40-foot and a 20-foot ISO high-cube container, at their real dimensions.
 for(const [i,c] of (d.containers||[]).entries()){const a=c.start,b=a+c.length,hw=c.width/2,h=d.deck+c.height,color=i?"#78919c":"#9b6e51";solid(a,b,-hw,hw,d.deck,h,color,i?"#a2b2b7":"#c09877",color);const side=(normal[1]<0?-1:1)*(hw+.015);for(let x=a+.22;x<b-.1;x+=.31)line([[x,side,d.deck+.12],[x,side,h-.11]],i?"#546d78":"#75523e",.038);const end=normal[0]<0?a-.006:b+.006;for(const y of [-.63,0,.63])line([[end,y,d.deck+.12],[end,y,h-.1]],"#4d5a53",.045)}
 if(d.kind==="ballast"){
  const side=normal[1]<0?-1:1;for(const s of [-1,1]){const a=s<0?-L+.8:.2,b=s<0?-.2:L-.8;solid(a,b,-W*.91,W*.91,1.55,H-.18,"#88775e","#a39a85","#766b55");poly([[a,-W*.91,H],[b,-W*.91,H],[b,W*.91,H],[a,W*.91,H]],"#8c8b80","#6a6c62");poly([[a,side*W*.91,H-.2],[b,side*W*.91,H-.2],[b-.65,side*.72,1.25],[a+.65,side*.72,1.25]],"#a28d6d");solid(a+.7,b-.7,-.55,.55,1.03,1.55,"#4e5951","#79847a");for(let x=a+.5;x<b;x+=1.3)line([[x,side*W*.92,1.65],[x,side*W*.92,H-.22]],"#6d6553",.06)}
 }else if(["inspection","tamper","catenary"].includes(d.kind)){
  const color="#c6a14b",roof="#d5d2bc",side=normal[1]<0?-W:W,cab=(a,b)=>{solid(a,b,-W,W,1.04,H-.08,color,roof,"#d7af55");for(let x=a+.4;x<b-.5;x+=1.05)poly([[x,side,2.45],[Math.min(x+.76,b-.15),side,2.45],[Math.min(x+.76,b-.15),side,3.19],[x,side,3.19]],"#405d60","#324744");const end=normal[0]<0?a-.01:b+.01;poly([[end,-W*.72,2.4],[end,W*.72,2.4],[end,W*.72,3.18],[end,-W*.72,3.18]],"#45666a")};
  if(d.kind==="inspection"){cab(-L+.35,L-.35);solid(-2,2,-.85,.85,H-.08,H,"#828f83","#b4beb3");for(const x of [-2,2])solid(x-.3,x+.3,-.42,.42,.18,.7,"#777c73","#c8b15e")}
  else if(d.kind==="tamper"){cab(-L+.4,-L+4.1);cab(L-4.1,L-.4);solid(-L+4.1,-1,-W*.88,W*.88,1.04,3.05,color,roof);solid(2,L-4.1,-W*.88,W*.88,1.04,2.8,color,roof);for(const x of [-1.8,-.7,.7,1.8])for(const s of [-1,1]){solid(x-.18,x+.18,s*.62-.18,s*.62+.18,.48,1.65,"#626d60","#8b9a8c");line([[x,s*.62,.48],[x+.18,s*.62,.22]],"#4b564e",.08)}}
  else{cab(-L+.35,-L+3.5);solid(-L+3.5,L-.4,-W*.9,W*.9,1.04,1.65,color,roof);solid(-2.8,2.8,-.8,.8,1.65,2,"#78877e","#aab6a8");solid(-2.6,2.6,-1.05,1.05,2.45,2.65,"#8a9b91","#c5cbb8");for(const a of [-2.5,2.5])for(const b of [-1,1])line([[a,b,2.65],[a,b,3.65]],"#7a8b81",.065);for(const b of [-1,1])line([[-2.5,b,3.65],[2.5,b,3.65]],"#7a8b81",.065);for(const b of [-.7,.7]){line([[-2.6,b,2],[2.6,b,2.45]],"#65776c",.13);line([[2.6,b,2],[-2.6,b,2.45]],"#65776c",.13)}}
  for(const x of [-L+.3,L-.3])for(const s of [-1,1])solid(x-.06,x+.06,s*.75-.1,s*.75+.1,1.65,1.85,"#e1dec4","#e9e6d8");
 }
 faces.sort((a,b)=>a.layer-b.layer||a.ps.reduce((s,p)=>s+dot(p,normal),0)/a.ps.length-b.ps.reduce((s,p)=>s+dot(p,normal),0)/b.ps.length);
 const nodes=g._supportNodes||(g._supportNodes=[]),visible=faces.map((f,i)=>{const tag=f.open?"polyline":"polygon";let n=nodes[i];if(!n||n._tag!==tag){n=svg(tag);n._tag=tag;nodes[i]=n}stableAttributes(n,{points:f.ps.map(p=>fmt(pr(p))).join(" "),fill:f.color,stroke:f.stroke,"stroke-width":f.sw,"stroke-linejoin":"round","stroke-linecap":"round"});return n});stableOrder(g,visible);return g;
}
function buildKLV9Mesh(design,mc,panUp=true){return buildPassengerMesh(design,mc,panUp)}
function paintKLV9(g,svg,at,type,flip,design,panUp=true){return paintPassenger(g,svg,at,type,flip,design,panUp)}
// Fit the new scene's camera to the outgoing renderer in physical metres.
function projectScenePoint(p,m){return [m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]]}
function matchSceneProjection(reference,P,a,b){
 if(!reference)return null;
 const origin=P(a,b),p=P(a+1,b),q=P(a,b+1);
 const old=reference.point([a,b]),oldX=reference.point([a+1,b]),oldY=reference.point([a,b+1]);
 const ux=p[0]-origin[0],uy=p[1]-origin[1],vx=q[0]-origin[0],vy=q[1]-origin[1],det=ux*vy-uy*vx;
 if(Math.abs(det)<.001)return null;
 const ax=oldX[0]-old[0],ay=oldX[1]-old[1],bx=oldY[0]-old[0],by=oldY[1]-old[1];
 const matrix=[(ax*vy-bx*uy)/det,(ay*vy-by*uy)/det,(bx*ux-ax*vx)/det,(by*ux-ay*vx)/det,0,0];
 if(matrix.some(v=>!Number.isFinite(v)||Math.abs(v)>3)||matrix[0]*matrix[3]-matrix[1]*matrix[2]<.25)return null;
 const elevated=projectScenePoint(P(a,b,reference.height||0),matrix),camera=projectScenePoint(P(a,b,reference.cameraHeight||0),matrix);
 const offset=reference.center.map((v,i)=>v-old[i]+elevated[i]-camera[i]);
 return {a,b,origin,matrix,offset};
}
function sceneProjectionAt(transition,x,y){
 const d=transition?Math.min(1,Math.hypot(x-transition.a,y-transition.b)/530):1;
 const f=1-d*d*(3-2*d);
 if(!f)return {active:false,matrix:[1,0,0,1,0,0],offset:[0,0]};
 const {origin,matrix:initial,offset}=transition;
 // Interpolate rotation separately from stretch so turning a corner
 // never collapses or mirrors the view.
 const theta=Math.atan2(initial[1]-initial[2],initial[0]+initial[3]),c=Math.cos(theta),s=Math.sin(theta);
 const u=Math.cos(theta*f),v=Math.sin(theta*f),[a,b,e,g]=initial;
 const aa=1+f*(c*a+s*b-1),bb=f*(-s*a+c*b),cc=f*(c*e+s*g),dd=1+f*(-s*e+c*g-1);
 const matrix=[u*aa-v*bb,v*aa+u*bb,u*cc-v*dd,v*cc+u*dd,0,0];
 const p=projectScenePoint(origin,matrix);matrix[4]=origin[0]-p[0];matrix[5]=origin[1]-p[1];
 return {active:true,matrix,offset:offset.map(v=>v*f)};
}
function setSceneProjection(root,matrix,scale=1){
 const m=matrix.map((v,i)=>i<4?v:v*scale);
 const transform="matrix("+m.join(" ")+")";
 for(const layer of root.children)stableAttributes(layer,{transform});
}
function sceneSolid(a,b,screen,depth){
 const min=a.map((v,i)=>Math.min(v,b[i])),max=a.map((v,i)=>Math.max(v,b[i]));
 const corners=[];
 for(const x of [min[0],max[0]])for(const y of [min[1],max[1]])for(const z of [min[2],max[2]])corners.push(screen([x,y,z]));
 const left=Math.min(...corners.map(p=>p[0])),right=Math.max(...corners.map(p=>p[0]));
 const top=Math.min(...corners.map(p=>p[1])),bottom=Math.max(...corners.map(p=>p[1]));
 const direction=min.map((v,i)=>{
  const p=min.slice();
  p[i]=Math.max(max[i],v+.1);
  return depth(p)-depth(min);
 });
 return {min,max,left,right,top,bottom,direction};
}
function sortSceneSolids(objects){
 const ordered=objects.slice().sort((a,b)=>a.depth-b.depth);
 const visible=ordered.filter(q=>q.solid).sort((a,b)=>a.solid.left-b.solid.left);
 const before=new Map();
 for(let i=0;i<visible.length;i++){
  const first=visible[i],a=first.solid;
  for(let j=i+1;j<visible.length;j++){
   const second=visible[j],b=second.solid;
   if(b.left>=a.right)break;
   if(a.top>=b.bottom||b.top>=a.bottom)continue;
   // If one solid is wholly across a separating plane, that plane
   // determines the occlusion along every shared viewing ray.
   let order=0;
   for(let axis=0;axis<3;axis++){
    const direction=Math.sign(a.direction[axis]+b.direction[axis]);
    const side=a.max[axis]<=b.min[axis]?-direction:b.max[axis]<=a.min[axis]?direction:0;
    if(!side)continue;
    if(order&&order!==side){order=0;break}
    order=side;
   }
   if(!order)continue;
   const behind=order<0?first:second,front=order<0?second:first;
   if(!before.has(front))before.set(front,[]);
   before.get(front).push(behind);
  }
 }
 const result=[],seen=new Set();
 function visit(item){
  if(seen.has(item))return;
  seen.add(item);
  for(const previous of before.get(item)||[])visit(previous);
  result.push(item);
 }
 for(const item of ordered)visit(item);
 return result;
}
function stockSolid(c,length,width,height,solid){
 const [x,y,z=0]=c.p,[u,v,slope=0]=c.u;
 const dx=(Math.abs(u)*length+Math.abs(v)*width)/2;
 const dy=(Math.abs(v)*length+Math.abs(u)*width)/2;
 const dz=Math.abs(slope)*length/2;
 return solid([x-dx,y-dy,z-dz],[x+dx,y+dy,z+dz+height]);
}
function metroStationPlatform(draw,platform){
 const {object,polygon,line}=draw;
 const {a,b,y0,y1,z,h,id,attribute,edges,screenDoors=false,canopy=null}=platform;
 const deck=z+h;
 for(let x=a;x<b;x+=12){
  const end=Math.min(x+12,b);
  const g=object([x,y0,z],[end,y1,deck+.015],x===a?attribute:"data-platform-segment",id);
  polygon(g,[[x,y1,z],[end,y1,z],[end,y1,deck],[x,y1,deck]],"#929c96");
  polygon(g,[[x,y0,deck],[end,y0,deck],[end,y1,deck],[x,y1,deck]],"#d9dad1");
  for(const ey of edges)line(g,[[x,ey,deck+.015],[end,ey,deck+.015]],"#c69c48",1.4);
 }
 if(screenDoors)for(const ey of edges)for(let x=a+2;x<b;x+=4){
  const end=Math.min(x+3.85,b),top=deck+2.15;
  const g=object([x,ey-.03,deck],[end,ey+.03,top],"data-platform-door",id);
  polygon(g,[[x,ey,deck],[end,ey,deck],[end,ey,top],[x,ey,top]],"rgba(146,181,181,.13)","#8faaa6",.38);
  line(g,[[x,ey,deck],[x,ey,top]],"#778d88",.55);
 }
 const postY=canopy?.postY??(y0+y1)/2;
 const postTop=canopy?.z??deck+4.5;
 const postStart=canopy?.a??a+10,postEnd=canopy?.b??b-5,spacing=canopy?12:24;
 if(screenDoors||canopy)for(let x=postStart;x<postEnd;x+=spacing){
  const g=object([x-.12,postY-.12,deck],[x+.12,postY+.12,postTop],"data-canopy-support",id);
  line(g,[[x,postY,deck],[x,postY,postTop]],"#65756b",1.1);
 }
 if(canopy)for(let x=canopy.a;x<canopy.b;x+=12){
  const end=Math.min(x+12,canopy.b),{y0,y1,z}=canopy;
  const g=object([x,y0,z-.15],[end,y1,z],"data-platform-canopy",id);
   polygon(g,[[x,y0,z],[end,y0,z],[end,y1,z],[x,y1,z]],"#8c9b91");
 }
}
function orderSceneObjects(layer,nodes){
 const old=layer._railOrder||[];
 if(old.length===nodes.length&&old.every((n,i)=>n===nodes[i]))return;
 const before=old.filter(n=>!n._staticBuilding),after=nodes.filter(n=>!n._staticBuilding);
 if(before.length!==after.length||before.some((n,i)=>n!==after[i])||!layer.insertBefore){
  stableOrder(layer,nodes);return;
 }
 // A passing train can change its depth relative to a building without
 // removing the train's SVG node or interrupting pointer interaction.
 const used=new Set(nodes);
 for(const n of old)if(!used.has(n)&&n.parentNode===layer)layer.removeChild(n);
 let next=null;
 for(let i=nodes.length-1;i>=0;i--){
  const n=nodes[i];
  if(n._staticBuilding&&(n.parentNode!==layer||n.nextSibling!==next))layer.insertBefore(n,next);
  next=n;
 }
 layer._railOrder=nodes.slice();
}
const RailStockRenderer={attributes:stableAttributes,order:stableOrder,orderObjects:orderSceneObjects,paintKLV9,paintPassenger,paintFreightStock,matchSceneProjection,sceneProjectionAt,projectScenePoint,setSceneProjection,solid:sceneSolid,stockSolid,sortSolids:sortSceneSolids,metroPlatform:metroStationPlatform};
// Shared Tsapa-style local railway renderer; existing model coordinates are preserved.
const klv9ConfirmedDesign={length_m:20,width_m:2.9,roof_m:4,gauge_mm:1468.5,livery:{body:"#e8e9e6",front:"#414747",gold:"#c49338",window:"#33555e"}};
const klvEv1SceneDesign={length_m:20,width_m:2.9,roof_m:4.1,gauge_mm:1468.5,
 livery:{body:"#e3e9e6",front:"#3c4854",gold:"#b18745",window:"#365568"},
 assets:{mc_body:"klv-ev1-side.svg",m_body:"klv-ev1-side.svg",underframe:"klv-ev1-underframe.svg"}};
function mountLocal(model,fleet,els,cfg){
 const root=els.root,ns="http://www.w3.org/2000/svg",svg=(tag,attrs={},content)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(content!==undefined)e.textContent=content;return e},add=(g,tag,attrs,content)=>{const e=svg(tag,attrs,content);g.append(e);return e},group=()=>svg("g"),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=p=>p.map(v=>v.toFixed(3)).join(",");
 const pts=model.tracks.flatMap(t=>t.points);let lo=Math.min(...pts.map(p=>p[0]))-45,hi=Math.max(...pts.map(p=>p[0]))+45;const facRects=[model.freight,model.maintenance,model.facilities].filter(Boolean).flatMap(q=>[...(q.surfaces||[]),...(q.buildings||[]),...(q.equipment||[])]),yl=Math.min(-42,...pts.map(p=>p[1]),...facRects.map(r=>r.y))-(cfg.stations?48:8),yh=Math.max(42,...pts.map(p=>p[1]),...facRects.map(r=>r.y+r.d))+18;
 const aspect=960/350,gauge=model.spec.gaugeMm/1000,continuous=!!cfg.stations,alignment=continuous&&model.alignment;let baseW=460,x=0,y=15,z=1,view="oblique",target="",last="",latest=[0,0,false],P,rolling,minZoom,windowBounds=null,signalLamps=[],branchMode=false,overviewCenter=null;const carNodes=new Map(),rowNodes=new Map();let sharedFocus=null;
 const sceneryCache=new Map(),trackBounds=[];
 let staticObjects=[],transition=null,lastFollow=null,screenMatrix=[1,0,0,1,0,0],screenOffset=[0,0];
 let geometryRevision=-1;
 function refreshTrackBounds(){
  geometryRevision=model.geometryRevision||0;
  trackBounds.splice(0,trackBounds.length,...model.tracks.filter(t=>!t.hiddenInScene)
   .map(t=>({t,lo:Math.min(...t.points.map(p=>p[0])),hi:Math.max(...t.points.map(p=>p[0]))})));
  for(const q of trackBounds){lo=Math.min(lo,q.lo-45);hi=Math.max(hi,q.hi+45)}
  sceneryCache.clear();
  for(const unit of model.sharedUnits||[])if(!els.follow.querySelector?.('option[value="'+unit+'"]'))option(els.follow,unit,unit);
 }
 const observations=cfg.observations||model.observations||[...(model.spec.branch?.observation||(model.nodes["DT-East"]?[{id:"DT-East",p:model.nodes["DT-East"]}]:[])),...(model.spec.south?.observation||[]),...(model.freight?.observations||[]),...(model.maintenance?.observations||[])];const choices=new Map([["station",[0,15]],["west",cfg.west],["lead",cfg.lead],...model.roads.map(r=>[r.id,model.nodes[r.id]])]);if(cfg.east)choices.set("east",cfg.east);if(continuous){for(const st of cfg.stations)choices.set(st.code,model.stationPositions?.[st.code]||[st.x-cfg.km*1000,7]);for(const o of observations)choices.set(o.id,o.p);}
 function option(e,v,t){if(!e)return;const o=document.createElement("option");o.value=v;o.textContent=t;e.append(o)}
 if(continuous){for(const st of cfg.stations)option(els.place,st.code,st.name+"駅");for(const o of observations)option(els.place,o.id,o.label||o.id);for(const r of model.roads)option(els.place,r.id,r.label||r.id+" 留置線")}else{option(els.place,"station","駅構内");option(els.place,"west",cfg.westName+"方面");if(cfg.east)option(els.place,"east",cfg.eastName+"方面");option(els.place,"lead","車庫連絡線");for(const [i,r] of model.roads.entries())option(els.place,r.id,"留置"+(i+1)+"番線");}option(els.place,"free","自由移動");option(els.place,"overview","全体");
 option(els.follow,"","自由移動");for(const u of cfg.followUnits||[...fleet.units,...fleet.reserves].filter(u=>u.pool==="domestic"||model.urban&&u.pool==="airport").map(u=>u.id))option(els.follow,u,u);for(const s of model.freight?.stock||[])option(els.follow,s.unit,s.unit+(s.cars.length>1?"（貨物編成・留置）":"（機関車・留置）"));for(const s of model.maintenance?.stock||[])option(els.follow,s.unit,s.unit+"（保線・留置）");
 if(els.position){els.position.min=String(lo);els.position.max=String(hi)}if(els.km){els.km.min=String(cfg.km+lo/1000);els.km.max=String(cfg.km+hi/1000)}
 function polygon(g,ps,fill,stroke="none"){add(g,"polygon",{points:ps.map(p=>fmt(P(...p))).join(" "),fill,stroke,"stroke-width":.18})}
 function line(g,ps,stroke,sw){add(g,"polyline",{points:ps.map(p=>fmt(P(...p))).join(" "),stroke,"stroke-width":sw,fill:"none","stroke-linejoin":"round","stroke-linecap":"round"})}
 function ground(g,a,b,c,d,h,fill,stroke){polygon(g,[[a,b,h],[c,b,h],[c,d,h],[a,d,h]],fill,stroke)}
 function facing(a,b){
  const p=P(a,b),u=P(a+1,b).map((v,i)=>v-p[i]),v=P(a,b+1).map((v,i)=>v-p[i]);
  const handed=Math.sign(u[0]*v[1]-u[1]*v[0])||1;
  return {east:v[0]*handed<0,south:u[0]*handed>0};
 }
 function box(g,a,b,w,d,h,roof="#8c9b91",wall="#e4dfd0",base=0){
  const {east,south}=facing(a+w/2,b+d/2),x=east?a+w:a,y=south?b+d:b;
  h+=base;
  if(!base){
   ground(g,a-.5,b-.5,a+w+.5,b+d+.5,-.17,"#00000022");
   ground(g,a-.25,b-.25,a+w+.25,b+d+.25,.10,"#9a978a","#74776b");
  }
  polygon(g,[[x,b,base],[x,b+d,base],[x,b+d,h],[x,b,h]],"#a9a597","#74776b");
  polygon(g,[[a,y,base],[a+w,y,base],[a+w,y,h],[a,y,h]],wall,"#74776b");
  const ov=h>2.5?.28:0;ground(g,a-ov,b-ov,a+w+ov,b+d+ov,h,roof,"#5f6d64");
  if(ov){const e=y+(south?ov:-ov);polygon(g,[[a-ov,e,h-.25],[a+w+ov,e,h-.25],
   [a+w+ov,e,h],[a-ov,e,h]],"#6d7d74","#5f6d64")}
  return {east,south,y};
 }
 function solid(a,b){return sceneSolid(a,b,p=>P(...p),p=>P.depth(...p))}
 function sceneObject(p,attribute,label,radius=24,bounds){
  const node=group();
  node._staticBuilding=true;
  node.setAttribute(attribute,label);
  staticObjects.push({node,depth:P.depth(...p),p:P(...p),radius,solid:bounds&&solid(...bounds)});
  return node;
 }
 function building(a,b,w,d,label,height=0){
  return sceneObject([a+w/2,b+d/2,height/2],"data-building",label,Math.hypot(w,d,height),
   [[a,b,0],[a+w,b+d,height]]);
 }
 function desiredWindow(){const width=baseW/z,overview=continuous&&width>3500,half=overview?hi-lo:Math.max(640,width/2+Math.abs(yh-yl)*.35+240);return {lo:continuous?x-half:lo,hi:continuous?x+half:hi,overview,center:x,half,branch:!!model.spec.branch&&(alignment?branchMode&&x>=model.spec.branch.turnouts[0].x+2050:continuous&&y< -90&&x>model.spec.branch.turnouts[0].x+2500&&x<=model.spec.branch.endX+45)}}
 function clippedTracks(w){if(!continuous||w.overview)return trackBounds.map(q=>q.t);const out=[];for(const {t,lo,hi} of trackBounds){if(hi<w.lo||lo>w.hi)continue;if(lo>=w.lo&&hi<=w.hi){out.push(t);continue}let part=[],origin=0,walked=0;function flush(){if(part.length>1)out.push({...t,points:part,distanceOrigin:origin});part=[]}for(let i=1;i<t.points.length;i++){const a=t.points[i-1],b=t.points[i],dx=b[0]-a[0],len=Math.hypot(dx,b[1]-a[1]),prev=walked;walked+=len;let l=0,h=1;if(Math.abs(dx)<1e-9){if(a[0]<w.lo||a[0]>w.hi){flush();continue}}else{const f=(w.lo-a[0])/dx,g=(w.hi-a[0])/dx;l=Math.max(0,Math.min(f,g));h=Math.min(1,Math.max(f,g));if(h<=l){flush();continue}}const p=f=>[a[0]+dx*f,a[1]+(b[1]-a[1])*f,(a[2]||0)+((b[2]||0)-(a[2]||0))*f],u=p(l),v=p(h);if(part.length&&Math.hypot(part.at(-1)[0]-u[0],part.at(-1)[1]-u[1])>1e-6)flush();if(!part.length){origin=prev+l*len;part.push(u)}part.push(v);if(h<1)flush()}flush()}return out}
 function rebuild(){
  if(geometryRevision!==(model.geometryRevision||0))refreshTrackBounds();
  staticObjects=[];
  const o=view==="overhead"?.34:.65,d=view==="overhead"?.94:.63,s=view==="overhead"?.06:.14,h=view==="overhead"?.66:1,overview=desiredWindow().overview;
  const ref=model.spec.northUp?0:alignment?alignment.mainHeading(0):0,cos=Math.cos(ref),sin=Math.sin(ref),project=(a,b,c=0)=>[a+o*b,-s*a+d*b-h*c];
  const world=(a,b,c=0)=>{
   let q=alignment?alignment.world(a,b):[a,b];
   if(alignment&&model.sharedPremises?.length&&!model.urban){
    const m=clamp(a,-1500,model.spec.lengthM+1500);
    if(m!==a){
     const end=alignment.world(m,b),prev=alignment.world(m+(a<m?1:-1),b);
     q=end.map((v,i)=>v+Math.abs(a-m)*(v-prev[i]));
    }
   }
   const u=q[0]*cos+q[1]*sin,v=-q[0]*sin+q[1]*cos;
   return [u,v,c+(continuous&&model.elevation?model.elevation(a,b)-model.spec.vertical.datumM:0)];
  };
  P=(a,b,c=0)=>{
   if(alignment&&overview){const p=alignment.mapPoint(a,b);return [p[0]*alignment.mapScale,p[1]*alignment.mapScale]}
   return project(...world(a,b,c));
  };
  P.height=h;
  // Camera depth is the normal of the projection plane. Projected screen Y
  // includes the apparent height, so it cannot order solid objects.
  P.depth=(...p)=>{const [u,v,z]=world(...p);return -o*h*u+h*v+(d+o*s)*z};
  const corners=alignment?[[alignment.bounds.minX*alignment.mapScale,alignment.bounds.minY*alignment.mapScale],[alignment.bounds.maxX*alignment.mapScale,alignment.bounds.maxY*alignment.mapScale]]:[[lo,yl],[hi,yl],[lo,yh],[hi,yh]].map(p=>P(...p));minZoom=baseW/Math.max((Math.max(...corners.map(p=>p[0]))-Math.min(...corners.map(p=>p[0])))*1.12,(Math.max(...corners.map(p=>p[1]))-Math.min(...corners.map(p=>p[1])))*1.12*aspect,alignment?model.spec.lengthM+1000:0);
  const board=group(),land=group(),rails=group(),furniture=group(),stock=rolling||group(),front=group();rolling=stock;const layers=[board,land,rails,furniture,stock,front];function installLayers(){if(continuous&&root.children.length===6&&typeof root.replaceChild==="function"){for(let i=0;i<layers.length;i++)if(root.children[i]!==layers[i])root.replaceChild(layers[i],root.children[i])}else root.replaceChildren(...layers)}signalLamps=[];windowBounds=desiredWindow();const w=windowBounds,xlo=w.lo,xhi=w.hi,near=(a,b=0)=>a+b>=xlo&&a-b<=xhi;const branchFocus=w.branch;const junction=alignment&&model.spec.branch&&Math.abs(x-(model.spec.branch.turnouts[0].x+1000))<2400;const mdYard=!!model.central&&x<model.central.marks[0]+250,urban=model.urban&&x<model.urban.seam,uc=urban?model.urban.center(x):0;const nativeY0=branchFocus?-225:urban?(x<model.urban.start+100?yl:uc-55):mdYard?-110:alignment&&!junction?-125:alignment?Math.max(yl,-140):yl,nativeY1=branchFocus?-130:urban?uc+55:Math.max(yh,125);
  const terrain=continuous&&model.approachTerrain?.(x,y);
  function tint(from,to){
   if(!to||!terrain)return from;
   const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
   const target=rgb(to),source=rgb(from);
   return "rgb("+source.map((v,i)=>Math.round(v+(target[i]-v)*terrain.weight)).join(",")+")";
  }
  const showSharedApproach=!!model.sharedPremises?.length&&!urban&&!branchFocus;
  const shoulder=baseW/z*.6+60;
  const renderY0=showSharedApproach?Math.min(nativeY0,y-shoulder):nativeY0;
  const renderY1=showSharedApproach?Math.max(nativeY1,y+shoulder):nativeY1;
  windowBounds.y0=renderY0;windowBounds.y1=renderY1;
  const rivers=(model.waterCrossings||[]).filter(([a,b,slope])=>
   b+Math.abs(slope)*Math.max(Math.abs(renderY0),Math.abs(renderY1))>=xlo&&
   a-Math.abs(slope)*Math.max(Math.abs(renderY0),Math.abs(renderY1))<=xhi);
  function waterAt(a,b){return rivers.some(([start,end,slope])=>a-b*slope>=start&&a-b*slope<=end)}
  function dryGround(g,a,b,fill){
   let strips=[[[a,renderY0],[b,renderY0],[b,renderY1],[a,renderY1]]];
   function cut(points,edge,slope,sign){
    const out=[];
    for(let i=0;i<points.length;i++){
     const p=points[i],q=points[(i+1)%points.length];
     const v=sign*(p[0]-slope*p[1]-edge),u=sign*(q[0]-slope*q[1]-edge);
     if(v>=0)out.push(p);
     if((v<0)!==(u<0)){const f=v/(v-u);out.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])])}
    }
    return out;
   }
   for(const [start,end,slope] of rivers)strips=strips.flatMap(ps=>
    [cut(ps,start,slope,-1),cut(ps,end,slope,1)].filter(p=>p.length>=3));
   for(const strip of strips)polygon(g,strip.map(p=>[...p,-.25]),fill);
  }
  if(alignment&&w.overview){
   const scale=alignment.mapScale,bb=alignment.bounds,width=baseW/z;
   const overview=model.surfaceOverview;
   const traces=overview?.traces??[...alignment.traces,...(alignment.east?[alignment.east]:[]),...(alignment.south?[alignment.south]:[])];
   const stations=overview?.stations??alignment.stationMap;
   add(board,"rect",{x:(bb.minX-4)*scale,y:(bb.minY-4)*scale,width:(bb.maxX-bb.minX+8)*scale,height:(bb.maxY-bb.minY+8)*scale,fill:"#a8b298"});
   add(board,"image",{href:"assets/maps/地形図.PNG",x:0,y:0,width:1428*scale,height:1005*scale,opacity:.67});
   for(const points of traces)add(rails,"polyline",{points:points.map(p=>fmt(p.map(v=>v*scale))).join(" "),
    fill:"none",stroke:"#424b49","stroke-width":Math.max(3.1,width/960*1.6),"stroke-linejoin":"round","stroke-linecap":"round"});
   for(const p of Object.values(stations||{}))add(rails,"circle",{cx:p[0]*scale,cy:p[1]*scale,
    r:Math.max(4,width/960*4),fill:"#f4f1e6",stroke:"#375b50","stroke-width":Math.max(1.5,width/960*1.5)});
   installLayers();return;
  }
  polygon(board,[[xlo,renderY1,-.25],[xhi,renderY1,-.25],[xhi,renderY1,-2.6],[xlo,renderY1,-2.6]],"#a39a83","#706955");if(!continuous||w.overview||!model.landscape)ground(board,xlo,renderY0,xhi,renderY1,-.25,"#a8b298","#777e69");else{const colors={...(typeof HavareikiScenery!=="undefined"?HavareikiScenery.palettes:{}),valley:["#a4b496","#80956c"],farmland:["#bdc49b","#a1ad79"],woodland:["#9ba98e","#73896a"],upland:["#aca78e","#8c8972"],station:["#b7b7a4","#a4aa93"],bridge:["#7095a1","#668b9a"],mountain:["#9d9c88","#777e70"]};for(let a=Math.floor(xlo/32)*32;a<xhi;a+=32){const l=Math.max(xlo,a),r=Math.min(xhi,a+32),b=model.landscape((l+r)/2,branchFocus?-178:0),[naturalGround,naturalSide]=colors[b],guest=colors[terrain?.zone],groundColor=tint(naturalGround,guest?.[0]),sideColor=tint(naturalSide,guest?.[1]);if(b==="bridge"&&model.urban){const u=model.urban,c0=u.center(l)+5.2,c1=u.center(r)+5.2,h0=-u.railHeight(l),h1=-u.railHeight(r),w=u.bridgeWidth/2;polygon(land,[[l,renderY0,h0],[r,renderY0,h1],[r,renderY1,h1],[l,renderY1,h0]],groundColor);polygon(land,[[l,c0+w,-.18],[r,c1+w,-.18],[r,c1+w,-u.bridgeDepth],[l,c0+w,-u.bridgeDepth]],"#a5a8a4","#777d78");polygon(land,[[l,c0-w,-.18],[r,c1-w,-.18],[r,c1+w,-.18],[l,c0+w,-.18]],"#bfc1ba","#8b918b");continue}dryGround(land,l,r,groundColor);for(const side of branchFocus?[-222,-134]:[-104,Math.min(renderY1-8,104)]){const edge=side+(side<0?-3:3),height=b==="mountain"?7.5:b==="desert"?1.2:b==="steppe"?.45:b==="upland"?4.2:b==="woodland"?2.4:b==="farmland"?.3:.8;if(!waterAt((l+r)/2,side)&&(!model.scenery||sceneryClear((l+r)/2,(side+edge)/2,(r-l)/2,2)))polygon(land,[[l,side,-.25],[r,side,-.25],[r,edge,height],[l,edge,height]],sideColor)}}}if(w.overview){for(const t of model.tracks)add(rails,"polyline",{points:t.points.map(p=>fmt(P(...p))).join(" "),fill:"none",stroke:t.kind==="branch"?"#526e5b":"#424b49","stroke-width":Math.max(3.1,baseW/z/960*1.2),"stroke-linejoin":"round"});installLayers();return}
  for(const [a,b,slope] of rivers){
   const river=group();river.setAttribute("data-river",a);board.append(river);
   const edge=(m,y,h)=>[m+y*slope,y,h];
   polygon(river,[edge(a,renderY0,-5.6),edge(b,renderY0,-5.6),edge(b,renderY1,-5.6),edge(a,renderY1,-5.6)],"#6f98a4");
   for(const m of [a,b]){
    polygon(river,[edge(m,renderY0,-.25),edge(m,renderY1,-.25),
     edge(m,renderY1,-5.6),edge(m,renderY0,-5.6)],"#898c78","#737d6f");
   }
   const mid=(xlo+xhi)/2;
   for(let m=Math.max(a,Math.floor(mid/30)*30-600);m<Math.min(b,mid+600);m+=30)
    line(river,[edge(m,renderY0,-5.53),edge(m,renderY1,-5.53)],"#a2bec4",.08);
  }
  if(!continuous){ground(land,xlo,-34,xhi,-22,-.22,"#c8c8bb");for(let a=xlo+5;a<xhi;a+=12)line(land,[[a,-28,-.18],[a+5,-28,-.18]],"#e5dfc9",.24)}
  if(urban){const u=model.urban;for(let a=u.bridge[0]+30;a<u.bridge[1];a+=60){if(!near(a,5))continue;const b=u.center(a)+5.2,h=-u.railHeight(a);polygon(land,[[a-2,b-2,h],[a+2,b-2,h],[a+2,b-2,-u.bridgeDepth],[a-2,b-2,-u.bridgeDepth]],"#999e9b","#727b78");polygon(land,[[a+2,b-2,h],[a+2,b+2,h],[a+2,b+2,-u.bridgeDepth],[a+2,b-2,-u.bridgeDepth]],"#b1b5b0","#727b78")}}
  // Geometry part of sceneryClear is static per model, so cache it
  // across rebuilds (following a train rebuilds the window often and
  // previously rescanned every track segment for every scenery cell).
  function sceneryClear(a,b,rx=6,ry=5){if(a-rx<xlo||a+rx>xhi||b-ry<renderY0||b+ry>renderY1)return false;
   const key=a.toFixed(2)+":"+b.toFixed(2)+":"+rx+":"+ry+":"+(branchFocus?1:0);
   let hit=sceneryCache.get(key);if(hit!==undefined)return hit;
   hit=sceneryClearGeom(a,b,rx,ry);
   if(sceneryCache.size>40000)sceneryCache.clear();
   sceneryCache.set(key,hit);return hit}
  function sceneryClearGeom(a,b,rx,ry){
   if(waterAt(a-rx,b)||waterAt(a+rx,b)||waterAt(a,b-ry)||waterAt(a,b+ry)||waterAt(a,b))return false;
   return trackClear(a,b,rx,ry)&&otherSceneryClear(a,b,rx,ry);
  }
  function trackClear(a,b,rx,ry){
   for(const q of trackBounds){if(q.hi<a-rx||q.lo>a+rx)continue;for(let i=1;i<q.t.points.length;i++){const p=q.t.points[i-1],r=q.t.points[i],lo=Math.max(a-rx,Math.min(p[0],r[0])),hi=Math.min(a+rx,Math.max(p[0],r[0]));if(lo>hi)continue;const yy=x=>p[1]+(r[1]-p[1])*(x-p[0])/(r[0]-p[0]),ys=p[0]===r[0]?[p[1],r[1]]:[yy(lo),yy(hi)];if(Math.max(...ys)>=b-ry-3.2&&Math.min(...ys)<=b+ry+3.2)return false}}
   return true;
  }
  function otherSceneryClear(a,b,rx,ry){
   for(const p of model.platforms){if(Math.abs((p.x||0)-a)<(p.length||model.spec.platformLength||340)/2+rx&&Math.abs(p.y-b)<ry+7)return false}
   for(const q of [model.freight,model.maintenance,model.facilities].filter(Boolean))for(const r of [...(q.surfaces||[]),...(q.buildings||[]),...(q.equipment||[])])if(a+rx>=r.x&&a-rx<=r.x+r.w&&b+ry>=r.y&&b-ry<=r.y+r.d)return false;
   for(const r of model.control?.nearSubstations?.(a-rx-35,a+rx+35,branchFocus)||[])if(Math.abs(r.x-a)<rx+35&&Math.abs(r.y-b)<ry+14)return false;return true}
  const centers=continuous?(branchFocus?[]:cfg.stations.map(st=>st.x-cfg.km*1000).filter(a=>near(a,150))):[0];
  function house(a,b,h,roof){
   const g=building(a,b,19,8,"house",h),side=box(g,a,b,19,8,h,roof);
   const y=side.y+(side.south?.02:-.02);
   for(let x=a+2;x<a+17;x+=4)for(let z=1;z<h-1;z+=2.2)
    polygon(g,[[x,y,z],[x+1.5,y,z],[x+1.5,y,z+1.4],[x,y,z+1.4]],"#52696d","#f1ede1");
  }
  const profileAt=center=>{
   if(!model.stationProfiles||!continuous)return null;
   const st=cfg.stations.find(q=>Math.abs(q.x-cfg.km*1000-center)<1);
   if(!st)return null;
   const zone=model.landscape?model.landscape(st.x-1600):"town";
   return model.stationProfiles[st.code]||
    {scale:st.mark==="hub"?"hub":st.mark==="rapid"?"city":"rural",
     kind:zone==="station"?"town":zone};
  };
  for(const center of centers){
   const prof=profileAt(center);
   // Station-front buildings sit outside the outermost down-side platform
   // (terminal second refuge loops reach y=-16, which would otherwise
   // suppress the whole building row through sceneryClear).
   const stationPlatforms=model.platforms.filter(q=>Math.abs((q.x||0)-center)<220);
   const frontY=Math.min(-20,...stationPlatforms.map(q=>q.y-12));
   if(!prof){
    for(let a=center-110;a<center+110;a+=33){if(urban||(model.scenery||cfg.scenery)&&!sceneryClear(a+9.5,frontY+4,9.5,4))continue;house(a,frontY,4.8,"#79877d")}
    continue;
   }
   // Station-front variation by scale and kind: building density and
   // height, plaza and road at larger stations, footbridge at hub/city.
   const spec={hub:{step:26,span:150,h:9,rows:2},city:{step:30,span:130,h:6.5,rows:2},
    town:{step:36,span:115,h:5,rows:1},rural:{step:52,span:105,h:3.8,rows:1}}[prof.scale]||{step:36,span:115,h:5,rows:1};
   const roofColor={urban:"#6d7a72",port:"#7d7466",mountain:"#5f6658",desert:"#b09a72",
    steppe:"#9a8f6e",coastal:"#71828a",farmland:"#7d8a6d",woodland:"#687a5e",town:"#79877d"}[prof.kind]||"#79877d";
   if(prof.scale==="hub"||prof.scale==="city"){
    ground(land,center-90,frontY-10,center+90,frontY-4,-.1,"#b9b7aa","#8f8d80");
    ground(land,center-90,frontY-4,center+90,frontY-1.5,-.09,"#8f8f88","#77776e");
    for(let a=center-84;a<center+84;a+=14)line(land,[[a,frontY-2.75,-.05],[a+7,frontY-2.75,-.05]],"#e2ddc7",.16);
   }
   if(cfg.scenery){
    const stationLength=prof.scale==="hub"?46:prof.scale==="city"?34:prof.scale==="town"?22:15;
    const stationDepth=prof.scale==="hub"?13:9,stationHeight=prof.scale==="hub"?6.2:4.1;
    const location=[center,center-32,center+32,center-62,center+62].flatMap(
     x=>[frontY-7,frontY-28,frontY-46].map(y=>[x,y])).find(
     ([x,y])=>sceneryClear(x,y,stationLength/2+1,stationDepth/2+1));
    if(location){
     const [gx,gy]=location,a=gx-stationLength/2,b=gy-stationDepth/2,c=gx+stationLength/2,d=gy+stationDepth/2;
     const hall=building(a,b,stationLength,stationDepth,"station",stationHeight);hall.setAttribute("data-station-hall",prof.kind);
     ground(land,a-5,b-3,c+5,d+5,.06,"#c8c4af","#898e7e");
     const side=box(hall,a,b,stationLength,stationDepth,stationHeight,roofColor,"#e8e2d1");
     const ridge=stationHeight+1.8;
     polygon(hall,[[a-.5,b-.5,stationHeight],[c+.5,b-.5,stationHeight],
      [c+.5,gy,ridge],[a-.5,gy,ridge]],roofColor,"#525f58");
     polygon(hall,[[a-.5,gy,ridge],[c+.5,gy,ridge],[c+.5,d+.5,stationHeight],
      [a-.5,d+.5,stationHeight]],"#65766c","#525f58");
     const end=side.east?c:a;
     polygon(hall,[[end,b,stationHeight],[end,d,stationHeight],[end,gy,ridge]],"#c9c3ad","#747970");
     if(side.south){
     const doorY=d+.02;
     polygon(hall,[[gx-3,doorY,.1],[gx+3,doorY,.1],[gx+3,doorY,2.95],[gx-3,doorY,2.95]],
      "#395453","#cfceb7");
     line(hall,[[gx,doorY,.1],[gx,doorY,2.95]],"#adbeb5",.15);
     for(let bx=a+3;bx<c-3;bx+=4.3)if(Math.abs(bx-gx)>4)
      polygon(hall,[[bx,doorY,1.45],[bx+1.8,doorY,1.45],[bx+1.8,doorY,2.67],[bx,doorY,2.67]],
       "#617d7e","#d4d5c1");
     ground(hall,gx-4,d,gx+4,d+3.1,3.1,"#8b9c8f","#576d63");
     for(const dx of [-3.5,3.5])line(hall,[[gx+dx,d+2.8,.06],[gx+dx,d+2.8,3.1]],"#64786e",.19);
     ground(hall,gx-2.7,d,gx+2.7,d+5,.08,"#d8d1b9","#899083");
     }
    }
   }
   let seed=0;for(const ch of String(center))seed=(seed*31+ch.charCodeAt(0))%997;
   for(let row=0;row<spec.rows;row++){
    const y=frontY-row*15;
    for(let a=center-spec.span+row*13;a<center+spec.span;a+=spec.step){
     if(urban||(model.scenery||cfg.scenery)&&!sceneryClear(a+9.5,y+4,9.5,4))continue;
     if(cfg.scenery&&Math.abs(a+9.5-center)<35)continue;
     if(row===0&&(prof.scale==="hub"||prof.scale==="city")&&Math.abs(a+9.5-(center+34))<15)continue;
     seed=(seed*73+41)%997;
     const h=spec.h*(0.65+seed/997*0.7)*(row?0.8:1);
     house(a,y,h,roofColor);
    }
   }
   if(prof.scale==="hub"||prof.scale==="city"){
    // Footbridge: solid deck with side girders and parapets, columns on
    // the platform islands, and stepped stairs that land on the plaza
    // (south) and clear of the outermost track (north). The previous
    // flat deck polygon + detached step slabs read as broken/floating.
    const deckH=7.0,halfW=1.1;
    const plats=stationPlatforms;
    const ySouth=Math.min(frontY+8,Math.min(...plats.map(q=>q.y))-6),yNorth=Math.max(18,...plats.map(q=>q.y))+6;
    // Place the bridge where both stairs land clear of every track
    // (e.g. Bilaytsa's KMRT connection passes south of the platforms).
    const stairClear=bx=>{
     for(const rect of [[bx-halfW,ySouth-12.6,bx+halfW,ySouth],[bx-halfW,yNorth,bx+halfW,yNorth+12.6]])
      for(const q of trackBounds){if(q.hi<rect[0]||q.lo>rect[2])continue;
       for(let i=1;i<q.t.points.length;i++){const p=q.t.points[i-1],r=q.t.points[i];
        if(Math.max(p[0],r[0])>=rect[0]&&Math.min(p[0],r[0])<=rect[2]&&
           Math.max(p[1],r[1])>=rect[1]&&Math.min(p[1],r[1])<=rect[3])return false}}
     return true};
    const bx=[78,-78,112,-112,46,-46].map(d=>center+d).find(stairClear);
    if(bx===undefined){
     // No stair landing clears every track (Bilaytsa: KMRT connection
     // and freight lead pass south of the platforms): use an underpass
     // with entrance shelters on each platform island instead.
     for(const q of plats){const sign=q.edgeSide||1,py=q.y+sign*3.0;
      const x=center+18,y=py-1.2,z=(q.z||0)+1.1;
      const entrance=sceneObject([x+3,py,z+1.2],"data-footbridge","underpass",12,[[x,y,z],[x+6,y+2.4,z+2.4]]);
      ground(entrance,x-2,py-1.6,x+8,py+1.6,z+.06,"#4e5a54");
      box(entrance,x,y,6,2.4,2.4,"#7d8d84","#cfd4c8",z);
     }
    }else{
    for(const q of plats){const py=q.y+(q.edgeSide||1)*3,z=(q.z||0)+1.1;
     const pier=sceneObject([bx,py,(z+deckH)/2],"data-footbridge","pier",8,
      [[bx-halfW,py-.12,z],[bx+halfW,py+.12,deckH-.35]]);
     for(const dx of [-halfW+.3,halfW-.3])line(pier,[[bx+dx,py,z],[bx+dx,py,deckH-.35]],"#556f64",.24)}
    for(let a=ySouth;a<yNorth;a+=6){
     const b=Math.min(a+6,yNorth),span=sceneObject([bx,(a+b)/2,deckH],"data-footbridge","span",8,
      [[bx-halfW,a,deckH-.38],[bx+halfW,b,deckH+.95]]);
     ground(span,bx-halfW,a,bx+halfW,b,deckH,"#aebbb1","#54675e");
     for(const dx of [-halfW,halfW]){
      polygon(span,[[bx+dx,a,deckH-.38],[bx+dx,b,deckH-.38],[bx+dx,b,deckH],[bx+dx,a,deckH]],"#60746a","#4e655c");
      line(span,[[bx+dx,a,deckH+.95],[bx+dx,b,deckH+.95]],"#4e5f56",.14);
      line(span,[[bx+dx,a,deckH],[bx+dx,a,deckH+.95]],"#4e5f56",.1);
     }
    }
    const stair=(y0,dir)=>{
     const steps=12,run=1.05;
     const bridge=sceneObject([bx,y0+dir*run*steps/2,deckH/2],"data-footbridge","stairs",15,
      [[bx-halfW,y0,0],[bx+halfW,y0+dir*run*steps,deckH+.95]]);
     for(const dx of [-halfW,halfW]){
      const pts=[[bx+dx,y0,deckH]];
      for(let i=0;i<steps;i++){const y=y0+dir*run*(i+1),h=deckH*(1-(i+1)/steps);
       pts.push([bx+dx,y-dir*run,h+deckH/steps],[bx+dx,y,h+deckH/steps],[bx+dx,y,h])}
      pts.push([bx+dx,y0+dir*run*steps,0],[bx+dx,y0,0]);
      line(bridge,pts,"#7d8d84",.16);
      line(bridge,[[bx+dx,y0,deckH+.95],[bx+dx,y0+dir*run*steps,.95]],"#4e5f56",.14);
     }
     for(let i=0;i<steps;i++){const y=y0+dir*run*i,h=deckH*(1-i/steps);
      ground(bridge,bx-halfW,Math.min(y,y+dir*run),bx+halfW,Math.max(y,y+dir*run),h,"#a8b3aa","#71837a")}
    };
    stair(ySouth,-1);stair(yNorth,1);
    }
   }
  }
  for(let a=Math.ceil(xlo/24)*24;a<xhi;a+=24){if(centers.some(v=>Math.abs(a-v)<130)||continuous&&model.spec.branch&&a>model.spec.branch.turnouts[0].x-60&&a<model.nodes["DT-East"][0]+350)continue;const zone=continuous&&model.landscape?model.landscape(a,branchFocus?-178:0):"woodland";if(urban||zone==="bridge"||["desert","steppe","mountain"].includes(zone))continue;if(zone==="farmland"&&Math.round(a/24)%4!==0)continue;for(const ty of branchFocus?[-216]:[-38,-64,42,68]){if((model.scenery||cfg.scenery)&&!sceneryClear(a,ty,3,3))continue;const p=P(a,ty,3);line(land,[[a,ty,0],[a,ty,3.5]],"#74674e",.3);add(land,"ellipse",{cx:p[0],cy:p[1],rx:2.2,ry:1.6,fill:"#647f60",stroke:"#51694c","stroke-width":.16});add(land,"ellipse",{cx:p[0]-.5,cy:p[1]-.5,rx:1.4,ry:1,fill:"#849873"}) }}
  if(continuous&&!urban&&typeof HavareikiScenery!=="undefined"&&(model.scenery||cfg.scenery)){
   for(let a=Math.ceil(xlo/18)*18;a<xhi;a+=18){const zone=model.landscape(a,branchFocus?-178:0);if(zone==="bridge"||zone==="station")continue;for(const b of (branchFocus?[-214,-141]:[-105,-82,-58,-38,-24,25,42,59,76,93,112])){if(!sceneryClear(a,b,zone==="mountain"&&Math.abs(b)>55?9:6,5))continue;for(const q of HavareikiScenery.features(a,b,zone)){if(q.kind==="furrow"||q.kind==="scrub"||q.kind==="ripple"||q.kind==="strata")line(land,q.p,q.color,.23);else polygon(land,q.p,q.color)}}}
  }
  if(!branchFocus)for(const q of [model.freight,model.maintenance,model.facilities].filter(Boolean)){for(const r of q.surfaces||[]){if(!near(r.x,r.w))continue;ground(land,r.x,r.y,r.x+r.w,r.y+r.d,-.12,r.kind==="road"?"#9b9b90":r.kind==="ballast"?"#b5afa1":r.kind==="water"?"#6f96a3":r.kind==="quay"?"#a9a79b":"#c9c6b9");if(r.kind==="road")for(let p=r.x+5;p<r.x+r.w;p+=16)line(land,[[p,r.y+3.5,-.08],[p+7,r.y+3.5,-.08]],"#e2ddc7",.18)}
 for(const r of q.buildings||[]){if(!near(r.x,r.w))continue;
  const g=building(r.x,r.y,r.w,r.d,r.kind,r.h);
  const side=box(g,r.x,r.y,r.w,r.d,r.h,r.kind==="workshop"?"#778b82":"#8f9b91","#d4d1c4");
  const fy=side.y+(side.south?.015:-.015);
  for(let p=r.x+3;p<r.x+r.w-3;p+=5)
   polygon(g,[[p,fy,1.1],[p+2.2,fy,1.1],[p+2.2,fy,Math.min(r.h-.5,2.9)],[p,fy,Math.min(r.h-.5,2.9)]],r.kind==="workshop"?"#526863":"#849b98","#5d716a");
  for(let p=r.x+6;p<r.x+r.w-6;p+=14)ground(g,p,r.y+1.2,p+7,r.y+r.d-1.2,r.h+.06,"#93a89c","#6d7d74");
  for(let p=r.x+10;p<r.x+r.w-4;p+=28)box(g,p,r.y+r.d/2-1,3,2,.8,"#8b9a90","#aab5a8",r.h);
 }
 for(const r of q.equipment||[]){if(!near(r.x,r.w))continue;if(r.kind==="gantry"){for(const a of [r.x,r.x+r.w])for(const b of [r.y,r.y+r.d])line(furniture,[[a,b,0],[a,b,r.h]],"#7c8d83",.55);for(const a of [r.x,r.x+r.w])line(furniture,[[a,r.y,r.h],[a,r.y+r.d,r.h]],"#556e65",.65);for(const b of [r.y,r.y+r.d])line(furniture,[[r.x,b,r.h],[r.x+r.w,b,r.h]],"#677f73",.50);line(furniture,[[r.x+r.w/2,r.y,r.h],[r.x+r.w/2,r.y+r.d,r.h]],"#b6944b",.65);line(furniture,[[r.x+r.w/2,r.y+r.d/2,r.h],[r.x+r.w/2,r.y+r.d/2,3.5]],"#3b4a45",.15)}
 else if(r.kind==="crane"){for(const a of [r.x,r.x+r.w])for(const b of [r.y,r.y+r.d])line(furniture,[[a,b,0],[a,b,r.h]],"#7a6a4a",.8);for(const a of [r.x,r.x+r.w])line(furniture,[[a,r.y,r.h],[a,r.y+r.d,r.h]],"#6b5c3e",.9);for(const b of [r.y,r.y+r.d])line(furniture,[[r.x-18,b,r.h],[r.x+r.w+18,b,r.h]],"#6b5c3e",.9);line(furniture,[[r.x+r.w/2,r.y+r.d/2+(r.hookDir||-1)*22,r.h],[r.x+r.w/2,r.y+r.d/2+(r.hookDir||-1)*22,r.h-9]],"#3b4a45",.2);box(furniture,r.x+r.w/2-7,r.y+r.d/2+(r.hookDir||-1)*22-3,14,6,2.6,"#8a6f4d","#a3805a")}
 else if(r.kind==="metroEntrance"){box(furniture,r.x,r.y,r.w,r.d,2.6,"#6d7d74","#d8d5c9");ground(furniture,r.x+1,r.y+1,r.x+r.w-1,r.y+r.d-1,.06,"#2e3833");for(let i=0;i<5;i++)line(furniture,[[r.x+1.5+i*1.1,r.y+1,.1+i*.12],[r.x+1.5+i*1.1,r.y+r.d-1,.1+i*.12]],"#8b968e",.14);polygon(furniture,[[r.x,r.y+r.d,2.2],[r.x+r.w,r.y+r.d,2.2],[r.x+r.w,r.y+r.d,2.6],[r.x,r.y+r.d,2.6]],r.lineColor||"#888","#5f6d64")}
   else if(r.kind==="container"){box(furniture,r.x,r.y,r.w,r.d,r.h,"#ac9b82","#917558");for(let p=r.x+.4;p<r.x+r.w;p+=.48)line(furniture,[[p,r.y+r.d+.02,.1],[p,r.y+r.d+.02,r.h-.1]],"#715d49",.055)}
 else if(r.kind==="ballastPile"){polygon(furniture,[[r.x,r.y,0],[r.x+r.w,r.y,0],[r.x+r.w*.7,r.y+r.d/2,r.h],[r.x+r.w*.3,r.y+r.d/2,r.h]],"#8b887e","#6e7067");polygon(furniture,[[r.x,r.y+r.d,0],[r.x+r.w,r.y+r.d,0],[r.x+r.w*.7,r.y+r.d/2,r.h],[r.x+r.w*.3,r.y+r.d/2,r.h]],"#a4a094","#7a7b70")}
 else if(r.kind==="shed"){for(let p=r.x;p<=r.x+r.w;p+=15)for(const b of [r.y,r.y+r.d])line(furniture,[[p,b,0],[p,b,r.h]],"#677c72",.34);ground(furniture,r.x-.6,r.y-.5,r.x+r.w+.6,r.y+r.d+.5,r.h,"#81938a","#65776d");for(let p=r.x+4;p<r.x+r.w;p+=7)line(furniture,[[p,r.y-.4,r.h+.02],[p,r.y+r.d+.4,r.h+.02]],"#6b8277",.10)}else if(r.kind==="charger"){box(furniture,r.x,r.y,r.w,r.d,r.h,"#7d8982","#b6c4b7");line(furniture,[[r.x+r.w,r.y,r.h*.65],[r.x+r.w+1,r.y-.5,.3]],"#4c5952",.13)}else {ground(furniture,r.x,r.y,r.x+r.w,r.y+r.d,-.03,"#464e49");for(let p=r.x+2;p<r.x+r.w;p+=6)line(furniture,[[p,r.y,0],[p,r.y+r.d,0]],"#90978f",.22)}}
 }
 for(const depot of model.sharedDepots||[]){
  const point=(a,b,z=0)=>{const p=depot.point([a,b]);return [p[0],p[1],p[2]+z]};
  const outline=depot.outline.map(([a,b])=>point(a,b,-.14));
  if(!outline.some(p=>near(p[0],300)))continue;
  const yard=group();yard.setAttribute("data-shared-depot","tsapa");land.append(yard);
  polygon(yard,outline,"#b6b6ab","#858676");
  for(const r of depot.roads){
   if(r.charger_kw){
    const p=point(r.x,r.y+2.7);
    box(furniture,p[0]-1,p[1]-.6,2,1.2,1.7,"#87978f","#b5c0b4",p[2]);
   }
   if(r.role!=="inspection"&&r.role!=="wash")continue;
   const roof=group();roof.setAttribute("data-depot-shed",r.role);front.append(roof);
   const h=6.1,a=r.x-35,b=r.x+35,v=r.y-2.5,w=r.y+2.5;
   for(let k=a;k<=b;k+=10)for(const y of [v,w])line(roof,[point(k,y),point(k,y,h)],"#687c74",.32);
   polygon(roof,[point(a,v,h),point(b,v,h),point(b,r.y,h+.55),point(a,r.y,h+.55)],"#88998e","#5f7067");
   polygon(roof,[point(a,r.y,h+.55),point(b,r.y,h+.55),point(b,w,h),point(a,w,h)],"#71867c","#5f7067");
  }
 }
 if(!branchFocus)for(const q of [model.freight,model.maintenance,model.facilities].filter(Boolean))for(const st of q.sites||[])for(const sw of st.switches){if(!near(sw.x,5))continue;ground(furniture,sw.x-1,sw.y+1.65,sw.x+1,sw.y+2.35,.04,"#626d64");line(furniture,[[sw.x,sw.y+2,0],[sw.x,sw.y+2,.7]],"#67796b",.22);const p=P(sw.x,sw.y+2,.7);add(furniture,"circle",{cx:p[0],cy:p[1],r:.13,fill:"#d8c08e","data-switch-locked":"true"})}

  const sleepers=[],wires=[],steel=[];const seg=(a,p,q)=>a.push("M"+fmt(p)+"L"+fmt(q));
  const bridge=group();land.append(bridge);
  for(const t of clippedTracks(w)){if(branchFocus&&t.kind!=="branch")continue;if(alignment&&!branchFocus&&t.kind==="branch"&&model.spec.branch&&t.points[0][0]>model.spec.branch.turnouts[0].x+3500)continue;const ps=continuous&&model.elevation?t.points.flatMap((p,i)=>{if(!i)return [p];const a=t.points[i-1],n=Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1])/20);
    return Array.from({length:n},(_,j)=>a.map((v,k)=>v+(p[k]-v)*(j+1)/n))}):t.points,ballast=[],left=[],right=[];const mod=(x,m)=>(x%m+m)%m;let carry=mod(.325-(t.distanceOrigin||0),.65),pole=mod(17-(t.distanceOrigin||0),35);
   for(let i=0;i<ps.length;i++){const a=ps[i],b=ps[Math.max(0,i-1)],c=ps[Math.min(ps.length-1,i+1)],dx=c[0]-b[0],dy=c[1]-b[1],l=Math.hypot(dx,dy)||1,n=[-dy/l,dx/l];const h=a[2]||0;
    left.push(P(a[0]-n[0]*gauge/2,a[1]-n[1]*gauge/2,h));
    right.push(P(a[0]+n[0]*gauge/2,a[1]+n[1]*gauge/2,h));ballast.push(P(a[0],a[1],h-.16))}
   add(rails,"polyline",{"data-track":t.id,points:ballast.map(fmt).join(" "),fill:"none",
    stroke:t.kind==="boundary"?"#90948a":"#8c8d82","stroke-width":3.1,"stroke-linejoin":"round"});
   for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(!l)continue;const nx=-dy/l,ny=dx/l,az=a[2]||0,bz=b[2]||0;
    const deck=q=>az+(bz-az)*q/l;
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2,(az+bz)/2];
    const overWater=waterAt(mid[0],mid[1]);
    const elevated=Math.min(az,bz)>=5;
    const bridgePart=elevated?sceneObject(mid,"data-elevated-track",t.id):bridge;
    if(overWater||az>2||bz>2){
     if(overWater)bridge.setAttribute("data-rail-bridge","river");
     polygon(bridgePart,[[a[0]+nx*2,a[1]+ny*2,az-.25],[b[0]+nx*2,b[1]+ny*2,bz-.25],
      [b[0]+nx*2,b[1]+ny*2,bz-.95],[a[0]+nx*2,a[1]+ny*2,az-.95]],"#737d74");
     polygon(bridgePart,[[a[0]-nx*2,a[1]-ny*2,az-.25],[b[0]-nx*2,b[1]-ny*2,bz-.25],
      [b[0]+nx*2,b[1]+ny*2,bz-.25],[a[0]+nx*2,a[1]+ny*2,az-.25]],"#bcc0b2");
     if(overWater){
      line(bridgePart,[[a[0]+nx*2,a[1]+ny*2,az-.95],[b[0]+nx*2,b[1]+ny*2,bz-.95]],"#596c68",.21);
      line(bridgePart,[[a[0]+nx*1.96,a[1]+ny*1.96,az+.20],[b[0]+nx*1.96,b[1]+ny*1.96,bz+.20]],"#e0dfcc",.28);
     }
     if(Math.abs(dx)>1e-6){
      for(let k=Math.ceil(Math.min(a[0],b[0])/46)*46;k<Math.max(a[0],b[0]);k+=46){
       const f=(k-a[0])/dx,v=a[1]+f*dy,h=az+f*(bz-az);
       const bottom=overWater?-5.6:-.25;
       if((overWater||h>2.5)&&!trackBounds.some(({t:road,lo,hi})=>road.id!==t.id&&
        lo<k+2&&hi>k-2&&road.points.some((p,j)=>j>0&&
         Math.min(p[2]||0,road.points[j-1][2]||0)<h-.8&&
         Math.min(p[0],road.points[j-1][0])<=k+2&&Math.max(p[0],road.points[j-1][0])>=k-2&&
         Math.min(p[1],road.points[j-1][1])<=v+3&&Math.max(p[1],road.points[j-1][1])>=v-3))){
        polygon(bridge,[[k-1.1,v+.9,bottom],[k+1.1,v+.9,bottom],
         [k+1.1,v+.9,h-.7],[k-1.1,v+.9,h-.7]],"#888e82","#737c71");
        polygon(bridge,[[k+1.1,v-.9,bottom],[k+1.1,v+.9,bottom],
         [k+1.1,v+.9,h-.7],[k+1.1,v-.9,h-.7]],"#a2a89a","#737c71");
       }
      }
     }
    }
    for(let q=carry;q<l;q+=.65){const u=a[0]+dx*q/l,v=a[1]+dy*q/l;if(elevated)line(bridgePart,[[u-nx*1.21,v-ny*1.21,deck(q)-.045],[u+nx*1.21,v+ny*1.21,deck(q)-.045]],"#5d5e56",.19);else seg(sleepers,P(u-nx*1.21,v-ny*1.21,deck(q)-.045),P(u+nx*1.21,v+ny*1.21,deck(q)-.045))}carry=(carry-l)%.65;if(carry<0)carry+=.65;
    if(elevated)for(const offset of [-gauge/2,gauge/2])
     line(bridgePart,[[a[0]+nx*offset,a[1]+ny*offset,az],[b[0]+nx*offset,b[1]+ny*offset,bz]],"#424b49",.16);
    if(t.wire!==false){
     if(elevated)line(bridgePart,[[a[0],a[1],az+5.1],[b[0],b[1],bz+5.1]],"#626c66",.10);
     else seg(wires,P(a[0],a[1],az+5.1),P(b[0],b[1],bz+5.1));
    // Poles stand outside the track pair (never between the running
    // lines, where they pierced passing vehicles). The camera depth
    // determines which poles pass in front of the stock.
    const side=t.kind==="storage"?-1:/-D(-|$)|D-main|D-loop/.test(t.id)?-1:/-U(-|$)|U-main|U-loop/.test(t.id)?1:a[1]<2.1?-1:1;
    for(let q=pole;q<l;q+=35){const u=a[0]+dx*q/l,v=a[1]+dy*q/l,px=u+nx*3.1*side,py=v+ny*3.1*side;
     let clear=true;
     for(const qb of trackBounds){if(qb.hi<px-3||qb.lo>px+3)continue;
      for(let k=1;k<qb.t.points.length;k++){const p0=qb.t.points[k-1],p1=qb.t.points[k];
       if(Math.max(p0[0],p1[0])<px-3||Math.min(p0[0],p1[0])>px+3)continue;
       const ex=p1[0]-p0[0],ey=p1[1]-p0[1],l2=ex*ex+ey*ey,
        tt=l2?Math.max(0,Math.min(1,((px-p0[0])*ex+(py-p0[1])*ey)/l2)):0;
       if(Math.hypot(px-(p0[0]+ex*tt),py-(p0[1]+ey*tt))<2.6){clear=false;break}}
      if(!clear)break}
     if(!clear)continue;
     const h=deck(q);
     if(h>2&&Math.abs(Math.round((t.distanceOrigin||0)/35)+Math.round(pole/35))%2===0)
      line(land,[[u,v,0],[u,v,h-.75]],"#89968e",.72);
     const post=sceneObject([px,py,h+3],"data-catenary-post",t.id);line(post,[[px,py,h],[px,py,h+6.1]],"#65736c",.24);line(post,[[px,py,h+5.9],[u,v,h+5.1]],"#65736c",.24)}pole=(pole-l)%35;if(pole<0)pole+=35;}
   }
   steel.push("M"+left.map(fmt).join("L"),"M"+right.map(fmt).join("L"));
   const end=t.bufferAt==="start"?0:-1;
   if((t.kind==="storage"||t.bufferAt)&&(!continuous||trackBounds.some(q=>q.t.id===t.id&&
     Math.hypot(q.t.points.at(end)[0]-ps.at(end)[0],q.t.points.at(end)[1]-ps.at(end)[1])<.001))){
    const b=ps.at(end),h=b[2]||0;line(furniture,[[b[0],b[1]-1,h+.7],[b[0],b[1]+1,h+.7]],"#9b5e3b",.6);
   }
  }
  for(const [a,stroke,sw] of [[sleepers,"#5d5e56",.19],[steel,"#424b49",.16]])add(rails,"path",{d:a.join(""),fill:"none",stroke,"stroke-width":sw});
  for(const p of model.platforms){
   const cx=p.x||0,half=(p.length||model.spec.platformLength||340)/2;
   if(branchFocus||!near(cx,half+20))continue;
   const base=p.z||0,deck=base+1.1,roof=base+4;
   const sign=p.edgeSide||1,edge=p.y+sign*1.8,outer=edge+sign*2.4;
   const y0=Math.min(edge,outer),y1=Math.max(edge,outer);
   for(let a=cx-half;a<cx+half;a+=12){
    const b=Math.min(cx+half,a+12);
    const slab=sceneObject([(a+b)/2,(y0+y1)/2,base+.55],"data-platform-deck",p.id,12,
     [[a,y0,base],[b,y1,deck+.02]]);
    const side=facing((a+b)/2,(y0+y1)/2),v=side.south?y1:y0;
    polygon(slab,[[a,v,base],[b,v,base],[b,v,deck],[a,v,deck]],"#b1b0a4");
    const end=side.east?b:a;
    if(end===cx-half||end===cx+half)polygon(slab,[[end,y0,base],[end,y1,base],[end,y1,deck],[end,y0,deck]],"#a1aa9f");
    ground(slab,a,y0,b,y1,deck,"#dad9ce");
    ground(slab,a,Math.min(edge,edge+sign*.25),b,Math.max(edge,edge+sign*.25),deck+.015,"#d3ad55");
    if(p.lineColor)ground(slab,a,Math.min(edge+sign*.55,edge+sign*1.05),b,Math.max(edge+sign*.55,edge+sign*1.05),deck+.02,p.lineColor);
   }
   if(/loop/.test(p.id||""))continue;
   const span=Math.min(21,half-8),r0=edge+sign*.15,r1=edge+sign*2.35;
   const start=cx-span,end=cx+span,far=Math.min(r0,r1),nearSide=Math.max(r0,r1);
   for(let a=start;a<end;a+=12){
    const b=Math.min(end,a+12),mid=(a+b)/2,postY=edge+sign*2.05;
    const post=sceneObject([mid,postY,(deck+roof)/2],"data-canopy-support",p.id,8,
     [[mid-.16,r0,deck],[mid+.16,postY,roof-.32]]);
    line(post,[[mid,postY,deck],[mid,postY,roof-.32],[mid,r0,roof-.32]],"#54655c",.32);
    const canopy=sceneObject([mid,(far+nearSide)/2,roof],"data-platform-canopy",p.id,12,
     [[a,far,roof-.38],[b,nearSide,roof]]);
    const side=facing(mid,(far+nearSide)/2),v=side.south?nearSide:far,rx=side.east?b:a;
    polygon(canopy,[[a,v,roof-.38],[b,v,roof-.38],[b,v,roof],[a,v,roof]],"#6d7d74");
    if(rx===start||rx===end)
     polygon(canopy,[[rx,far,roof-.38],[rx,nearSide,roof-.38],[rx,nearSide,roof],[rx,far,roof]],"#7d8d84");
    ground(canopy,a,far,b,nearSide,roof,"#8c9b91");
   }
  }
  if(continuous&&model.spec.branch){const [cx,cy]=model.spec.branch.crossing;if(near(cx,10)){for(const off of [-.99,.99])line(furniture,[[cx-4,cy+off,.015],[cx+4,cy+off,.015]],"#56615a",.13)}for(const b of [...model.spec.branch.signals,...(model.spec.branch.boundarySignal?[model.spec.branch.boundarySignal]:[]),...(model.spec.south?.signals||[])]){if(!near(b.x,10))continue;line(furniture,[[b.x,b.y,0],[b.x,b.y,3.7]],"#4e5b55",.22);const p=P(b.x,b.y,3.7);add(furniture,"circle",{cx:p[0],cy:p[1],r:.22,fill:"#b93530",stroke:"#303d36","stroke-width":.10})}}
  if(continuous&&model.control){
   for(const s of [...model.control.nearbySignals(xlo,xhi,branchFocus),...(model.sharedSignals||[]).filter(s=>s.x>=xlo&&s.x<=xhi)]){
    const sx=s.x,sy=s.y,base=s.z||0;
    // Signals whose post would stand inside a neighbouring track's
    // vehicle envelope (station throats) are portal-mounted instead.
    let conflict=false;
    for(const qb of trackBounds){if(qb.hi<sx-3||qb.lo>sx+3)continue;
     for(let k=1;k<qb.t.points.length;k++){const p0=qb.t.points[k-1],p1=qb.t.points[k];
      if(Math.max(p0[0],p1[0])<sx-3||Math.min(p0[0],p1[0])>sx+3)continue;
      const ex=p1[0]-p0[0],ey=p1[1]-p0[1],l2=ex*ex+ey*ey,
       tt=l2?Math.max(0,Math.min(1,((sx-p0[0])*ex+(sy-p0[1])*ey)/l2)):0;
      if(Math.hypot(sx-(p0[0]+ex*tt),sy-(p0[1]+ey*tt))<1.9)conflict=true}}
    const h=base+(conflict?5.9:3.9);
    if(conflict){const oy=sy<2.1?-11.5:15.7;
     line(furniture,[[sx,oy,0],[sx,oy,h+.4]],"#5c6863",.34);
     line(furniture,[[sx,oy,h+.4],[sx,sy,h+.4]],"#5c6863",.26);
     line(furniture,[[sx,sy,h+.4],[sx,sy,h]],"#5c6863",.16);
    }else line(furniture,[[sx,sy,base],[sx,sy,h]],"#5c6863",.18);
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
  add(front,"path",{d:wires.join(""),fill:"none",stroke:"#626c66","stroke-width":.10,opacity:.8});installLayers();
 }
 function enterView(reference,a,b){transition=matchSceneProjection(reference?.point?reference:null,P,a,b)}
 function updateProjection(){
  const q=sceneProjectionAt(transition,x,y);
  if(!q.active)transition=null;
  screenMatrix=q.matrix;screenOffset=q.offset;
  setSceneProjection(root,screenMatrix);
 }
 const viewCenter=(h=0)=>projectScenePoint(P(x,y,h),screenMatrix).map((v,i)=>v+screenOffset[i]);
 function camera(elevation=0){if(continuous){const w=desiredWindow();if(geometryRevision!==(model.geometryRevision||0)||!windowBounds||w.overview!==windowBounds.overview||w.branch!==windowBounds.branch||!w.overview&&(
 model.sharedPremises?.length&&(y<windowBounds.y0+45||y>windowBounds.y1-45)||Math.abs(x-windowBounds.center)>Math.max(50,windowBounds.half-baseW/z/2-Math.abs(yh-yl)*.35-65)||w.half>windowBounds.half*1.25))rebuild()}updateProjection();const p=alignment&&windowBounds?.overview&&overviewCenter?overviewCenter:viewCenter(elevation),w=baseW/z,h=w/aspect;RailStockRenderer.attributes(root,{"viewBox":[p[0]-w/2,p[1]-h/2,w,h].join(" "),"data-camera-x":x,"data-camera-y":y,"data-zoom":z});if(els.position){const b=continuous&&model.branchKm&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45;els.position.min=String(b?model.spec.branch.turnouts[0].x:lo);els.position.max=String(b?model.spec.branch.endX:hi);els.position.value=String(Math.round(x))}if(els.km&&continuous&&model.branchKm){const b=y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45;els.km.min=String(b?1:cfg.km+lo/1000);els.km.max=String(b?model.spec.branch.lengthM/1000:cfg.km+hi/1000)}if(els.km&&document.activeElement!==els.km)els.km.value=(continuous&&model.branchKm&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45?model.branchKm(x)/1000:cfg.clampKm?clamp(cfg.km+x/1000,cfg.km,cfg.km+(cfg.maxMeters||model.spec.lengthM)/1000):cfg.km+x/1000).toFixed(3);if(els.location){const branch=continuous&&model.spec.branch&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=(model.spec.branch.endX||model.nodes["DT-East"][0])+45;const km=branch&&model.branchKm?model.branchKm(x)/1000:cfg.clampKm?clamp(cfg.km+x/1000,cfg.km,cfg.km+(cfg.maxMeters||model.spec.lengthM)/1000):cfg.km+x/1000;const locText=(branch?model.spec.branch.name:continuous&&model.spec.south&&x>model.spec.lengthM?model.spec.south.name:cfg.name)+"　｜　"+km.toFixed(3)+" km"+(continuous&&model.elevation?"　｜　標高 "+Math.round(model.elevation(x,y))+" m":"");if(els.location._text!==locText){els.location._text=locText;els.location.textContent=locText}}}
 function passengerDesign(c){
  if(c.family==="KLV-EV1")return klvEv1SceneDesign;
  if(c.family==="LRP-20000-5000"&&typeof LRP20000Design!=="undefined")return LRP20000Design;
  if(c.family==="KLV-F12"&&typeof KLVF12Design!=="undefined")return KLVF12Design;
  if(c.family==="KLV-7-300"&&typeof KLV7Design!=="undefined")return KLV7Design;
  return typeof KLV9Design!=="undefined"?KLV9Design:klv9ConfirmedDesign;
 }
 function car(c,i,s,design){
  let g=carNodes.get(c.id);
  if(!g){
   g=group();g.setAttribute("data-car",c.id);carNodes.set(c.id,g);
   g.addEventListener("click",()=>follow(g.getAttribute("data-unit")));
  }
  stableAttributes(g,{"data-unit":s.unit});
  const u=c.u,n=[-u[1],u[0]];
  const at=(a,b,h)=>P(c.p[0]+a*u[0]+b*n[0],c.p[1]+a*u[1]+b*n[1],(c.p[2]||0)+a*(u[2]||0)+h);
  if(c.design)return paintFreightStock(g,svg,at,design);
  const type=c.type||(i===0||i===s.cars.length-1?"mc":"m");
  const panUp=c.panUp!==undefined?c.panUp:((design.pantograph_cars||[2]).includes(i+1)?(s.speed>.1||!/留置|予備|待機/.test(s.status||"留置")):null);
  return paintPassenger(g,svg,at,type,c.flip??(i===s.cars.length-1),design,panUp);
 }

 function paint(day,t,visible=true){latest=[day,t,visible];if(!visible)return;const moving=model.frame(t,day),states=(model.sceneFrame?.(t,day)||moving).concat(model.freight?.stock||[],model.maintenance?.stock||[]),s=states.find(q=>q.unit===target);if(s){lastFollow=s;branchMode=false;overviewCenter=null;x=s.p[0];y=s.p[1]}
  camera((s||lastFollow)?.p[2]||0);
  if(sharedFocus&&baseW/z<=3500&&!branchMode){
   const projection=P,matrix=screenMatrix;
   sharedFocus({x,y,unit:target,state:s,lastState:lastFollow,place:els.place.value,day,t,zoom:z,camera:view,
    width:baseW,elevation:(s||lastFollow)?.p[2]||0,center:viewCenter((s||lastFollow)?.p[2]||0),screen:p=>projectScenePoint(projection(p[0],p[1],p[2]||0),matrix)});
  }if(model.control){for(const {s,lamps} of signalLamps){const a=s.aspect?s.aspect(t,day):model.control.liveAspect?model.control.liveAspect(s.id,t,moving,day).aspect:model.control.aspect(s.id,t).aspect;for(const [i,lamp] of lamps.entries())RailStockRenderer.attributes(lamp,{fill:["red","yellow","green"][i]===a?["#d33d38","#e6ba45","#4cb86c"][i]:"#39443e"})}}const p=viewCenter((s||lastFollow)?.p[2]||0),w=baseW/z,h=w/aspect,items=(windowBounds?.branch&&!windowBounds.overview?[]:continuous&&windowBounds&&!windowBounds.overview?states.filter(s=>s.p[0]>=windowBounds.lo-220&&s.p[0]<=windowBounds.hi+220):states).flatMap(s=>s.cars.map((c,i)=>({s,c,i,p:projectScenePoint(P(...c.p),screenMatrix)}))).filter(q=>Math.abs(q.p[0]-p[0])<w/2+30&&Math.abs(q.p[1]-p[1])<h/2+20).sort((a,b)=>a.p[1]-b.p[1]);if(windowBounds?.overview){const markers=[];for(const s of states){const p=P(...s.p);let marker=carNodes.get("overview:"+s.unit);if(!marker){marker=svg("circle",{"data-unit":s.unit});marker.addEventListener("click",()=>{z=1;follow(s.unit)});carNodes.set("overview:"+s.unit,marker)}RailStockRenderer.attributes(marker,{cx:p[0],cy:p[1],r:Math.max(3,baseW/z/960*4.5),fill:"#b3543f",stroke:"#e4e9e1","stroke-width":baseW/z/960});markers.push(marker)}RailStockRenderer.order(rolling,markers)}else{
   const objects=staticObjects.filter(o=>{
    const q=projectScenePoint(o.p,screenMatrix),margin=o.radius*1.5;
    return Math.abs(q[0]-p[0])<=w/2+margin&&Math.abs(q[1]-p[1])<=h/2+margin;
   });
   for(const {c,i,s} of items){
    const design=c.design||passengerDesign(c);
    const bounds=stockSolid(c,design.length_m??design.length,design.width_m??design.width,design.roof_m??design.height,solid);
    objects.push({node:car(c,i,s,design),depth:P.depth(c.p[0],c.p[1],(c.p[2]||0)+1.8),solid:bounds});
   }
   orderSceneObjects(rolling,sortSceneSolids(objects).map(q=>q.node));
  }
  const key=(model.control?.dispatchRevision?.()||0)+":"+day+":"+Math.floor(t)+":"+target+":"+Math.floor(x/250)+":"+Math.floor(y/50);if(key!==last){last=key;els.status.textContent="営業走行・回送 "+states.filter(s=>s.tripId).length+"編成　｜　留置・予備 "+states.filter(s=>["留置","予備"].includes(s.status)).length+"編成　｜　構内入出庫 "+states.filter(s=>/入庫回送|出庫回送/.test(s.status)).length+"編成";if(continuous&&model.control&&(!(model.urban&&x<model.urban.seam)||model.control.urbanPower)){const d=model.control.districtAt(x,y),near=model.control.nearbySignals(x-250,x+250,!!windowBounds?.branch),counts={red:0,yellow:0,green:0};for(const s of near)counts[(model.control.liveAspect?model.control.liveAspect(s.id,t,moving,day):model.control.aspect(s.id,t)).aspect]++;const q=model.control.liveSupply?.(t,day,x,y);els.status.textContent+="　｜　閉塞信号 進行 "+counts.green+"・注意 "+counts.yellow+"・停止 "+counts.red+"　｜　給電区 "+d.id+"（"+d.installedKw/1000+" MW"+(q?"・"+Math.round(q.voltage)+" V":"")+"）"}if(model.freight)els.status.textContent+="　｜　貨物編成 "+model.freight.sites.length+"・機関車 "+model.freight.sites.length+" 留置（ダイヤ未設定）";if(model.maintenance)els.status.textContent+="　｜　保線基地 "+model.maintenance.sites.length+"・保線車両留置（運用未設定）";if(cfg.facilityStatus)els.status.textContent+="　｜　"+cfg.facilityStatus;if(els.caption)els.caption.textContent=items.length?states.filter(s=>items.some(q=>q.s===s)).map(s=>s.unit+" "+s.status+" "+s.speed.toFixed(1)+" km/h").join("　／　"):"表示範囲に車両はありません";{const rows=[];for(const s of states){let entry=rowNodes.get(s.unit);if(!entry){const tr=document.createElement("tr"),cells=[0,1,2,3].map(i=>{const td=document.createElement(i===0?"th":"td");if(i===0)td.scope="row";tr.append(td);return td});tr.addEventListener("click",()=>follow(s.unit));entry={tr,cells};rowNodes.set(s.unit,entry)}const values=[s.unit,s.status,s.track,s.speed.toFixed(1)+" km/h"+(s.delaySeconds>0?"（遅れ "+Math.ceil(s.delaySeconds/60)+"分）":"")];for(let i=0;i<4;i++)if(entry.cells[i].textContent!==values[i])entry.cells[i].textContent=values[i];rows.push(entry.tr)}const oldRows=els.rows.children;if(oldRows.length!==rows.length||rows.some((r,i)=>oldRows[i]!==r))els.rows.replaceChildren(...rows)}}}
 let anchor=null,raf=null;function stop(){anchor=null;if(raf!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=null;latest[2]=false}
 function animate(now){raf=null;if(!anchor)return;const t=Math.min(86399.999,Math.max(latest[0]===anchor.day?latest[1]:0,anchor.t+Math.max(0,(now-anchor.now)/1000)*anchor.rate));paint(anchor.day,t,true);if(anchor)raf=requestAnimationFrame(animate)}
 function sync(day,t,visible=true,rate=0,sampledAt,automatic=false){if(!visible){stop();return}if(rate<=0||typeof requestAnimationFrame!=="function"){stop();paint(day,t,true);return}const continuing=automatic&&anchor&&anchor.day===day&&anchor.rate===rate;anchor={day,t,rate,now:sampledAt??performance.now()};if(!continuing)paint(day,t,true);if(raf===null)raf=requestAnimationFrame(animate)}
 const refresh=()=>{last="";if(!sharedFocus||!latest[2])camera();paint(...latest)},follow=id=>{lastFollow=null;target=id;els.follow.value=id;if(z<1){z=2.5;overviewCenter=null;if(els.zoom)els.zoom.value="2.5"}refresh()},manual=(a,b=y)=>{lastFollow=null;target="";els.follow.value="";overviewCenter=null;if(alignment&&branchMode){x=clamp(a,model.spec.branch.turnouts[0].x+1750,model.spec.branch.endX);y=clamp(b,-225,-105)}else{x=clamp(a,lo,hi);y=clamp(b,model.sharedPremises?.length&&!model.urban?-3800:alignment?(model.urban&&x<model.urban.seam?yl:model.central&&x<model.central.marks[0]+250?-110:-115):yl,model.sharedPremises?.length&&!model.urban?3800:yh)}els.place.value="free";refresh()};
 function place(id){baseW=460;transition=null;lastFollow=null;target="";els.follow.value="";if(id==="overview"){branchMode=false;x=(lo+hi)/2;y=0;z=minZoom;overviewCenter=alignment?[(alignment.bounds.minX+alignment.bounds.maxX)*alignment.mapScale/2,(alignment.bounds.minY+alignment.bounds.maxY)*alignment.mapScale/2]:null;if(els.zoom)els.zoom.value="1"}else if(choices.has(id)){[x,y]=choices.get(id);branchMode=!!alignment&&!!model.spec.branch&&id.startsWith("DT-");overviewCenter=null;z=continuous&&cfg.stations?.some(st=>st.code===id)?1.5:1;if(els.zoom)els.zoom.value=String(z)}els.place.value=id;refresh()}
 rebuild();camera();els.place.value=continuous?cfg.stations[0].code:"station";els.place.addEventListener("change",()=>place(els.place.value));els.follow.addEventListener("change",()=>follow(els.follow.value));els.position?.addEventListener("input",()=>manual(Number(els.position.value)));els.km?.addEventListener("change",()=>{const v=Number(els.km.value);if(continuous&&model.branchKm&&y< -45&&x>=model.spec.branch.turnouts[0].x&&x<=model.spec.branch.endX+45){const bx=model.branchX(clamp(v*1000,1950+model.spec.branch.branchExcessM,model.spec.branch.lengthM));manual(bx,-177.9)}else manual((v-cfg.km)*1000)});els.camera?.addEventListener("change",()=>{view=els.camera.value;transition=null;rebuild();refresh()});els.zoom?.addEventListener("change",()=>{const zv=Number(els.zoom.value)||1;if(zv===1&&continuous&&model.spec.lengthM>10000){place("overview");return}z=zv;if(alignment&&overviewCenter&&baseW/z<=3500){const q=alignment.nearestMap(overviewCenter.map(v=>v/alignment.mapScale));branchMode=q.branch;overviewCenter=null;manual(q.x,q.y)}else refresh()});els.jump?.addEventListener("click",()=>{const a=(model.sceneFrame||model.frame)(latest[1],latest[0]).concat(model.freight?.stock||[],model.maintenance?.stock||[]).sort((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-y)-Math.hypot(b.p[0]-x,b.p[1]-y));if(a[0])follow(a[0].unit)});
 if(typeof SceneGestures!=="undefined")SceneGestures.install(root,g=>{const old=z,next=clamp(z*g.scale,minZoom,8),ratio=next/old,[dx,dy]=SceneGestures.shift(root,g,ratio);z=next;if(els.zoom){if(next>=1)SceneGestures.setZoom(els.zoom,next);else els.zoom.value="1";}if(target&&!g.dx&&!g.dy){refresh();return}if(alignment&&windowBounds?.overview){const oldCenter=overviewCenter||P(x,y),p=[oldCenter[0]+dx,oldCenter[1]+dy];target="";els.follow.value="";els.place.value="free";if(baseW/z>3500){overviewCenter=p;refresh();return}const near=alignment.nearestMap(p.map(v=>v/alignment.mapScale));branchMode=near.branch;overviewCenter=null;manual(near.x,near.y);return}const o=projectScenePoint(P(x,y),screenMatrix),px=projectScenePoint(P(x+1,y),screenMatrix),py=projectScenePoint(P(x,y+1),screenMatrix),a=[px[0]-o[0],px[1]-o[1]],b=[py[0]-o[0],py[1]-o[1]],det=a[0]*b[1]-a[1]*b[0];if(Math.abs(det)<1e-6){manual(x+dx,y+dy);return}manual(x+(dx*b[1]-dy*b[0])/det,y+(a[0]*dy-a[1]*dx)/det)},()=>place(continuous?cfg.stations[0].code:"station"),true);
 return {sync,place,stop,scenePlace:id=>choices.get(id),sceneViewport(){
  if(!P||windowBounds?.overview||branchMode)return null;
  const project=P,matrix=screenMatrix;
  return {root,x,y,zoom:z,width:baseW,camera:view,screen:p=>projectScenePoint(project(...p),matrix)};
 },navState(){return {main:continuous&&!branchMode&&x<=model.spec.lengthM+1e-6,meters:cfg.km*1000+x,zoom:z,width:baseW,lineLabel:cfg.lineLabel||cfg.name,maxMeters:cfg.maxMeters||model.spec.lengthM}},seekMain(m){transition=null;branchMode=false;overviewCenter=null;if(z<1){z=1;if(els.zoom)els.zoom.value="1"}const nx=m-cfg.km*1000;manual(nx,model.urban&&nx<model.urban.seam?model.urban.center(nx):2.1)},setSharedFocus(fn){sharedFocus=fn},focus(x0,y0,unit="",zoom=1,cameraMode="oblique",reference=null){baseW=reference?.width??460;lastFollow=null;branchMode=false;overviewCenter=null;x=clamp(x0,lo,hi);y=clamp(y0,model.sharedPremises?.length&&!model.urban?-3800:yl,
  model.sharedPremises?.length&&!model.urban?3800:yh);target=unit;els.follow.value=unit;z=clamp(zoom,minZoom,8);view=cameraMode;els.camera.value=view;if(typeof SceneGestures!=="undefined"&&z>=1)z=SceneGestures.setZoom(els.zoom,z);else els.zoom.value=String(z);els.place.value="free";rebuild();enterView(reference,x,y);refresh()},moveCamera:manual};
}
const LocalRailScene={mount:mountLocal};if(typeof module!=="undefined")module.exports=LocalRailScene;
