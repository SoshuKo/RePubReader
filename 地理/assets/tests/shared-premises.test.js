"use strict";
// Shared-station linkage: other lines' actual trains appear inside each
// host scene on the other-line track pair, same unit/car ids and time
// as in their own scene. Guards against decorative other-line
// platforms with truncated tracks and no trains (user report:
// Dariginasei Tsapa platforms not linked with the Tsapa side).
const assert=require("node:assert");
const network=require("../js/rail-network.js"),timetable=require("../js/rail-timetable.js");
const trips=network.buildTimetable(timetable);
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
require("../js/kirt-dispatch.js").create(kirt,require("../js/kirt-control.js").create(kirt)).setScenario("normal");
require("../js/kmrt-dispatch.js").create(models.kmrt,require("../js/kmrt-control.js").create(models.kmrt),kirt).setScenario("normal");
require("../js/coast-dispatch.js").create(models.coast,require("../js/coast-control.js").create(models.coast),kirt).setScenario("normal");
require("../js/seran-dispatch.js").create(models.seran,require("../js/seran-control.js").create(models.seran)).setScenario("normal");
const tsapaData=require("../js/rail-operation-data.js");
const tsapa=require("../js/rail-dispatch.js").create(
 require("../js/rail-operation.js").create(tsapaData),tsapaData);
tsapa.setDelay(0);
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};

const Shared=require("../js/shared-premises.js");
const Yard=require("../js/rail-yard.js");
const before=models.coast.frame;
const installed=Shared.install(models,tsapa);

// The public clock/dwell times are still the ones based on the former
// weights. Fares and the running model use the corrected real distance.
const old=network.lines.map(line=>line.name==="セラン線"?{...line,segments:
 line.segments.map(segment=>segment[1]==="44"?[50.16,"44"]:segment)}:line);
const base=timetable.build(old,network.ST,network.BT);
assert.deepStrictEqual(trips.map(t=>[t.id,t.events]),base.map(t=>[t.id,t.events]));
ok(models.seran.spec.lengthM===237020,"Seran keeps the corrected distance");
ok(models.coast.frame===before,"shared drawing does not mutate the dispatch frame");

const dirAt=(points,p)=>{
 let distance=Infinity;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy;
  const f=n?Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/n)):0;
  distance=Math.min(distance,Math.hypot(p[0]-a[0]-f*dx,p[1]-a[1]-f*dy));
 }
 return distance;
};

const darigi=models.coast.stations.find(s=>s.code==="0A");
const tsapaLink=installed.stationRoutes["0A"].find(l=>l.host==="coast"&&l.key==="tsapa");
ok(!!tsapaLink,"Tsapa has an imported geometry source");
const tsapaTracks=models.coast.tracks.filter(t=>t.id.startsWith("SH-0A-tsapa-"));
ok(tsapaTracks.length>=3,"Tsapa tracks include actual turnouts");
let found=false;
for(let t=300*60;t<=420*60&&!found;t+=30){
 const dwell=tsapa.frame(0,t).find(s=>s.station==="0A"&&s.speed<.01);
 const inCoast=models.coast.sceneFrame(t,0).find(s=>s.unit===dwell?.unit);
 if(!inCoast)continue;
 assert.deepStrictEqual(inCoast.cars.map(c=>c.id),dwell.cars);
 ok(Math.abs(inCoast.p[0]-darigi.x)<100,"Tsapa train at Dariginasei");
 for(const car of inCoast.cars)ok(tsapaTracks.some(track=>dirAt(track.points,car.p)<.1),"Tsapa wheels on real track");
 found=true;
}
ok(found,"actual Tsapa dwell drawn in the shared station");

const seranTracks=models.seran.tracks.filter(t=>!t.hiddenInScene);
const coastTracks=models.coast.tracks.filter(t=>!t.hiddenInScene);
for(const t of [1200,1230,1290,1380,3600,14900]){
 const own=models.coast.frame(t,0).find(s=>s.unit==="CW-34");
 if(own)for(const car of own.cars)ok(coastTracks.some(track=>dirAt(track.points,car.p)<.1),"CW-34 on own track "+t);
 const state=models.seran.sceneFrame(t,0).find(s=>s.unit==="CW-34");
 if(state)for(const car of state.cars)ok(seranTracks.some(track=>dirAt(track.points,car.p)<.16),"CW-34 on shared track "+t);
}

for(const [model,center,roadId] of [
 [models.kirt,models.kirt.stations.find(s=>s.code==="53").x,"KI-D6"],
 [models.kmrt,models.kmrt.stations.at(-1).x,"KM-G6"],
 [models.coast,models.coast.stations.find(s=>s.code==="05").x,"CB-05-G15"],
 [models.seran,models.seran.stations[0].x,"SR-0E-G4"]
]){
 const path=Yard.pathFinder(model.tracks.filter(t=>!t.shared&&!t.hiddenInScene),center);
 for(const y of [0,4.2]){
  ok(!!path([center,y],model.nodes[roadId]),roadId+" has a movement path to running lane "+y);
 }
}
for(const day of [0,1])for(const t of [23040,23070,23100,43380,43500]){
 const frame=models.kmrt.sceneFrame(t,day),cars=frame.flatMap(s=>s.cars);
 ok(new Set(cars.map(c=>c.id)).size===cars.length,"no duplicate physically coupled vehicles");
 for(const a of cars)for(const b of cars){
  if(a===b)continue;
  ok(Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])>.1,"no exact car overlap "+a.id+"/"+b.id);
 }
}
const bil=installed.stationRoutes["53"].find(r=>r.host==="kmrt"&&r.key==="kirt");
const bilRoad=models.kirt.nodes["KI-D2"],projected=bil.projection.point(bilRoad);
ok(Math.hypot(projected[0]-models.kmrt.nodes["KM-B1"][0],projected[1]-models.kmrt.nodes["KM-B1"][1])<.001&&projected[2]===0,
 "KIRT and KMRT use the same Bilaytsa depot road and elevation");
ok(!models.kmrt.tracks.some(track=>track.id.startsWith("SH-53-kirt-")&&track.kind==="storage"),
 "Bilaytsa renders one six-road yard");
ok(!installed.exit("kmrt",projected[0],projected[1]),"Panning through the shared yard stays in one premises");
// Through paths share one set of platform and refuge roads, then split
// past the station throat. The diverging approach clears the other main.
for(const [code,side] of [["05",1],["0E",-1]]){
 const station=models.coast.stations.find(s=>s.code===code);
 const route=installed.stationRoutes[code].find(r=>r.host==="coast"&&r.key==="kirt");
 for(const y of [0,4.2]){
  const mapped=route.projection.point([route.origin[0],y]);
  ok(mapped[0]===station.x&&mapped[1]===y,"common through stop at "+code);
 }
 const paths=models.coast.tracks.filter(t=>t.id.startsWith("SH-"+code+"-kirt-")&&t.kind==="main");
 ok(paths.length===2,"one pair of imported approaches at "+code);
 for(const path of paths){
  const touches=path.points.some(p=>p[0]===station.x+side*950&&(p[1]===0||p[1]===4.2)&&p[2]===0);
  ok(touches,"foreign approach joins the running rail at "+path.id);
  for(const y of [0,4.2])for(let i=1;i<path.points.length;i++){
   const a=path.points[i-1],b=path.points[i];
   if((a[1]-y)*(b[1]-y)>=0)continue;
   const fraction=(y-a[1])/(b[1]-a[1]);
   ok(a[2]+fraction*(b[2]-a[2])>6.5,"crossing clears the lower train and contact wire at "+code);
  }
 }
 ok(!models.coast.tracks.some(t=>t.id.startsWith("SH-"+code+"-kirt-")&&t.kind==="loop"),
  "no duplicate refuge roads at "+code);
 const pose=[route.origin[0]+side*1842.37,route.origin[1]+8.73];
 const mapped=route.projection.point(pose);
 const inverse=installed.inverse(route,...mapped).p;
 ok(Math.hypot(inverse[0]-pose[0],inverse[1]-pose[1])<.001,"seam preserves the lateral camera coordinate");
}

const link=installed.stationRoutes["0E"].find(r=>r.host==="kirt"&&r.key==="seran");
const [down,up]=[0,4.2].map(y=>link.projection.point([link.origin[0],y]));
ok(down[1]>up[1],"reversed approach reverses the lateral axis and preserves left running");

// Include copied approaches in the harbor clearance check. A center
// line within the width of a box-sided container is still an intrusion.
const centralPort=models.coast.stations.find(s=>s.code==="0E").x;
const containers=models.coast.facilities.equipment.filter(f=>f.kind==="container"&&Math.abs(f.x-centralPort)<1600);
function intersectsContainer(a,b,f){
 const min=[f.x-1.5,f.y-1.5,0],max=[f.x+f.w+1.5,f.y+f.d+1.5,f.h];
 let start=0,end=1;
 for(let axis=0;axis<3;axis++){
  const value=a[axis]||0,delta=(b[axis]||0)-value;
  if(!delta){if(value<min[axis]||value>max[axis])return false;continue;}
  const u=(min[axis]-value)/delta,v=(max[axis]-value)/delta;
  start=Math.max(start,Math.min(u,v));
  end=Math.min(end,Math.max(u,v));
 }
 return start<=end;
}
ok(containers.length===6,"Seran Central quay retains its container stacks");
for(const container of containers){
 for(const track of coastTracks){
  ok(!track.points.some((b,i)=>i>0&&intersectsContainer(track.points[i-1],b,container)),
   track.id+" clears the Seran Central quay");
 }
}
console.log("shared-premises checks",checks);
