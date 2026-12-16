// Metro line 1 continuous cutaway observation, using the existing KLV-M2 artwork.
function mountMetro1(engine,els,onDay,onOpen,mainline,transfer,onScenario,freight,maintenance){
 "use strict";
 const d=engine.data,L=d.vehicle.length_over_couplers_mm/1000,w=d.vehicle.width_mm/1000,H=d.vehicle.roof_height_mm/1000,gauge=d.line.gauge_mm/1000;
 const NS="http://www.w3.org/2000/svg",svg=(tag,attrs={},txt)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!==undefined)el.textContent=txt;return el};
 const group=()=>svg("g"),fmt=p=>p.map(x=>x.toFixed(2)).join(","),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),all=engine.tracks.flatMap(t=>[t.points[0][0],t.points.at(-1)[0]]),min=Math.floor(Math.min(...all)),max=Math.ceil(Math.max(...all)),stationById=new Map(d.line.stations.map(s=>[s.id,s])),siteById=new Map(d.sites.map(s=>[s.id,s]));
 const statusName={run:"走行",dwell:"停車",turn:"折返し",shunt:"入換",storage:"留置",reserve:"予備"};const stateName=s=>s.waitReason||s.transferStatus||statusName[s.kind];const selectedTransfer=()=>els.scenario?.value==="workshop"?transfer?.workshop:els.scenario?.value==="depot"?transfer?.depot:els.scenario?.value==="transfer"?transfer:null;const transferActive=()=>!!selectedTransfer();function getStates(day,t){
  const exercise=selectedTransfer(),workshopUnit=exercise&&exercise===transfer?.workshop?exercise.spec.train:null;
  const source=(sec,operationDay)=>{
   const depot=mainline?.depotService?.frame(sec,operationDay)||[];
   return (mainline?.frame(sec,operationDay)||[]).concat(
    workshopUnit?depot.filter(s=>s.unit!==workshopUnit):depot,
    mainline?.triportService?.frame(sec,operationDay)||[]
   );
  };
  const hv=shared&&!exercise&&shared.replayDetail?shared.replayDetail(day,t,source):source(t,day);
  const states=(exercise?exercise.frame(day,t):engine.frame(day,t)).concat(hv,freight?.stock||[],...(maintenance||[]).map(q=>q.stock));
  const nearSeam=engine.mainlineX&&Math.abs(engine.mainlineX(x)-shared?.kmEnd)<3300;
  return shared&&!exercise&&(nearSeam||(viewRoute==="mainline"&&engine.mainlineX(x)>=shared.kmEnd-3300)||follow&&!states.some(s=>s.unit===follow))?shared.supplement(day,t,states):states;
 }
 let x=0,y=0,viewRoute="metro",cameraZ=null,scene=null,previous=null,follow="",raf=null,anchor=null,lastPaint=0,drag=null,carGroups=new Map(),shared=null,transition=null,viewSpan=960/4.15;
 const branchJ=engine.nodes.get("HV-DL-J"),branchEnd=engine.nodes.get("DL-TL-J"),branchY=branchEnd[1],total=d.line.length_m,portalX=engine.nodes.get("TL-P")[0],urbanPortal=d.bridge.portal_chainage_m;
 const stockRoute=s=>s.mainline||s.workshop||s.depotStock||s.freightStock||s.maintenanceStock||
  (s.transferStatus&&s.p[0]>=portalX)?"mainline":"metro";
 // Triport and the bridge carry metro trains in the open up to the Narata tunnel.
 const exposedMetro=s=>s.unit.startsWith("M1-")&&s.p[0]<urbanPortal;
 const showSurface=()=>viewRoute==="mainline"||x<urbanPortal;
 const visibleInRoute=s=>stockRoute(s)==="mainline"?showSurface():viewRoute==="metro"||exposedMetro(s);
 const nearMainline=(x,y)=>{const p=engine.mainlineSurface?.(x);return !!p&&Math.abs(y-p[1]-2.1)<22};
 const chartAt=(x,y)=>!!engine.mainlineX&&viewRoute==="mainline"&&x>=5000;
 const axisAt=(x,chart)=>chart?engine.mainlineX(x):x, unaxisAt=(x,chart)=>chart?engine.mainlineAxis(x):x;
 function railZ(x,y){if(viewRoute==="mainline"&&d.triport_mainline_depot&&x<=0&&y<-35)return 8;if(x>=branchJ[0])return 5;if(x>=branchEnd[0]&&y>40)return engine.transferZ(clamp(branchJ[0]-x,0,d.transfer_link.length_m));if(viewRoute==="mainline"&&x>=5000&&nearMainline(x,y))return engine.mainlineSurface(x)[2];if(viewRoute==="mainline"&&x>=3350&&x<=5080&&y<-10)return engine.mainlineElevation(Math.min(x,5000));if(x>=branchEnd[0]&&y>40)return engine.transferZ(clamp(branchJ[0]-x,0,d.transfer_link.length_m));return engine.elevation(x)}
 const extended=x=>shared?.extension&&x>shared.detailStart,viewZ=()=>cameraZ??(viewRoute==="mainline"?(extended(x)?shared.localZ(x):engine.mainlineSurface?.(x)?.[2]??railZ(x,y)):railZ(x,y));
 const cameraMax=()=>viewRoute==="metro"?portalX:shared?.extension?shared.maxX:max;
 function defaultY(x){if(x>15440)return branchY*(1-Math.cos(Math.PI*clamp((x-15440)/300,0,1)))/2;return x>=220&&x<=3950?engine.mainY(x,0):0}
 function setCamera(nx,ny){const was=viewRoute==="mainline";x=clamp(nx,was?Math.min(min,freight?.minX??min,...(maintenance||[]).map(q=>q.minX??min)):min,cameraMax());const p=was?(extended(x)?[x,shared.centerY-2.1,shared.localZ(x)]:engine.mainlineSurface?.(x)):null;y=Number.isFinite(ny)?clamp(ny,was?Math.min(d.triport_mainline_depot?-205:-70,freight?.minY??0,...(maintenance||[]).map(q=>q.minY??0)):-70,100):p?p[1]+2.1:defaultY(x)}
 function manual(nx,ny,route){if(shared&&!transferActive()&&(route||viewRoute)==="mainline"){const [cx,cy]=shared.toCommon(nx,Number.isFinite(ny)?ny:y);if(!shared.owns(cx)&&shared.leave({x:cx,y:cy,unit:"",...(scene?surfaceCamera(nx,Number.isFinite(ny)?ny:y):{})}))return}follow="";els.follow.value="";cameraZ=null;if(route)viewRoute=route;setCamera(nx,ny);if(previous)render(previous.day,previous.t)}
 const loc=(p,route=viewRoute)=>{const [x,y,z]=p;const base=(maintenance||[]).flatMap(q=>q.places).find(o=>Math.abs(x-o.p[0])<380&&Math.abs(y-o.p[1])<20);if(base)return base.label;if(freight&&x< -680&&y< -205)return y< -338?"タネイ国際海港・コンテナ岸壁":y< -298?"トライポート貨物機関区":"タネイ・トライポート貨物ターミナル";if(route==="mainline"&&extended(x)&&x>shared.detailStart+180)return shared.location(x);if(route==="mainline"&&d.triport_mainline_depot&&x< -80&&y< -35){const tr=engine.tracks.find(t=>/^HTP-S\d+$/.test(t.id)&&Math.abs(t.points[0][1]-y)<2.7&&x<=t.points[0][0]&&x>=t.points.at(-1)[0]);return "トライポート幹線留置所"+(tr?"　"+tr.id.slice(5)+"番線":"")}if(route==="mainline"&&Math.abs(x)<90)return "タネイ・トライポート駅（幹線）";if(route==="mainline"&&Math.abs(x-5000)<150&&nearMainline(x,y))return "イラー中央駅（幹線）";if(route==="mainline"&&x>=5000&&x<branchJ[0]-230&&nearMainline(x,y))return "ハヴァレイキ線 イラー中央―マリディア";if(x>branchJ[0]+500){const md=engine.nodes.get("MD-J"),st=engine.nodes.get("MD-station");if(md&&x>=md[0]-150&&x<=md[0]+1050&&y<63){const track=engine.tracks.find(t=>/^MD-(R|S|I|W|L)\d+$/.test(t.id)&&Math.abs(t.points[0][1]-y)<2.7&&x>=t.points[0][0]&&x<=t.points.at(-1)[0]);const names={R:"受渡",S:"留置",I:"検修",W:"洗浄",L:"機関車留置"};return "イラー・マリディア総合車庫"+(track?"　"+names[track.id[3]]+track.id.slice(4)+"番線":"")}if(st&&Math.abs(x-st[0])<180)return "マリディア駅（幹線）";return "ハヴァレイキ線 イラー中央―マリディア"}if(x>=branchEnd[0]-25&&y>40){if(x>branchJ[0]-50)return "ハヴァレイキ線分岐点";return "イラー・ダレイ車輌搬入出線"}if(y>39&&x>total)return "車輌受渡設備";if(x< -100)return d.sites[0].name;if(x>total+100)return d.sites[1].name;const st=d.line.stations.find(s=>Math.abs(s.chainage_m-x)<90);if(st)return st.name+"駅（地下鉄1号線）";if(x>=800&&x<=2600)return "タネイ連絡鉄道橋";if(x>=3350&&x<3950)return "開削区間";const i=d.line.stations.findIndex(s=>s.chainage_m>x);return i>0?d.line.stations[i-1].name+"―"+d.line.stations[i].name:d.line.name};
 function updateControls(){els.position.max=String(Math.ceil(cameraMax()));els.position.value=String(Math.round(x));const chart=chartAt(x,y);els.km.max=String(axisAt(cameraMax(),chart)/1000);if(document.activeElement!==els.km)els.km.value=(axisAt(x,chart)/1000).toFixed(3);const z=viewZ();els.location.textContent=loc([x,y],viewRoute)+"　｜　"+(freight&&x< -680&&y< -205?"貨物構内（幹線起点0.000）":viewRoute==="mainline"||x>=branchJ[0]?"トライポート起点 "+(engine.mainlineX(x)/1000).toFixed(3)+(x>=5000?"（イラー中央起点 "+((engine.mainlineX(x)-5000)/1000).toFixed(3)+"）":""):(x/1000).toFixed(3))+(freight&&x< -680&&y< -205?"":" km")+"　｜　レール標高 "+z.toFixed(1)+" m";els.root.setAttribute("data-chainage",String(x));els.root.setAttribute("data-camera-y",String(y))}
 function rebuild(){
  const surfaceView=viewRoute==="mainline",surfaceVisible=showSurface(),chart=chartAt(x,y),axis=q=>axisAt(q,chart),unaxis=q=>unaxisAt(q,chart),cx=Math.round(x/40)*40,cy=Math.round(y/20)*20,cz=viewZ(),half=Math.max(230,viewSpan/2+115),lo=unaxis(axis(cx)-half),hi=unaxis(axis(cx)+half),scale=4.15;
  const overhead=els.camera?.value==="overhead",oblique=overhead?.34:.65,depthFactor=overhead?.94:.63,slope=overhead?.06:.14,height=overhead?.66:1;const P=(p)=>[480+(axis(p[0])-axis(cx))*scale+oblique*(p[1]-cy)*scale,175-(axis(p[0])-axis(cx))*slope*scale+depthFactor*(p[1]-cy)*scale-(p[2]-cz)*scale*height];
  const depth=([a,b,c])=>height*(-oblique*axis(a)+b)+(depthFactor+oblique*slope)*c;
  const structures=[],renderer=typeof RailStockRenderer==="undefined"?null:RailStockRenderer;
  const solid=(a,b)=>renderer?.solid(a,b,P,depth);
  function structure(p,label,bounds){
   const node=group();node._staticBuilding=true;node.setAttribute("data-structure",label);
   structures.push({node,depth:depth(p),solid:bounds&&solid(...bounds)});return node;
  }
  function solidObject(a,b,attribute,label){
   const node=structure(a.map((v,i)=>(v+b[i])/2),label,[a,b]);
   node.setAttribute(attribute,label);
   return node;
  }
  function sharedPlatform(layout){renderer?.metroPlatform({object:solidObject,polygon,line:poly},layout);return !!renderer}
  const land=group(),rail=group(),rear=group(),rolling=group(),front=group();els.root.replaceChildren(land,rail,rear,rolling,front);
  els.root.setAttribute("data-scene-level",surfaceView?"surface":"metro");
  function polygon(g,ps,fill,stroke="none",sw=.5){g.append(svg("polygon",{points:ps.map(p=>fmt(P(p))).join(" "),fill,stroke,"stroke-width":sw,"stroke-linejoin":"round"}))}
  function poly(g,ps,stroke,sw,attrs={}){if(ps.length<2)return;g.append(svg("polyline",{points:ps.map(p=>fmt(P(p))).join(" "),fill:"none",stroke,"stroke-width":sw,"stroke-linejoin":"round","stroke-linecap":"round",...attrs}))}
  function ground(g,a,b,ya,yb,z,fill){const n=Math.max(1,Math.ceil((b-a)/5)),xs=Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);polygon(g,[...xs.map(xx=>[xx,ya,railZ(xx,(ya+yb)/2)+z]),...xs.slice().reverse().map(xx=>[xx,yb,railZ(xx,(ya+yb)/2)+z])],fill)}
  // Sea and reclaimed land use fixed elevation; the rail deck follows the design profile.
  const surface=(a,b,ya,yb,z,fill)=>{if(b>a)polygon(land,[[a,ya,z],[b,ya,z],[b,yb,z],[a,yb,z]],fill)};
  const margin=viewSpan/2+70,far=cy-margin,near=cy+margin;
  const soil="#acb59c";
  const slab=(a,b,ya,yb,z,h,fill)=>{if(b<=a)return;polygon(land,[[a,yb,z-h],[b,yb,z-h],[b,yb,z],[a,yb,z]],"#89938d","#75827b");polygon(land,[[a,ya,z],[b,ya,z],[b,yb,z],[a,yb,z]],fill,"#929b93")};
  const seaA=Math.max(lo,800),seaB=Math.min(hi,2600);
  if(seaA<seaB){surface(seaA,seaB,far,near,0,"#86b4bf");for(let q=Math.ceil(seaA/12)*12;q<seaB;q+=12)poly(land,[[q,cy-65,0],[q+4,cy-65,0]],"#c3d6d9",.8);
   for(let q=800;q<=2600;q+=60){if(q<lo-10||q>hi+10)continue;polygon(land,[[q-2,-7,0],[q+2,-7,0],[q+2,-7,11.5],[q-2,-7,11.5]],"#aab0a8","#7e8980");polygon(land,[[q-2,7,0],[q+2,7,0],[q+2,7,11.5],[q-2,7,11.5]],"#929d94","#7c877e");slab(q-3,q+3,-10,10,11.5,.8,"#b4bcb3")}
   slab(seaA,seaB,-11,11,13.95,2.45,"#c3c7bf");for(const yy of [-10.7,10.7])poly(rear,[[seaA,yy,14.7],[seaB,yy,14.7]],"#76857d",1.8);
  }
  function surfaceApproach(a,b,ya,yb){if(b<=a)return;surface(a,b,ya,yb,2,soil);const m=Math.max(1,Math.ceil((b-a)/10));for(let i=0;i<m;i++){const u=a+(b-a)*i/m,v=a+(b-a)*(i+1)/m,zu=engine.elevation(u)-.12,zv=engine.elevation(v)-.12;const width=u<220?38:11,edge=x=>Math.min(-width,-7.3-40*(1-(1-Math.cos(Math.PI*clamp(x/800,0,1)))/2)-8);polygon(land,[[u,edge(u),zu],[v,edge(v),zv],[v,width,zv],[u,width,zu]],"#c1c5b8");polygon(land,[[u,width,2],[v,width,2],[v,width,zv],[u,width,zu]],"#a1aaa0")}}
  surfaceApproach(lo,Math.min(hi,800),-65,near);if(surfaceVisible&&d.triport_mainline_depot){const g=d.triport_mainline_depot.land,a=Math.max(lo,g.x_min),b=Math.min(hi,g.x_max);if(b>a){surface(a,b,g.y_min,g.y_max,2,"#aeb9aa");slab(a,b,g.y_min,g.y_max,7.87,5.87,"#c4c7ba");surface(a,b,g.y_min+3,g.y_min+8,7.90,"#a3a99d");}}surfaceApproach(Math.max(lo,2600),Math.min(hi,3350),far,near);
  const cutStart=Math.max(lo,3350),cutEnd=Math.min(hi,surfaceView?urbanPortal:branchEnd[0]);
  const cuts=[cutStart,cutEnd,urbanPortal,14780,15000,15220,15440,...d.line.stations.flatMap(s=>[s.chainage_m-85,s.chainage_m+85])].filter(q=>q>=cutStart&&q<=cutEnd).sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],mid=(a+b)/2;if(b<=a)continue;const st=d.line.stations.find(s=>Math.abs(s.chainage_m-mid)<85),yard=mid>total+85,open=mid<3950,wide=mid>total-220,center=mid<3950?engine.mainY(mid,0):0,f=yard?-38:st?-st.station_box_internal_width_m/2:wide?-20:center-4.5,n=yard?(mid>15440?branchY+12:38):st?st.station_box_internal_width_m/2:wide?20:center+4.5;
   if(open&&surfaceVisible){
    surface(a,b,Math.min(f-4,far),f,2,soil);
    surface(a,b,n,Math.max(n+2,near),2,soil);
   }
   ground(land,a,b,f,n,-.12,"#939c93");const ht=open?Math.max(2,4-engine.elevation(mid)):st?6.5:6;
   const m=Math.max(1,Math.ceil((b-a)/10));for(let j=0;j<m;j++){const u=a+(b-a)*j/m,v=a+(b-a)*(j+1)/m,zu=engine.elevation(u),zv=engine.elevation(v);polygon(land,[[u,f,zu],[v,f,zv],[v,f,zv+ht],[u,f,zu+ht]],open?"#b8b9a7":"#b2bab2","#939e95",.45)}
   ground(land,a,b,f-4,f,ht,open?"#aab49a":"#88948a");ground(land,a,b,n,n+2,.2,"#b0b8ac");
  }
  const transferEdge=surfaceView?Math.max(lo,portalX):Math.max(lo,branchEnd[0]);
  if(hi>transferEdge){const a=transferEdge,b=Math.min(hi,surfaceView?(shared?.extension?shared.detailStart:hi):portalX);if(b>a)ground(land,a,b,branchY-12,branchY+12,-.12,"#a5afa0");const p=engine.nodes.get("TL-P")[0];for(let u=a;u<Math.min(b,p);u+=10){const v=Math.min(u+10,b,p),zu=railZ(u,branchY),zv=railZ(v,branchY);polygon(land,[[u,branchY-3,zu],[v,branchY-3,zv],[v,branchY-3,zv+6],[u,branchY-3,zu+6]],"#b3bbb1","#929c92")}}
  if(surfaceVisible){
  surface(Math.max(lo,urbanPortal),Math.min(hi,5000),far,near,2,soil);
  // Extend the old mainland terrain around its engineering cross-section
  // to cover the camera, including the off-track area during a handoff.
  if(engine.mainlineSurface)for(let a=Math.max(lo,5000),end=Math.min(hi,shared?.extension?shared.detailEnd:hi);a<end;){
   const b=unaxis(Math.min(axis(a)+30,axis(end)));
   if(b<=a)break;
   const z=q=>(extended(q)?shared.localZ(q):engine.mainlineSurface(q)[2])-1.6;
   polygon(land,[[a,far,z(a)],[b,far,z(b)],[b,near,z(b)],[a,near,z(a)]],soil);
   a=b;
  }
  if(hi>branchJ[0]){const a=Math.max(lo,branchJ[0]),b0=Math.min(hi,shared?.extension?shared.detailStart:hi);surface(a,b0,-38,104,4.88,"#b1baa2");const md=engine.nodes.get("MD-J");if(md){const b=Math.max(a,md[0]-150),c=Math.min(hi,md[0]+1100);surface(b,c,-32,64,4.89,"#b7bdb3")}}
  // Mainland parallel railway approaches are supported separately after the divergence.
  if(hi>3350&&lo<5000){const a=Math.max(lo,3350),b=Math.min(hi,5000);for(let u=a;u<b;u+=10){const v=Math.min(u+10,b);const tr=engine.tracks.find(t=>t.id==="HV-bridge-0"),p=tr.points[Math.round(u/5)],q=tr.points[Math.round(v/5)];if(!p||!q)continue;polygon(land,[[u,p[1]-3,p[2]-.12],[v,q[1]-3,q[2]-.12],[v,q[1]+9,q[2]-.12],[u,p[1]+9,p[2]-.12]],"#b2baa9")}}
  // Support the connected mainland railway at the rail elevation, independently
  // of the underground cutaway; sleepers and vehicles use the same local scale.
  if(engine.mainlineSurface&&hi>5000&&lo<branchJ[0]){const a=Math.max(5000,lo),b=Math.min(branchJ[0],hi);for(let u=a;u<b;u+=10){const w=Math.min(u+10,b),p=engine.mainlineSurface(u),q=engine.mainlineSurface(w);polygon(land,[[u,p[1]-9,p[2]-.12],[w,q[1]-9,q[2]-.12],[w,q[1]+13,q[2]-.12],[u,p[1]+13,p[2]-.12]],"#b6bea8");polygon(land,[[u,p[1]+13,p[2]-1.5],[w,q[1]+13,q[2]-1.5],[w,q[1]+13,q[2]-.12],[u,p[1]+13,p[2]-.12]],"#9fa998")}
   for(let k=Math.ceil(axis(a)/50)*50;k<axis(b);k+=50){const p=engine.mainlineSurface(unaxis(k));poly(rear,[[p[0],p[1]-3,p[2]],[p[0],p[1]-3,p[2]+6],[p[0],p[1]+7.2,p[2]+6],[p[0],p[1]+7.2,p[2]]],"#78867c",1.1)}}
  if(shared?.extension&&hi>shared.detailStart){const a=Math.max(axis(lo),axis(shared.detailStart)),b=Math.min(axis(hi),axis(shared.detailEnd));for(let u=a;u<b;u+=10){const x0=unaxis(u),x1=unaxis(Math.min(b,u+10)),z0=shared.localZ(x0)-.12,z1=shared.localZ(x1)-.12,y=shared.centerY;polygon(land,[[x0,y-22,z0],[x1,y-22,z1],[x1,y+22,z1],[x0,y+22,z0]],typeof HavareikiScenery!=="undefined"?(HavareikiScenery.palettes[shared.landscape?.(x0)]?.[0]||"#b6bea8"):"#b6bea8");polygon(land,[[x0,y+22,z0],[x1,y+22,z1],[x1,y+27,z1-1.5],[x0,y+27,z0-1.5]],"#9fa998")}}
  if(freight&&lo<0){
   const q=freight.land,a=Math.max(lo,q.x0),b=Math.min(hi,q.x1);
   if(b>a){surface(a,b,q.y0-75,q.y0,0,"#86b4bf");surface(a,b,q.y0,q.y1,2,"#aeb9aa");slab(a,b,q.y0,q.y1,q.z,5.87,"#c2c5ba");surface(a,b,-350,-331,q.z+.01,"#a4aca4");surface(a,b,freight.road.y0,freight.road.y1,q.z+.015,"#969f97");for(let x=Math.ceil(a/12)*12;x<b;x+=12)poly(land,[[x,-211,q.z+.025],[Math.min(x+5,b),-211,q.z+.025]],"#d5d7ca",.6);for(let x=Math.ceil(a/30)*30;x<b;x+=30){poly(land,[[x,-354,7.9],[x,-354,8.8]],"#576960",2);poly(land,[[x,-346,7.9],[x+12,-346,7.9]],"#e3e0cb",1)}}
   const access=freight.tracks.find(t=>t.id===freight.access);for(let i=1;i<access.points.length;i++){const p=access.points[i-1],r=access.points[i];if(Math.max(p[0],r[0])<lo||Math.min(p[0],r[0])>hi)continue;polygon(land,[[p[0],p[1]-6,7.86],[r[0],r[1]-6,7.86],[r[0],r[1]+6,7.86],[p[0],p[1]+6,7.86]],"#c4c7ba")}
   const box=(r,color,roof)=>{const {x,y,w,d,h}=r,z=7.87,g=structure([x+w/2,y+d/2,z+h/2],r.kind||"cargo-building",[[x,y,z],[x+w,y+d,z+h]]);polygon(g,[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],color,"#697a70");polygon(g,[[x,y,z],[x,y+d,z],[x,y+d,z+h],[x,y,z+h]],"#9da9a0","#697a70");polygon(g,[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],roof,"#697a70");return g};
   for(const r of freight.buildings){if(r.x+r.w<lo||r.x>hi)continue;const g=box(r,"#c9c9ba","#84948b");for(let x=r.x+4;x<r.x+r.w-4;x+=8)polygon(g,[[x,r.y+r.d+.02,8.5],[x+4,r.y+r.d+.02,8.5],[x+4,r.y+r.d+.02,11.4],[x,r.y+r.d+.02,11.4]],"#68817e")}
   for(const r of freight.equipment){if(r.x+r.w<lo||r.x>hi)continue;const {x,y,w,d,h}=r,z=8;if(r.kind==="container"){const g=box(r,"#a48a73","#b9a58b");for(let p=x+.5;p<x+w;p+=.6)poly(g,[[p,y+d+.02,z],[p,y+d+.02,z+h-.13]],"#7b7063",.5)}else if(r.kind==="gantry"||r.kind==="quayCrane"||r.kind==="shed"){const g=r.kind==="shed"?rear:front;for(const a of [x,x+w])for(const b of [y,y+d])poly(g,[[a,b,z],[a,b,z+h]],"#607970",2);for(const a of [x,x+w])poly(g,[[a,y,z+h],[a,y+d,z+h]],"#607970",3);for(const b of [y,y+d])poly(g,[[x,b,z+h],[x+w,b,z+h]],"#758a80",2);if(r.kind==="quayCrane"){poly(g,[[x+w/2,y+d,z+h],[x+w/2,y-28,z+h+4]],"#667c72",3);poly(g,[[x+w/2,y-23,z+h+3],[x+w/2,y-23,z+6]],"#54645c",1)}else if(r.kind==="shed")polygon(g,[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],"rgba(105,128,120,.3)","#82918a");else poly(g,[[x+w/2,y,z+h],[x+w/2,y+d,z+h],[x+w/2,y+d/2,z+4]],"#b69a56",2)}else box(r,"#b2bfb3","#7d8982")}
   for(const s of freight.signals){const [x,y,z]=s.p;if(x<lo||x>hi)continue;poly(front,[[x,y,z],[x,y,z+3.6]],"#5c6863",1.3);const p=P([x,y,z+3.6]);front.append(svg("circle",{cx:p[0],cy:p[1],r:1.6,fill:"#d33d38","data-freight-signal":s.id}))}
   for(const s of freight.switches){const [x,y,z]=s.p;if(x<lo||x>hi)continue;const p=P([x,y+2,z]);rear.append(svg("rect",{x:p[0]-2,y:p[1]-1.5,width:4,height:3,fill:"#a8aa9d",stroke:"#596b62","data-freight-switch-locked":"true"}))}
   for(const t of freight.tracks.filter(t=>t.kind==="storage"&&!(t.id==="TF-H"&&(maintenance||[]).some(q=>q.tracks.some(t=>t.id==="MWB-20-R"))))){const [x,y,z]=t.points.at(-1);if(x>=lo&&x<=hi)poly(front,[[x,y-1,z+.8],[x,y+1,z+.8]],"#a65c4c",2)}
  }
  for(const q of maintenance||[]){
   if(q.land){const a=Math.max(lo,q.land.x0),b=Math.min(hi,q.land.x1);if(b>a){surface(a,b,q.land.y0,q.land.y1,2,"#aeb9aa");slab(a,b,q.land.y0,q.land.y1,7.87,5.87,"#c4c7ba")}}
   const zOf=r=>r.z??8,visible=r=>r.x+r.w>=lo&&r.x<=hi;
   const box=(r,color,roof)=>{const {x,y,w,d,h}=r,z=zOf(r),g=structure([x+w/2,y+d/2,z+h/2],r.kind||"maintenance-building",[[x,y,z],[x+w,y+d,z+h]]);polygon(g,[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],color,"#697a70");polygon(g,[[x,y,z],[x,y+d,z],[x,y+d,z+h],[x,y,z+h]],"#899a8f","#697a70");polygon(g,[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],roof,"#697a70");return g};
   for(const r of q.surfaces.filter(visible)){const z=zOf(r)-.12;polygon(land,[[r.x,r.y,z],[r.x+r.w,r.y,z],[r.x+r.w,r.y+r.d,z],[r.x,r.y+r.d,z]],r.kind==="road"?"#929b93":"#c9c6b9")}
   for(const r of q.buildings.filter(visible)){const g=box(r,"#b8beb2","#82938b"),z=zOf(r);for(let x=r.x+4;x<r.x+r.w-4;x+=7)polygon(g,[[x,r.y+r.d+.02,z+.5],[x+3,r.y+r.d+.02,z+.5],[x+3,r.y+r.d+.02,z+2.8],[x,r.y+r.d+.02,z+2.8]],"#647d77")}
   for(const r of q.equipment.filter(visible)){const {x,y,w,d,h}=r,z=zOf(r);if(r.kind==="shed"||r.kind==="gantry"){for(const a of [x,x+w])for(const b of [y,y+d])poly(rear,[[a,b,z],[a,b,z+h]],"#647b71",1.6);for(const b of [y,y+d])poly(rear,[[x,b,z+h],[x+w,b,z+h]],"#647b71",2);if(r.kind==="shed")polygon(front,[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],"rgba(105,128,120,.3)","#82918a");else poly(rear,[[x,y,z+h],[x,y+d,z+h],[x,y+d/2,z+3.5]],"#b39955",2)}else if(r.kind==="ballastPile"){polygon(rear,[[x,y,z],[x+w,y,z],[x+w*.7,y+d/2,z+h],[x+w*.3,y+d/2,z+h]],"#928f82");polygon(rear,[[x,y+d,z],[x+w,y+d,z],[x+w*.7,y+d/2,z+h],[x+w*.3,y+d/2,z+h]],"#a7a497")}else box(r,"#84948b","#bbc5b8")}
   for(const s of q.signals){const [x,y,z]=s.p;if(x<lo||x>hi)continue;poly(front,[[x,y,z],[x,y,z+3.6]],"#5c6863",1.3);const p=P([x,y,z+3.6]);front.append(svg("circle",{cx:p[0],cy:p[1],r:1.6,fill:"#d33d38","data-maintenance-signal":s.id}))}
   for(const s of q.switches){const [x,y,z]=s.p;if(x<lo||x>hi)continue;const p=P([x,y+2,z]);rear.append(svg("rect",{x:p[0]-2,y:p[1]-1.5,width:4,height:3,fill:"#a8aa9d",stroke:"#596b62","data-maintenance-switch-locked":"true"}))}
  }
  }
  const surfaceTrack=t=>t.kind==="external"||/^(MD|HTP)-/.test(t.id);
  const transferTrack=t=>t.id.startsWith("M1-TL-");
  const tracks=engine.tracks.filter(t=>surfaceVisible||!surfaceTrack(t));
  if(surfaceVisible)tracks.push(...(shared?.tracks||[]),...(freight?.tracks||[]),...(maintenance||[]).flatMap(q=>q.tracks));
  const edgeKeys=new Set(),trackPieces=[];
  function clip(a,b,left,right){if(right<=left||Math.max(a[0],b[0])<left||Math.min(a[0],b[0])>right)return null;const dx=b[0]-a[0];if(Math.abs(dx)<1e-9)return [a,b];const l=clamp(Math.min((left-a[0])/dx,(right-a[0])/dx),0,1),h=clamp(Math.max((left-a[0])/dx,(right-a[0])/dx),0,1);if(h-l<1e-8)return null;return [a.map((v,i)=>v+(b[i]-v)*l),a.map((v,i)=>v+(b[i]-v)*h)]}
  for(const t of tracks){
   const ramp=transferTrack(t),left=ramp&&surfaceView?Math.max(lo,portalX):lo;
   const right=ramp?(surfaceView?hi:Math.min(hi,portalX)):surfaceView&&!surfaceTrack(t)?Math.min(hi,urbanPortal):hi;
   if(Math.max(t.points[0][0],t.points.at(-1)[0])<left||Math.min(t.points[0][0],t.points.at(-1)[0])>right)continue;
   for(let j=1;j<t.points.length;j++){const p=clip(t.points[j-1],t.points[j],left,right);if(!p)continue;const [a,b]=p,key=[fmt(a),fmt(b)].sort().join("|");if(edgeKeys.has(key))continue;edgeKeys.add(key);trackPieces.push([a,b,t])}}
  function trackPiece(a,b,t){const dx=axis(b[0])-axis(a[0]),len=Math.hypot(dx,b[1]-a[1]);if(len<.001)return;const nx=-(b[1]-a[1])/len,ny=dx/len,off=(p,d,h=0)=>[unaxis(axis(p[0])+nx*d),p[1]+ny*d,p[2]+h];
   const main=surfaceTrack(t);
   polygon(rail,[off(a,-1.55,-.16),off(b,-1.55,-.16),off(b,1.55,-.16),off(a,1.55,-.16)],main?"#8c8d82":"#717b75");
   const step=main?.65:1.8;for(let q=step/2;q<len;q+=step){const p=a.map((v,i)=>v+(b[i]-v)*q/len);poly(rail,[off(p,-1.14,-.035),off(p,1.14,-.035)],main?"#5d5e56":"#555e59",main?.79:1.1)}
   for(const o of [-gauge/2,gauge/2]){poly(rail,[off(a,o),off(b,o)],main?"#424b49":"#38433f",main?.67:1.35,/^CE-/.test(t.id)?{"data-central-track":t.id}:t.freight?{"data-freight-track":t.id}:t.maintenance?{"data-maintenance-track":t.id}:surfaceTrack(t)?{"data-mainline-track":t.id}:{});if(!main)poly(rail,[off(a,o,.025),off(b,o,.025)],"#c5cbc4",.55)}
  }
  for(const [a,b,t] of trackPieces)trackPiece(a,b,t);
  function platform(s,y0,y1,island=false){
   const a=s.chainage_m-s.platform_length_m/2,b=s.chainage_m+s.platform_length_m/2,z=s.rail_elevation_m,h=s.platform_height_mm/1000;
   const edges=island?[y0+.22,y1-.22]:[y0>=0?y0+.22:y1-.22];
   if(sharedPlatform({a,b,y0,y1,z,h,id:s.id,attribute:"data-platform",edges,screenDoors:true}))return;
   const g=group();g.setAttribute("data-platform",s.id);(y0>=0?front:rear).append(g);
   polygon(g,[[a,y1,z],[b,y1,z],[b,y1,z+h],[a,y1,z+h]],"#929c96","#78827c");
   polygon(g,[[a,y0,z+h],[b,y0,z+h],[b,y1,z+h],[a,y1,z+h]],"#d9dad1","#a3aaa2");
   for(const ey of edges){poly(g,[[a,ey,z+h+.015],[b,ey,z+h+.015]],"#c69c48",1.4);
    // Full-height glass screen doors; low opacity allows viewing through them.
    for(let q=a+2;q<b;q+=4){const q1=Math.min(q+3.85,b),top=z+h+2.15;polygon(g,[[q,ey,z+h],[q1,ey,z+h],[q1,ey,top],[q,ey,top]],"rgba(146,181,181,.13)","#8faaa6",.38);poly(g,[[q,ey,z+h],[q,ey,top]],"#778d88",.55)}
   }
   for(let q=a+10;q<b-5;q+=24)poly(g,[[q,(y0+y1)/2,z+h],[q,(y0+y1)/2,z+h+4.5]],"#949e97",1.6)
  }
  for(const s of d.line.stations){if(surfaceView&&s.chainage_m>=urbanPortal||Math.abs(s.chainage_m-cx)>280)continue;const offsets=s.track_offsets_m,e=s.platform_edge_mm/1000;if(offsets.length===5){platform(s,offsets[0]+e,offsets[1]-e,true);platform(s,offsets[2]+e,offsets[3]-e,true);platform(s,offsets[4]+e,offsets[4]+e+s.platform_width_m)}else{platform(s,offsets[0]-e-s.platform_width_m,offsets[0]-e);platform(s,offsets[1]+e,offsets[1]+e+s.platform_width_m)}}
  const centralLamps=[];
  if(surfaceVisible){
  // Mainline platform ends are shown with their own approach tracks.
  for(const [xx,key,zz] of [[0,"HV-TP",8],[5000,"HV-YL",4]]){if(Math.abs(xx-cx)>280)continue;const tt=[1,2].map(i=>engine.tracks.find(t=>t.id===key+"-P"+i)),yy=tt.map(t=>t.points[0][1]),s={id:key,chainage_m:xx,platform_length_m:120,rail_elevation_m:zz,platform_height_mm:1050};
   const left=yy[0]-1.525,right=yy[1]+1.525;for(const [a,b] of [[left-4.5,left],[right,right+4.5]]){const ey=a===left-4.5?b-.22:a+.22;
    if(sharedPlatform({a:xx-60,b:xx+60,y0:a,y1:b,z:zz,h:1.05,id:key,attribute:"data-mainline-platform",edges:[ey]}))continue;
    const g=group();rear.append(g);polygon(g,[[xx-60,a,zz+1.05],[xx+60,a,zz+1.05],[xx+60,b,zz+1.05],[xx-60,b,zz+1.05]],"#cbd0c6","#89968d");polygon(g,[[xx-60,b,zz],[xx+60,b,zz],[xx+60,b,zz+1.05],[xx-60,b,zz+1.05]],"#929e94");poly(g,[[xx-60,ey,zz+1.06],[xx+60,ey,zz+1.06]],"#c69c48",1.2)}
  }
  const maridia=engine.nodes.get("MD-station");if(maridia&&Math.abs(maridia[0]-cx)<280){const [xx,yy,zz]=maridia;for(const [a,b] of [[yy-6.025,yy-1.525],[yy+5.725,yy+10.225]]){
   const edge=a<yy?b-.22:a+.22;
   if(sharedPlatform({a:xx-110,b:xx+110,y0:a,y1:b,z:zz,h:1.05,id:"MD-station",attribute:"data-mainline-platform",edges:[edge]}))continue;
   polygon(rear,[[xx-110,a,zz+1.05],[xx+110,a,zz+1.05],[xx+110,b,zz+1.05],[xx-110,b,zz+1.05]],"#d1d4ca","#88958b");poly(rear,[[xx-110,b-.22,zz+1.06],[xx+110,b-.22,zz+1.06]],"#c69c48",1.2)}}
  if(shared?.extension)for(const p of shared.platforms){
   if(Math.abs(axis(p.x)-axis(cx))>400)continue;
   const a=unaxis(axis(p.x)-p.length/2),b=unaxis(axis(p.x)+p.length/2),side=p.edgeSide||1;
   const e=p.y+side*1.8,o=e+side*2.4,z=p.z,h=1.1;
   const ey=e+side*.15,canopy={a:unaxis(axis(p.x)-65),b:unaxis(axis(p.x)+65),y0:e+side*.3,y1:e+side*2.3,z:z+4,postY:e+side*2.05};
   if(sharedPlatform({a,b,y0:Math.min(e,o),y1:Math.max(e,o),z,h,id:p.id,attribute:"data-central-platform",edges:[ey],canopy}))continue;
   const g=group();g.setAttribute("data-central-platform",p.id);rear.append(g);
   polygon(g,[[a,o,z],[b,o,z],[b,o,z+h],[a,o,z+h]],"#929c96","#78827c");
   polygon(g,[[a,e,z+h],[b,e,z+h],[b,o,z+h],[a,o,z+h]],"#d9dad1","#a3aaa2");
   poly(g,[[a,ey,z+h+.01],[b,ey,z+h+.01]],"#c69c48",1.4);
  }
  if(shared&&!transferActive())for(const s of shared.signalSource(lo,hi)){const [xx,yy,zz]=s.p,foot=P(s.p),top=P([xx,yy,zz+3.2]),g=group();g.setAttribute("data-central-signal",s.id);rear.append(g);g.append(svg("line",{x1:foot[0],y1:foot[1],x2:top[0],y2:top[1],stroke:"#4e5e55","stroke-width":1.6}));g.append(svg("rect",{x:top[0]-4,y:top[1]-12,width:8,height:24,rx:2,fill:"#35453e"}));const lamps=[-7,0,7].map(d=>svg("circle",{cx:top[0],cy:top[1]+d,r:2.5,fill:"#39443e"}));g.append(...lamps);centralLamps.push({id:s.id,lamps})}
  }
  for(const t of tracks.filter(t=>["inspection","wash"].includes(t.kind)&&surfaceTrack(t)===surfaceView)){const [a,b]=[t.points[0],t.points.at(-1)];if(Math.max(a[0],b[0])<lo||Math.min(a[0],b[0])>hi)continue;const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z=a[2],y=a[1];for(let q=x0;q<=x1;q+=12){poly(rear,[[q,y-2.7,z],[q,y-2.7,z+5]],"#747e78",1.4);poly(front,[[q,y+2.7,z],[q,y+2.7,z+5]],"#747e78",1.2)}polygon(front,[[x0,y-2.7,z+5],[x1,y-2.7,z+5],[x1,y+2.7,z+5],[x0,y+2.7,z+5]],"rgba(105,128,120,.22)","#82918a")}
  for(const t of tracks.filter(t=>/^HTP-S\d+$/.test(t.id))){const [a,b]=[t.points[0],t.points.at(-1)],y=a[1],z=a[2],left=Math.max(lo,b[0]),right=Math.min(hi,a[0]);if(right<=left)continue;const yy=y+2.4;polygon(rear,[[left,yy-.45,z-.02],[right,yy-.45,z-.02],[right,yy+.45,z-.02],[left,yy+.45,z-.02]],"#c9c7b9");for(let q=b[0]+8;q<a[0];q+=40){if(q<lo||q>hi)continue;poly(rear,[[q,y+2.2,z],[q,y+2.2,z+5.7],[q,y,z+5.7],[q,y,z+4.9]],"#66796f",1.6)}if(b[0]>=lo&&b[0]<=hi){poly(rear,[[b[0]+.8,y-1.05,z],[b[0]+.8,y-1.05,z+1.1],[b[0]+.8,y+1.05,z+1.1],[b[0]+.8,y+1.05,z]],"#58675e",2.4);poly(rear,[[b[0]+.8,y-.9,z+.8],[b[0]+.8,y+.9,z+.8]],"#a65c4c",2)}}
  // Depot-specific workshop walkways, tool cabinets and wash frames.
  for(const t of tracks.filter(t=>/^MD-[IW]\d+$/.test(t.id))){
   const [a,b]=[t.points[0],t.points.at(-1)],y=a[1],z=a[2],left=Math.max(lo,a[0]),right=Math.min(hi,b[0]);if(right<=left)continue;
   for(const side of [-1,1]){const edge=y+side*2.05,outer=y+side*2.65;polygon(rear,[[left,edge,z+.08],[right,edge,z+.08],[right,outer,z+.08],[left,outer,z+.08]],"#b8b9ab","#858d80",.35);poly(rear,[[left,edge,z+.1],[right,edge,z+.1]],"#c5a251",.9)}
   if(t.kind==="inspection"){for(let q=a[0]+8;q<b[0]-6;q+=18){if(q<lo||q>hi)continue;const yy=y-2.65;polygon(rear,[[q,yy,z],[q+1.5,yy,z],[q+1.5,yy,z+1.05],[q,yy,z+1.05]],"#657b70","#435c50");poly(rear,[[q+.3,yy,z+.72],[q+1.2,yy,z+.72]],"#c7c5b2",.9)}}
   else{for(let q=a[0]+30;q<b[0]-20;q+=40){if(q<lo||q>hi)continue;for(const side of [-1,1]){const yy=y+side*2.5;poly(rear,[[q,yy,z],[q,yy,z+4.3]],"#516d68",2.5);polygon(rear,[[q-.75,yy,z+.5],[q+.75,yy,z+.5],[q+.75,yy,z+3.7],[q-.75,yy,z+3.7]],"#638f8c","#456b68",.6);for(let k=0;k<8;k++)poly(rear,[[q-.65,yy,z+.7+k*.4],[q+.65,yy,z+.7+k*.4]],"#aec5b9",.5)}}}
  }
  for(const [a,b,t] of trackPieces){if(t.wire===false)continue;const h=(a[0]<3950||t.kind==="external")?4.9:4.5;poly(front,[[a[0],a[1],a[2]+h],[b[0],b[1],b[2]+h]],"#858e86",.65)}
  if(cx<urbanPortal&&cx>-900){for(let q=Math.ceil(lo/45)*45;q<=Math.min(hi,3950);q+=45){const z=engine.elevation(q);poly(rear,[[q,10.7,z],[q,10.7,z+6],[q,-10.7,z+6],[q,-10.7,z]],"#78867e",1.1)}}
  scene={height,cx,cy,cz,P,depth,solid,structures,rolling,scale,chart,axis,unaxis,centralLamps,route:viewRoute,surfaceVisible};applyView();
 }
 function applyView(){
  if(!scene)return;
  let c=scene.P([x,y,viewZ()]);
  if(typeof RailStockRenderer!=="undefined"){
   const q=RailStockRenderer.sceneProjectionAt(transition,scene.axis(x),y);
   if(!q.active)transition=null;
   scene.matrix=q.matrix;scene.offset=q.offset;
   RailStockRenderer.setSceneProjection(els.root,q.matrix);
   c=RailStockRenderer.projectScenePoint(c,q.matrix).map((v,i)=>v+q.offset[i]);
  }
  const z=Number(els.zoom.value)||1,ww=viewSpan*scene.scale/z,hh=ww*350/960;
  scene.box=[c[0]-ww/2,c[1]-hh/2,ww,hh];
  els.root.setAttribute("viewBox",scene.box.map(n=>n.toFixed(3)).join(" "));
 }
 function surfaceCamera(nx=x,ny=y,elevation=viewZ()){
  const {P,matrix,offset,scale}=scene;
  const project=p=>(matrix?RailStockRenderer.projectScenePoint(P(p),matrix):P(p)).map(v=>v/scale);
  const center=project([nx,ny,elevation]).map((v,i)=>v+(offset?.[i]||0)/scale);
  return {width:viewSpan,zoom:Number(els.zoom.value)||1,camera:els.camera?.value||"oblique",screen:project,center,elevation};
 }
 function matchSurfaceCamera(reference){
  if(!reference?.point||typeof RailStockRenderer==="undefined")return;
  const {scale,axis,unaxis,P}=scene;
  transition=RailStockRenderer.matchSceneProjection({
   point:([a,b])=>reference.point([unaxis(a),b]).map(v=>v*scale),
   center:reference.center.map(v=>v*scale),height:viewZ(),cameraHeight:viewZ()
  },(a,b,h=0)=>P([unaxis(a),b,h]),axis(x),y);
  applyView();
 }
 function image(g,index,src,x,y,w,h,m){let el=g.parts[index];if(!el){el=svg("image");g.parts[index]=el;g.append(el)}const attrs={href:"assets/railway/"+src,x,y,width:w,height:h,preserveAspectRatio:"none",transform:"matrix("+m.map(n=>n.toFixed(6)).join(" ")+")"};if(typeof RailStockRenderer!=="undefined")RailStockRenderer.attributes(el,attrs);else{const last=el._railAttributes||(el._railAttributes={});for(const [k,v] of Object.entries(attrs))if(last[k]!==String(v)){el.setAttribute(k,String(v));last[k]=String(v)}}}
 function drawCar(c){let g=carGroups.get(c.id);if(!g){g=group();g.parts=[];g.setAttribute("data-car",c.id);carGroups.set(c.id,g)}
  const isLoco=c.type==="L16",isMain=c.family==="KLV-9",L=isLoco?16:isMain?mainline.design.length_m:d.vehicle.length_over_couplers_mm/1000,w=isLoco?2.8:isMain?mainline.design.width_m:d.vehicle.width_mm/1000,H=isLoco?3.9:isMain?mainline.design.roof_m:d.vehicle.roof_height_mm/1000,prefix=isLoco?"klv-l16":isMain?"klv-9":"klv-m1",P=scene.P,p=c.p,physicalU=scene.chart&&c.physicalU?c.physicalU:[scene.axis(p[0]+c.u[0])-scene.axis(p[0]),c.u[1],c.u[2]],norm=Math.hypot(...physicalU),u=physicalU.map(q=>q/norm),n=[-u[1],u[0],0],O=P(p),sgn=c.flip?-1:1,type=c.type.toLowerCase(),at=(a,b,h)=>P([scene.unaxis(scene.axis(p[0])+a*u[0]+b*n[0]),p[1]+a*u[1]+b*n[1],p[2]+a*u[2]+h]),A=at(1,0,0),B=at(0,1,0),ax=[A[0]-O[0],A[1]-O[1]],ay=[B[0]-O[0],B[1]-O[1]],m=(origin)=>[ax[0]*sgn,ax[1]*sgn,0,scene.scale*(scene.height||1),...origin];
  if(c.design&&typeof RailStockRenderer!=="undefined")return RailStockRenderer.paintFreightStock(g,svg,at,c.design);
  if(isMain&&typeof RailStockRenderer!=="undefined")return RailStockRenderer.paintKLV9(g,svg,at,type,c.flip,mainline.design,!!c.panUp);
  image(g,0,isLoco?"klv-l16-underframe.svg":isMain?"klv-9-underframe.svg":"klv-m2-underframe.svg",-L/2,-1.1,L,1.1,m(at(0,gauge/2,0)));
  image(g,1,isLoco?"klv-l16-body.svg":prefix+"-"+type+"-body.svg",-L/2,-4.5,L,3.4,m(at(0,w/2,0)));
  if(isLoco||(c.type==="Tc"||c.type==="Mc")&&!c.flip)image(g,2,prefix+"-front.svg",-w/2,-4.5,w,4.5,[ay[0],ay[1],0,scene.scale*(scene.height||1),...at(-L/2+.2,0,0)]);
  image(g,3,isLoco?"klv-l16-roof.svg":isMain?"klv-9-"+type+"-roof.svg":"klv-m2-"+type+"-roof.svg",-L/2,-w/2,L,w,[ax[0]*sgn,ax[1]*sgn,ay[0],ay[1],...at(0,0,H)]);
  return g;
 }
 function leaveForTrain(outside,day,t){
  const [nx,ny]=shared.toDetail(...outside.p);
  const elevation=shared.localZ(nx)+(outside.p[2]||0);
  const reference=scene?surfaceCamera(nx,ny,elevation):{zoom:Number(els.zoom.value)||1,camera:els.camera?.value||"oblique"};
  return shared.leave({x:outside.p[0],y:outside.p[1],unit:follow,day,t,...reference,cameraHeight:outside.p[2]||0});
 }
 function paint(day,t,states){if(shared&&!transferActive()&&follow&&!states.some(s=>s.unit===follow)&&(viewRoute==="mainline"||mainline?.fleet&&(mainline.fleet.units.some(u=>u.id===follow)||mainline.fleet.reserves.some(u=>u.id===follow)))){const outside=shared.outside(day,t,follow);if(outside&&leaveForTrain(outside,day,t))return}if(follow){const s=states.find(s=>s.unit===follow);if(s){if(shared?.extension&&s.mainline&&!shared.owns(shared.toCommon(...s.p)[0])){const outside=shared.outside(day,t,follow);if(outside&&leaveForTrain(outside,day,t))return}viewRoute=viewRoute==="mainline"&&exposedMetro(s)?"mainline":stockRoute(s);cameraZ=s.p[2];setCamera(s.p[0],s.p[1])}else cameraZ=null}if(!scene||scene.route!==viewRoute||scene.surfaceVisible!==showSurface()||scene.chart!==chartAt(x,y)||Math.abs(x-scene.cx)>65||Math.abs(y-scene.cy)>10)rebuild();applyView();
  if(shared?.enter&&viewRoute==="mainline"&&!transferActive()){
   const state=states.find(s=>s.unit===follow);
   if(shared.enter({x,y,unit:follow,state,day,t,...surfaceCamera()})){
    // Retain the current input and view until the destination is activated.
    previous={day,t,states};
    return;
   }
  }
  updateControls();for(const s of scene.centralLamps){const a=shared.aspect(day,t,s.id);for(const [i,lamp] of s.lamps.entries()){const fill=["red","yellow","green"][i]===a?["#d33d38","#e6ba45","#4cb86c"][i]:"#39443e";if(lamp._aspect!==fill){lamp.setAttribute("fill",fill);lamp._aspect=fill}}}  const visibleStates=states.filter(visibleInRoute);
  const objects=scene.structures.slice(),visibleUnits=new Set();
  const renderer=typeof RailStockRenderer==="undefined"?null:RailStockRenderer;
  const box=scene.box;
  const inFrame=p=>p[0]>=box[0]-60&&p[0]<=box[0]+box[2]+60&&p[1]>=box[1]-18&&p[1]<=box[1]+box[3]+32;
  for(const s of visibleStates)for(const [i,original] of s.cars.entries()){
   if(viewRoute==="mainline"&&stockRoute(s)!=="mainline"&&original.p[0]>=urbanPortal)continue;
   const c=original.family==="KLV-9"?{...original,panUp:i===1&&(s.speed>.1||s.kind==="run"||s.kind==="dwell")}:original;
   const p=scene.P(c.p),inView=inFrame(scene.matrix?renderer.projectScenePoint(p,scene.matrix):p);
   if(!inView&&(Math.abs(scene.axis(c.p[0])-scene.axis(x))>=150||Math.abs(c.p[1]-y)>=55))continue;
   if(inView)visibleUnits.add(s.unit);
   const main=c.family==="KLV-9",loco=c.type==="L16",design=c.design|| (main?mainline.design:null);
   const bounds=renderer?.stockSolid(c,design?.length_m??design?.length??(loco?16:L),design?.width_m??design?.width??(loco?2.8:w),design?.roof_m??design?.height??(loco?3.9:H),scene.solid);
   objects.push({node:drawCar(c),depth:scene.depth([c.p[0],c.p[1],c.p[2]+1.8]),solid:bounds});
  }
  const nodes=(renderer?renderer.sortSolids(objects):objects.sort((a,b)=>a.depth-b.depth)).map(o=>o.node);
  if(renderer)renderer.orderObjects(scene.rolling,nodes);
  else scene.rolling.replaceChildren(...nodes);
  els.caption.textContent=visibleStates.filter(s=>visibleUnits.has(s.unit)).map(s=>(s.mainline?s.typeName+" "+s.to+"行":s.unit)+" "+stateName(s)+(s.speed>.1?" "+s.speed.toFixed(1)+" km/h":"")).join("　／　")||"表示範囲に車両はありません";previous={day,t,states};
 }
 const blockNodes=new Map();els.blocks.replaceChildren();
 for(const [dir,row] of [["down",0],["up",1]]){els.blocks.append(svg("text",{x:12,y:25+row*30,fill:"#53615a","font-size":12},dir==="down"?"下り":"上り"));for(let i=0;i<30;i++){const bx=60+i*27.2,g=svg("g"),r=svg("rect",{x:bx,y:9+row*30,width:25.2,height:20,fill:"#cbd0c9",stroke:"#a0a8a0","stroke-width":.4}),lamp=svg("circle",{cx:bx+5,cy:13+row*30,r:2.8,fill:"#34885b"}),title=svg("title");g.append(r,lamp,title);els.blocks.append(g);blockNodes.set(dir+":"+i,{r,lamp,title})}}
 for(const s of d.line.stations)els.blocks.append(svg("text",{x:60+s.chainage_m/15000*816,y:83,"text-anchor":s.chainage_m===0?"start":s.chainage_m===15000?"end":"middle",fill:"#53615a","font-size":10},s.name));
 function updateTable(day,t,states){const rows=states.slice().sort((a,b)=>Number(!!a.mainline)-Number(!!b.mainline)||a.unit.localeCompare(b.unit)).map(s=>{const tr=document.createElement("tr"),values=[s.mainline?"KLV-9形 "+s.typeName+(s.physicalUnit?" "+s.physicalUnit:""):s.depotStock?"KLV-9形 "+s.unit:s.freightStock?"貨物 "+s.unit:s.maintenanceStock?"保線 "+s.unit:s.unit,stateName(s),s.mainline?s.from+"→"+s.to:loc(s.p,s.workshop||s.depotStock||s.freightStock||s.maintenanceStock?"mainline":"metro"),s.speed.toFixed(1)+" km/h"+(s.delaySeconds>0?"（遅れ "+Math.ceil(s.delaySeconds/60)+"分）":"")];for(const v of values){const td=document.createElement("td");td.textContent=v;tr.append(td)}tr.addEventListener("click",()=>startFollow(s.unit));return tr});els.rows.replaceChildren(...rows);
  if(els.fleetRows&&mainline?.fleet){const fleet=mainline.fleet,names=fleet.stationNames,fmt=s=>String(Math.floor(s/3600)).padStart(2,"0")+":"+String(Math.floor(s%3600/60)).padStart(2,"0");const records=fleet.assignments(day).map(r=>{const j=r.jobs.find(j=>j.start<=t&&t<j.end),next=r.jobs.find(j=>j.start>t),last=r.jobs.filter(j=>j.end<=t).at(-1),depot=states.find(s=>s.depotStock&&s.unit===r.unit);return {id:r.unit,status:depot?depot.transferStatus:j?(j.revenue?"営業運用":"夜間回送"):"待機",place:depot?depot.track:j?names[j.from]+" → "+names[j.to]:names[last?.to||r.initial],next:next?fmt(next.start)+" "+names[next.to]+"行":"翌日運用へ"}}).concat(fleet.reserves.map(r=>({id:r.id,status:"予備",place:states.find(s=>s.triportStock&&s.unit===r.id)?.track||names[r.station],next:r.purpose||"予備待機"})));els.fleetRows.replaceChildren(...records.sort((a,b)=>a.id.localeCompare(b.id)).map(r=>{const row=document.createElement("tr");for(const val of [r.id,r.status,r.place,r.next]){const td=document.createElement("td");td.textContent=val;row.append(td)}if(states.some(s=>s.unit===r.id))row.addEventListener("click",()=>startFollow(r.id));return row}));}
  for(const b of engine.blockStates(states.filter(s=>!s.mainline&&!s.depotStock))){const p=blockNodes.get(b.dir+":"+b.index);p.r.setAttribute("fill",b.unit?"#b78b52":"#cbd0c9");p.lamp.setAttribute("fill",({stop:"#b74c40",caution:"#d9ae3c",proceed:"#34885b"})[b.aspect]);p.title.textContent=b.start/1000+"–"+b.end/1000+" km "+(b.unit||"空き")}
  els.status.textContent="地下鉄　営業中 "+states.filter(s=>!s.mainline&&s.tripId).length+"編成　入換 "+states.filter(s=>s.kind==="shunt"&&!s.depotStock).length+"編成　保有 "+engine.data.vehicle.unit_count+"編成"+(mainline?"　幹線区間走行中 "+states.filter(s=>s.mainline).length+"本":"")+(mainline?.depotService?"　総合車庫 "+states.filter(s=>s.depotStock&&!s.triportStock&&(s.kind==="storage"||s.kind==="reserve")).length+"編成留置　出入庫 "+states.filter(s=>s.depotStock&&!s.triportStock&&(s.kind==="shunt"||s.kind==="dwell")).length+"編成":"")+(mainline?.triportService?"　トライポート幹線留置 "+states.filter(s=>s.triportStock&&(s.kind==="storage"||s.kind==="reserve")).length+"編成　出入庫 "+states.filter(s=>s.triportStock&&(s.kind==="shunt"||s.kind==="dwell")).length+"編成":"")+(shared?.extension&&viewRoute==="mainline"&&!transferActive()?shared.supply(day,t,x,y):"")+(freight?"　貨物編成2・機関車1 留置（ダイヤ未設定）":"")+(maintenance?.length?"　保線車両留置（運用未設定）":"");if(els.transferStatus){els.transferStatus.hidden=!transferActive();if(transferActive()){const s=states.find(s=>s.unit===transfer.spec.locomotive);els.transferStatus.textContent=els.scenario.value==="workshop"?"総合車庫　"+states.find(s=>s.unit===transfer.workshop.spec.train).transferStatus+"　／　L16-02 "+s.transferStatus+(s.coupled?"　連結中":""):(els.scenario.value==="depot"?"単機回送　":"搬入出　")+s.transferStatus+(s.coupled?"　連結中":"　単機・解放")+(s.energy?"　蓄電池 "+(s.energy.soc*100).toFixed(1)+"%　"+(s.energy.batteryKw<-.01?"充電 "+(-s.energy.batteryKw).toFixed(1)+" kW":s.energy.batteryKw>.01?"放電 "+s.energy.batteryKw.toFixed(1)+" kW":"充放電なし"):"")}}if(els.mainline){const a=states.filter(s=>s.mainline);const fmtTime=v=>[Math.floor(v/3600),Math.floor(v%3600/60),Math.floor(v%60)].map(n=>String(n).padStart(2,"0")).join(":");els.mainline.textContent=a.length?a.map(s=>s.typeName+" "+s.from+" "+fmtTime(s.actualDeparture)+"発 → "+s.to+" "+fmtTime(s.actualArrival)+"着"+(s.delaySeconds>0?"（遅れ "+Math.ceil(s.delaySeconds/60)+"分）":"")).join(" ／ "):"トライポート―マリディア　区間走行列車なし"}
 }
 function stop(){anchor=null;if(raf!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=null}
 function animate(now){raf=null;if(!anchor)return;const t=Math.min(86399.999,Math.max(previous?.day===anchor.day?previous.t:0,anchor.t+Math.max(0,(now-anchor.now)/1000)*anchor.rate));paint(anchor.day,t,getStates(anchor.day,t));if(anchor)raf=requestAnimationFrame(animate)}
 function render(day,t,states){paint(day,t,states||getStates(day,t))}
 function sync(day,t,visible,rate=0,sampledAt=performance.now(),automatic=false){els.panel.hidden=!visible;els.day.value=String(day%engine.cycleDays);if(!visible){stop();return}const states=getStates(day,t);if(rate>0&&typeof requestAnimationFrame==="function"){const continuing=automatic&&anchor&&anchor.day===day&&anchor.rate===rate;anchor={day,t,rate,now:sampledAt};if(!continuing)paint(day,t,states);if(raf===null)raf=requestAnimationFrame(animate)}else{stop();paint(day,t,states)}updateTable(day,t,states)}
 function startFollow(id){follow=id;if((mainline?.fleet?.units.some(u=>u.id===id)||mainline?.fleet?.reserves.some(u=>u.id===id))&&!Array.from(els.follow.children).some(o=>o.value===id))els.follow.append(svgOption(id,"KLV-9形 "+id));if(mainline&&mainline.jobs.some(j=>j.id===id)&&!Array.from(els.follow.children).some(o=>o.value===id)){const j=mainline.jobs.find(j=>j.id===id);els.follow.append(svgOption(id,"KLV-9形 "+(j.trip.name||j.from+"発")+" "+String(Math.floor(j.start/3600)).padStart(2,"0")+":"+String(Math.floor(j.start%3600/60)).padStart(2,"0")))}els.follow.value=id;if(previous)paint(previous.day,previous.t,getStates(previous.day,previous.t))}
 els.position.min=String(min);els.position.max=String(max);els.km.min=String(min/1000);els.km.max=String(max/1000);
 for(let i=0;i<engine.cycleDays;i++)els.day.append(svgOption(String(i),"第"+(i+1)+"日"));
 function svgOption(value,label){const o=document.createElement("option");o.value=value;o.textContent=label;return o}
 for(const u of [...engine.dayMaps[0].values()].sort())els.follow.append(svgOption(u,u));
 for(const s of mainline?.depotService?.reserveStock||[])els.follow.append(svgOption(s.unit,s.unit+"（予備）"));
 if(transfer&&els.scenario){const opt=svgOption(transfer.spec.locomotive,transfer.spec.locomotive);opt.disabled=true;els.follow.append(opt);els.scenario.addEventListener("change",()=>{const active=!!transferActive();opt.disabled=!active;const workshop=els.scenario.value==="workshop"&&transfer.workshop;let unitOption=Array.from(els.follow.children).find(o=>o.value===transfer.workshop?.spec.train);if(workshop&&!unitOption){unitOption=svgOption(workshop.spec.train,"KLV-9形 検修編成");els.follow.append(unitOption)}if(active){viewRoute=workshop?"mainline":"metro";follow=workshop?workshop.spec.train:transfer.spec.locomotive;els.follow.value=follow}else if(follow===transfer.spec.locomotive||follow===transfer.workshop?.spec.train){follow="";els.follow.value=""}if(onScenario)onScenario(active);else if(previous)sync(previous.day,previous.t,true,0)})}
 const shortcuts=new Map(d.line.stations.map(s=>[s.id,[s.chainage_m,0]]));for(const q of maintenance||[]){for(const p of q.places){shortcuts.set(p.id,p.p);els.place.append(svgOption(p.id,p.label))}for(const s of q.stock)els.follow.append(svgOption(s.unit,s.unit+"（保線・留置）"))}for(const p of freight?.places||[]){shortcuts.set(p.id,p.p);els.place.append(svgOption(p.id,p.label))}for(const s of freight?.stock||[])els.follow.append(svgOption(s.unit,s.unit+(s.cars.length>1?"（貨物編成・留置）":"（機関車・留置）")));for(const yard of engine.yardInfo)shortcuts.set(yard.id,yard.center.slice(0,2));if(engine.nodes.has("HTP-center")){shortcuts.set("HTP",engine.nodes.get("HTP-center").slice(0,2));shortcuts.set("HTP-throat",engine.nodes.get("HTP-throat").slice(0,2));for(let i=1;i<=20;i++){const id="HTP-S"+String(i).padStart(2,"0");shortcuts.set(id,engine.nodes.get(id).slice(0,2))}}shortcuts.set("bridge",[1700,0]);if(engine.mainlineSurface){const tp=engine.mainlineSurface(0);if(tp)shortcuts.set("triportMain",[0,tp[1]+2.1]);const p=engine.mainlineSurface(5000);shortcuts.set("yila",[5000,p[1]+2.1]);const q=engine.mainlineSurface(engine.mainlineAxis(9000));shortcuts.set("mainland",[q[0],q[1]+2.1])}shortcuts.set("portal",[3950,0]);shortcuts.set("transfer",[branchEnd[0]+2100,branchY]);shortcuts.set("junction",branchJ.slice(0,2));shortcuts.set("reception",engine.nodes.get("DL-T1").slice(0,2));if(engine.nodes.has("MD-center")){shortcuts.set("maridiaDepot",engine.nodes.get("MD-center").slice(0,2));for(const id of ["MD-R1","MD-I1","MD-W1","MD-S1","MD-S2","MD-T1","MD-S3","MD-S4","MD-R2","MD-L1","MD-east-split"])shortcuts.set(id,engine.nodes.get(id).slice(0,2));shortcuts.set("maridia",engine.nodes.get("MD-station").slice(0,2))}
 function selectPlace(code,sourceRoute){viewSpan=960/4.15;transition=null;if(code==="gijeikini"&&shared?.extension){manual(shared.stationX,shared.centerY,"mainline");return true}if(shared&&code.startsWith("line:")){shared.openLine(code.slice(5));return true}if(code==="M1-0"&&sourceRoute==="mainline"&&shortcuts.has("triportMain"))code="triportMain";const p=shortcuts.get(code)||engine.nodes.get(code);if(!p)return false;manual(p[0],p[1],(["triportMain","yila","mainland","junction","maridia","maridiaDepot"].includes(code)||code.startsWith("MD-")||code.startsWith("HTP")||code.startsWith("TF-")||code.startsWith("MWB-"))?"mainline":"metro");return true}
 els.place.addEventListener("change",()=>{selectPlace(els.place.value);els.place.value=""});
 els.day.addEventListener("change",()=>onDay(Number(els.day.value)));els.open?.addEventListener("click",onOpen);
 els.position.addEventListener("input",()=>manual(Number(els.position.value)));els.km.addEventListener("change",()=>manual(unaxisAt(Number(els.km.value)*1000,chartAt(x,y))));els.follow.addEventListener("change",()=>startFollow(els.follow.value));els.zoom.addEventListener("change",applyView);els.camera?.addEventListener("change",()=>{transition=null;rebuild();if(previous)render(previous.day,previous.t,previous.states)});els.jump?.addEventListener("click",()=>{const a=(previous?.states||[]).filter(visibleInRoute).sort((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-y)-Math.hypot(b.p[0]-x,b.p[1]-y));if(a[0])startFollow(a[0].unit)});
 if(typeof SceneGestures!=="undefined")SceneGestures.install(els.root,g=>{if(!scene)return;const old=Number(els.zoom.value)||1,next=SceneGestures.setZoom(els.zoom,old*g.scale),ratio=next/old;
  if(follow&&!g.dx&&!g.dy){applyView();return}
  const [dx,dy]=SceneGestures.shift(els.root,g,ratio);const chart=chartAt(x,y),xx=axisAt(x,chart),toX=v=>unaxisAt(v,chart),z=viewZ();const project=p=>scene.matrix?RailStockRenderer.projectScenePoint(scene.P(p),scene.matrix):scene.P(p);const O=project([x,y,z]),A=project([toX(xx+1),y,z]),B=project([x,y+1,z]),ax=A[0]-O[0],ay=A[1]-O[1],bx=B[0]-O[0],by=B[1]-O[1],det=ax*by-ay*bx;
  if(Math.abs(det)>1e-8&&(Math.abs(dx)+Math.abs(dy)>1e-8)){manual(toX(xx+(dx*by-dy*bx)/det),y+(ax*dy-ay*dx)/det)}applyView()
 },()=>{SceneGestures.setZoom(els.zoom,1);applyView()});
 els.root.addEventListener("keydown",e=>{const p={ArrowLeft:[-25,0],ArrowRight:[25,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];if(p){e.preventDefault();manual(x+p[0],y+p[1])}});
 return {sync,stop,render,manual,startFollow,selectPlace,sceneViewport(){
  if(!scene||viewRoute!=="mainline"||transferActive())return null;
  const q=surfaceCamera(),scale=scene.scale;
  return {...q,root:els.root,x,y,screen:p=>q.screen(p).map(v=>v*scale)};
 },navState(){return {main:viewRoute==="mainline",meters:freight&&x<0&&y< -205?0:engine.mainlineX(x),diagramMeters:engine.mainlineX(x),zoom:Number(els.zoom.value)||1,width:viewSpan}},seekMain(m){manual(engine.mainlineAxis(m),undefined,"mainline")},setShared(s,stations){shared=s;const g=document.createElement("optgroup");g.label="幹線の続き・全線俯瞰";if(s.extension)g.append(svgOption("gijeikini","ギジェイキニ駅（幹線）"));for(const st of stations)g.append(svgOption("line:"+st.code,st.name+"駅"));g.append(svgOption("line:overview","ハヴァレイキ線 全線俯瞰"));els.place.append(g)},normal(){if(els.scenario&&els.scenario.value!=="normal"){els.scenario.value="normal";for(const o of els.follow.children){if(o.value===transfer?.spec.locomotive)o.disabled=true}follow="";els.follow.value="";cameraZ=null}},focus(nx,ny,unit="",zoom=1,camera="oblique",reference=null){
  if(els.camera)els.camera.value=camera;
  if(typeof SceneGestures!=="undefined")SceneGestures.setZoom(els.zoom,zoom);else els.zoom.value=String(zoom);
  viewSpan=reference?.width??960/4.15;transition=null;cameraZ=null;viewRoute="mainline";follow=unit;els.follow.value=unit;
  setCamera(nx,ny);rebuild();matchSurfaceCamera(reference);
  if(unit)startFollow(unit);else if(previous)render(previous.day,previous.t);
 }};
}
const Metro1View={mount:mountMetro1};
if(typeof module!=='undefined')module.exports=Metro1View;
