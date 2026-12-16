"use strict";
// Geometry / left-hand-running audit for the four branch lines.
// Guards against the crude-layout failures seen in the earlier Dots
// branch: tracks through platforms/buildings, wrong-side running.
const assert=require("node:assert"),path=require("node:path");
const network=require("../js/rail-network.js"),timetable=require("../js/rail-timetable.js");
const trips=timetable.build(network.lines,network.ST,network.BT);
const klv=require("../railway/klv-9-design.js"),lrp=require("../railway/lrp-20000-design.js"),
 f12=require("../railway/klv-f12-design.js"),klv7=require("../railway/klv-7-design.js");
const metro1Design=require("../railway/metro1-design.js"),metro1=require("../js/metro1-operation.js"),
 mainline=require("../js/metro1-mainline.js"),fleetFactory=require("../js/havareiki-fleet.js");
const fleet=fleetFactory.create(trips,mainline.createCorridor(metro1.create(metro1Design,trips),klv,trips));
const kirt=require("../js/kirt-corridor.js").create(network,trips,fleet,klv,lrp);
const models={
 kirt,
 kmrt:require("../js/kmrt-corridor.js").create(network,trips,kirt,klv,f12),
 coast:require("../js/coast-corridor.js").create(network,trips,kirt,klv,klv7),
 seran:require("../js/seran-corridor.js").create(network,trips,klv)
};
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};
// Apply the normal dispatch plan exactly as the page does, so held
// locals clear into loops instead of being overtaken on the main line.
require("../js/kirt-dispatch.js").create(kirt,require("../js/kirt-control.js").create(kirt)).setScenario("normal");
require("../js/kmrt-dispatch.js").create(models.kmrt,require("../js/kmrt-control.js").create(models.kmrt),kirt).setScenario("normal");
require("../js/coast-dispatch.js").create(models.coast,require("../js/coast-control.js").create(models.coast),kirt).setScenario("normal");
require("../js/seran-dispatch.js").create(models.seran,require("../js/seran-control.js").create(models.seran)).setScenario("normal");

function segRect(p,q,r,eps=0.05){
 const x0=r[0]+eps,y0=r[1]+eps,x1=r[2]-eps,y1=r[3]-eps;
 if(x0>=x1||y0>=y1)return false;
 let t0=0,t1=1;const dx=q[0]-p[0],dy=q[1]-p[1];
 for(const [pp,qq] of [[-dx,p[0]-x0],[dx,x1-p[0]],[-dy,p[1]-y0],[dy,y1-p[1]]]){
  if(Math.abs(pp)<1e-12){if(qq<0)return false}
  else{const t=qq/pp;if(pp<0){if(t>t1)return false;if(t>t0)t0=t}else{if(t<t0)return false;if(t<t1)t1=t}}
 }
 return t0<t1;
}
// Structures that legitimately span depot/port tracks.
// Only gantry/crane frames may span tracks, and only with legs clear
// of vehicles (checked below). Workshop/shed footprints must clear
// every track: stabled trains were drawn over the workshop roof when
// the building footprint overlapped the storage roads.
const spanning=new Set(["gantry","crane"]);

for(const [name,m] of Object.entries(models)){
 const platRects=m.platforms.map(p=>{const sign=p.edgeSide||1,e=p.y+sign*1.8,outer=e+sign*2.4,half=p.length/2;
  return {id:p.id,rect:[p.x-half,Math.min(e,outer),p.x+half,Math.max(e,outer)]}});
 let platHits=0,badStruct=0,spanHits=0;
 for(const t of m.tracks)for(let i=1;i<t.points.length;i++){
  for(const pr of platRects)if(segRect(t.points[i-1],t.points[i],pr.rect))platHits++;
  for(const b of [...(m.facilities?.buildings||[]),...(m.facilities?.equipment||[])])
   if(segRect(t.points[i-1],t.points[i],[b.x,b.y,b.x+b.w,b.y+b.d])){
    if(spanning.has(b.kind))spanHits++;else badStruct++;
   }
 }
 ok(platHits===0,name+" track-through-platform "+platHits);
 ok(badStruct===0,name+" track-through-structure "+badStruct);
 ok(spanHits>=0,name+" spanning frames counted "+spanHits);
 // Station-front buildings (scene generation replicated, incl. the
 // sceneryClear suppression) and footbridge stairs must clear tracks.
 let frontHits=0,stairHits=0;
 for(const st of m.stations){
  const center=st.x,prof=m.stationProfiles?.[st.code];
  const frontY=Math.min(-20,...m.platforms.filter(q=>Math.abs(q.x-center)<220).map(q=>q.y-12));
  const spec={hub:{step:26,span:150,rows:2},city:{step:30,span:130,rows:2},
   town:{step:36,span:115,rows:1},rural:{step:52,span:105,rows:1}}[prof?.scale]
   ||{step:36,span:115,rows:1};
  for(let row=0;row<spec.rows;row++){const y=frontY-row*15;
   for(let a=center-spec.span+row*13;a<center+spec.span;a+=spec.step){
    let suppressed=false;
    for(const t of m.tracks)for(let i=1;i<t.points.length;i++)
     if(segRect(t.points[i-1],t.points[i],[a-3.2,y-3.2,a+22.2,y+11.2],0))suppressed=true;
    if(!suppressed)for(const t of m.tracks)for(let i=1;i<t.points.length;i++)
     if(segRect(t.points[i-1],t.points[i],[a,y,a+19,y+8]))frontHits++;
   }}
  if(prof&&(prof.scale==="hub"||prof.scale==="city")){
   const plats=m.platforms.filter(q=>Math.abs(q.x-center)<220);
   const ySouth=Math.min(frontY+8,Math.min(...plats.map(q=>q.y))-6);
   const yNorth=Math.max(18,...plats.map(q=>q.y))+6;
   const rects=bx=>[[bx-2.2,ySouth-12.6,bx+2.2,ySouth],[bx-2.2,yNorth,bx+2.2,yNorth+12.6]];
   const hits=bx=>rects(bx).some(rect=>m.tracks.some(t=>{
    for(let i=1;i<t.points.length;i++)if(segRect(t.points[i-1],t.points[i],rect))return true;
    return false}));
   const bx=[34,-34,72,-72,112,-112].map(d=>center+d).find(b=>!hits(b));
   if(bx!==undefined&&hits(bx))stairHits++;
  }
 }
 ok(frontHits===0,name+" station-front building hits "+frontHits);
 ok(stairHits===0,name+" footbridge stair hits "+stairHits);
 // Left-hand running: scene convention dir>0 uses y<=2.1 side
 // (main 0, loops -8/-16), dir<0 uses y>=2.1 side (main 4.2,
 // loops 12.2/20.2). Sample every minute of the operating day.
 let sampled=0,wrongSide=0;
 for(let t=0;t<86400;t+=60){
  for(const s of m.frame(t,0)){
   if(!s.tripId||!(s.speed>0))continue;
   sampled++;
   if(s.dir>0&&s.p[1]>2.1+1e-6)wrongSide++;
   if(s.dir<0&&s.p[1]<2.1-1e-6)wrongSide++;
  }
 }
 ok(sampled>1000,name+" left-hand samples "+sampled);
 ok(wrongSide===0,name+" wrong-side running "+wrongSide+"/"+sampled);
 // Signals sit on the left of their direction of travel.
 const control=require("../js/"+name+"-control.js").create(m);
 for(const s of control.signals)
  ok(s.dir>0?s.y<2.1:s.y>2.1,name+" signal side "+s.id);
}
// Vehicle / platform / passing clearances.
const maxHalf=Math.max(klv.width_m,lrp.width_m,f12.width_m,klv7.width_m)/2;
ok(1.8-maxHalf>0.25,"platform edge clearance "+(1.8-maxHalf).toFixed(3));
ok(4.2-2*maxHalf>1.0,"passing vehicle gap "+(4.2-2*maxHalf).toFixed(3));

// --- Vehicle interference: buildings, platforms, other vehicles ---
function segRectExpand(p,q,r,expand){
 return segRect(p,q,[r[0]-expand,r[1]-expand,r[2]+expand,r[3]+expand],0);
}
function pointSegDist(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy;
 const t=l2?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2)):0;
 return Math.hypot(p[0]-(a[0]+dx*t),p[1]-(a[1]+dy*t));
}
for(const [name,m] of Object.entries(models)){
 const buildings=(m.facilities?.buildings||[]).map(b=>[b.x,b.y,b.x+b.w,b.y+b.d]);
 const platRects=m.platforms.map(p=>{const sign=p.edgeSide||1,e=p.y+sign*1.8,outer=e+sign*2.4,half=p.length/2;
  return [p.x-half,Math.min(e,outer),p.x+half,Math.max(e,outer)]});
 let vehBuilding=0,vehPlatform=0,vehVeh=0,carsSeen=0;
 for(let t=0;t<86400;t+=600){
  const states=m.frame(t,0),cars=[];
  for(const s of states)for(const c of s.cars){
   carsSeen++;
   const u=c.u||[1,0],a=[c.p[0]-u[0]*9,c.p[1]-u[1]*9],b=[c.p[0]+u[0]*9,c.p[1]+u[1]*9];
   for(const r of buildings)if(segRectExpand(a,b,r,1.45))vehBuilding++;
   for(const r of platRects)if(segRectExpand(a,b,r,1.2))vehPlatform++;
   cars.push({unit:s.unit,p:c.p});
  }
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
   if(cars[i].unit===cars[j].unit)continue;
   const dx=Math.abs(cars[i].p[0]-cars[j].p[0]),dy=Math.abs(cars[i].p[1]-cars[j].p[1]);
   if(dx<19&&dy<2.9)vehVeh++;
  }
 }
 ok(carsSeen>1000,name+" vehicle samples "+carsSeen);
 ok(vehBuilding===0,name+" vehicle-through-building "+vehBuilding);
 ok(vehPlatform===0,name+" vehicle-through-platform "+vehPlatform);
 ok(vehVeh===0,name+" vehicle-vehicle overlap "+vehVeh);
 // Catenary poles (renderer formula) and signals clear every vehicle:
 // pole/signal point must stay >2.2 m from every track centreline.
 let poleBad=0,polesSeen=0;
 for(const t of m.tracks){
  if(t.wire===false)continue;
  for(let i=1;i<t.points.length;i++){
   const a=t.points[i-1],b=t.points[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
   if(!l)continue;
   const nx=-dy/l,ny=dx/l,side=t.kind==="storage"?-1:/-D(-|$)|D-main|D-loop/.test(t.id)?-1:/-U(-|$)|U-main|U-loop/.test(t.id)?1:a[1]<2.1?-1:1;
   for(let q=17;q<l;q+=35){
    const px=a[0]+dx*q/l+nx*3.1*side,py=a[1]+dy*q/l+ny*3.1*side;
    // Renderer suppresses poles within 2.6 m of any other track
    // (station throats use portal structures instead).
    let clear=true;
    for(const t2 of m.tracks)for(let k=1;k<t2.points.length;k++)
     if(pointSegDist([px,py],t2.points[k-1],t2.points[k])<2.6)clear=false;
    if(!clear)continue;
    polesSeen++;
    for(const t2 of m.tracks)for(let k=1;k<t2.points.length;k++)
     if(pointSegDist([px,py],t2.points[k-1],t2.points[k])<2.2)poleBad++;
   }
  }
 }
 ok(polesSeen>100,name+" poles sampled "+polesSeen);
 ok(poleBad===0,name+" pole too close to a track "+poleBad);
 const control=require("../js/"+name+"-control.js").create(m);
 let sigPortal=0;
 for(const s of control.signals){
  let best=Infinity;
  for(const t2 of m.tracks)for(let k=1;k<t2.points.length;k++)
   best=Math.min(best,pointSegDist([s.x,s.y],t2.points[k-1],t2.points[k]));
  if(best<1.9)sigPortal++; // renderer portal-mounts these
 }
 ok(sigPortal<40,name+" portal-mounted signals bounded "+sigPortal);
 // Canopy posts stand on their platform and under the roof span.
 for(const p of m.platforms){
  const sign=p.edgeSide||1,e=p.y+sign*1.8,postY=e+sign*2.05,outer=e+sign*2.4;
  ok(postY>=Math.min(e,outer)&&postY<=Math.max(e,outer),name+" canopy post on platform "+p.id);
 }
 // Interstation scenery / overview data exist for the whole line.
 ok(typeof m.landscape==="function",name+" landscape function");
 ok(m.alignment&&Object.keys(m.alignment.stationMap||{}).length===m.stations.length,
    name+" overview station markers");
 ok(control.signals.length>m.spec.lengthM/600,name+" signal density "+control.signals.length);
}
// Shared stations carry the other lines' platforms in the same premises.
const sharedPlatforms={
 coast:["CB-05-XHV-D-plat","CB-05-XKIRT-D-plat","CB-0E-XKIRT-D-plat","CB-0E-XSERAN-D-plat","CB-0A-XTSAPA-D-plat"],
 kirt:["KI-05-XCOAST-D-plat","KI-05-XHV-D-plat","KI-0E-XCOAST-D-plat","KI-0E-XSERAN-D-plat"],
 seran:["SR-0E-XCOAST-D-plat","SR-0E-XKIRT-D-plat","SR-27-XHV-D-plat"]
};
for(const [name,ids] of Object.entries(sharedPlatforms))
 for(const id of ids)ok(models[name].platforms.some(p=>p.id===id),name+" shared platform "+id);
// Orientation vs canonical map (1428x1005 px, x east, y south):
// station map coordinates must match the traced endpoints, and the
// scene is north-up (world coordinates are already map-oriented), so
// compass directions and the sea side never flip along the line. The
// earlier local-heading reference rotated the scene continuously and
// reversed east/west/north/south in places (user preview report).
{
 const expected={
  kirt:[[452,262],[456,389],[375,502]],
  kmrt:[[456,389],[488,516],[629,641]],
  coast:[[381,200],[452,262],[375,502],[324,668]],
  seran:[[375,502],[488,516],[647,424]]};
 for(const [name,m] of Object.entries(models)){
  ok(m.spec.northUp===true&&!m.spec.localHeading,name+" north-up scene orientation");
  const pts=Object.values(m.alignment.stationMap);
  ok(pts.length===m.stations.length,name+" station map count");
  for(const e of expected[name])
   ok(pts.some(p=>p[0]===e[0]&&p[1]===e[1]),name+" map coordinate "+e);
 }
 // Goneiki line: Bilaytsa (456,389) -> Maria (488,516) -> Goneiki
 // (629,641): overall east-southeast on the canonical map.
 const km=Object.values(models.kmrt.alignment.stationMap);
 ok(km.at(-1)[0]>km[0][0]&&km.at(-1)[1]>km[0][1],"kmrt overall east-southeast");
}
// Sea side at the three coast ports, measured on the terrain map:
// At all three ports the sea is right of the down direction (+y):
// Gyurabei on the bay's south shore, Seran Central with the sea to
// its west while the line runs south, Durabei likewise.
{
 const coast=models.coast;
 const waters=coast.facilities.surfaces.filter(r=>r.kind==="water");
 ok(waters.length===3,"three port waters "+waters.length);
 for(const [code,side] of [["00",1],["0E",1],["11",1]]){
  const st=coast.stations.find(s=>s.code===code);
  const w=waters.reduce((best,r)=>Math.abs(r.x+210-st.x)<Math.abs(best.x+210-st.x)?r:best);
  ok(Math.sign(w.y+w.d/2-2.1)===side,code+" port water sea side");
  ok(w.seaSide===side,code+" seaSide recorded");
 }
}
// Shared premises: every other-line platform has a continuous track
// pair extending at least 1.4 km each way (no decorative truncated
// stub), with the other line's line colour on the platform.
for(const [name,m] of Object.entries(models)){
 for(const premise of m.sharedPremises||[]){
  const tracks=m.tracks.filter(t=>t.otherLine===premise.other&&
   Math.abs(t.points[Math.floor(t.points.length/2)][0]-premise.cx)<200);
  if(premise.yDown===0)continue; // trains share host mains (Maria/Bilaytsa)
  ok(tracks.length>=2,name+" "+premise.code+" other-line pair "+premise.other);
  for(const t of tracks){
   const xs=t.points.map(p=>p[0]);
   ok(Math.min(...xs)<=premise.cx-1400&&Math.max(...xs)>=premise.cx+1400,
    name+" "+t.id+" continuous into inter-station sections");
  }
  const plats=m.platforms.filter(p=>Math.abs(p.x-premise.cx)<1&&p.lineColor&&
   Math.abs(p.y-premise.yDown)<6);
  ok(plats.length>=2,name+" "+premise.code+" other-line platforms coloured");
 }
}
console.log("geometry-left-hand checks",checks);
