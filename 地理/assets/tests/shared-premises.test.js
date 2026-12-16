"use strict";
// Shared-station linkage: other lines' actual trains appear inside each
// host scene on the other-line track pair, same unit/car ids and time
// as in their own scene. Guards against decorative other-line
// platforms with truncated tracks and no trains (user report:
// Dariginasei Tsapa platforms not linked with the Tsapa side).
const assert=require("node:assert");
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
require("../js/kirt-dispatch.js").create(kirt,require("../js/kirt-control.js").create(kirt)).setScenario("normal");
require("../js/kmrt-dispatch.js").create(models.kmrt,require("../js/kmrt-control.js").create(models.kmrt),kirt).setScenario("normal");
require("../js/coast-dispatch.js").create(models.coast,require("../js/coast-control.js").create(models.coast),kirt).setScenario("normal");
require("../js/seran-dispatch.js").create(models.seran,require("../js/seran-control.js").create(models.seran)).setScenario("normal");
const tsapaData=require("../js/rail-operation-data.js");
const tsapa=require("../js/rail-dispatch.js").create(
 require("../js/rail-operation.js").create(tsapaData),tsapaData);
tsapa.setDelay(0);
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};

// Raw frames before installation, for unit identity comparison.
const rawCoast=models.coast.frame.bind(models.coast);
require("../js/shared-premises.js").install(models,tsapa);

// Dariginasei: a Tsapa train dwelling there appears in the coast scene
// on the Tsapa pair (y around -24), same unit and cars.
{
 let found=null;
 for(let t=300*60;t<1200*60&&!found;t+=60){
  const dwell=tsapa.frame(0,t).find(s=>s.station==="0A"&&!s.speed);
  if(!dwell)continue;
  const inCoast=models.coast.frame(t,0).find(s=>s.unit===dwell.unit);
  if(inCoast)found={t,dwell,inCoast};
 }
 ok(found,"Tsapa train visible in coast scene at Dariginasei");
 const darigi=models.coast.stations.find(s=>s.code==="0A");
 ok(Math.abs(found.inCoast.p[0]-darigi.x)<200,"Tsapa train at Dariginasei position");
 ok(Math.abs(found.inCoast.p[1]-(-24))<6||Math.abs(found.inCoast.p[1]-(-19.8))<6,
  "Tsapa train on Tsapa pair y="+found.inCoast.p[1]);
 assert.deepStrictEqual(found.inCoast.cars.map(c=>c.id),found.dwell.cars);checks++;
 // Reverse: a coast train at Dariginasei appears in the Tsapa diorama
 // feed on the coast pair.
 const SP=require("../js/shared-premises.js");
 let rev=null;
 for(let t=300*60;t<1200*60&&!rev;t+=60){
  const own=rawCoast(t,0).find(s=>Math.abs(s.p[0]-darigi.x)<120&&s.speed<1);
  if(!own)continue;
  const feed=SP.coastAtDarigi(t,0).find(s=>s.unit===own.unit);
  if(feed)rev={t,own,feed};
 }
 ok(rev,"coast train visible in Tsapa scene feed at Dariginasei");
 ok(rev.feed.p[1]>=-27&&rev.feed.p[1]<=-4,
  "coast train on coast pair in Tsapa frame y="+rev.feed.p[1]);
 assert.deepStrictEqual(rev.feed.cars.map(c=>c.id),rev.own.cars.map(c=>c.id));checks++;
}

// Ira: KIRT local appears in coast scene; coast local in KIRT scene.
{
 const ira=models.coast.stations.find(s=>s.code==="05");
 let a=null,b=null;
 for(let t=300*60;t<1200*60&&(!a||!b);t+=60){
  if(!a)a=models.coast.frame(t,0).find(s=>s.sharedPremise==="kirt"&&Math.abs(s.p[0]-ira.x)<300);
  if(!b)b=models.kirt.frame(t,0).find(s=>s.sharedPremise==="coast"&&Math.abs(s.p[0])<300);
 }
 ok(a,"KIRT train in coast scene at Ira");
 ok(b,"coast train in KIRT scene at Ira");
}
// Arkei: Seran scene contains trunk premise declaration; Marianei:
// Seran train in KMRT scene and KMRT train in Seran scene.
{
 ok(models.seran.sharedPremises.some(p=>p.code==="27"&&p.other==="trunk"),"Arkei trunk premise");
 const mariaKm=models.kmrt.stations.find(s=>s.code==="42");
 const mariaSr=models.seran.stations.find(s=>s.code==="42");
 let a=null,b=null;
 for(let t=300*60;t<1300*60&&(!a||!b);t+=60){
  if(!a)a=models.kmrt.frame(t,0).find(s=>s.sharedPremise==="seran"&&Math.abs(s.p[0]-mariaKm.x)<300);
  if(!b)b=models.seran.frame(t,0).find(s=>s.sharedPremise==="kmrt"&&Math.abs(s.p[0]-mariaSr.x)<300);
 }
 ok(a,"Seran train in KMRT scene at Marianei");
 ok(b,"KMRT train in Seran scene at Marianei");
}
// No duplicate units in any host frame after injection.
for(const [name,m] of Object.entries(models))
 for(const t of [360*60,600*60,900*60]){
  const units=m.frame(t,0).map(s=>s.unit);
  ok(new Set(units).size===units.length,name+" no duplicate units at "+t/60);
 }
console.log("shared-premises checks",checks);
