function stableAttributes(el,attrs){const previous=el._railAttributes||(el._railAttributes=Object.create(null));for(const [key,value] of Object.entries(attrs)){const v=String(value);if(previous[key]!==v){el.setAttribute(key,v);previous[key]=v}}}
function stableOrder(layer,nodes){const old=layer._railOrder||[];if(old.length===nodes.length&&old.every((n,i)=>n===nodes[i]))return;if(typeof layer.insertBefore==="function"&&typeof layer.removeChild==="function"){const wanted=new Set(nodes);for(const n of old)if(!wanted.has(n)&&n.parentNode===layer)layer.removeChild(n);for(let i=0;i<nodes.length;i++){const n=nodes[i],at=layer.children[i]||null;if(at!==n)layer.insertBefore(n,at)}}else layer.replaceChildren(...nodes);layer._railOrder=nodes.slice()}
function paintKLV9(g,svg,at,type,flip,design){
 const L=design.length_m,W=design.width_m,H=design.roof_m,gauge=design.gauge_mm/1000,half=W/2,bodyL=L/2-.2,shoulder=H-.32,roofHalf=half-.22,floor=1.1,sgn=flip?-1:1,mc=type.toLowerCase()==="mc",parts=g._stockParts||(g._stockParts=new Map());
 const fmt=p=>p.map(v=>v.toFixed(6)).join(" "),O=at(0,0,0),X=at(1,0,0),Y=at(0,1,0),Z=at(0,0,1),ax=X.map((v,j)=>v-O[j]),ay=Y.map((v,j)=>v-O[j]),az=Z.map((v,j)=>O[j]-v);
 function part(id,tag,attrs){let n=parts.get(id);if(!n){n=svg(tag);parts.set(id,n);g.append(n)}stableAttributes(n,attrs);return n}
 function face(id,points,fill,stroke="#626d67",width=.025,opacity=1){return part(id,"polygon",{points:points.map(q=>fmt(at(...q))).join(" "),fill,stroke,"stroke-width":width,opacity,"stroke-linejoin":"round"})}
 function line(id,points,stroke,width=.035){return part(id,"polyline",{points:points.map(q=>fmt(at(...q))).join(" "),stroke,"stroke-width":width,fill:"none","stroke-linecap":"round","stroke-linejoin":"round"})}
 function image(id,asset,x,y,w,h,m){return part(id,"image",{href:"assets/railway/"+asset,x,y,width:w,height:h,preserveAspectRatio:"none",transform:"matrix("+fmt(m)+")"})}
 const side=(y)=>[ax[0]*sgn,ax[1]*sgn,...az,...at(0,y,0)],prefix="klv-9-"+(mc?"mc":"m");
 const end=(id,x,cab)=>{
  const endPoints=[[x,-.86,floor],[x,-half,floor+.30],[x,-half,shoulder],[x,-roofHalf,H],[x,roofHalf,H],[x,half,shoulder],[x,half,floor+.30],[x,.86,floor]];
  face(id+"-shell",endPoints,"#cbd0ca");
  if(cab){image(id+"-cab","klv-9-front.svg",-half,-4.5,W,4.5,[...ay,...az,...at(x,0,0)]);}
  else{face(id+"-gangway",[[x,-.61,1.15],[x,.61,1.15],[x,.61,3.40],[x,-.61,3.40]],"#333e3c","#677570",.035);
   for(let j=0;j<3;j++)line(id+"-bellows"+j,[[x,-.53+j*.055,1.25],[x,-.53+j*.055,3.27],[x,.53-j*.055,3.27],[x,.53-j*.055,1.25]],"#858e88",.027);
   face(id+"-door",[[x,-.34,1.25],[x,.34,1.25],[x,.34,3.03],[x,-.34,3.03]],"#87958c");
   face(id+"-window",[[x,-.23,2.21],[x,.23,2.21],[x,.23,2.87],[x,-.23,2.87]],design.livery.window);
   face(id+"-coupler",[[x,-.26,.69],[x,.26,.69],[x,.26,.91],[x,-.26,.91]],"#414a46");
  }
 };
 face("shadow",[[-bodyL,-half,.015],[bodyL,-half,.015],[bodyL,half,.015],[-bodyL,half,.015]],"#39483d","none",0,.24);
 image("far-bogie","klv-9-underframe.svg",-L/2,-1.1,L,1.1,side(-gauge/2));
 face("floor",[[-bodyL,-half,floor],[bodyL,-half,floor],[bodyL,half,floor],[-bodyL,half,floor]],"#737e76");
 image("far-side",prefix+"-body.svg",-L/2,-4.5,L,3.4,side(-half));end("far-end",bodyL,mc&&flip);
 image("near-bogie","klv-9-underframe.svg",-L/2,-1.1,L,1.1,side(gauge/2));
 image("near-side",prefix+"-body.svg",-L/2,-4.5,L,3.4,side(half));
 face("far-shoulder",[[-bodyL,-half,shoulder],[bodyL,-half,shoulder],[bodyL,-roofHalf,H],[-bodyL,-roofHalf,H]],"#b8c2ba");
 face("near-shoulder",[[-bodyL,roofHalf,H],[bodyL,roofHalf,H],[bodyL,half,shoulder],[-bodyL,half,shoulder]],"#a8b4aa");
 line("eave-highlight",[[-bodyL,roofHalf,H],[bodyL,roofHalf,H]],"#e9ede7",.038);
 image("roof",prefix+"-roof.svg",-L/2,-roofHalf,L,roofHalf*2,[ax[0]*sgn,ax[1]*sgn,...ay,...at(0,0,H)]);
 for(const [i,a] of [-5.5,3.5].entries()){const u=a*sgn,v=(a+2.8)*sgn,l=Math.min(u,v),r=Math.max(u,v),y=.9*roofHalf/half;
  face("hvac"+i+"-edge",[[l,y,H-.08],[r,y,H-.08],[r,y,H],[l,y,H]],"#7c8980");
  line("hvac"+i+"-highlight",[[l,-y,H],[r,-y,H]],"#d5dcd5",.027)}
 end("near-end",-bodyL,mc&&!flip);return g
}
const RailStockRenderer={attributes:stableAttributes,order:stableOrder,paintKLV9};
// Shared Tsapa-style local railway renderer; existing model coordinates are preserved.
function mountLocal(model,fleet,els,cfg){
 const root=els.root,ns="http://www.w3.org/2000/svg",svg=(tag,attrs={},content)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(content!==undefined)e.textContent=content;return e},add=(g,tag,attrs,content)=>{const e=svg(tag,attrs,content);g.append(e);return e},group=()=>svg("g"),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=p=>p.map(v=>v.toFixed(3)).join(",");
 const pts=model.tracks.flatMap(t=>t.points),lo=Math.min(...pts.map(p=>p[0]))-45,hi=Math.max(...pts.map(p=>p[0]))+45,yl=Math.min(-42,...pts.map(p=>p[1]))-8,yh=Math.max(42,...pts.map(p=>p[1]))+18;
 const aspect=960/350,baseW=460,gauge=model.spec.gaugeMm/1000;let x=0,y=15,z=1,view="oblique",target="",last="",latest=[0,0,false],P,rolling,minZoom;const carNodes=new Map();
 const choices=new Map([["station",[0,15]],["west",cfg.west],["lead",cfg.lead],...model.roads.map(r=>[r.id,model.nodes[r.id]])]);if(cfg.east)choices.set("east",cfg.east);
 function option(e,v,t){if(!e)return;const o=document.createElement("option");o.value=v;o.textContent=t;e.append(o)}
 option(els.place,"station","駅構内");option(els.place,"west",cfg.westName+"方面");if(cfg.east)option(els.place,"east",cfg.eastName+"方面");option(els.place,"lead","車庫連絡線");for(const [i,r] of model.roads.entries())option(els.place,r.id,"留置"+(i+1)+"番線");option(els.place,"free","自由移動");option(els.place,"overview","全体");
 option(els.follow,"","自由移動");for(const u of [...fleet.units,...fleet.reserves].filter(u=>u.pool==="domestic"))option(els.follow,u.id,u.id);
 if(els.position){els.position.min=String(lo);els.position.max=String(hi)}if(els.km){els.km.min=String(cfg.km+lo/1000);els.km.max=String(cfg.km+hi/1000)}
 function polygon(g,ps,fill,stroke="none"){add(g,"polygon",{points:ps.map(p=>fmt(P(...p))).join(" "),fill,stroke,"stroke-width":.18})}
 function line(g,ps,stroke,sw){add(g,"polyline",{points:ps.map(p=>fmt(P(...p))).join(" "),stroke,"stroke-width":sw,fill:"none","stroke-linejoin":"round","stroke-linecap":"round"})}
 function ground(g,a,b,c,d,h,fill,stroke){polygon(g,[[a,b,h],[c,b,h],[c,d,h],[a,d,h]],fill,stroke)}
 function box(g,a,b,w,d,h,roof="#8c9b91",wall="#e4dfd0"){polygon(g,[[a,b,0],[a,b+d,0],[a,b+d,h],[a,b,h]],"#b7b3a4","#74776b");polygon(g,[[a,b+d,0],[a+w,b+d,0],[a+w,b+d,h],[a,b+d,h]],wall,"#74776b");ground(g,a,b,a+w,b+d,h,roof,"#74776b")}
 function rebuild(){
  const o=view==="overhead"?.34:.65,d=view==="overhead"?.94:.63,s=view==="overhead"?.06:.14,h=view==="overhead"?.66:1;P=(a,b,c=0)=>[a+o*b,-s*a+d*b-h*c];P.height=h;
  const corners=[[lo,yl],[hi,yl],[lo,yh],[hi,yh]].map(p=>P(...p));minZoom=baseW/Math.max(Math.max(...corners.map(p=>p[0]))-Math.min(...corners.map(p=>p[0]))+50,(Math.max(...corners.map(p=>p[1]))-Math.min(...corners.map(p=>p[1]))+40)*aspect);
  const board=group(),land=group(),rails=group(),furniture=group(),stock=rolling||group(),front=group();rolling=stock;root.replaceChildren(board,land,rails,furniture,stock,front);
  polygon(board,[[lo,yh,-.25],[hi,yh,-.25],[hi,yh,-2.6],[lo,yh,-2.6]],"#a39a83","#706955");ground(board,lo,yl,hi,yh,-.25,"#a8b298","#777e69");
  ground(land,lo,-34,hi,-22,-.22,"#c8c8bb");for(let a=lo+5;a<hi;a+=12)line(land,[[a,-28,-.18],[a+5,-28,-.18]],"#e5dfc9",.24);
  for(let a=-110;a<110;a+=33){box(land,a,-20,19,8,4.8,"#79877d");for(let b=a+2;b<a+17;b+=4)polygon(land,[[b,-11.98,1],[b+1.5,-11.98,1],[b+1.5,-11.98,2.4],[b,-11.98,2.4]],"#52696d","#f1ede1")}
  for(let a=Math.ceil(lo/24)*24;a<hi;a+=24){if(Math.abs(a)<130)continue;const p=P(a,-38,3);line(land,[[a,-38,0],[a,-38,3.5]],"#74674e",.3);add(land,"ellipse",{cx:p[0],cy:p[1],rx:2.2,ry:1.6,fill:"#647f60",stroke:"#51694c","stroke-width":.16});add(land,"ellipse",{cx:p[0]-.5,cy:p[1]-.5,rx:1.4,ry:1,fill:"#849873"})}
  const sleepers=[],wires=[],poles=[],steel=[];const seg=(a,p,q)=>a.push("M"+fmt(p)+"L"+fmt(q));
  for(const t of model.tracks){const ps=t.points,ballast=[],left=[],right=[];let carry=.325,pole=17;
   for(let i=0;i<ps.length;i++){const a=ps[i],b=ps[Math.max(0,i-1)],c=ps[Math.min(ps.length-1,i+1)],dx=c[0]-b[0],dy=c[1]-b[1],l=Math.hypot(dx,dy)||1,n=[-dy/l,dx/l];left.push(P(a[0]-n[0]*gauge/2,a[1]-n[1]*gauge/2));right.push(P(a[0]+n[0]*gauge/2,a[1]+n[1]*gauge/2));ballast.push(P(a[0],a[1],-.16))}
   add(rails,"polyline",{points:ballast.map(fmt).join(" "),fill:"none",stroke:"#8c8d82","stroke-width":3.1,"stroke-linejoin":"round"});
   for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(!l)continue;const nx=-dy/l,ny=dx/l;
    for(let q=carry;q<l;q+=.65){const u=a[0]+dx*q/l,v=a[1]+dy*q/l;seg(sleepers,P(u-nx*1.21,v-ny*1.21,-.045),P(u+nx*1.21,v+ny*1.21,-.045))}carry=(carry-l)%.65;if(carry<0)carry+=.65;
    seg(wires,P(a[0],a[1],5.1),P(b[0],b[1],5.1));for(let q=pole;q<l;q+=35){const u=a[0]+dx*q/l,v=a[1]+dy*q/l,px=u-nx*3.1,py=v-ny*3.1;seg(poles,P(px,py,0),P(px,py,6.1));seg(poles,P(px,py,5.9),P(u,v,5.1))}pole=(pole-l)%35;if(pole<0)pole+=35;
   }
   steel.push("M"+left.map(fmt).join("L"),"M"+right.map(fmt).join("L"));
   if(t.kind==="storage"){const b=ps.at(-1);line(furniture,[[b[0]-1,b[1]-1,.7],[b[0]-1,b[1]+1,.7]],"#9b5e3b",.6)}
  }
  for(const [a,stroke,sw] of [[sleepers,"#5d5e56",.19],[steel,"#424b49",.16]])add(rails,"path",{d:a.join(""),fill:"none",stroke,"stroke-width":sw});
  for(const p of model.platforms){const e=p.y+1.8;box(furniture,-170,e,340,2.4,1.1,"#dad9ce","#b1b0a4");ground(furniture,-170,e,170,e+.25,1.115,"#d3ad55");for(let q=-60;q<=60;q+=12)line(furniture,[[q,e+2.05,1.1],[q,e+2.05,4]],"#65756b",.23);ground(furniture,-65,e+.3,65,e+2.3,4,"#8c9b91","#69776d")}
  if(model.spec.throughTracks===2)box(furniture,-170,-5.9,340,4.1,1.1,"#dad9ce","#b1b0a4");
  add(front,"path",{d:poles.join(""),fill:"none",stroke:"#65736c","stroke-width":.24});add(front,"path",{d:wires.join(""),fill:"none",stroke:"#626c66","stroke-width":.10,opacity:.8});
 }
 function camera(){const p=P(x,y),w=baseW/z,h=w/aspect;RailStockRenderer.attributes(root,{"viewBox":[p[0]-w/2,p[1]-h/2,w,h].join(" "),"data-camera-x":x,"data-camera-y":y,"data-zoom":z});if(els.position)els.position.value=String(Math.round(x));if(els.km&&document.activeElement!==els.km)els.km.value=(cfg.km+x/1000).toFixed(3);if(els.location)els.location.textContent=cfg.name+"　｜　"+(cfg.km+x/1000).toFixed(3)+" km"}
 function car(c,i,s){let g=carNodes.get(c.id);if(!g){g=group();g.setAttribute("data-car",c.id);g.setAttribute("data-unit",s.unit);g.addEventListener("click",()=>follow(s.unit));carNodes.set(c.id,g)}const u=c.u[0]<0?c.u.map(v=>-v):c.u,n=[-u[1],u[0]],at=(a,b,h)=>P(c.p[0]+a*u[0]+b*n[0],c.p[1]+a*u[1]+b*n[1],h),design=typeof KLV9Design!=="undefined"?KLV9Design:{length_m:20,width_m:2.9,roof_m:4,gauge_mm:1468.5,livery:{window:"#33555e"}};return RailStockRenderer.paintKLV9(g,svg,at,i===0||i===s.cars.length-1?"mc":"m",i===s.cars.length-1,design)}
 function paint(day,t,visible=true){latest=[day,t,visible];if(!visible)return;const states=model.frame(t,day),s=states.find(q=>q.unit===target);if(s){x=s.p[0];y=s.p[1]}camera();const p=P(x,y),w=baseW/z,h=w/aspect,items=states.flatMap(s=>s.cars.map((c,i)=>({s,c,i,p:P(...c.p)}))).filter(q=>Math.abs(q.p[0]-p[0])<w/2+30&&Math.abs(q.p[1]-p[1])<h/2+20).sort((a,b)=>a.p[1]-b.p[1]);RailStockRenderer.order(rolling,items.map(q=>car(q.c,q.i,q.s)));
  const key=day+":"+Math.floor(t)+":"+target;if(key!==last){last=key;els.status.textContent="営業走行・回送 "+states.filter(s=>s.tripId).length+"編成　｜　留置・予備 "+states.filter(s=>["留置","予備"].includes(s.status)).length+"編成　｜　構内入出庫 "+states.filter(s=>/入庫回送|出庫回送/.test(s.status)).length+"編成";if(els.caption)els.caption.textContent=items.length?states.filter(s=>items.some(q=>q.s===s)).map(s=>s.unit+" "+s.status+" "+s.speed.toFixed(1)+" km/h").join("　／　"):"表示範囲に車両はありません";els.rows.replaceChildren();for(const s of states){const tr=document.createElement("tr");for(const [i,v] of [s.unit,s.status,s.track,s.speed.toFixed(1)+" km/h"].entries()){const td=document.createElement(i===0?"th":"td");if(i===0)td.scope="row";td.textContent=v;tr.append(td)}tr.addEventListener("click",()=>follow(s.unit));els.rows.append(tr)}}}
 let anchor=null,raf=null;function stop(){anchor=null;if(raf!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=null;latest[2]=false}
 function animate(now){raf=null;if(!anchor)return;const t=Math.min(86399.999,Math.max(latest[0]===anchor.day?latest[1]:0,anchor.t+Math.max(0,(now-anchor.now)/1000)*anchor.rate));paint(anchor.day,t,true);raf=requestAnimationFrame(animate)}
 function sync(day,t,visible=true,rate=0,sampledAt,automatic=false){if(!visible){stop();return}if(rate<=0||typeof requestAnimationFrame!=="function"){stop();paint(day,t,true);return}const continuing=automatic&&anchor&&anchor.day===day&&anchor.rate===rate;anchor={day,t,rate,now:sampledAt??performance.now()};if(!continuing)paint(day,t,true);if(raf===null)raf=requestAnimationFrame(animate)}
 const refresh=()=>{last="";camera();paint(...latest)},follow=id=>{target=id;els.follow.value=id;refresh()},manual=(a,b=y)=>{target="";els.follow.value="";x=clamp(a,lo,hi);y=clamp(b,yl,yh);els.place.value="free";refresh()};
 function place(id){target="";els.follow.value="";if(id==="overview"){x=(lo+hi)/2;y=(yl+yh)/2;z=minZoom;if(els.zoom)els.zoom.value="1"}else if(choices.has(id)){[x,y]=choices.get(id);z=1;if(els.zoom)els.zoom.value="1"}els.place.value=id;refresh()}
 rebuild();camera();els.place.value="station";els.place.addEventListener("change",()=>place(els.place.value));els.follow.addEventListener("change",()=>follow(els.follow.value));els.position?.addEventListener("input",()=>manual(Number(els.position.value)));els.km?.addEventListener("change",()=>manual((Number(els.km.value)-cfg.km)*1000));els.camera?.addEventListener("change",()=>{view=els.camera.value;rebuild();refresh()});els.zoom?.addEventListener("change",()=>{z=Number(els.zoom.value)||1;refresh()});els.jump?.addEventListener("click",()=>{const a=model.frame(latest[1],latest[0]).slice().sort((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-y)-Math.hypot(b.p[0]-x,b.p[1]-y));if(a[0])follow(a[0].unit)});
 if(typeof SceneGestures!=="undefined")SceneGestures.install(root,g=>{const old=z,next=clamp(z*g.scale,minZoom,8),ratio=next/old,[dx,dy]=SceneGestures.shift(root,g,ratio);z=next;if(els.zoom){if(next>=1)SceneGestures.setZoom(els.zoom,next);else els.zoom.value="1";}if(target&&!g.dx&&!g.dy){refresh();return}const a=P(1,0),b=P(0,1),det=a[0]*b[1]-a[1]*b[0];manual(x+(dx*b[1]-dy*b[0])/det,y+(a[0]*dy-a[1]*dx)/det)},()=>place("station"),true);
 return {sync,place,stop};
}
const LocalRailScene={mount:mountLocal};if(typeof module!=="undefined")module.exports=LocalRailScene;
