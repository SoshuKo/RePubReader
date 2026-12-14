"use strict";
const assertNode=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const data=require("../js/rail-operation-data.js");
const engine=require("../js/rail-dispatch.js").create(require("../js/rail-operation.js").create(data),data);
function assert(v,msg){assertNode.ok(v,msg)}
function test(engine,data,modelSource,viewSource,assert){
 class El{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent="";this.hidden=false;this.value="";this.handlers={}}setAttribute(k,v){assert(!/NaN|Infinity/.test(String(v)),"Non-finite attribute "+k);this.attrs[k]=String(v)}append(...a){assert(a.every(v=>v!==null&&v!==undefined),"DOM child");this.children.push(...a)}replaceChildren(...a){this.children=[];this.append(...a)}addEventListener(k,f){this.handlers[k]=f}}
 const ids=["railOperation","railOperationOpen","railOperationDay","railOperationDelay","railOperationStatus","railOperationRows","railOperationRoute","railOperationYardD","railOperationYardN","railDiorama","railDioramaScene","railDioramaZoom","railDioramaReadout","railDioramaCamera","railBlockView","railBlockSummary","railDioramaPosition","railDioramaPositionLabel","railDioramaPositionPanel","railDioramaJump","railDioramaFollow","railDioramaKm"];
 const els=new Map(ids.map(id=>[id,new El(id)]));els.get("railDioramaScene").value="71";els.get("railDioramaZoom").value="1";els.get("railDioramaCamera").value="oblique";
 const document={getElementById:id=>els.get(id),createElement:t=>new El(t),createElementNS:(_,t)=>new El(t)};
 let now=1000,rafId=0;const callbacks=new Map(),raf=f=>{callbacks.set(++rafId,f);return rafId},cancel=id=>callbacks.delete(id),perf={now:()=>now};
 const model=new Function("document","requestAnimationFrame","cancelAnimationFrame","performance",modelSource+"\nreturn RailDiorama;")(document,raf,cancel,perf);
 const view=new Function("document","RailOperationData","RailDiorama",viewSource+"\nreturn RailOperationView;")(document,data,model);
 const ui=view.mount(engine,()=>{},()=>{},()=>{});const find=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>find(c,tag))];let renders=0;
 for(const delay of [0,20]){engine.setDelay(delay);for(const code of ["0A","70","71","72","73","74","D","N"]){els.get("railDioramaScene").value=code;els.get("railDioramaScene").handlers.change();for(const [day,min] of [[0,0],[0,338],[0,358],[0,382],[0,398.5],[0,401],[0,408],[0,418],[0,435],[0,555],[0,615],[0,645],[0,1410],[3,1420]]){ui.reset();ui.render(day,min*60,true,true);renders++;assert(els.get("railDiorama").children.length===6,"Scene layers");assert(els.get("railDioramaReadout").textContent.length>0,"readout")}}}
 engine.setDelay(0);els.get("railDioramaScene").value="71";els.get("railDioramaScene").handlers.change();ui.reset();ui.render(0,400*60,true,true);const images=find(els.get("railDiorama"),"image");assert(images.length===16,"Two 2-car trains x four source textures; got "+images.length);
 for(const name of ["body","underframe","roof","front","rear"])assert(images.some(e=>e.attrs.href.endsWith("klv-ev1-"+name+".svg")),"Missing "+name);
 ui.render(0,400*60+.1,true,true);assert(find(els.get("railDiorama"),"image")[0]===images[0],"Stable vehicle artwork");
 const models=find(els.get("railDiorama"),"g").filter(e=>e.attrs["data-platform"]);assert(models.length===2,"Kirago physical platforms");for(const p of models){assert(Math.abs(Math.abs(+p.attrs["data-edge-m"]-+p.attrs["data-track-y"])-1.525)<1e-8,"Platform clearance");assert(+p.attrs["data-length-m"]===90&&+p.attrs["data-height-m"]===1.05,"Platform dimensions")}
 let physicalCount=0;
 for(const st of data.line.stations){els.get("railDioramaScene").value=st.id;els.get("railDioramaScene").handlers.change();ui.reset();ui.render(0,400*60,true,true);
  const groups=find(els.get("railDiorama"),"g").filter(e=>e.attrs["data-platform"]);assert(groups.length===st.tracks.length,"Physical platform count "+st.id);physicalCount+=groups.length;
  for(const p of groups){assert(Math.abs(Math.abs(+p.attrs["data-edge-m"]-+p.attrs["data-track-y"])-st.platform_edge_from_track_center_mm/1000)<1e-8,"Platform edge "+st.id);assert(+p.attrs["data-length-m"]===st.platform_length_m&&+p.attrs["data-height-m"]===st.platform_height_mm/1000,"Platform size "+st.id)}
 }
 assert(physicalCount===9,"All nine physical platforms");
 els.get("railDioramaScene").value="70";els.get("railDioramaScene").handlers.change();ui.reset();ui.render(0,382*60+30,true,true);
 assert(find(els.get("railDiorama"),"g").some(e=>e.attrs["data-pantograph"]==="down"),"Battery station pantograph down");
 els.get("railDioramaScene").value="71";els.get("railDioramaScene").handlers.change();ui.reset();ui.render(0,400*60,true,true);
 assert(find(els.get("railDiorama"),"g").filter(e=>e.attrs["data-pantograph"]==="up").length===4,"Charging island pantographs up");
 const signal=id=>find(els.get("railDiorama"),"g").find(e=>e.attrs["data-signal"]===id).children.find(e=>e.tag==="circle");
 assert(signal("71-P2-U-EXIT").attrs.fill==="#c24c41","Station signal stop");
 ui.render(0,408*60,true,true);assert(signal("71-P2-U-EXIT").attrs.fill==="#42a46b","Station signal proceed");
 ui.reset();ui.render(0,400*60,true,true);
 const route=els.get("railOperationRoute"),paths=find(route,"polyline").filter(e=>e.attrs.class==="op-track").map(e=>e.attrs.points.split(" ").map(p=>p.split(",").map(Number)));
 const platforms=find(route,"rect").filter(e=>e.attrs.class==="op-platform");assert(platforms.length===9,"Platform count");
 for(const p of platforms){const x=+p.attrs.x+25,y0=+p.attrs.y,ys=[y0-10,y0+16];for(const side of [-1,1])assert(paths.some(ps=>ps.slice(1).some((b,i)=>{const a=ps[i];return ys.includes(a[1])&&a[1]===b[1]&&Math.min(a[0],b[0])<=x+side*25&&Math.max(a[0],b[0])>=x+side*25})),"Platform end not parallel "+JSON.stringify(p.attrs))}
 els.get("railDioramaZoom").value="2.5";els.get("railDioramaZoom").handlers.change();assert(els.get("railDiorama").attrs.viewBox.split(" ").slice(2).join(" ")==="384 140","Zoom");
 els.get("railDioramaCamera").value="overhead";els.get("railDioramaCamera").handlers.change();assert(find(els.get("railDiorama"),"image").length===16,"Camera change");const beforePan=+els.get("railDiorama").attrs.viewBox.split(" ")[0];els.get("railDiorama").handlers.keydown({key:"ArrowRight",preventDefault(){}});assert(Math.abs(+els.get("railDiorama").attrs.viewBox.split(" ")[0]-beforePan-25)<1e-6,"Pan");
 ui.render(0,408*60+2,true,true,1);assert(callbacks.size===1,"Animation scheduled");const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);now+=45;fn(now);assert(callbacks.size===1,"Animation continues");ui.render(0,408*60+2,true,true,0);assert(callbacks.size===0,"Pause stops animation");ui.render(0,408*60+2,true,true,10);assert(callbacks.size===1,"Animation resumes");ui.render(0,408*60+2,false,false,0);assert(callbacks.size===0,"Hidden stops animation");
 engine.setDelay(120);els.get("railDioramaScene").value="B01";els.get("railDioramaScene").handlers.change();ui.reset();ui.render(0,21800,true,true);
 assert(find(els.get("railDiorama"),"image").length===8,"Stopped two-car train");
 assert(els.get("railDioramaReadout").textContent.includes("信号停止"),"Hold caption");
 const blockSig=()=>find(els.get("railDiorama"),"g").find(e=>e.attrs["data-signal"]==="0A-E-B01-D").children.find(e=>e.tag==="circle");
 assert(blockSig().attrs.fill==="#c24c41","Block signal red");ui.render(0,21888,true,true);assert(blockSig().attrs.fill==="#42a46b","Block signal green");
 const lamps=find(els.get("railBlockView"),"circle");assert(lamps.length===66,"All signals on strip");assert(new Set(lamps.map(e=>e.attrs.cx+"|"+e.attrs.cy)).size===66,"Distinct signal positions");
 assert(els.get("railBlockSummary").textContent.includes("29"),"Block summary");
 let intervalRenders=0;
 engine.setDelay(0);els.get("railDioramaZoom").value="1";els.get("railDioramaCamera").value="oblique";
 const place=els.get("railDioramaScene"),slider=els.get("railDioramaPosition"),scene=els.get("railDiorama"),follow=els.get("railDioramaFollow");
 place.value="line";place.handlers.change();assert(!els.get("railDioramaPositionPanel").hidden&&+slider.min< -800&&+slider.max>103900,"Full line bounds");
 const go=x=>{slider.value=String(x);slider.handlers.input();assert(+scene.attrs["data-chainage-m"]===x&&scene.attrs["data-world"]==="tsapa"&&place.value==="line","Continuous chainage "+x);intervalRenders++};
 for(const st of data.line.stations){const km=st.km*1000;for(const d of [-300,-100,-40,0,40,100,300]){const x=Math.max(0,Math.min(103300,km+d));go(x);if(d===0)assert(find(scene,"g").filter(g=>g.attrs["data-platform"]).length===st.tracks.length,"Station is in same world")}}
 for(const x of [80550,80600,80650,84300,88550,88600,88650]){go(x);assert(scene.attrs["data-tunnel"]===(x>=80600&&x<88600?"yes":"no"),"Tunnel continuity "+x)}
 go(84300);assert(find(scene,"g").some(g=>g.attrs["data-tunnel-cut-face"]==="solid"),"Tunnel cutaway");for(const x of [80600,88600]){go(x);assert(find(scene,"g").some(g=>g.attrs["data-portal"]===String(x)),"Portal "+x)}
 go(Math.round(engine.frame(0,366*60).find(s=>s.unit==="EV01").km*1000));ui.reset();ui.render(0,366*60,true,true);assert(!els.get("railDioramaJump").disabled,"Train follow available");els.get("railDioramaJump").handlers.click();assert(find(scene,"image").length>=8&&follow.value==="EV01","Jump to actual train");
 let steps=0,seenStations=new Set(),seenTunnel=false,previousImage=null,previousX=-1;
 for(let t=21600;t<26100;t+=15){ui.render(0,t,true,true);const state=engine.frame(0,t).find(s=>s.unit==="EV01");assert(Number.isFinite(state.km),"Passenger state km");const x=+scene.attrs["data-chainage-m"];assert(Math.abs(x-state.km*1000)<1e-5&&x>=previousX-1e-5&&place.value==="line","Train camera continuity "+t);previousX=x;
  const artwork=find(scene,"image");assert(artwork.length>=8,"Train stays visible "+t);if(previousImage)assert(artwork.includes(previousImage),"Same train SVG across rebase "+t);previousImage=artwork.find(e=>e===previousImage)||artwork[0];if(state.station)seenStations.add(state.station);if(scene.attrs["data-tunnel"]==="yes")seenTunnel=true;steps++;
 }
 assert(seenStations.has("70")&&seenStations.has("71")&&seenStations.has("72")&&seenStations.has("73")&&seenTunnel,"Through intermediate stations and tunnel");
 let upSteps=0,upX=Infinity;follow.value="EV02";follow.handlers.change();
 for(let t=372*60;t<448*60;t+=30){ui.render(0,t,true,true);const state=engine.frame(0,t).find(s=>s.unit==="EV02"),x=+scene.attrs["data-chainage-m"];assert(Math.abs(x-state.km*1000)<1e-5&&x<=upX+1e-5,"Up train camera continuity");upX=x;upSteps++}
 go(65900);assert(follow.value==="","Manual camera releases follow");
 const kmEntry=els.get("railDioramaKm");kmEntry.value="80.200";kmEntry.handlers.change();assert(+scene.attrs["data-chainage-m"]===80200,"Exact km input");
 place.value="D";place.handlers.change();assert(!els.get("railDioramaPositionPanel").hidden&&+scene.attrs["data-chainage-m"]<0&&scene.attrs["data-world"]==="tsapa","Depot integrated");place.value="71";place.handlers.change();assert(!els.get("railDioramaPositionPanel").hidden&&find(scene,"g").filter(g=>g.attrs["data-house"]==="solid").length>=5,"Station shortcut in same world");
 let yardSteps=0,connected=0;
 const edgeSet=()=>new Set(scene.children[2].attrs["data-edges"].split(" "));
 for(const [x,platform,site,interfaceNode] of [[-200,"0A-P3","D","0A-DI"],[103500,"74-P2","N","74-YI"]]){
  go(x);const e=edgeSet(),matches=(a,b)=>[...engine.edges.values()].some(v=>e.has(v.id)&&((v.a===a&&v.b===b)||(v.a===b&&v.b===a)));
  assert(matches(platform,interfaceNode)&&matches(interfaceNode,site+"-J"),"Physical connected lead "+site);
  assert(find(scene,"g").some(g=>g.attrs["data-platform"]===platform),"Station and lead in same world "+site);connected++;
 }
 const yardCases=[[0,335,345,"EV01"],[0,347,357,"EV02"],[0,540,550,"EV03"],[0,610,620,"EV03"],[0,640,650,"EV03"],[0,780,790,"EV04"],[0,850,860,"EV04"],[0,880,890,"EV04"],[0,1400,1410,"EV01"],[0,1413,1423,"EV02"]];
 for(const [day,start,end,id] of yardCases){follow.value=id;follow.handlers.change();let prev=null,prevX=null,prevY=null;
  for(let t=start*60-5;t<=end*60+5;t+=5){ui.render(day,t,true,true);const st=engine.frame(day,t).find(s=>s.unit===id),x=+scene.attrs["data-chainage-m"],y=+scene.attrs["data-camera-y"];
   assert(place.value==="line"&&scene.attrs["data-world"]==="tsapa"&&!els.get("railDioramaPositionPanel").hidden,"Same world throughout shunt");
   assert(Number.isFinite(x)&&Number.isFinite(y),"Yard camera");
   if(prevX!==null)assert(Math.hypot(x-prevX,y-prevY)<=22,"Discontinuous yard camera "+id+" "+t+" "+x+" "+prevX);
   prevX=x;prevY=y;
   const carIds=engine.formations.get(id).carIds,groups=find(scene,"g").filter(g=>carIds.includes(g.attrs["data-car"])),images=groups.flatMap(g=>find(g,"image"));assert(groups.length===2&&images.length===8,"Yard train visible "+id+" "+t);
   if(prev)assert(images.includes(prev),"Yard artwork retained "+id+" "+t);
   if(!prev){if(st.kind==="shunt"||!st.station)assert(groups.every(g=>g.attrs["data-pantograph"]==="down"),"Yard pantograph lowered");prev=images.find(e=>e===prev)||images[0];}
   // At each action boundary the camera continues following the same ID.
   assert(follow.value===id&&st,"Yard follow ID");yardSteps++;
  }
 }
 return {yardSteps,connected,intervalRenders,followSteps:steps,upSteps,seenStations:[...seenStations],seenTunnel,renders,locations:9,scenarios:3,blockSignals:lamps.length,platforms:platforms.length,textureImages:images.length,physicalPlatforms:physicalCount,pantographs:true,signalAspects:true,zoom:true,animation:true,stableAssets:true};
}
console.log(test(engine,data,fs.readFileSync(path.join(__dirname,"../js/rail-diorama.js"),"utf8"),fs.readFileSync(path.join(__dirname,"../js/rail-operation-view.js"),"utf8"),assert));
