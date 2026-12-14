// Metro line 1 continuous cutaway observation, using the existing KLV-M2 artwork.
function mountMetro1(engine,els,onDay,onOpen,mainline,transfer,onScenario){
 "use strict";
 const d=engine.data,L=d.vehicle.length_over_couplers_mm/1000,w=d.vehicle.width_mm/1000,H=d.vehicle.roof_height_mm/1000,gauge=d.line.gauge_mm/1000;
 const NS="http://www.w3.org/2000/svg",svg=(tag,attrs={},txt)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!==undefined)el.textContent=txt;return el};
 const group=()=>svg("g"),fmt=p=>p.map(x=>x.toFixed(2)).join(","),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),all=engine.tracks.flatMap(t=>[t.points[0][0],t.points.at(-1)[0]]),min=Math.floor(Math.min(...all)),max=Math.ceil(Math.max(...all)),stationById=new Map(d.line.stations.map(s=>[s.id,s])),siteById=new Map(d.sites.map(s=>[s.id,s]));
 const statusName={run:"走行",dwell:"停車",turn:"折返し",shunt:"入換",storage:"留置",reserve:"予備"};const stateName=s=>s.transferStatus||statusName[s.kind];const selectedTransfer=()=>els.scenario?.value==="depot"?transfer?.depot:els.scenario?.value==="transfer"?transfer:null;const transferActive=()=>!!selectedTransfer();const getStates=(day,t)=>(transferActive()?selectedTransfer().frame(day,t):engine.frame(day,t)).concat(mainline?mainline.frame(t):[]);
 let x=0,y=0,scene=null,previous=null,follow="",raf=null,anchor=null,lastPaint=0,drag=null,carGroups=new Map();
 const branchJ=engine.nodes.get("HV-DL-J"),branchEnd=engine.nodes.get("DL-TL-J"),branchY=branchEnd[1],total=d.line.length_m;
 function railZ(x,y){if(x>=branchJ[0])return 5;if(x>=3350&&x<=5080&&y<-10)return engine.mainlineElevation(Math.min(x,5000));if(x>=branchEnd[0]&&y>40)return engine.transferZ(clamp(branchJ[0]-x,0,d.transfer_link.length_m));return engine.elevation(x)}
 function defaultY(x){if(x>15440)return branchY*(1-Math.cos(Math.PI*clamp((x-15440)/300,0,1)))/2;return x>=220&&x<=3950?engine.mainY(x,0):0}
 function setCamera(nx,ny){x=clamp(nx,min,max);y=Number.isFinite(ny)?clamp(ny,-70,100):defaultY(x)}
 function manual(nx,ny){follow="";els.follow.value="";setCamera(nx,ny);if(previous)render(previous.day,previous.t,previous.states)}
 const loc=(p)=>{const [x,y]=p;if(x>branchJ[0]+500){const md=engine.nodes.get("MD-J"),st=engine.nodes.get("MD-station");if(md&&x>=md[0]-150&&x<=md[0]+1050&&y<63)return "イラー・マリディア総合車庫";if(st&&Math.abs(x-st[0])<180)return "マリディア駅";return "ハヴァレイキ線 イラー中央―マリディア"}if(x>=branchEnd[0]-25&&y>40){if(x>branchJ[0]-50)return "ハヴァレイキ線分岐点";return "イラー・ダレイ車輌搬入出線"}if(y>39&&x>total)return "車輌受渡設備";if(x< -100)return d.sites[0].name;if(x>total+100)return d.sites[1].name;const st=d.line.stations.find(s=>Math.abs(s.chainage_m-x)<90);if(st)return st.name+"駅";if(x>=800&&x<=2600)return "タネイ連絡鉄道橋";if(x>=3350&&x<3950)return "開削区間";const i=d.line.stations.findIndex(s=>s.chainage_m>x);return i>0?d.line.stations[i-1].name+"―"+d.line.stations[i].name:d.line.name};
 function updateControls(){els.position.value=String(Math.round(x));if(document.activeElement!==els.km)els.km.value=(x/1000).toFixed(3);const z=railZ(x,y);els.location.textContent=loc([x,y])+"　｜　"+(x>=branchJ[0]?"イラー中央起点 "+((x-branchJ[0]+8000)/1000).toFixed(3):(x/1000).toFixed(3))+" km　｜　レール標高 "+z.toFixed(1)+" m";els.root.setAttribute("data-chainage",String(x));els.root.setAttribute("data-camera-y",String(y))}
 function rebuild(){
  const cx=Math.round(x/40)*40,cy=Math.round(y/20)*20,cz=railZ(cx,cy),lo=cx-230,hi=cx+230,scale=4.15;
  const P=(p)=>[480+(p[0]-cx)*scale+.52*(p[1]-cy)*scale,180-(p[0]-cx)*.10*scale+.75*(p[1]-cy)*scale-(p[2]-cz)*scale];
  const land=group(),rail=group(),rear=group(),rolling=group(),front=group();els.root.replaceChildren(land,rail,rear,rolling,front);
  function polygon(g,ps,fill,stroke="none",sw=.5){g.append(svg("polygon",{points:ps.map(p=>fmt(P(p))).join(" "),fill,stroke,"stroke-width":sw,"stroke-linejoin":"round"}))}
  function poly(g,ps,stroke,sw,attrs={}){if(ps.length<2)return;g.append(svg("polyline",{points:ps.map(p=>fmt(P(p))).join(" "),fill:"none",stroke,"stroke-width":sw,"stroke-linejoin":"round","stroke-linecap":"round",...attrs}))}
  function ground(g,a,b,ya,yb,z,fill){const n=Math.max(1,Math.ceil((b-a)/5)),xs=Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);polygon(g,[...xs.map(xx=>[xx,ya,railZ(xx,(ya+yb)/2)+z]),...xs.slice().reverse().map(xx=>[xx,yb,railZ(xx,(ya+yb)/2)+z])],fill)}
  // Sea and reclaimed land use fixed elevation; the rail deck follows the design profile.
  const surface=(a,b,ya,yb,z,fill)=>{if(b>a)polygon(land,[[a,ya,z],[b,ya,z],[b,yb,z],[a,yb,z]],fill)};
  const slab=(a,b,ya,yb,z,h,fill)=>{if(b<=a)return;polygon(land,[[a,yb,z-h],[b,yb,z-h],[b,yb,z],[a,yb,z]],"#89938d","#75827b");polygon(land,[[a,ya,z],[b,ya,z],[b,yb,z],[a,yb,z]],fill,"#929b93")};
  const seaA=Math.max(lo,800),seaB=Math.min(hi,2600);
  if(seaA<seaB){surface(seaA,seaB,cy-100,cy+100,0,"#86b4bf");for(let q=Math.ceil(seaA/12)*12;q<seaB;q+=12)poly(land,[[q,cy-65,0],[q+4,cy-65,0]],"#c3d6d9",.8);
   for(let q=800;q<=2600;q+=60){if(q<lo-10||q>hi+10)continue;polygon(land,[[q-2,-7,0],[q+2,-7,0],[q+2,-7,11.5],[q-2,-7,11.5]],"#aab0a8","#7e8980");polygon(land,[[q-2,7,0],[q+2,7,0],[q+2,7,11.5],[q-2,7,11.5]],"#929d94","#7c877e");slab(q-3,q+3,-10,10,11.5,.8,"#b4bcb3")}
   slab(seaA,seaB,-11,11,13.95,2.45,"#c3c7bf");for(const yy of [-10.7,10.7])poly(rear,[[seaA,yy,14.7],[seaB,yy,14.7]],"#76857d",1.8);
  }
  function surfaceApproach(a,b){if(b<=a)return;surface(a,b,-65,65,2,"#acb59c");const m=Math.max(1,Math.ceil((b-a)/10));for(let i=0;i<m;i++){const u=a+(b-a)*i/m,v=a+(b-a)*(i+1)/m,zu=engine.elevation(u)-.12,zv=engine.elevation(v)-.12;const width=u<220?38:11,far=x=>Math.min(-width,-7.3-40*(1-(1-Math.cos(Math.PI*clamp(x/800,0,1)))/2)-8);polygon(land,[[u,far(u),zu],[v,far(v),zv],[v,width,zv],[u,width,zu]],"#c1c5b8");polygon(land,[[u,width,2],[v,width,2],[v,width,zv],[u,width,zu]],"#a1aaa0")}}
  surfaceApproach(lo,Math.min(hi,800));surfaceApproach(Math.max(lo,2600),Math.min(hi,3350));
  const cuts=[Math.max(lo,3350),Math.min(hi,branchEnd[0]),3950,14780,15000,15220,15440,...d.line.stations.flatMap(s=>[s.chainage_m-85,s.chainage_m+85])].filter(q=>q>=Math.max(lo,3350)&&q<=Math.min(hi,branchEnd[0])).sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],mid=(a+b)/2;if(b<=a)continue;const st=d.line.stations.find(s=>Math.abs(s.chainage_m-mid)<85),yard=mid>total+85,open=mid<3950,wide=mid>total-220,center=mid<3950?engine.mainY(mid,0):0,f=yard?-38:st?-st.station_box_internal_width_m/2:wide?-20:center-4.5,n=yard?(mid>15440?branchY+12:38):st?st.station_box_internal_width_m/2:wide?20:center+4.5;
   ground(land,a,b,f,n,-.12,"#939c93");const ht=open?Math.max(2,4-engine.elevation(mid)):st?6.5:6;
   const m=Math.max(1,Math.ceil((b-a)/10));for(let j=0;j<m;j++){const u=a+(b-a)*j/m,v=a+(b-a)*(j+1)/m,zu=engine.elevation(u),zv=engine.elevation(v);polygon(land,[[u,f,zu],[v,f,zv],[v,f,zv+ht],[u,f,zu+ht]],open?"#b8b9a7":"#b2bab2","#939e95",.45)}
   ground(land,a,b,f-4,f,ht,open?"#aab49a":"#88948a");ground(land,a,b,n,n+2,.2,"#b0b8ac");
  }
  if(hi>branchEnd[0]){const a=Math.max(lo,branchEnd[0]),b=hi;ground(land,a,b,branchY-12,branchY+12,-.12,"#a5afa0");const p=engine.nodes.get("TL-P")[0];for(let u=a;u<Math.min(b,p);u+=10){const v=Math.min(u+10,b,p),zu=railZ(u,branchY),zv=railZ(v,branchY);polygon(land,[[u,branchY-3,zu],[v,branchY-3,zv],[v,branchY-3,zv+6],[u,branchY-3,zu+6]],"#b3bbb1","#929c92")}}
  if(hi>branchJ[0]){const a=Math.max(lo,branchJ[0]);surface(a,hi,-38,104,4.88,"#b1baa2");const md=engine.nodes.get("MD-J");if(md){const b=Math.max(a,md[0]-150),c=Math.min(hi,md[0]+1100);surface(b,c,-32,64,4.89,"#b7bdb3")}}
  // Mainland parallel railway approaches are supported separately after the divergence.
  if(hi>3350&&lo<5000){const a=Math.max(lo,3350),b=Math.min(hi,5000);for(let u=a;u<b;u+=10){const v=Math.min(u+10,b);const tr=engine.tracks.find(t=>t.id==="HV-bridge-0"),p=tr.points[Math.round(u/5)],q=tr.points[Math.round(v/5)];if(!p||!q)continue;polygon(land,[[u,p[1]-3,p[2]-.12],[v,q[1]-3,q[2]-.12],[v,q[1]+9,q[2]-.12],[u,p[1]+9,p[2]-.12]],"#b2baa9")}}
  const edgeKeys=new Set(),trackPieces=[];
  function clip(a,b){if(Math.max(a[0],b[0])<lo||Math.min(a[0],b[0])>hi)return null;const dx=b[0]-a[0];if(Math.abs(dx)<1e-9)return [a,b];const l=clamp(Math.min((lo-a[0])/dx,(hi-a[0])/dx),0,1),h=clamp(Math.max((lo-a[0])/dx,(hi-a[0])/dx),0,1);if(h-l<1e-8)return null;return [a.map((v,i)=>v+(b[i]-v)*l),a.map((v,i)=>v+(b[i]-v)*h)]}
  for(const t of engine.tracks){if(Math.max(t.points[0][0],t.points.at(-1)[0])<lo||Math.min(t.points[0][0],t.points.at(-1)[0])>hi)continue;for(let j=1;j<t.points.length;j++){const p=clip(t.points[j-1],t.points[j]);if(!p)continue;const [a,b]=p,key=[fmt(a),fmt(b)].sort().join("|");if(edgeKeys.has(key))continue;edgeKeys.add(key);trackPieces.push([a,b,t])}}
  function trackPiece(a,b,t){const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.001)return;const nx=-(b[1]-a[1])/len,ny=(b[0]-a[0])/len,off=(p,d,h=0)=>[p[0]+nx*d,p[1]+ny*d,p[2]+h];
   polygon(rail,[off(a,-1.25,-.13),off(b,-1.25,-.13),off(b,1.25,-.13),off(a,1.25,-.13)],"#717b75");
   const step=1.8;for(let q=step/2;q<len;q+=step){const p=a.map((v,i)=>v+(b[i]-v)*q/len);poly(rail,[off(p,-1.14,-.035),off(p,1.14,-.035)],"#555e59",1.1)}
   for(const o of [-gauge/2,gauge/2]){poly(rail,[off(a,o),off(b,o)],"#38433f",1.35);poly(rail,[off(a,o,.025),off(b,o,.025)],"#c5cbc4",.55)}
  }
  for(const [a,b,t] of trackPieces)trackPiece(a,b,t);
  function platform(s,y0,y1,island=false){const a=s.chainage_m-s.platform_length_m/2,b=s.chainage_m+s.platform_length_m/2,z=s.rail_elevation_m,h=s.platform_height_mm/1000,g=group();g.setAttribute("data-platform",s.id);(y0>=0?front:rear).append(g);
   polygon(g,[[a,y1,z],[b,y1,z],[b,y1,z+h],[a,y1,z+h]],"#929c96","#78827c");
   polygon(g,[[a,y0,z+h],[b,y0,z+h],[b,y1,z+h],[a,y1,z+h]],"#d9dad1","#a3aaa2");
   const edges=island?[y0+.22,y1-.22]:[y0>=0?y0+.22:y1-.22];
   for(const ey of edges){poly(g,[[a,ey,z+h+.015],[b,ey,z+h+.015]],"#c69c48",1.4);
    // Full-height glass screen doors; low opacity allows viewing through them.
    for(let q=a+2;q<b;q+=4){const q1=Math.min(q+3.85,b),top=z+h+2.15;polygon(g,[[q,ey,z+h],[q1,ey,z+h],[q1,ey,top],[q,ey,top]],"rgba(146,181,181,.13)","#8faaa6",.38);poly(g,[[q,ey,z+h],[q,ey,top]],"#778d88",.55)}
   }
   for(let q=a+10;q<b-5;q+=24)poly(g,[[q,(y0+y1)/2,z+h],[q,(y0+y1)/2,z+h+4.5]],"#949e97",1.6)
  }
  for(const s of d.line.stations){if(Math.abs(s.chainage_m-cx)>280)continue;const offsets=s.track_offsets_m,e=s.platform_edge_mm/1000;if(offsets.length===5){platform(s,offsets[0]+e,offsets[1]-e,true);platform(s,offsets[2]+e,offsets[3]-e,true);platform(s,offsets[4]+e,offsets[4]+e+s.platform_width_m)}else{platform(s,offsets[0]-e-s.platform_width_m,offsets[0]-e);platform(s,offsets[1]+e,offsets[1]+e+s.platform_width_m)}}
  // Mainline platform ends are shown with their own approach tracks.
  for(const [xx,key,zz] of [[0,"HV-TP",8],[5000,"HV-YL",4]]){if(Math.abs(xx-cx)>280)continue;const tt=[1,2].map(i=>engine.tracks.find(t=>t.id===key+"-P"+i)),yy=tt.map(t=>t.points[0][1]),s={id:key,chainage_m:xx,platform_length_m:120,rail_elevation_m:zz,platform_height_mm:1050};
   const left=yy[0]-1.525,right=yy[1]+1.525;for(const [a,b] of [[left-4.5,left],[right,right+4.5]]){const g=group();rear.append(g);polygon(g,[[xx-60,a,zz+1.05],[xx+60,a,zz+1.05],[xx+60,b,zz+1.05],[xx-60,b,zz+1.05]],"#cbd0c6","#89968d");polygon(g,[[xx-60,b,zz],[xx+60,b,zz],[xx+60,b,zz+1.05],[xx-60,b,zz+1.05]],"#929e94");const ey=a===left-4.5?b-.22:a+.22;poly(g,[[xx-60,ey,zz+1.06],[xx+60,ey,zz+1.06]],"#c69c48",1.2)}
  }
  const maridia=engine.nodes.get("MD-station");if(maridia&&Math.abs(maridia[0]-cx)<280){const [xx,yy,zz]=maridia;for(const [a,b] of [[yy-6.025,yy-1.525],[yy+5.725,yy+10.225]]){polygon(rear,[[xx-110,a,zz+1.05],[xx+110,a,zz+1.05],[xx+110,b,zz+1.05],[xx-110,b,zz+1.05]],"#d1d4ca","#88958b");poly(rear,[[xx-110,b-.22,zz+1.06],[xx+110,b-.22,zz+1.06]],"#c69c48",1.2)}}
  for(const t of engine.tracks.filter(t=>["inspection","wash"].includes(t.kind))){const [a,b]=[t.points[0],t.points.at(-1)];if(Math.max(a[0],b[0])<lo||Math.min(a[0],b[0])>hi)continue;const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z=a[2],y=a[1];for(let q=x0;q<=x1;q+=12){poly(rear,[[q,y-2.7,z],[q,y-2.7,z+5]],"#747e78",1.4);poly(front,[[q,y+2.7,z],[q,y+2.7,z+5]],"#747e78",1.2)}polygon(front,[[x0,y-2.7,z+5],[x1,y-2.7,z+5],[x1,y+2.7,z+5],[x0,y+2.7,z+5]],"rgba(105,128,120,.22)","#82918a")}
  for(const [a,b,t] of trackPieces){const h=(a[0]<3950||t.kind==="external")?4.9:4.5;poly(front,[[a[0],a[1],a[2]+h],[b[0],b[1],b[2]+h]],"#858e86",.65)}
  if(cx<3950&&cx>-900){for(let q=Math.ceil(lo/45)*45;q<=Math.min(hi,3950);q+=45){const z=engine.elevation(q);poly(rear,[[q,10.7,z],[q,10.7,z+6],[q,-10.7,z+6],[q,-10.7,z]],"#78867e",1.1)}}
  scene={cx,cy,cz,P,rolling,scale,order:""};applyView();
 }
 function applyView(){if(!scene)return;const c=scene.P([x,y,railZ(x,y)]),z=Number(els.zoom.value)||1,ww=960/z,hh=360/z;els.root.setAttribute("viewBox",[c[0]-ww/2,c[1]-hh/2,ww,hh].map(n=>n.toFixed(3)).join(" "))}
 function image(g,index,src,x,y,w,h,m){let el=g.parts[index];if(!el){el=svg("image");g.parts[index]=el;g.append(el)}for(const [k,v] of Object.entries({href:"assets/railway/"+src,x,y,width:w,height:h,preserveAspectRatio:"none",transform:"matrix("+m.map(n=>n.toFixed(6)).join(" ")+")"}))el.setAttribute(k,String(v))}
 function drawCar(c){let g=carGroups.get(c.id);if(!g){g=group();g.parts=[];g.setAttribute("data-car",c.id);carGroups.set(c.id,g)}
  const isLoco=c.type==="L16",isMain=c.family==="KLV-9",L=isLoco?16:isMain?mainline.design.length_m:d.vehicle.length_over_couplers_mm/1000,w=isLoco?2.8:isMain?mainline.design.width_m:d.vehicle.width_mm/1000,H=isLoco?3.9:isMain?mainline.design.roof_m:d.vehicle.roof_height_mm/1000,prefix=isLoco?"klv-l16":isMain?"klv-9":"klv-m1",P=scene.P,p=c.p,u=c.u,n=[-u[1],u[0],0],O=P(p),A=P(p.map((v,i)=>v+u[i])),B=P(p.map((v,i)=>v+n[i])),ax=[A[0]-O[0],A[1]-O[1]],ay=[B[0]-O[0],B[1]-O[1]],sgn=c.flip?-1:1,type=c.type.toLowerCase(),at=(a,b,h)=>P(p.map((v,i)=>v+a*u[i]+b*n[i]+(i===2?h:0))),m=(origin)=>[ax[0]*sgn,ax[1]*sgn,0,scene.scale,...origin];
  image(g,0,isLoco?"klv-l16-underframe.svg":isMain?"klv-9-underframe.svg":"klv-m2-underframe.svg",-L/2,-1.1,L,1.1,m(at(0,gauge/2,0)));
  image(g,1,isLoco?"klv-l16-body.svg":prefix+"-"+type+"-body.svg",-L/2,-4.5,L,3.4,m(at(0,w/2,0)));
  if(isLoco||(c.type==="Tc"||c.type==="Mc")&&!c.flip)image(g,2,prefix+"-front.svg",-w/2,-4.5,w,4.5,[ay[0],ay[1],0,scene.scale,...at(-L/2+.2,0,0)]);
  image(g,3,isLoco?"klv-l16-roof.svg":isMain?"klv-9-"+type+"-roof.svg":"klv-m2-"+type+"-roof.svg",-L/2,-w/2,L,w,[ax[0]*sgn,ax[1]*sgn,ay[0],ay[1],...at(0,0,H)]);
  return g;
 }
 function paint(day,t,states){if(follow){const s=states.find(s=>s.unit===follow);if(s)setCamera(s.p[0],s.p[1])}if(!scene||Math.abs(x-scene.cx)>20||Math.abs(y-scene.cy)>10)rebuild();applyView();updateControls();  const cars=states.flatMap(s=>s.cars).filter(c=>Math.abs(c.p[0]-x)<150&&Math.abs(c.p[1]-y)<55).sort((a,b)=>scene.P(a.p)[1]-scene.P(b.p)[1]);const nodes=cars.map(drawCar),order=cars.map(c=>c.id).join("|");if(scene.order!==order){scene.rolling.replaceChildren(...nodes);scene.order=order}
  els.caption.textContent=states.filter(s=>Math.abs(s.p[0]-x)<135&&Math.abs(s.p[1]-y)<45).map(s=>(s.mainline?s.typeName+" "+s.to+"行":s.unit)+" "+stateName(s)+(s.speed>.1?" "+s.speed.toFixed(1)+" km/h":"")).join("　／　")||"表示範囲に車両はありません";previous={day,t,states};
 }
 const blockNodes=new Map();els.blocks.replaceChildren();
 for(const [dir,row] of [["down",0],["up",1]]){els.blocks.append(svg("text",{x:12,y:25+row*30,fill:"#53615a","font-size":12},dir==="down"?"下り":"上り"));for(let i=0;i<30;i++){const bx=60+i*27.2,g=svg("g"),r=svg("rect",{x:bx,y:9+row*30,width:25.2,height:20,fill:"#cbd0c9",stroke:"#a0a8a0","stroke-width":.4}),lamp=svg("circle",{cx:bx+5,cy:13+row*30,r:2.8,fill:"#34885b"}),title=svg("title");g.append(r,lamp,title);els.blocks.append(g);blockNodes.set(dir+":"+i,{r,lamp,title})}}
 for(const s of d.line.stations)els.blocks.append(svg("text",{x:60+s.chainage_m/15000*816,y:83,"text-anchor":s.chainage_m===0?"start":s.chainage_m===15000?"end":"middle",fill:"#53615a","font-size":10},s.name));
 function updateTable(day,t,states){const rows=states.slice().sort((a,b)=>Number(!!a.mainline)-Number(!!b.mainline)||a.unit.localeCompare(b.unit)).map(s=>{const tr=document.createElement("tr"),values=[s.mainline?"KLV-9形 "+s.typeName:s.unit,stateName(s),s.mainline?s.from+"→"+s.to:loc(s.p),s.speed.toFixed(1)+" km/h"+(s.delaySeconds>0?"（遅れ "+Math.ceil(s.delaySeconds/60)+"分）":"")];for(const v of values){const td=document.createElement("td");td.textContent=v;tr.append(td)}tr.addEventListener("click",()=>startFollow(s.unit));return tr});els.rows.replaceChildren(...rows);
  for(const b of engine.blockStates(states.filter(s=>!s.mainline))){const p=blockNodes.get(b.dir+":"+b.index);p.r.setAttribute("fill",b.unit?"#b78b52":"#cbd0c9");p.lamp.setAttribute("fill",({stop:"#b74c40",caution:"#d9ae3c",proceed:"#34885b"})[b.aspect]);p.title.textContent=b.start/1000+"–"+b.end/1000+" km "+(b.unit||"空き")}
  els.status.textContent="地下鉄　営業中 "+states.filter(s=>!s.mainline&&s.tripId).length+"編成　入換 "+states.filter(s=>s.kind==="shunt").length+"編成　保有 "+engine.data.vehicle.unit_count+"編成"+(mainline?"　幹線区間走行中 "+states.filter(s=>s.mainline).length+"本":"");if(els.transferStatus){els.transferStatus.hidden=!transferActive();if(transferActive()){const s=states.find(s=>s.unit===transfer.spec.locomotive);els.transferStatus.textContent=(els.scenario.value==="depot"?"単機回送　":"搬入出　")+s.transferStatus+(s.coupled?"　連結中":"　単機・解放")+(s.energy?"　蓄電池 "+(s.energy.soc*100).toFixed(1)+"%　"+(s.energy.batteryKw<-.01?"充電 "+(-s.energy.batteryKw).toFixed(1)+" kW":s.energy.batteryKw>.01?"放電 "+s.energy.batteryKw.toFixed(1)+" kW":"充放電なし"):"")}}if(els.mainline){const a=states.filter(s=>s.mainline);const fmtTime=v=>[Math.floor(v/3600),Math.floor(v%3600/60),Math.floor(v%60)].map(n=>String(n).padStart(2,"0")).join(":");els.mainline.textContent=a.length?a.map(s=>s.typeName+" "+s.from+" "+fmtTime(s.actualDeparture)+"発 → "+s.to+" "+fmtTime(s.actualArrival)+"着"+(s.delaySeconds>0?"（遅れ "+Math.ceil(s.delaySeconds/60)+"分）":"")).join(" ／ "):"トライポート―イラー中央　区間走行列車なし"}
 }
 function stop(){anchor=null;if(raf!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=null}
 function animate(now){raf=null;if(!anchor)return;if(now-lastPaint>=33){const t=Math.min(86399.999,anchor.t+Math.min(.55,Math.max(0,(now-anchor.now)/1000))*anchor.rate);paint(anchor.day,t,getStates(anchor.day,t));lastPaint=now}raf=requestAnimationFrame(animate)}
 function render(day,t,states){paint(day,t,states||getStates(day,t))}
 function sync(day,t,visible,rate=0){els.panel.hidden=!visible;els.day.value=String(day%engine.cycleDays);if(!visible){stop();return}const states=getStates(day,t);paint(day,t,states);updateTable(day,t,states);if(rate>0&&typeof requestAnimationFrame==="function"){anchor={day,t,rate,now:performance.now()};if(raf===null)raf=requestAnimationFrame(animate)}else stop()}
 function startFollow(id){follow=id;if(mainline&&mainline.jobs.some(j=>j.id===id)&&!Array.from(els.follow.children).some(o=>o.value===id)){const j=mainline.jobs.find(j=>j.id===id);els.follow.append(svgOption(id,"KLV-9形 "+(j.trip.name||j.from+"発")+" "+String(Math.floor(j.start/3600)).padStart(2,"0")+":"+String(Math.floor(j.start%3600/60)).padStart(2,"0")))}els.follow.value=id;if(previous)paint(previous.day,previous.t,previous.states)}
 els.position.min=String(min);els.position.max=String(max);els.km.min=String(min/1000);els.km.max=String(max/1000);
 for(let i=0;i<engine.cycleDays;i++)els.day.append(svgOption(String(i),"第"+(i+1)+"日"));
 function svgOption(value,label){const o=document.createElement("option");o.value=value;o.textContent=label;return o}
 for(const u of [...engine.dayMaps[0].values()].sort())els.follow.append(svgOption(u,u));
 if(transfer&&els.scenario){const opt=svgOption(transfer.spec.locomotive,transfer.spec.locomotive);opt.disabled=true;els.follow.append(opt);els.scenario.addEventListener("change",()=>{const active=!!transferActive();opt.disabled=!active;if(active){follow=transfer.spec.locomotive;els.follow.value=follow}else if(follow===transfer.spec.locomotive){follow="";els.follow.value=""}if(onScenario)onScenario(active);else if(previous)sync(previous.day,previous.t,true,0)})}
 const shortcuts=new Map(d.line.stations.map(s=>[s.id,[s.chainage_m,0]]));for(const yard of engine.yardInfo)shortcuts.set(yard.id,yard.center.slice(0,2));shortcuts.set("bridge",[1700,0]);shortcuts.set("portal",[3950,0]);shortcuts.set("transfer",[branchEnd[0]+2100,branchY]);shortcuts.set("junction",branchJ.slice(0,2));shortcuts.set("reception",engine.nodes.get("DL-T1").slice(0,2));if(engine.nodes.has("MD-center")){shortcuts.set("maridiaDepot",engine.nodes.get("MD-center").slice(0,2));shortcuts.set("maridia",engine.nodes.get("MD-station").slice(0,2))}
 els.place.addEventListener("change",()=>{const p=shortcuts.get(els.place.value);if(p)manual(...p);els.place.value=""});
 els.day.addEventListener("change",()=>onDay(Number(els.day.value)));els.open.addEventListener("click",onOpen);
 els.position.addEventListener("input",()=>manual(Number(els.position.value)));els.km.addEventListener("change",()=>manual(Number(els.km.value)*1000));els.follow.addEventListener("change",()=>startFollow(els.follow.value));els.zoom.addEventListener("change",applyView);
 els.root.addEventListener("pointerdown",e=>{if(e.button!==0||!scene)return;const r=els.root.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,baseX:x,baseY:y,factor:960/(Number(els.zoom.value)||1)/r.width/scene.scale};els.root.setPointerCapture?.(e.pointerId)});
 els.root.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId)return;manual(drag.baseX-(e.clientX-drag.x)*drag.factor,drag.baseY-(e.clientY-drag.y)*drag.factor*.65)});
 const end=e=>{if(drag?.id===e.pointerId)drag=null};els.root.addEventListener("pointerup",end);els.root.addEventListener("pointercancel",end);
 els.root.addEventListener("keydown",e=>{const p={ArrowLeft:[-25,0],ArrowRight:[25,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];if(p){e.preventDefault();manual(x+p[0],y+p[1])}});
 return {sync,stop,render,manual,startFollow};
}
const Metro1View={mount:mountMetro1};
if(typeof module!=='undefined')module.exports=Metro1View;
