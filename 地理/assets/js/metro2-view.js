// Metro line 2 continuous cutaway observation, using the existing KLV-M2 artwork.
function mountMetro2(engine,els,onDay,onOpen,transfer,onScenario,dispatch){
 "use strict";
 const d=engine.data,L=d.vehicle.length_over_couplers_mm/1000,w=d.vehicle.width_mm/1000,H=d.vehicle.roof_height_mm/1000,gauge=d.line.gauge_mm/1000;
 const NS="http://www.w3.org/2000/svg",svg=(tag,attrs={},txt)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!==undefined)el.textContent=txt;return el};
 const group=()=>svg("g"),fmt=p=>p.map(x=>x.toFixed(2)).join(","),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),all=engine.tracks.flatMap(t=>[t.points[0][0],t.points.at(-1)[0]]),min=Math.floor(Math.min(...all)),max=Math.ceil(Math.max(...all)),stationById=new Map(d.line.stations.map(s=>[s.id,s])),siteById=new Map(d.sites.map(s=>[s.id,s]));
 const statusName={run:"走行",dwell:"停車",turn:"折返し",shunt:"入換",storage:"留置",reserve:"予備",transfer:"搬入出"};const stateName=s=>s.waitReason||s.transferStatus||statusName[s.kind];const scenarioActive=()=>transfer&&els.scenario?.value.startsWith("transfer");const selectedTransfer=()=>els.scenario?.value==="transferHold"?transfer.delayed:transfer;const selectedDispatch=()=>dispatch?.[els.scenario?.value];const getStates=(day,t)=>scenarioActive()?selectedTransfer().frame(day,t):(selectedDispatch()||engine).frame(day,t);
 let x=0,y=0,scene=null,previous=null,follow="",raf=null,anchor=null,lastPaint=0,drag=null,carGroups=new Map();
 const branchJ=engine.nodes.get("HV-MZ-J"),branchEnd=engine.nodes.get("MZ-TL-J"),branchY=branchEnd[1];
 function railZ(x,y){if(y>40&&x<=branchEnd[0]){const p=d.transfer_link.vertical_profile,s=clamp(x-branchJ[0],0,d.transfer_link.length_m);let i=0;while(i<p.length-2&&s>p[i+1][0])i++;let z=p[i][1]+(p[i+1][1]-p[i][1])*(s-p[i][0])/(p[i+1][0]-p[i][0]),h=d.transfer_link.vertical_curve_length_m/2;for(let j=Math.max(1,i);j<=Math.min(p.length-2,i+1);j++){const q=s-p[j][0];if(Math.abs(q)<h){const g0=(p[j][1]-p[j-1][1])/(p[j][0]-p[j-1][0]),g1=(p[j+1][1]-p[j][1])/(p[j+1][0]-p[j][0]);z+=(g1-g0)*(Math.max(0,q+h)**2/(4*h)-Math.max(q,0))}}return z}return engine.elevation(x)}
 function defaultY(x){const f=clamp((-440-x)/300,0,1);return branchY*(1-Math.cos(Math.PI*f))/2}
 function setCamera(nx,ny){x=clamp(nx,min,max);y=Number.isFinite(ny)?clamp(ny,-35,85):defaultY(x)}
 function manual(nx,ny){follow="";els.follow.value="";setCamera(nx,ny);if(previous)render(previous.day,previous.t,previous.states)}
 const loc=(p)=>{const [x,y]=p;if(x<branchEnd[0]+25&&y>40){if(x<branchJ[0]+50)return "ハヴァレイキ線分岐点";return "マラゼイ車輌搬入出線"}if(y>39&&x<0)return "車輌受渡設備";if(x< -100)return d.sites[0].name;if(x>8100)return d.sites[1].name;const s=d.line.stations.find(s=>Math.abs(s.chainage_m-x)<90);if(s)return s.name+"駅";const i=d.line.stations.findIndex(s=>s.chainage_m>x);return i>0?d.line.stations[i-1].name+"―"+d.line.stations[i].name:d.line.name};
 function updateControls(){els.position.value=String(Math.round(x));if(document.activeElement!==els.km)els.km.value=(x/1000).toFixed(3);const z=railZ(x,y);els.location.textContent=loc([x,y])+"　｜　"+(x/1000).toFixed(3)+" km　｜　レール標高 "+z.toFixed(1)+" m";els.root.setAttribute("data-chainage",String(x));els.root.setAttribute("data-camera-y",String(y))}
 function nodeCharger(){const p=engine.nodes.get("HV-MZ-R");return [p[0]-60,p[1]+3,p[2]]}
 function rebuild(){
  const cx=Math.round(x/40)*40,cy=Math.round(y/20)*20,cz=railZ(cx,cy),lo=cx-230,hi=cx+230,scale=4.15;
  const overhead=els.camera?.value==="overhead",oblique=overhead?.34:.65,depth=overhead?.94:.63,slope=overhead?.06:.14,height=overhead?.66:1;const P=(p)=>[480+(p[0]-cx)*scale+oblique*(p[1]-cy)*scale,175-(p[0]-cx)*slope*scale+depth*(p[1]-cy)*scale-(p[2]-cz)*scale*height];
  const land=group(),rail=group(),rear=group(),rolling=group(),front=group();els.root.replaceChildren(land,rail,rear,rolling,front);
  function polygon(g,ps,fill,stroke="none",sw=.5){g.append(svg("polygon",{points:ps.map(p=>fmt(P(p))).join(" "),fill,stroke,"stroke-width":sw,"stroke-linejoin":"round"}))}
  function poly(g,ps,stroke,sw,attrs={}){if(ps.length<2)return;g.append(svg("polyline",{points:ps.map(p=>fmt(P(p))).join(" "),fill:"none",stroke,"stroke-width":sw,"stroke-linejoin":"round","stroke-linecap":"round",...attrs}))}
  function ground(g,a,b,ya,yb,z,fill){const n=Math.max(1,Math.ceil((b-a)/5)),xs=Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);polygon(g,[...xs.map(xx=>[xx,ya,railZ(xx,(ya+yb)/2)+z]),...xs.slice().reverse().map(xx=>[xx,yb,railZ(xx,(ya+yb)/2)+z])],fill)}
  // The foreground wall and roof are cut away; the far lining and structural
  // slab remain visible. Draw the continuous design level, not a station card.
  ground(land,lo,hi,cy-38,cy+38,-.23,"#a4a39a");
  const regions=[];
  if(lo<0){if(lo<-1000)regions.push([lo,Math.min(hi,-1000),"transfer"]);if(hi>-1000&&lo<-440)regions.push([Math.max(lo,-1000),Math.min(hi,-440),"yardCombined"]);if(hi>-440)regions.push([Math.max(lo,-440),Math.min(hi,0),"yard"])}
  if(hi>0&&lo<8000)regions.push([Math.max(lo,0),Math.min(hi,8000),"main"]);
  if(hi>8000)regions.push([Math.max(lo,8000),hi,"yard"]);
  for(const [a,b,kind] of regions){if(b<=a)continue;const far=kind==="main"?-4.5:kind==="transfer"?branchY-3:-31,near=kind==="main"?4.5:kind==="transfer"?branchY+3:kind==="yardCombined"?branchY+12:31;
   const cuts=[a,b,...d.line.stations.flatMap(s=>[s.chainage_m-75,s.chainage_m+75]).filter(v=>v>a&&v<b),...[220,7780,branchEnd[0],branchJ[0]+d.transfer_link.portal_chainage_m].filter(v=>v>a&&v<b)].sort((a,b)=>a-b);
   for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],mid=(a+b)/2,st=d.line.stations.find(s=>Math.abs(s.chainage_m-mid)<75),wide=kind==="main"&&(mid<220||mid>7780),reception=kind==="transfer"&&mid>branchEnd[0],f=st?-st.station_box_internal_width_m/2:wide?-14:reception?branchY-12:far,n=st?st.station_box_internal_width_m/2:wide?14:reception?branchY+12:near;
    if(kind==="transfer"&&mid<branchJ[0]+d.transfer_link.portal_chainage_m){ground(land,a,b,f-7,n+7,-.2,"#9da98e");continue}
    ground(land,a,b,f,n,-.12,"#858d88");
    const ht=st?6.5:6,nSeg=Math.max(1,Math.ceil((b-a)/10)),xs=Array.from({length:nSeg+1},(_,j)=>a+(b-a)*j/nSeg);
    for(let j=1;j<xs.length;j++){const u=xs[j-1],v=xs[j],zu=railZ(u,f),zv=railZ(v,f);polygon(land,[[u,f,zu],[v,f,zv],[v,f,zv+ht],[u,f,zu+ht]],st?"#c3c7bf":"#aeb5af","#929b94",.45)}
    ground(land,a,b,f-4,f,ht,"#888f85");
    ground(land,a,b,n,n+2,.2,"#aeb2a8");
   }
  }
  const edgeKeys=new Set(),trackPieces=[];
  function clip(a,b){if(Math.max(a[0],b[0])<lo||Math.min(a[0],b[0])>hi)return null;const dx=b[0]-a[0];if(Math.abs(dx)<1e-9)return [a,b];const l=clamp(Math.min((lo-a[0])/dx,(hi-a[0])/dx),0,1),h=clamp(Math.max((lo-a[0])/dx,(hi-a[0])/dx),0,1);if(h-l<1e-8)return null;return [a.map((v,i)=>v+(b[i]-v)*l),a.map((v,i)=>v+(b[i]-v)*h)]}
  for(const t of engine.tracks){if(Math.max(t.points[0][0],t.points.at(-1)[0])<lo||Math.min(t.points[0][0],t.points.at(-1)[0])>hi)continue;for(let j=1;j<t.points.length;j++){const p=clip(t.points[j-1],t.points[j]);if(!p)continue;const [a,b]=p,key=[fmt(a),fmt(b)].sort().join("|");if(edgeKeys.has(key))continue;edgeKeys.add(key);trackPieces.push([a,b,t])}}
  function trackPiece(a,b,t){const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.001)return;const nx=-(b[1]-a[1])/len,ny=(b[0]-a[0])/len,off=(p,d,h=0)=>[p[0]+nx*d,p[1]+ny*d,p[2]+h];
   polygon(rail,[off(a,-1.25,-.13),off(b,-1.25,-.13),off(b,1.25,-.13),off(a,1.25,-.13)],"#717b75");
   const step=1.8;for(let q=step/2;q<len;q+=step){const p=a.map((v,i)=>v+(b[i]-v)*q/len);poly(rail,[off(p,-1.14,-.035),off(p,1.14,-.035)],"#555e59",1.1)}
   for(const o of [-gauge/2,gauge/2]){poly(rail,[off(a,o),off(b,o)],"#38433f",1.35);poly(rail,[off(a,o,.025),off(b,o,.025)],"#c5cbc4",.55)}
  }
  for(const [a,b,t] of trackPieces)trackPiece(a,b,t);
  function platform(s,y0,y1){const a=s.chainage_m-s.platform_length_m/2,b=s.chainage_m+s.platform_length_m/2,z=-s.rail_depth_m,h=s.platform_height_mm/1000,g=group();g.setAttribute("data-platform",s.id);(y0>=0?front:rear).append(g);
   polygon(g,[[a,y1,z],[b,y1,z],[b,y1,z+h],[a,y1,z+h]],"#929c96","#78827c");
   polygon(g,[[a,y0,z+h],[b,y0,z+h],[b,y1,z+h],[a,y1,z+h]],"#d9dad1","#a3aaa2");
   const island=s.track_ids.length===4,edges=island?[y0+.22,y1-.22]:[y0>=0?y0+.22:y1-.22];
   for(const ey of edges){poly(g,[[a,ey,z+h+.015],[b,ey,z+h+.015]],"#c69c48",1.4);
    // Full-height glass screen doors; low opacity allows viewing through them.
    for(let q=a+2;q<b;q+=4){const q1=Math.min(q+3.85,b),top=z+h+2.15;polygon(g,[[q,ey,z+h],[q1,ey,z+h],[q1,ey,top],[q,ey,top]],"rgba(146,181,181,.13)","#8faaa6",.38);poly(g,[[q,ey,z+h],[q,ey,top]],"#778d88",.55)}
   }
   for(let q=a+10;q<b-5;q+=24)poly(g,[[q,(y0+y1)/2,z+h],[q,(y0+y1)/2,z+h+4.5]],"#949e97",1.6)
  }
  for(const s of d.line.stations){if(Math.abs(s.chainage_m-cx)>280)continue;const offsets=s.track_offsets_m,e=s.platform_edge_mm/1000;if(offsets.length===4){platform(s,offsets[0]+e,offsets[1]-e);platform(s,offsets[2]+e,offsets[3]-e)}else{platform(s,offsets[0]-e-s.platform_width_m,offsets[0]-e);platform(s,offsets[1]+e,offsets[1]+e+s.platform_width_m)}}
  for(const t of engine.tracks.filter(t=>["inspection","wash"].includes(t.kind))){const [a,b]=[t.points[0],t.points.at(-1)];if(Math.max(a[0],b[0])<lo||Math.min(a[0],b[0])>hi)continue;const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z=a[2],y=a[1];for(let q=x0;q<=x1;q+=12){poly(rear,[[q,y-2.7,z],[q,y-2.7,z+5]],"#747e78",1.4);poly(front,[[q,y+2.7,z],[q,y+2.7,z+5]],"#747e78",1.2)}polygon(front,[[x0,y-2.7,z+5],[x1,y-2.7,z+5],[x1,y+2.7,z+5],[x0,y+2.7,z+5]],"rgba(105,128,120,.22)","#82918a")}
  // Actual catenary is aligned to the centre of each track. On the running
  // tunnel it uses the rigid-conductor height from the design.
  for(const [a,b,t] of trackPieces){if(t.kind==="external")continue;const h=t.id.startsWith("M2-TL")&&a[0]<branchJ[0]+d.transfer_link.portal_chainage_m?4.9:d.line.structure.overhead_contact_height_m;poly(front,[[a[0],a[1],a[2]+h],[b[0],b[1],b[2]+h]],"#858e86",.65)}
  const rx=engine.nodes.get("MZ-T1"),sx=rx[0]-84,sy=rx[1]-2.5,sz=rx[2],lamps=[];
  if(Math.abs(sx-cx)<250){const foot=P([sx,sy,sz]),top=P([sx,sy,sz+2.8]),g=group();g.setAttribute("data-transfer-signal","MZ-T1");front.append(g);g.append(svg("line",{x1:foot[0],y1:foot[1],x2:top[0],y2:top[1],stroke:"#4e5e55","stroke-width":1.6}));g.append(svg("rect",{x:top[0]-3.5,y:top[1]-4.5,width:7,height:9,rx:1,fill:"#35453e"}));const lamp=svg("circle",{cx:top[0],cy:top[1],r:2.4,fill:"#b74c40"});g.append(lamp);lamps.push(lamp)}
  const charger=nodeCharger();
  let chargerLamp=null;if(Math.abs(charger[0]-cx)<250){const [xx,yy,zz]=charger,g=group();g.setAttribute("data-charger","HV-MZ-R");front.append(g);polygon(g,[[xx,yy,zz],[xx+1.8,yy,zz],[xx+1.8,yy,zz+1.7],[xx,yy,zz+1.7]],"#8d9a91","#65776b");polygon(g,[[xx,yy,zz+1.7],[xx+1.8,yy,zz+1.7],[xx+1.8,yy+.8,zz+1.7],[xx,yy+.8,zz+1.7]],"#b6c2b6","#65776b");polygon(g,[[xx+1.8,yy,zz],[xx+1.8,yy+.8,zz],[xx+1.8,yy+.8,zz+1.7],[xx+1.8,yy,zz+1.7]],"#65776b");const lamp=P([xx+.3,yy,zz+1.3]);chargerLamp=svg("circle",{cx:lamp[0],cy:lamp[1],r:1.7,fill:"#76877d"});g.append(chargerLamp)}
  scene={height,cx,cy,cz,P,rolling,scale,order:"",lamps,chargerLamp};applyView();
 }
 function applyView(){if(!scene)return;const c=scene.P([x,y,railZ(x,y)]),z=Number(els.zoom.value)||1,ww=960/z,hh=350/z;els.root.setAttribute("viewBox",[c[0]-ww/2,c[1]-hh/2,ww,hh].map(n=>n.toFixed(3)).join(" "))}
 function image(g,index,src,x,y,w,h,m){let el=g.parts[index];if(!el){el=svg("image");g.parts[index]=el;g.append(el)}const attrs={href:"assets/railway/"+src,x,y,width:w,height:h,preserveAspectRatio:"none",transform:"matrix("+m.map(n=>n.toFixed(6)).join(" ")+")"};if(typeof RailStockRenderer!=="undefined")RailStockRenderer.attributes(el,attrs);else{const last=el._railAttributes||(el._railAttributes={});for(const [k,v] of Object.entries(attrs))if(last[k]!==String(v)){el.setAttribute(k,String(v));last[k]=String(v)}}}
 function drawCar(c){let g=carGroups.get(c.id);if(!g){g=group();g.parts=[];g.setAttribute("data-car",c.id);carGroups.set(c.id,g)}
  const isLoco=c.type==="L16",L=isLoco?16:d.vehicle.length_over_couplers_mm/1000,w=isLoco?2.8:d.vehicle.width_mm/1000,H=isLoco?3.9:d.vehicle.roof_height_mm/1000,prefix=isLoco?"klv-l16":"klv-m2",P=scene.P,p=c.p,u=c.u,n=[-u[1],u[0],0],O=P(p),A=P(p.map((v,i)=>v+u[i])),B=P(p.map((v,i)=>v+n[i])),ax=[A[0]-O[0],A[1]-O[1]],ay=[B[0]-O[0],B[1]-O[1]],sgn=c.flip?-1:1,type=c.type.toLowerCase(),at=(a,b,h)=>P(p.map((v,i)=>v+a*u[i]+b*n[i]+(i===2?h:0))),m=(origin)=>[ax[0]*sgn,ax[1]*sgn,0,scene.scale*(scene.height||1),...origin];
  image(g,0,prefix+"-underframe.svg",-L/2,-1.1,L,1.1,m(at(0,gauge/2,0)));
  image(g,1,isLoco?"klv-l16-body.svg":"klv-m2-"+type+"-body.svg",-L/2,-4.5,L,3.4,m(at(0,w/2,0)));
  if(isLoco||c.type==="Tc"&&!c.flip)image(g,2,prefix+"-front.svg",-w/2,-4.5,w,4.5,[ay[0],ay[1],0,scene.scale*(scene.height||1),...at(-L/2+.2,0,0)]);
  image(g,3,isLoco?"klv-l16-roof.svg":"klv-m2-"+type+"-roof.svg",-L/2,-w/2,L,w,[ax[0]*sgn,ax[1]*sgn,ay[0],ay[1],...at(0,0,H)]);
  return g;
 }
 function paint(day,t,states){if(follow){const s=states.find(s=>s.unit===follow);if(s)setCamera(s.p[0],s.p[1])}if(!scene||Math.abs(x-scene.cx)>65||Math.abs(y-scene.cy)>10)rebuild();applyView();updateControls();const authority=scenarioActive()?selectedTransfer().authority(t):null;for(const lamp of scene.lamps)lamp.setAttribute("fill",authority?.departureAspect==="proceed"?"#34885b":"#b74c40");
  const en=states.find(s=>s.unit==="L16-01")?.energy;
  if(scene.chargerLamp)scene.chargerLamp.setAttribute("fill",en?.source==="地上充電"?"#34885b":en?.source==="地上給電"?"#c1a24e":"#76877d");
  if(els.energy){els.energy.hidden=!en;if(en)els.energy.textContent="L16-01　蓄電池 "+(en.soc*100).toFixed(1)+"%（"+en.kwh.toFixed(1)+" kWh）　"+en.source+"　"+(en.batteryKw<-.01?"充電 "+(-en.batteryKw).toFixed(1)+" kW":en.batteryKw>.01?"放電 "+en.batteryKw.toFixed(1)+" kW":"充放電なし")+(en.regenKw>.01?"　回生 "+en.regenKw.toFixed(1)+" kW":"")+(en.gridKw>.01?"　地上受電 "+en.gridKw.toFixed(1)+" kW":"")}
  const cars=states.flatMap(s=>s.cars).filter(c=>Math.abs(c.p[0]-x)<150&&Math.abs(c.p[1]-y)<55).sort((a,b)=>scene.P(a.p)[1]-scene.P(b.p)[1]);const nodes=cars.map(drawCar),order=cars.map(c=>c.id).join("|");if(scene.order!==order){if(typeof RailStockRenderer!=="undefined")RailStockRenderer.order(scene.rolling,nodes);else scene.rolling.replaceChildren(...nodes);scene.order=order}
  els.caption.textContent=states.filter(s=>Math.abs(s.p[0]-x)<135&&Math.abs(s.p[1]-y)<45).map(s=>s.unit+" "+stateName(s)+(s.speed>.1?" "+s.speed.toFixed(1)+" km/h":"")).join("　／　")||"表示範囲に車両はありません";previous={day,t,states};
 }
 const blockNodes=new Map();els.blocks.replaceChildren();
 for(const [dir,row] of [["down",0],["up",1]]){els.blocks.append(svg("text",{x:12,y:25+row*30,fill:"#53615a","font-size":12},dir==="down"?"下り":"上り"));for(let i=0;i<16;i++){const bx=60+i*51,g=svg("g"),r=svg("rect",{x:bx,y:9+row*30,width:48,height:20,fill:"#cbd0c9",stroke:"#a0a8a0","stroke-width":.4}),lamp=svg("circle",{cx:bx+5,cy:13+row*30,r:2.8,fill:"#34885b"}),title=svg("title");g.append(r,lamp,title);els.blocks.append(g);blockNodes.set(dir+":"+i,{r,lamp,title})}}
 for(const s of d.line.stations)els.blocks.append(svg("text",{x:60+s.chainage_m/8000*816,y:83,"text-anchor":s.chainage_m===0?"start":s.chainage_m===8000?"end":"middle",fill:"#53615a","font-size":10},s.name));
 function updateTable(day,t,states){const rows=states.slice().sort((a,b)=>a.unit.localeCompare(b.unit)).map(s=>{const tr=document.createElement("tr"),values=[s.unit,stateName(s),loc(s.p),s.speed.toFixed(1)+" km/h"+(s.delaySeconds>0?"（遅れ "+Math.ceil(s.delaySeconds/60)+"分）":"")];for(const v of values){const td=document.createElement("td");td.textContent=v;tr.append(td)}tr.addEventListener("click",()=>startFollow(s.unit));return tr});els.rows.replaceChildren(...rows);
  for(const b of engine.blockStates(states)){const p=blockNodes.get(b.dir+":"+b.index);p.r.setAttribute("fill",b.unit?"#b78b52":"#cbd0c9");p.lamp.setAttribute("fill",({stop:"#b74c40",caution:"#d9ae3c",proceed:"#34885b"})[b.aspect]);p.title.textContent=b.start/1000+"–"+b.end/1000+" km "+(b.unit||"空き")}
  if(els.authority){const a=scenarioActive()?selectedTransfer().authority(t):null;const delayed=selectedDispatch();els.authority.hidden=!a&&!delayed;if(delayed){const holds=states.filter(s=>s.waitReason),late=states.filter(s=>s.delaySeconds>0);els.authority.textContent=holds.length?"● 発車待ち　"+holds.map(s=>s.unit+" "+s.waitReason).join("／"):late.length?"遅延運転　"+late.length+"編成":"所定運転";els.authority.style.color=holds.length?"#9a4036":"#53615a"}if(a){els.authority.textContent=(a.aspect==="proceed"?"● 進行":"● 停止")+"　"+(a.owner==="指令閉鎖"?"進路閉鎖":a.resource==="transfer"?"搬入出線":a.resource==="yard"?"構内進路":"進路なし")+(a.owner==="M2-X01"?"　鎖錠中":"")+(a.delaySeconds?"　遅れ "+Math.floor(a.delaySeconds/60)+"分":"");els.authority.style.color=a.aspect==="proceed"?"#276b49":"#9a4036"}}
  els.status.textContent="営業中 "+states.filter(s=>s.tripId).length+"編成　入換 "+states.filter(s=>s.kind==="shunt").length+"編成　保有 11編成"+(states.some(s=>s.unit==="L16-01")?"・機関車1両":"");
 }
 function stop(){anchor=null;if(raf!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=null}
 function animate(now){raf=null;if(!anchor)return;const t=Math.min(86399.999,Math.max(previous?.day===anchor.day?previous.t:0,anchor.t+Math.max(0,(now-anchor.now)/1000)*anchor.rate));paint(anchor.day,t,getStates(anchor.day,t));raf=requestAnimationFrame(animate)}
 function render(day,t,states){paint(day,t,states||getStates(day,t))}
 function sync(day,t,visible,rate=0,sampledAt=performance.now(),automatic=false){els.panel.hidden=!visible;els.day.value=String(day%engine.cycleDays);if(!visible){stop();return}const states=getStates(day,t);if(rate>0&&typeof requestAnimationFrame==="function"){const continuing=automatic&&anchor&&anchor.day===day&&anchor.rate===rate;anchor={day,t,rate,now:sampledAt};if(!continuing)paint(day,t,states);if(raf===null)raf=requestAnimationFrame(animate)}else{stop();paint(day,t,states)}updateTable(day,t,states)}
 function startFollow(id){follow=id;els.follow.value=id;if(previous)paint(previous.day,previous.t,previous.states)}
 els.position.min=String(min);els.position.max=String(max);els.km.min=String(min/1000);els.km.max=String(max/1000);
 for(let i=0;i<engine.cycleDays;i++)els.day.append(svgOption(String(i),"第"+(i+1)+"日"));
 function svgOption(value,label){const o=document.createElement("option");o.value=value;o.textContent=label;return o}
 for(const u of [...engine.dayMaps[0].values()].sort())els.follow.append(svgOption(u,u));
 if(transfer&&els.scenario){const opt=svgOption("L16-01","L16-01");opt.disabled=true;els.follow.append(opt);els.scenario.addEventListener("change",()=>{const enabled=!!scenarioActive();opt.disabled=!enabled;if(enabled){follow="L16-01";els.follow.value=follow}else if(follow==="L16-01"){follow="";els.follow.value=""}const delayed=selectedDispatch();if(delayed){follow=engine.dayMaps[previous?.day||0].get(engine.byTrip.get(delayed.incident.tripId));els.follow.value=follow}if(onScenario)onScenario(enabled,!!delayed);else if(previous)sync(previous.day,previous.t,true,0)})}
 const shortcuts=new Map(d.line.stations.map(s=>[s.id,[s.chainage_m,0]]));for(const yard of engine.yardInfo)shortcuts.set(yard.id,yard.center.slice(0,2));shortcuts.set("transfer",[branchEnd[0]-1300,branchY]);shortcuts.set("junction",branchJ.slice(0,2));shortcuts.set("reception",engine.nodes.get("MZ-T1").slice(0,2));
 els.place.addEventListener("change",()=>{const p=shortcuts.get(els.place.value);if(p)manual(...p);els.place.value=""});
 els.day.addEventListener("change",()=>onDay(Number(els.day.value)));els.open?.addEventListener("click",onOpen);
 els.position.addEventListener("input",()=>manual(Number(els.position.value)));els.km.addEventListener("change",()=>manual(Number(els.km.value)*1000));els.follow.addEventListener("change",()=>startFollow(els.follow.value));els.zoom.addEventListener("change",applyView);els.camera?.addEventListener("change",()=>{rebuild();if(previous)render(previous.day,previous.t,previous.states)});els.jump?.addEventListener("click",()=>{const a=(previous?.states||[]).slice().sort((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-y)-Math.hypot(b.p[0]-x,b.p[1]-y));if(a[0])startFollow(a[0].unit)});
 if(typeof SceneGestures!=="undefined")SceneGestures.install(els.root,g=>{if(!scene)return;const old=Number(els.zoom.value)||1,next=SceneGestures.setZoom(els.zoom,old*g.scale),ratio=next/old;
  if(follow&&!g.dx&&!g.dy){applyView();return}
  const [dx,dy]=SceneGestures.shift(els.root,g,ratio);const xx=x,toX=v=>v,z=railZ(x,y);const O=scene.P([x,y,z]),A=scene.P([toX(xx+1),y,z]),B=scene.P([x,y+1,z]),ax=A[0]-O[0],ay=A[1]-O[1],bx=B[0]-O[0],by=B[1]-O[1],det=ax*by-ay*bx;
  if(Math.abs(det)>1e-8&&(Math.abs(dx)+Math.abs(dy)>1e-8)){manual(toX(xx+(dx*by-dy*bx)/det),y+(ax*dy-ay*dx)/det)}applyView()
 },()=>{SceneGestures.setZoom(els.zoom,1);applyView()});
 els.root.addEventListener("keydown",e=>{const p={ArrowLeft:[-25,0],ArrowRight:[25,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];if(p){e.preventDefault();manual(x+p[0],y+p[1])}});
 return {sync,stop,render,manual,startFollow,selectPlace(code){const p=shortcuts.get(code);if(p)manual(...p);}};
}
const Metro2View={mount:mountMetro2};
if(typeof module!=='undefined')module.exports=Metro2View;
