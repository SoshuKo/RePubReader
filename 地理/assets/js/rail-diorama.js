// N-gauge-inspired orthographic scene, driven by the same dispatch state as the map.
function createDiorama(engine,data,element,selection,zoom,readout,camera,position,positionLabel,positionPanel,jump,follow,kmInput){
 "use strict";
 const NS="http://www.w3.org/2000/svg",car=data.vehicle.body,railGauge=data.line.gauge_mm/1000;
 const svg=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
 const group=()=>svg("g"),fmt=p=>p.map(n=>n.toFixed(3)).join(","),dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),mix=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
 const length=ps=>ps.slice(1).reduce((s,p,i)=>s+dist(ps[i],p),0);
 function pointAt(ps,f){let d=length(ps)*f;for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],L=dist(a,b);if(L===0)continue;if(d<=L||i===ps.length-1)return {p:mix(a,b,d/L),u:[(b[0]-a[0])/L,(b[1]-a[1])/L]};d-=L}return {p:ps[0],u:[1,0]}}
 const tracks=new Map([...engine.tracks]),nodes=engine.nodes;
 const allLine=new Map(data.line.track_nodes.map(n=>[n.id,[n.km*1000,tracks.get(n.id)?.track_center_offset_m||0]]));
 for(const [a,b] of [["0A-DI","0A-P3"],["0A-P4-B","0A-P4"],["74-YI","74-P2"],["74-P1-B","74-P1"]])allLine.get(a)[1]=allLine.get(b)[1];
 // Terminal yards share the mainline interface coordinates, mirrored at D.
 const yardAreas=[];
 for(const [id,site] of Object.entries(data.operations.sites)){
  const [ix,iy]=allLine.get(site.interface),sign=id==="D"?-1:1,root=ix+sign*site.lead_length_m,dx=Math.sqrt(50*50-site.track_spacing_m**2);
  const put=(n,x,y)=>allLine.set(n,[root+sign*x,iy+sign*y]);
  put(id+"-J",0,0);put(id+"-H",120,0);put(id+"-H-B",170,0);
  for(let i=0;i<site.tracks.length;i++){const y=(i+1)*site.track_spacing_m,x=(i+1)*dx,t=site.tracks[i];put(id+"-J"+(i+1),x,y);put(t.id,x+95,y);put(t.id+"-B",x+140,y)}
  const points=[...allLine].filter(([n])=>n.startsWith(id+"-")).map(([,p])=>p),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  yardAreas.push({id,site,min:Math.min(...xs)-14,max:Math.max(...xs)+14,y0:Math.min(...ys)-4,y1:Math.max(...ys)+4,focus:root+sign*(site.tracks.length*dx+50)/2,fy:(Math.min(...ys)+Math.max(...ys))/2});
 }
 const yardNode=n=>typeof n==="string"&&/^[DN]-/.test(n);
 function edgePoints(a,b,coords,yard){const p=coords.get(a),q=coords.get(b);if(!p||!q)return null;if(yardNode(a)||yardNode(b)||p[1]===q[1])return [p,q];const sign=Math.sign(q[0]-p[0]),d=Math.abs(q[0]-p[0]),out=[p];if(tracks.get(a)?.station)out.push([p[0]+sign*Math.min(55,d*.4),p[1]]);if(tracks.get(b)?.station)out.push([q[0]-sign*Math.min(55,d*.4),q[1]]);out.push(q);return out}
 function clip(a,b,range){let lo=0,hi=1;for(let k=0;k<2;k++){const delta=b[k]-a[k],min=range[k*2],max=range[k*2+1];if(!delta){if(a[k]<min||a[k]>max)return null;continue}const t1=(min-a[k])/delta,t2=(max-a[k])/delta;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>=hi)return null;}return [mix(a,b,lo),mix(a,b,hi)]}
 const stations=data.line.stations,profile=data.line.profile,tunnel=profile.tunnel,pts=profile.points.map(p=>[p.km*1000,p.rail_elevation_m]),grades=pts.slice(1).map((p,i)=>(p[1]-pts[i][1])/(p[0]-pts[i][0]));
 const total=data.line.length_km*1000, minX=Math.floor(Math.min(...yardAreas.map(a=>a.min))/10)*10,maxX=Math.ceil(Math.max(...yardAreas.map(a=>a.max))/10)*10,inTunnel=x=>x>=tunnel.start_km*1000&&x<tunnel.end_km*1000;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let chainage=stations.find(s=>s.id===selection.value)?.km*1000||0,cameraY=0,following="";
 const shortcut=c=>yardAreas.find(a=>a.id===c)?.focus??(c==="B01"?data.line.signals.find(s=>s.id==="0A-E-B01-D").km*1000:stations.find(s=>s.id===c)?.km*1000);
 // Fixed global heading function: station approaches remain straight, and
 // every viewport samples the same alignment independently of its centre.
 function heading(x){const i=stations.findIndex((s,i)=>i<stations.length-1&&x>=s.km*1000&&x<=stations[i+1].km*1000);if(i<0)return 0;const q=x-stations[i].km*1000,end=stations[i+1].km*1000-x;
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  return .38*Math.sin(q/280+i)*smooth((q-300)/450)*smooth((end-300)/450);
 }
 function elevation(x){let i=0;while(i<grades.length-1&&x>pts[i+1][0])i++;let z=pts[i][1]+grades[i]*(x-pts[i][0]),h=profile.vertical_curve_length_m/2;for(let j=Math.max(1,i);j<=Math.min(pts.length-2,i+1);j++){const d=x-pts[j][0];if(Math.abs(d)<h)z+=(grades[j]-grades[j-1])*(Math.max(0,d+h)**2/(4*h)-Math.max(d,0))}return z}
 function setPosition(x,y){if(Number.isFinite(x)){chainage=clamp(x,minX,maxX);const area=chainage<0?yardAreas.find(a=>a.id==="D"):chainage>total?yardAreas.find(a=>a.id==="N"):null,ratio=area?clamp((chainage-(area.id==="D"?0:total))/(area.focus-(area.id==="D"?0:total)),0,1):0;cameraY=Number.isFinite(y)?y:area?area.fy*ratio*ratio*(3-2*ratio):0}}
 function controls(){if(positionPanel)positionPanel.hidden=false;
  if(position){position.min=String(minX);position.max=String(maxX);position.value=String(Math.round(chainage))}
  if(kmInput){kmInput.min=String(minX/1000);kmInput.max=String(maxX/1000)}
  if(kmInput&&typeof document!=="undefined"&&document.activeElement!==kmInput)kmInput.value=(chainage/1000).toFixed(3);
  if(positionLabel){const x=chainage,g=(elevation(x+1)-elevation(x-1))*500,st=stations.find(s=>Math.abs(s.km*1000-x)<=90),i=stations.findIndex(s=>s.km*1000>x),loc=x<0?data.operations.sites.D.name:x>total?data.operations.sites.N.name:st?st.name+"駅":i>0?stations[i-1].name+"―"+stations[i].name:stations.at(-1).name;
   const label=loc+" ｜ "+(x/1000).toFixed(3)+" km ｜ 標高 "+elevation(x).toFixed(1)+" m ｜ 勾配 "+(g>=0?"+":"")+g.toFixed(1)+"‰"+(inTunnel(x)?" ｜ 海底トンネル・断面":"");
   if(positionLabel.textContent!==label)positionLabel.textContent=label;
  }
 }
 function stopFollow(){following="";if(follow)follow.value=""}
 function chooseLine(x,y){selection.value="line";setPosition(x,y)}
 function statePoint(s){if(s.node&&allLine.has(s.node))return allLine.get(s.node);
  if(s.a&&s.b&&Number.isFinite(s.f)){const ps=edgePoints(s.a,s.b,allLine,false);if(ps){const p=pointAt(ps,s.f).p;return [Number.isFinite(s.km)?s.km*1000:p[0],p[1]]}}
  return Number.isFinite(s.km)?[s.km*1000,0]:null;
 }
 function stateChainage(s){return statePoint(s)?.[0]??null}
 function followState(states){if(!following)return;const s=states.find(s=>s.unit===following),p=s?statePoint(s):null;if(p)chooseLine(...p)}
 let scene=null,dirty=true,previous=null,anchor=null,raf=null,lastPaint=0,pan=[480,175],drag=null;
 function rebuild(){
  const code="line",yard=false,lineSide=true,coords=allLine,center=Math.round(chainage/400)*400,half=640,range=[center-half,center+half,-49,49];
  const yardNear=yardAreas.filter(a=>a.min<=range[1]+70&&a.max>=range[0]-70);
  const nearby=yard?[]:stations.filter(s=>Math.abs(s.km*1000-center)<=half+125);
  const overhead=camera?.value==="overhead",oblique=overhead?.34:.65,depth=overhead?.94:.63,slope=overhead?.06:.14,height=overhead?.66:1;
  const scale=840/(212+oblique*62),yCenter=(range[2]+range[3])/2,zScale=scale*height;
  // Chainage is distance along the alignment. The displayed horizontal geometry
  // is a continuous, distance-preserving scenic alignment; vertical levels are
  // the confirmed engineering profile (no exaggerated grades).
  const angle=heading;
  const samples=new Map([[0,[0,0]]]),step=2;
  if(lineSide)for(const sign of [-1,1]){let p=[0,0];for(let j=1;j<=Math.ceil((half+280)/step);j++){const a=angle(center+sign*(j-.5)*step);p=[p[0]+sign*step*Math.cos(a),p[1]+sign*step*Math.sin(a)];samples.set(sign*j,p)}}
  function world(x,y,z=0){if(!lineSide)return [x-center,y-yCenter,z];
   const d=x-center,k=Math.floor(d/step),a=samples.get(k),b=samples.get(k+1),u=a&&b?mix(a,b,d/step-k):[d,0],h=angle(x);
   return [u[0]-Math.sin(h)*y,u[1]+Math.cos(h)*y-yCenter,z+elevation(x)-elevation(center)];
  }
  const P=(x,y,z=0)=>{const [X,Y,Z]=world(x,y,z);return [480+X*scale+oblique*Y*scale,175-X*slope*scale+depth*Y*scale-Z*zScale]};
  element.setAttribute("data-world","tsapa");
  const base=group(),land=group(),rails=group(),furniture=group(),rolling=scene?.rolling||group(),roofLayer=group();
  const fore=group(),wires=group(),lamps=group(),shedRoofs=group();roofLayer.append(fore,shedRoofs,wires,lamps);
  const sceneSignals=new Map();
  const polygon=(g,ps,fill,stroke="none",w=.6)=>g.append(svg("polygon",{points:ps.map(p=>fmt(P(...p))).join(" "),fill,stroke,"stroke-width":w,"stroke-linejoin":"round"}));
  const line=(g,a,b,color,w)=>g.append(svg("line",{x1:P(...a)[0],y1:P(...a)[1],x2:P(...b)[0],y2:P(...b)[1],stroke:color,"stroke-width":w,"stroke-linecap":"round"}));
  const ground=(g,x0,y0,x1,y1,z,color,stroke="none")=>{
   const n=lineSide?Math.max(1,Math.ceil(Math.abs(x1-x0)/6)):1,xs=Array.from({length:n+1},(_,i)=>x0+(x1-x0)*i/n);
   polygon(g,[...xs.map(x=>[x,y0,z]),...xs.slice().reverse().map(x=>[x,y1,z])],color,stroke);
  };
  const [x0,x1,y0,y1]=range;
  // A physical model-board edge, instead of an abstract chart background.
  const boardX=Array.from({length:lineSide?37:2},(_,i)=>x0+(x1-x0)*i/(lineSide?36:1));
  polygon(base,[...boardX.map(x=>[x,y1,-.25]),...boardX.slice().reverse().map(x=>[x,y1,-2.6])],"#a39a83","#706955");
  polygon(base,[[x0,y0,-.25],[x0,y1,-.25],[x0,y1,-2.6],[x0,y0,-2.6]],"#7e7865","#706955");
  const palettes={"0A":["#a9b49b","#d0cfc4"],"70":["#9cab83","#c9c3ae"],"71":["#a8b298","#c8c8bb"],"72":["#aeb6a2","#c1c6c0"],"73":["#a4b0a0","#c3c9c1"],"74":["#a8b49e","#c8c7bb"],D:["#a4aa96","#bbbdb3"],N:["#a5b29b","#c5c8b9"]};
  const colors=palettes[code]||["#a8b298","#c8c8bb"];ground(base,x0,y0,x1,y1,-.25,colors[0],"#777e69");
  function box(g,x,y,w,d,h,wall,side,top,z=0){
   polygon(g,[[x,y,z],[x,y+d,z],[x,y+d,z+h],[x,y,z+h]],side,"#74776b",.45);
   polygon(g,[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],wall,"#74776b",.45);
   ground(g,x,y,x+w,y+d,z+h,top,"#74776b");
  }
  function house(x,y,w,d,h,roofColor){
   const g=group();g.setAttribute("data-house","solid");land.append(g);
   const rise=Math.min(2.4,d*.32),ridge=h+rise;
   ground(g,x+.35,y+.7,x+w+1.2,y+d+1.2,-.21,"#899282");
   // The camera sees the negative-x gable and the positive-y facade.
   // Close the gable completely; paint walls and windows before the roof.
   polygon(g,[[x,y,0],[x,y+d,0],[x,y+d,h],[x,y+d/2,ridge],[x,y,h]],"#b7b3a4","#74776b",.5);
   polygon(g,[[x,y+d,0],[x+w,y+d,0],[x+w,y+d,h],[x,y+d,h]],"#e4dfd0","#74776b",.5);
   for(let k=2;k<w-1;k+=4){const door=k>=w/2-2&&k<w/2+2;
    polygon(g,[[x+k,y+d+.025,door?0:1],[x+k+1.5,y+d+.025,door?0:1],[x+k+1.5,y+d+.025,2.35],[x+k,y+d+.025,2.35]],door?"#6e756e":"#52696d","#f1ede1",.55);
    if(h>=5)polygon(g,[[x+k,y+d+.025,h-2],[x+k+1.5,y+d+.025,h-2],[x+k+1.5,y+d+.025,h-.65],[x+k,y+d+.025,h-.65]],"#52696d","#f1ede1",.55)}
   polygon(g,[[x-.4,y-.35,h],[x+w+.4,y-.35,h],[x+w+.4,y+d/2,ridge],[x-.4,y+d/2,ridge]],"#a9aba3","#686c63",.45);
   polygon(g,[[x-.4,y+d+.35,h],[x+w+.4,y+d+.35,h],[x+w+.4,y+d/2,ridge],[x-.4,y+d/2,ridge]],roofColor,"#686c63",.5);
   line(g,[x-.4,y+d/2,ridge],[x+w+.4,y+d/2,ridge],"#666d65",.7);
   line(g,[x-.4,y+d+.35,h],[x+w+.4,y+d+.35,h],"#676d65",.65);
  }
  function tree(x,y,r=2.1){const p=P(x,y,0),a=P(x,y,3);line(land,[x,y,0],[x,y,3.5],"#74674e",Math.max(1,scale*.2));land.append(svg("ellipse",{cx:p[0]+scale*.9,cy:p[1]+scale*.1,rx:r*scale,ry:r*scale*.32,fill:"#64755b",opacity:.25}),svg("ellipse",{cx:a[0],cy:a[1],rx:r*scale,ry:r*scale*.83,fill:"#647f60",stroke:"#51694c","stroke-width":.6}),svg("ellipse",{cx:a[0]-r*scale*.27,cy:a[1]-r*scale*.25,rx:r*scale*.7,ry:r*scale*.62,fill:"#849873"}))}
  if(lineSide){
   const portals=[tunnel.start_km*1000,tunnel.end_km*1000],cuts=[x0,...portals.filter(x=>x>x0&&x<x1),x1];
   for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],under=inTunnel((a+b)/2);
    if(under){
     // Open-sided tunnel model: lining on far side, roof cut away over the train.
     ground(land,a,-8,b,8,-.18,"#777c79");
     ground(land,a,-31,b,-6,6.5,"#85877e");
     // Solid exposed terrain, not a suspended lid.
     const cut=group();cut.setAttribute("data-tunnel-cut-face","solid");land.append(cut);
     const faces=[];for(let x=a;x<b-1e-6;x+=6){const end=Math.min(b,x+6);faces.push("M"+[[x,-6,-.25],[end,-6,-.25],[end,-6,6.5],[x,-6,6.5]].map(p=>fmt(P(...p))).join("L")+"Z")}cut.append(svg("path",{d:faces.join(""),fill:"#777c73"}));
     for(const x of [a,b])polygon(cut,[[x,-31,-.25],[x,-6,-.25],[x,-6,6.5],[x,-31,6.5]],"#747970","#656c64",.45);
     ground(land,a,6,b,31,-.25,"#6b716b");
     const g=group();g.setAttribute("data-tunnel-lining","cutaway");land.append(g);
     for(let x=a;x<b-1e-6;x+=6){const end=Math.min(b,x+6);polygon(g,[[x,-5,0],[end,-5,0],[end,-5,5.8],[x,-5,5.8]],"#a0a49e","#7b827c",.45);polygon(g,[[x,-5,5.8],[end,-5,5.8],[end,-2.7,6.5],[x,-2.7,6.5]],"#b6b8b0","#858a81",.45);polygon(g,[[x,3.8,-.2],[end,3.8,-.2],[end,3.8,.65],[x,3.8,.65]],"#949b94","#636c65",.45)}
     ground(g,a,-5,b,-2.7,6.5,"#b3b7ae","#777e76");
     ground(g,a,3.8,b,5.6,.65,"#9da29a","#777e76");
    }else{
     ground(land,a,-28,b,-12,-.22,"#b5b68e");
     ground(land,a,12,b,24,-.22,"#a0ae8e");
     for(let x=Math.ceil(a/17)*17;x<b;x+=17)if(!nearby.some(s=>Math.abs(s.km*1000-x)<118)&&!yardNear.some(a=>x>=a.min-40&&x<=a.max+40))tree(x,25,1.8+(Math.floor(x/17)%3+3)%3*.35);
     for(let x=Math.ceil(a/19)*19;x<b;x+=19)if(!nearby.some(s=>Math.abs(s.km*1000-x)<118)&&!yardNear.some(a=>x>=a.min-40&&x<=a.max+40))tree(x,-16,1.6+(Math.floor(x/19)%3+3)%3*.3);
    }
   }
   for(const x of portals.filter(x=>x>=x0&&x<=x1)){
    // Section through the portal, deliberately leaving the near side and roof
    // open so the existing rolling-stock artwork remains visible.
    const g=group();g.setAttribute("data-portal",String(x));land.append(g);
    polygon(g,[[x,-7,0],[x,-3.9,0],[x,-3.9,4.8],[x,-2.4,6.2],[x,-7,6.7]],"#a7aaa1","#68716b",.7);
    line(g,[x,-3.9,0],[x,-3.9,4.8],"#626b65",1.5);line(g,[x,-3.9,4.8],[x,-2.4,6.2],"#626b65",1.5);
   }
  }
  if(!yard)for(const st of nearby){
   const code=st.id,center=st.km*1000,x0=center-106,x1=center+106,colors=palettes[code];
   ground(land,x0+1,-28,x1-1,-16,-.22,colors[1]);ground(land,x0+1,17,x1-1,24,-.21,"#b5b3a5");
   // Different model scenery for the urban, rural and coastal stations.
   const urban=["0A","71","74"].includes(code),coastal=["72","73"].includes(code);
   for(let i=0;i<(urban?6:4);i++){const n=urban?29:44,x=center-89+i*n;if(coastal&&i===0)continue;house(x,-27,urban?14+i%3*2:12+i%2*3,8,urban?5.5+i%3*1.8:3.7,i%2?"#767f7f":"#8e7567")}
   for(let i=0;i<(coastal?7:12);i++)tree(center-94+i*(coastal?29:17),28,(i%3)*.35+1.5);
   for(let i=0;i<7;i++)tree(center-90+i*29,-13,1.45);
   if(coastal){ground(land,x0+1,25,x0+35,30,-.22,"#879fa2");for(let j=0;j<4;j++)line(land,[x0+3,26+j,-.20],[x0+32,26+j,-.20],"#a7bbba",.6)}
   const roadY=20.5;for(let x=x0+5;x<x1-5;x+=12)line(land,[x,roadY,-.18],[x+5,roadY,-.18],"#e5dfc9",.8);
   ground(land,center-50,9,center+50,15,-.19,"#cfcec3");
   house(center-(urban?20:12),10,urban?40:24,6,urban?4.8:3.7,"#79877d");
   for(let i=0;i<4;i++){const x=center-35+i*21;ground(land,x,17,x+5,19.2,-.17,"#d5d4ca");box(land,x+.25,17.25,4.4,1.7,1.35,["#808d89","#c5c4b8","#ae9d88","#71858a"][i],"#687574","#a5aba3",-0.15)}
   for(let i=0;i<8;i++){const x=center-88+i*24;line(land,[x,24.7,-.2],[x,24.7,1],"#7f8479",.7);if(i<7)line(land,[x,24.7,.7],[x+24,24.7,.7],"#92968a",.6)}
  }
  for(const area of yardNear){
   const g=group();g.setAttribute("data-yard",area.id);land.append(g);
   const a=Math.max(x0,area.min),b=Math.min(x1,area.max);
   if(a<b)ground(g,a,area.y0,b,area.y1,-.19,"#b5b6ab");
   for(const t of area.site.tracks){const [x,y]=coords.get(t.id);if(x<x0-60||x>x1+60)continue;
    if(t.charger_kw){const side=y+(area.id==="D"?-1:1)*2.3;box(g,x-2,side-.55,2.2,1.1,1.7,"#87978f","#61736b","#b5c0b4");}
   }
  }
  const segments=[];
  for(const e of engine.edges.values()){const ps=edgePoints(e.a,e.b,coords,yard);if(!ps)continue;for(let i=1;i<ps.length;i++){const c=clip(ps[i-1],ps[i],range);if(c){const fullA=ps[i-1],fullB=ps[i],L=dist(fullA,fullB),lo=dist(fullA,c[0]),hi=dist(fullA,c[1]),cuts=[lo];if(lineSide)for(let j=Math.floor(lo/5+1)*5;j<hi-1e-7;j+=5)if(j-lo>1e-7)cuts.push(j);cuts.push(hi);for(let j=1;j<cuts.length;j++)if(cuts[j]-cuts[j-1]>1e-7)segments.push({a:mix(fullA,fullB,cuts[j-1]/L),b:mix(fullA,fullB,cuts[j]/L),id:e.id,e})}}}
  // Ballast, sleepers and both rails share exactly the same centreline.
  const trackPaths=new Map(),wirePaths=new Map();
  function batch(map,key,d,attrs){let p=map.get(key);if(!p){p={d:[],attrs};map.set(key,p)}p.d.push(d)}
  function batchLine(map,a,b,color,w){batch(map,color+"|"+w,"M"+fmt(P(...a))+"L"+fmt(P(...b)),{stroke:color,"stroke-width":w,fill:"none","stroke-linecap":"round"})}
  function flush(g,map){for(const p of map.values())g.append(svg("path",{...p.attrs,d:p.d.join("")}))}
  function segment(g,a,b){const L=dist(a,b);if(L<1e-7)return;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-u[1],u[0]],off=(p,d,z=0)=>[p[0]+n[0]*d,p[1]+n[1]*d,z];
   batch(trackPaths,"ballast","M"+[off(a,-1.7,-.16),off(b,-1.7,-.16),off(b,1.7,-.16),off(a,1.7,-.16)].map(p=>fmt(P(...p))).join("L")+"Z",{fill:"#8c8d82"});
   const step=scale>3?1.15:1.7;for(let s=.45;s<L;s+=step){const p=mix(a,b,s/L);batchLine(trackPaths,off(p,-1.21,-.045),off(p,1.21,-.045),"#5d5e56",Math.max(.6,scale*.20))}
   for(const d of [-railGauge/2,railGauge/2]){batchLine(trackPaths,off(a,d,0),off(b,d,0),"#424b49",Math.max(.8,scale*.16));batchLine(trackPaths,off(a,d,0),off(b,d,0),"#b9bcb5",Math.max(.35,scale*.045))}
  }
  for(const {a,b} of segments)segment(rails,a,b);flush(rails,trackPaths);
  // Coast-line pair inside the same Dariginasei premises: straight
  // through its platforms, then bending along the coast line's true
  // map heading (rel -162.6 deg) into the inter-station sections.
  // Actual coast trains are drawn on it in render() via
  // RailSharedPremises.coastAtDarigi, linked unit-for-unit.
  if(!yard&&nearby.some(st=>st.id==="0A")&&typeof RailSharedPremises!=="undefined"){
   const cx=engine.stations.get("0A").km*1000,premise={cx,yDown:-18,relDeg:-162.6,other:"coast"};
   const g=RailSharedPremises.otherLineTracks(premise,"TS-0A-XCOAST","#244ca3");
   for(const t of g.tracks)for(let i=1;i<t.points.length;i++){
    const c=clip(t.points[i-1],t.points[i],range);if(c)segment(rails,c[0],c[1]);}
   flush(rails,trackPaths);
   for(const pf of g.platforms){
    const sign=pf.edgeSide,edge=pf.y+sign*1.8,outer=edge+sign*2.4;
    box(furniture,pf.x-110,Math.min(edge,outer),220,Math.abs(outer-edge),1.05,"#b1b0a4","#a3a296","#dad9ce");
    ground(furniture,pf.x-110,Math.min(edge,edge+sign*.25),pf.x+110,Math.max(edge,edge+sign*.25),1.065,"#d3ad55");
    ground(furniture,pf.x-110,Math.min(edge+sign*.55,edge+sign*1.05),pf.x+110,Math.max(edge+sign*.55,edge+sign*1.05),1.07,"#244ca3");
   }
  }
  rails.setAttribute("data-edges",[...new Set(segments.map(s=>s.id))].join(" "));
  const contact=car.design_contact_wire_height_mm/1000,seenPoles=new Set();
  function wire(a,b){
   const L=dist(a,b);if(L<.01)return;
   batchLine(wirePaths,[...a,contact],[...b,contact],"#626c66",.65);
   batchLine(wirePaths,[...a,contact+.65],[...b,contact+.65],"#8a9288",.55);
   const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-u[1],u[0]];
   for(let d=lineSide?((8-(Math.min(a[0],b[0])%8))%8):4;d<L;d+=8){const p=mix(a,b,d/L);batchLine(wirePaths,[...p,contact],[...p,contact+.65],"#92988f",.42)}
   for(let d=lineSide?((35-(Math.min(a[0],b[0])%35))%35):5;d<L;d+=35){const p=mix(a,b,d/L),side=[p[0]-n[0]*3.3,p[1]-n[1]*3.3],key=side.map(x=>Math.round(x*2)).join("|");if(seenPoles.has(key))continue;seenPoles.add(key);
    if(lineSide&&inTunnel(p[0])){batchLine(wirePaths,[...p,contact],[...p,6.3],"#8e9891",.7);continue;}
    batchLine(wirePaths,[...side,-.12],[...side,contact+1.0],"#65736c",Math.max(.85,scale*.13));batchLine(wirePaths,[...side,contact+.85],[...p,contact+.35],"#65736c",.85);batchLine(wirePaths,[...side,contact+.2],[...p,contact+.65],"#87938b",.6);
   }
  }
  if(!yard)for(const {a,b,e} of segments){
   if(e.electrified)wire(a,b);
   else for(const st of nearby){
    const tr=st.tracks.find(t=>data.line.power.charge_islands.includes(t.id)&&(e.a===t.id||e.b===t.id));
    if(tr){const halfWire=data.line.power.isolated_island_wire_length_m/2,k=st.km*1000,c=clip(a,b,[k-halfWire,k+halfWire,range[2],range[3]]);if(c)wire(c[0],c[1])}
   }
  }
  flush(wires,wirePaths);
  if(!yard)for(const st of nearby){
   const center=st.km*1000,code=st.id;
   for(let i=0;i<st.tracks.length;i++){
    const tr=st.tracks[i],y=coords.get(tr.id)[1],sign=st.tracks.length===1?1:i===0?-1:1,edge=y+sign*st.platform_edge_from_track_center_mm/1000,outer=edge+sign*4.2,h=st.platform_height_mm/1000,a=center-tr.platform_effective_length_m/2,b=center+tr.platform_effective_length_m/2;
    const pgroup=group();pgroup.setAttribute("data-platform",tr.id);pgroup.setAttribute("data-edge-m",String(edge));pgroup.setAttribute("data-track-y",String(y));pgroup.setAttribute("data-length-m",String(b-a));pgroup.setAttribute("data-height-m",String(h));(sign>0?fore:furniture).append(pgroup);
    box(pgroup,a,Math.min(edge,outer),b-a,Math.abs(outer-edge),h,"#b1b0a4","#a3a296","#dad9ce");
    ground(pgroup,a,Math.min(edge,edge+sign*.26),b,Math.max(edge,edge+sign*.26),h+.015,"#d3ad55");
    for(let x=a+3;x<b;x+=6)line(pgroup,[x,edge+sign*.45,h+.018],[x,edge+sign*.85,h+.018],"#b6b4a6",.55);
    for(const x of [a+9,b-9]){line(pgroup,[x,outer-sign*.6,h],[x,outer-sign*.6,h+3],"#58615b",Math.max(.65,scale*.12));line(pgroup,[x,outer-sign*.6,h+3],[x,outer-sign*1.6,h+3],"#58615b",.8)}
    for(const x of [center-28,center+22]){box(pgroup,x,Math.min(outer-sign*.7,outer-sign*1.2),2.2,.5,.42,"#886f53","#756956","#a68a67",h);line(pgroup,[x+.3,outer-sign*.95,h],[x+.3,outer-sign*.95,h+.6],"#6d7469",.7)}
    if(sign<0||st.tracks.length===1){
     const canopyLength=["0A","71","74"].includes(code)?42:24,c0=center-canopyLength/2,c1=center+canopyLength/2;
     for(let x=c0+2;x<c1;x+=10)line(pgroup,[x,outer-sign*.75,h],[x,outer-sign*.75,h+2.9],"#65756b",Math.max(.7,scale*.13));
     const canopy=group();ground(canopy,c0,Math.min(outer-sign*.15,outer-sign*2.4),c1,Math.max(outer-sign*.15,outer-sign*2.4),h+3.0,"#8c9b91","#69776d");canopy.setAttribute("opacity",sign>0?".38":".92");pgroup.append(canopy);
    }
   }
  }
  for(const area of yardNear)for(const t of area.site.tracks){const [x,y]=coords.get(t.id);if(x<x0-60||x>x1+60)continue;
   if(t.role==="inspection"||t.role==="wash"){
    const [w,d]=t.role==="inspection"?area.site.inspection_shed_m:area.site.wash_shed_m,a=x-w/2,b=x+w/2,g=group();g.setAttribute("data-shed",t.id);furniture.append(g);
    ground(land,a,y-d/2,b,y+d/2,-.17,"#b8b9b0");const post=Math.min(d/2,2.65);for(let j=a;j<=b;j+=12){line(g,[j,y-post,0],[j,y-post,5],"#64726d",Math.max(.8,scale*.20));line(g,[j,y+post,0],[j,y+post,5],"#64726d",Math.max(.8,scale*.20));line(g,[j,y-d/2,5],[j,y+d/2,5],"#64726d",.8)}
    ground(shedRoofs,a,y-d/2,b,y+d/2,5.05,t.role==="inspection"?"#7e8c84":"#94a6a5");shedRoofs.setAttribute("opacity",".28");
   }
  }
  for(const [id,p] of coords){if(nodes.get(id)?.kind==="buffer"&&p[0]>=x0&&p[0]<=x1)line(furniture,[p[0],p[1]-.85,.7],[p[0],p[1]+.85,.7],"#9b5e3b",Math.max(1,scale*.32))}
  if(!yard)for(const sig of data.line.signals.filter(s=>s.km*1000>=x0&&s.km*1000<=x1)){
   const y=coords.get(sig.track||sig.node)?.[1]||0,x=sig.km*1000,sign=y<0?-1:y>0?1:sig.direction==="down"?1:-1,side=y+sign*2.25,p=P(x,side,3.4),g=group();g.setAttribute("data-signal",sig.id);
   line(g,[x,side,0],[x,side,3.4],"#646c64",Math.max(.85,scale*.14));g.append(svg("rect",{x:p[0]-2.5,y:p[1]-5,width:5,height:9,rx:1.1,fill:"#38443e"}));const lamp=svg("circle",{cx:p[0],cy:p[1]-1,r:1.65,fill:"#b54c3f"});g.append(lamp);lamps.append(g);sceneSignals.set(sig.id,lamp);
  }
  const layers=[base,land,rails,furniture,rolling,roofLayer];if(scene&&typeof element.replaceChild==="function"){for(let i=0;i<layers.length;i++)if(element.children[i]!==layers[i])element.replaceChild(layers[i],element.children[i])}else element.replaceChildren(...layers);
  scene={code,yard,coords,range,P,world,scale,zScale,rolling,roofLayer,center,sceneSignals,carGroups:scene?.carGroups||new Map(),order:scene?.order||"",edgePoints:(a,b)=>edgePoints(a,b,coords,yard)};
  applyZoom();controls();dirty=false;
 }
 function applyZoom(reset=false){const z=Number(zoom.value)||1,w=960/z,h=350/z;if(reset)pan=[480,175];pan=[Math.max(w/2,Math.min(960-w/2,pan[0])),Math.max(h/2,Math.min(350-h/2,pan[1]))];
  const c=scene&&!scene.yard?scene.P(chainage,cameraY):[480,175],o=scene&&!scene.yard?scene.P(scene.center,0):[480,175];
  element.setAttribute("viewBox",[pan[0]-w/2+c[0]-o[0],pan[1]-h/2+c[1]-o[1],w,h].map(n=>+n.toFixed(6)).join(" "));
  element.setAttribute("data-zoom",String(z));element.setAttribute("data-chainage-m",String(chainage));element.setAttribute("data-camera-y",String(cameraY));element.setAttribute("data-tunnel",scene&&!scene.yard&&inTunnel(chainage)?"yes":"no");
 }
 function modelPath(s,sc,offset,day,time){
  if(s.node&&sc.coords.has(s.node)){const p=sc.coords.get(s.node);return {p:[p[0]+offset,p[1]],u:[1,0]}}
  if(!s.a||!s.b||!Number.isFinite(s.f))return null;
  const plan=engine.plan(day).byUnit.get(s.unit),act=plan.find(a=>a.actualStart<=time&&time<a.actualEnd);
  const sourceTime=act?.start+time-act?.actualStart;
  const path=act?.kind==="run"?act.path:act?.kind==="shunt"?act.plan.find(p=>sourceTime>=p.start&&sourceTime<=p.end)?.path:null;
  if(path){const span=path.spans.find(e=>e.a===s.a&&e.b===s.b);
   if(span){const d=span.start+(span.end-span.start)*s.f+offset;
    const target=path.spans.find(e=>d<=e.end)||path.spans.at(-1),ps=sc.edgePoints(target.a,target.b);
    if(!ps)return null;return pointAt(ps,(d-target.start)/(target.end-target.start));}}
  const ps=sc.edgePoints(s.a,s.b);if(!ps)return null;const d=length(ps);if(!d)return null;return pointAt(ps,s.f+offset/d);
 }
 function attributes(el,attrs){if(typeof RailStockRenderer!=="undefined")RailStockRenderer.attributes(el,attrs);else{const last=el._railAttributes||(el._railAttributes={});for(const [k,v] of Object.entries(attrs))if(last[k]!==String(v)){el.setAttribute(k,String(v));last[k]=String(v)}}}
 function part(g,index,tag,attrs){if(!g.parts)g.parts=[];let e=g.parts[index];if(!e){e=svg(tag);g.parts[index]=e;g.append(e)}attributes(e,attrs);return e}
 function image(g,index,href,x,y,w,h,matrix){part(g,index,"image",{href,x,y,width:w,height:h,preserveAspectRatio:"none",transform:"matrix("+matrix.map(n=>n.toFixed(6)).join(" ")+")"})}
 function drawCar(g,p,u,flip,sc,panUp){
  // Orthographic projection of the extracted side and roof artwork. The side
  // artwork has its wheel tread datum at y=0, placed on the near rail.
  if(u[0]<0)u=[-u[0],-u[1]];
  let n=[-u[1],u[0]];if(n[1]<0)n=[-n[0],-n[1]];
  const P=sc.P,O=P(p[0],p[1]),A=P(p[0]+u[0],p[1]+u[1]),N=P(p[0]+n[0],p[1]+n[1]),axis=[A[0]-O[0],A[1]-O[1]],normal=[N[0]-O[0],N[1]-O[1]];
  const at=(x,y,z)=>P(p[0]+u[0]*x+n[0]*y,p[1]+u[1]*x+n[1]*y,z),w=car.width_mm/1000,L=car.length_over_couplers_mm/1000,H=car.roof_height_mm/1000;
  part(g,0,"polygon",{points:[at(-L/2,-w/2,.01),at(L/2,-w/2,.01),at(L/2,w/2,.01),at(-L/2,w/2,.01)].map(fmt).join(" "),fill:"#39483d",opacity:.19});
  const rail=at(0,railGauge/2,0),dx=flip?-axis[0]:axis[0],dy=flip?-axis[1]:axis[1];
  image(g,1,"assets/railway/klv-ev1-underframe.svg",-L/2,-1.035,L,1.035,[dx,dy,0,sc.zScale,rail[0],rail[1]]);
  const body=at(0,w/2,0);image(g,2,panUp?"assets/railway/klv-ev1-body.svg":"assets/railway/klv-ev1-body-lowered.svg",-L/2,-5,L,3.965,[dx,dy,0,sc.zScale,body[0],body[1]]);
  // The nearer end is the negative longitudinal end in this projection.
  const end=at(-car.body_length_mm/2000,0,0);image(g,3,flip?"assets/railway/klv-ev1-rear.svg":"assets/railway/klv-ev1-front.svg",-w/2,-H,w,H,[normal[0],normal[1],0,sc.zScale,end[0],end[1]]);
  const top=at(0,0,H);
  image(g,4,"assets/railway/klv-ev1-roof.svg",-L/2,-w/2,L,w,[dx,dy,normal[0],normal[1],top[0],top[1]]);
  attributes(g,{"data-pantograph":panUp?"up":"down"});
 }
 function render(day,time,states){
  followState(states);
  const code="line";
  if(dirty||!scene||scene.code!==code||(!scene.yard&&Math.abs(chainage-scene.center)>320))rebuild();
  const sc=scene,visible=[],cars=[],[x0,x1,y0,y1]=sc.range;
  applyZoom();if(!anchor||!previous||Math.floor(time*5)!==Math.floor(previous.time*5))controls();
  for(const s of states){const a=modelPath(s,sc,0,day,time);if(!a)continue;const f=engine.formations.get(s.unit),L=car.length_over_couplers_mm/1000;
   const electrifiedRun=s.kind==="run"&&Math.min(engine.stations.get(s.stationFrom).km,engine.stations.get(s.stationTo).km)>=80.2;
   const wiredStop=s.kind!=="run"&&s.kind!=="shunt"&&s.station&&engine.stations.get(s.station).km>=80.2;
   let panUp=s.kind!=="shunt"&&(electrifiedRun||wiredStop||s.charging&&!!s.station);
   if(s.station==="72"&&s.kind==="dwell"){const elapsed=time-s.actualStart;panUp=s.direction==="down"?elapsed>=60:elapsed<60}
   let seen=false;for(let i=0;i<f.carIds.length;i++){
    const offset=(i-(f.carIds.length-1)/2)*L*(a.u[0]<0?-1:1),q=modelPath(s,sc,offset,day,time);if(!q||q.p[0]<chainage-230-L/2||q.p[0]>chainage+230+L/2||q.p[1]<y0||q.p[1]>y1)continue;
    const halfBogie=(car.bogie_centres_mm[1]-car.bogie_centres_mm[0])/2000,b1=modelPath(s,sc,offset-halfBogie,day,time),b2=modelPath(s,sc,offset+halfBogie,day,time);
    if(b1&&b2){const d=dist(b1.p,b2.p);if(d>.1){q.p=mix(b1.p,b2.p,.5);q.u=[(b2.p[0]-b1.p[0])/d,(b2.p[1]-b1.p[1])/d]}}
    cars.push({id:f.carIds[i],p:q.p,u:q.u,flip:i===f.carIds.length-1,panUp,depth:sc.P(...q.p)[1]});seen=true
   }
   if(seen&&Math.abs(a.p[0]-chainage)<125)visible.push(s.unit+" "+(s.kind==="maintenance"?"検修・洗浄":s.speed<.1?(s.signalHold?"信号停止":s.charging?"充電中":s.kind==="shunt"?"入換停止":s.station?"停車中":"留置中"):(s.kind==="shunt"?"入換 ":"")+s.speed.toFixed(0)+" km/h"));
  }
  if(typeof RailSharedPremises!=="undefined"&&Math.abs(chainage-engine.stations.get("0A").km*1000)<1600){
   for(const s of RailSharedPremises.coastAtDarigi(time,day))
    for(const c of s.cars)if(Math.abs(c.p[0]-chainage)<260)
     cars.push({id:c.id,p:c.p,u:c.u,flip:false,panUp:true,depth:sc.P(...c.p)[1],coast:true});
  }
  cars.sort((a,b)=>a.depth-b.depth);
  const gs=cars.map(c=>{let g=sc.carGroups.get(c.id);if(!g){g=group();sc.carGroups.set(c.id,g);g.setAttribute("data-car",c.id)}drawCar(g,c.p,c.u,c.flip,sc,c.panUp);return g});
  const order=cars.map(c=>c.id).join("|");if(order!==sc.order){if(typeof RailStockRenderer!=="undefined")RailStockRenderer.order(sc.rolling,gs);else sc.rolling.replaceChildren(...gs);sc.order=order}
  if(sc.sceneSignals.size)for(const sig of engine.signals(day,time)){const lamp=sc.sceneSignals.get(sig.id);if(lamp)lamp.setAttribute("fill",({proceed:"#42a46b",caution:"#e0b14b",stop:"#c24c41"})[sig.aspect])}
  const label=visible.length?visible.join("　／　"):"表示範囲に車両はありません";if(readout.textContent!==label)readout.textContent=label;
  if(jump&&!sc.yard)jump.disabled=!states.some(s=>stateChainage(s)!==null);
  previous={day,time,states};
 }
 function refresh(force=false){if(force){dirty=true;pan=[480,175]}controls();if(previous)render(previous.day,previous.time,previous.states)}
 selection.addEventListener("change",()=>{stopFollow();const x=shortcut(selection.value);if(Number.isFinite(x))chooseLine(x);refresh(true)});
 function manual(x){stopFollow();chooseLine(x);refresh()}
 position?.addEventListener("input",()=>manual(Number(position.value)));
 kmInput?.addEventListener("change",()=>manual(Number(kmInput.value)*1000));
 function startFollow(id){following=id;if(follow)follow.value=id;if(previous){followState(previous.states);refresh()}}
 follow?.addEventListener("change",()=>startFollow(follow.value));
 jump?.addEventListener("click",()=>{if(!previous)return;const s=previous.states.filter(s=>stateChainage(s)!==null).sort((a,b)=>Math.abs(stateChainage(a)-chainage)-Math.abs(stateChainage(b)-chainage))[0];if(s)startFollow(s.unit)});
 {const x=shortcut(selection.value);if(Number.isFinite(x))chooseLine(x)}
 controls();
 camera?.addEventListener("change",()=>{dirty=true;pan=[480,175];if(previous)render(previous.day,previous.time,previous.states)});
 zoom.addEventListener("change",()=>applyZoom(true));
 if(typeof SceneGestures!=="undefined")SceneGestures.install(element,g=>{if(!scene)return;const old=Number(zoom.value)||1,next=SceneGestures.setZoom(zoom,old*g.scale),ratio=next/old;
  if(following&&!g.dx&&!g.dy){applyZoom();return}
  const [dx,dy]=SceneGestures.shift(element,g,ratio);
  if(!scene.yard&&(Math.abs(dx)+Math.abs(dy)>1e-8)){const O=scene.P(chainage,cameraY),A=scene.P(chainage+1,cameraY),B=scene.P(chainage,cameraY+1),ax=A[0]-O[0],ay=A[1]-O[1],bx=B[0]-O[0],by=B[1]-O[1],det=ax*by-ay*bx;if(Math.abs(det)>1e-8){stopFollow();chooseLine(chainage+(dx*by-dy*bx)/det,clamp(cameraY+(ax*dy-ay*dx)/det,-45,45));refresh()}}
  else if(scene.yard){pan=[pan[0]+dx,pan[1]+dy]}applyZoom()
 },()=>{SceneGestures.setZoom(zoom,1);applyZoom(true)});
 element.addEventListener("keydown",e=>{const delta={ArrowLeft:[-25,0],ArrowRight:[25,0],ArrowUp:[0,-25],ArrowDown:[0,25]}[e.key];if(!delta)return;if(Number(zoom.value)<=1&&delta[0]){e.preventDefault();manual(chainage+delta[0]*(e.shiftKey?20:1));return}if(Number(zoom.value)<=1)return;e.preventDefault();pan=[pan[0]+delta[0],pan[1]+delta[1]];applyZoom()});
 function animate(now){raf=null;if(!anchor||anchor.rate<=0)return;const t=Math.min(86399.999,Math.max(previous?.day===anchor.day?previous.time:0,anchor.time+Math.max(0,(now-anchor.now)/1000)*anchor.rate));render(anchor.day,t,engine.frame(anchor.day,t));raf=requestAnimationFrame(animate)}
 function stop(){anchor=null;if(raf!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=null}
 function sync(day,time,rate=0,sampledAt=performance.now(),automatic=false){if(typeof requestAnimationFrame!=="function"||rate<=0){stop();render(day,time,engine.frame(day,time));return}const continuing=automatic&&anchor&&anchor.day===day&&anchor.rate===rate;anchor={day,time,rate,now:sampledAt};if(!continuing)render(day,time,engine.frame(day,time));if(raf===null)raf=requestAnimationFrame(animate)}
 return {render,sync,stop,rebuild,edgePoints,modelPath,getScene:()=>scene};
}
const RailDiorama={create:createDiorama};
if(typeof module!=='undefined')module.exports=RailDiorama;
