"use strict";
const RailOperationView = {
 mount(engine, onDay, onOpen, onScenario) {
  const byId=id=>document.getElementById(id);
  const panel=byId("railOperation"),open=byId("railOperationOpen"),day=byId("railOperationDay");
  const status=byId("railOperationStatus"),body=byId("railOperationRows"),delay=byId("railOperationDelay"),blockView=byId("railBlockView"),blockSummary=byId("railBlockSummary");
  const NS="http://www.w3.org/2000/svg";
  const svg=(tag,attrs={},text="")=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;return el;};
  const codes=["0A","70","71","72","73","74"];
  const xs=[90,240,400,550,685,825];
  const xbreak=[[0,90],[.25,126],[39.6,240],[65.65,364],[65.9,400],[66.15,436],[80.2,550],[89,685],[103.05,789],[103.3,825]];
  function chainX(k){if(k<=0)return 90+k*120;if(k>=103.3)return 825+(k-103.3)*120;for(let i=1;i<xbreak.length;i++)if(k<=xbreak[i][0]){const [a,x]=xbreak[i-1],[b,y]=xbreak[i];return x+(y-x)*(k-a)/(b-a);}return 825}
  function lineCoords(){
   const m=new Map();
   for(const n of engine.nodes.values()){if(!Number.isFinite(n.km))continue;let y=88;const tr=engine.tracks.get(n.id);if(tr?.station&&engine.stations.get(tr.station).tracks.length>1)y=tr.number===engine.stations.get(tr.station).tracks[0].number?68:108;
    if(n.id==="0A-DI")y=68;if(n.id==="0A-P4-B")y=108;
    if(n.id==="74-YI")y=108;if(n.id==="74-P1-B")y=68;
    m.set(n.id,[chainX(n.km),y]);
   }
   // The platform and branch offsets are schematic, not geographic coordinates.
   for(const [id,xy] of [["0A-DI",[36,68]],["0A-P4-B",[54,108]],["74-YI",[879,108]],["74-P1-B",[863,68]]])if(engine.nodes.has(id))m.set(id,xy);
   return m;
  }
  function yardCoords(siteId){
   const s=RailOperationData.operations.sites[siteId],m=new Map(),root=siteId+"-J",head=siteId+"-H";
   m.set(s.platform,[32,22]);m.set(s.interface,[96,22]);m.set(root,[166,22]);m.set(head,[260,22]);m.set(head+"-B",[300,22]);
   for(let i=0;i<s.tracks.length;i++){const y=61+i*29,x=166+(i+1)*19,id=s.tracks[i].id;m.set(siteId+"-J"+(i+1),[x,y]);m.set(id,[385,y]);m.set(id+"-B",[439,y]);}
   return m;
  }
  function edgePoints(aId,bId,coords){
   const a=coords.get(aId),b=coords.get(bId);if(!a||!b)return null;
   const dx=b[0]-a[0],d=Math.abs(dx),sign=Math.sign(dx);
   if(!d||a[1]===b[1])return [a,b];
   const pts=[a],both=engine.tracks.has(aId)&&engine.tracks.has(bId),stub=Math.min(27,d*(both?.42:.78));
   if(engine.tracks.has(aId))pts.push([a[0]+sign*stub,a[1]]);
   if(engine.tracks.has(bId))pts.push([b[0]-sign*stub,b[1]]);
   pts.push(b);return pts;
  }
  function edgeLine(e,coords,attrs={}){const pts=edgePoints(e.a,e.b,coords);return pts?svg("polyline",{points:pts.map(p=>p.join(",")).join(" "),...attrs}):null;}
  function along(pts,f){const lengths=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]));let d=lengths.reduce((s,n)=>s+n,0)*f;for(let i=0;i<lengths.length;i++){if(d<=lengths[i]||i===lengths.length-1){const a=pts[i],b=pts[i+1],t=lengths[i]?d/lengths[i]:0;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}d-=lengths[i]}return pts[0];}
  function baseDiagram(element,coords,isLine,siteId){
   const g=svg("g"),overlay=svg("g"),markers=svg("g"),signalLayer=svg("g"),shown=new Map();
   element.replaceChildren(svg("title",{},isLine?"ツァパ線の配線と列車位置":RailOperationData.operations.sites[siteId].name+"の配線と車両位置"),g,overlay,signalLayer,markers);
   if(isLine){codes.forEach((code,i)=>{const s=engine.stations.get(code),x=xs[i];g.append(svg("text",{x,y:21,"text-anchor":"middle",class:"op-station"},s.name),svg("text",{x,y:38,"text-anchor":"middle",class:"op-small"},s.km.toFixed(1)+" km"));for(const tr of s.tracks){const [px,py]=coords.get(tr.id);const dy=s.tracks.length===1?10:tr.number===s.tracks[0].number?-16:10;g.append(svg("rect",{x:px-25,y:py+dy,width:50,height:6,class:"op-platform"}),svg("text",{x:px+30,y:py+dy+6,class:"op-small"},String(tr.number)));if(tr.charging)g.append(svg("line",{x1:px-24,x2:px+24,y1:py-4,y2:py-4,class:"op-wire"}))}});}
   else{const s=RailOperationData.operations.sites[siteId];g.append(svg("text",{x:9,y:11,class:"op-small"},"駅"),svg("text",{x:225,y:13,class:"op-small"},"引上線"));for(const tr of s.tracks){const p=coords.get(tr.id);if(tr.role==="inspection"||tr.role==="wash")g.append(svg("rect",{x:338,y:p[1]-11,width:94,height:22,class:"op-shed"}));g.append(svg("text",{x:446,y:p[1]+4,class:"op-small"},tr.id.replace(siteId+"-","")));if(tr.charger_kw)g.append(svg("line",{x1:345,x2:425,y1:p[1]-4,y2:p[1]-4,class:"op-wire"}));}}
   for(const e of engine.edges.values()){const ln=edgeLine(e,coords,{class:"op-track"});if(!ln)continue;shown.set(e.id,e);g.append(ln);if(e.electrified&&isLine){const wire=edgeLine(e,coords,{class:"op-wire",transform:"translate(0 -4)"});g.append(wire)}}
   for(const [id,p] of coords)if(engine.nodes.get(id)?.kind==="buffer"){g.append(svg("line",{x1:p[0],x2:p[0],y1:p[1]-5,y2:p[1]+5,class:"op-buffer"}))}
   return {coords,shown,overlay,markers,signalLayer};
  }
  const route=baseDiagram(byId("railOperationRoute"),lineCoords(),true);
  const depots=["D","N"].map(id=>baseDiagram(byId("railOperationYard"+id),yardCoords(id),false,id));
  const diorama=RailDiorama.create(engine,RailOperationData,byId("railDiorama"),byId("railDioramaScene"),byId("railDioramaZoom"),byId("railDioramaReadout"),byId("railDioramaCamera"),byId("railDioramaPosition"),byId("railDioramaPositionLabel"),byId("railDioramaPositionPanel"),byId("railDioramaJump"),byId("railDioramaFollow"),byId("railDioramaKm"));
  function markerPosition(s,coords){
   if(s.node&&coords.has(s.node))return coords.get(s.node);
   const pts=edgePoints(s.a,s.b,coords);if(!pts||!Number.isFinite(s.f))return null;return along(pts,s.f);
  }
  function updateDiagram(diagram,states,isLine){
   const occ=new Set(states.flatMap(s=>s.occupied)),reserved=new Set(states.flatMap(s=>s.reserved||[]));const paths=[];
   for(const id of reserved){const e=diagram.shown.get(id);if(e&&!occ.has(id))paths.push(edgeLine(e,diagram.coords,{class:"op-reserved"}));}
   for(const id of occ){const e=diagram.shown.get(id);if(e)paths.push(edgeLine(e,diagram.coords,{class:"op-occupied"}));}
   diagram.overlay.replaceChildren(...paths);const ms=[];
   for(const s of states){const p=markerPosition(s,diagram.coords);if(!p)continue;const [x,y]=p;const g=svg("g",{transform:"translate("+x+" "+y+")"});
    const width=isLine?28:29,n=engine.formations.get(s.unit).carIds.length,cw=width/n;for(let i=0;i<n;i++){g.append(svg("image",{href:"assets/railway/klv-ev1-roof.svg",x:-width/2+i*cw,y:-3.2,width:cw-.4,height:6.4,preserveAspectRatio:"none",transform:i===n-1?"rotate(180 "+(-width/2+i*cw+cw/2)+" 0)":""}));}g.append(svg("text",{x:0,y:isLine?-9:-8,"text-anchor":"middle",class:"op-unit"},s.unit));ms.push(g);
   }diagram.markers.replaceChildren(...ms);
  }
  // A distance-proportional signal strip avoids overcrowding the station diagram.
  const blockItems=new Map(),signalItems=new Map();
  const aspectLabel={stop:"停止",caution:"注意",proceed:"進行"};
  const xkm=km=>52+km/103.3*832;
  if(blockView){
   const background=svg("g"),blocks=svg("g"),signals=svg("g");
   blockView.replaceChildren(svg("title",{},"ツァパ線閉塞・信号現示"),background,blocks,signals);
   for(const [y,label] of [[44,"下り"],[97,"上り"]])background.append(svg("text",{x:8,y:y+4,class:"op-small"},label));
   for(const st of engine.stations.values()){const x=xkm(st.km);background.append(svg("line",{x1:x,x2:x,y1:23,y2:112,class:"op-block-guide"}),svg("text",{x,y:15,"text-anchor":st.km===0?"start":st.km===103.3?"end":"middle",class:"op-small"},st.name))}
   for(const b of engine.blocks(0,0)){const x=xkm(Math.min(b.km0,b.km1)),w=Math.max(.7,Math.abs(xkm(b.km1)-xkm(b.km0))),r=svg("rect",{x,y:63,width:w,height:15,class:"op-block-free"}),title=svg("title",{},b.id);r.append(title);blocks.append(r);blockItems.set(b.id,{r,title})}
   const lanes={down:[-Infinity,-Infinity,-Infinity,-Infinity],up:[-Infinity,-Infinity,-Infinity,-Infinity]};
   for(const sig of engine.signals(0,0).sort((a,b)=>a.km-b.km||a.id.localeCompare(b.id))){
    const dir=sig.direction==="down",x=xkm(sig.km),row=lanes[sig.direction],lane=row.findIndex(last=>x-last>=7);
    if(lane<0)throw Error("Signal strip lane capacity");row[lane]=x;
    const y=dir?50-lane*8:92+lane*8,g=svg("g"),lamp=svg("circle",{cx:x,cy:y,r:2.7,class:"op-signal op-stop"}),title=svg("title",{},sig.id);
    g.append(title,lamp);signals.append(g);signalItems.set(sig.id,{lamp,title})
   }
  }
  function updateBlocks(day,seconds,signalStates){
   if(!blockView)return;const bs=engine.blocks(day,seconds);
   for(const b of bs){const p=blockItems.get(b.id);p.r.setAttribute("class","op-block-"+b.state);p.title.textContent=b.km0.toFixed(3)+"–"+b.km1.toFixed(3)+" km　"+({free:"空き",reserved:"予約",occupied:"占有"}[b.state])+(b.unit?" "+b.unit:"")}
   for(const sig of signalStates){const p=signalItems.get(sig.id);p.lamp.setAttribute("class","op-signal op-"+sig.aspect);p.title.textContent=sig.id+" "+aspectLabel[sig.aspect]+(sig.unit?" "+sig.unit:"")}
   const counts=Object.fromEntries(["stop","caution","proceed"].map(a=>[a,signalStates.filter(s=>s.aspect===a).length]));
   blockSummary.textContent="閉塞用線路区間 "+bs.length+"　占有 "+bs.filter(b=>b.state==="occupied").length+"　予約 "+bs.filter(b=>b.state==="reserved").length+"　｜　信号 "+signalStates.length+"（停止 "+counts.stop+"・注意 "+counts.caution+"・進行 "+counts.proceed+"）";
  }
  function trackName(id){if(!id)return "—";const tr=engine.tracks.get(id);if(tr?.station)return engine.stations.get(tr.station).name+" "+tr.number+"番線";const site=id.startsWith("D-")?"D":id.startsWith("N-")?"N":null;if(site){const suffix=id.split("-").slice(1).join("-"),role=tr?.role==="inspection"?"検修線":tr?.role==="wash"?"洗浄線":tr?.role==="storage"?"留置線":"構内";return (site==="D"?"ダリギナセイ":"ノゴー")+" "+role+" "+suffix}return id;}
  function stateText(s){if(s.waitReason)return s.waitReason;if(s.kind==="run")return "営業運転";if(s.kind==="dwell")return "停車";if(s.kind==="shunt")return s.speed>.1?"入換":"入換停止";if(s.kind==="maintenance")return s.from.endsWith("W1")?"洗浄":"検修";return s.track?"折返し・待機":"留置"}
  function locText(s){if(s.kind==="run")return engine.stations.get(s.stationFrom).name+" → "+engine.stations.get(s.stationTo).name;if(s.kind==="shunt")return trackName(s.from)+" → "+trackName(s.to);return trackName(s.track||s.node||s.from)}
  const rows=new Map();
  for(const [id] of engine.formations){const tr=document.createElement("tr"),th=document.createElement("th");th.scope="row";th.textContent=id;tr.append(th);const cells=Array.from({length:5},()=>document.createElement("td"));tr.append(...cells);body.append(tr);rows.set(id,cells);}
  let last="";
  open?.addEventListener("click",onOpen);
  day.addEventListener("change",()=>onDay(Number(day.value)));
  delay.addEventListener("change",()=>{try{engine.setDelay(Number(delay.value));last="";onScenario()}catch(error){delay.value=String(engine.getDelay());console.error(error);status.textContent="運行条件を変更できませんでした。"}});
  function render(dayIndex,seconds,visible,isRail,rate=0,sampledAt,automatic=false){
   if(open)open.hidden=!isRail;panel.hidden=!visible;day.value=String(dayIndex);
   if(!visible){diorama.stop();return;}diorama.sync(dayIndex,seconds,rate,sampledAt,automatic);const key=dayIndex+"|"+engine.getDelay()+"|"+Math.floor(seconds*2);if(key===last)return;last=key;
   const states=engine.frame(dayIndex,seconds);updateDiagram(route,states,true);for(const d of depots)updateDiagram(d,states,false);
   const signalStates=engine.signals(dayIndex,seconds);updateBlocks(dayIndex,seconds,signalStates);
   const lamps=[];for(const sig of signalStates.filter(s=>s.kind==="departure")){const p=route.coords.get(sig.track);if(!p)continue;const dir=sig.direction==="down"?1:-1,x=p[0]+dir*27,y=p[1]-9;const g=svg("g");g.append(svg("title",{},sig.id+" "+aspectLabel[sig.aspect]),svg("line",{x1:x,y1:y,x2:x,y2:y+8,class:"op-signal-mast"}),svg("circle",{cx:x,cy:y,r:4,class:"op-signal op-"+sig.aspect}));lamps.push(g)}route.signalLayer.replaceChildren(...lamps);
   for(const s of states){const values=[stateText(s),locText(s),s.speed.toFixed(1)+" km/h",s.soc===null?"—":s.soc.toFixed(1)+" %",[(s.delaySeconds>0?"+"+Math.floor(s.delaySeconds/60)+"分":""),s.charging?"充電中":""].filter(Boolean).join("　")||"—"];rows.get(s.unit).forEach((el,i)=>{if(el.textContent!==values[i])el.textContent=values[i]});}
   const lock=key=>{const ds=[...new Set(states.filter(s=>s.locks.includes(key)).map(s=>s.direction))];return ds.length===0?"空き":ds.length===1?(ds[0]==="down"?"下り鎖錠":"上り鎖錠"):"方向競合"};
   const count=states.filter(s=>s.kind==="run"||s.kind==="dwell").length;
   status.textContent="営業列車 "+count+"本　｜　ダリギナセイ―キラゴー "+lock("A")+"　｜　キラゴー―ノゴー "+lock("B");
  }
  return {render,focus:diorama.focus,location:diorama.location,sceneViewport:diorama.sceneViewport,
  preview:(day,t)=>diorama.sync(day,t,0),setWorldView:diorama.setWorldView,navState(){
   const {x,zoom}=diorama.location(),maxMeters=Math.round(RailOperationData.line.length_km*1000);
   return {main:x>=0&&x<=maxMeters,meters:x,maxMeters,zoom,lineLabel:"ツァパ線"};
  },selectPlace(code){const s=byId("railDioramaScene");s.value=code;s.dispatchEvent(new Event("change"));},reset(){last="";}};
 }
};
