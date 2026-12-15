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
const spanning=new Set(["workshop","shed","gantry","crane"]);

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
 ok(spanHits>0,name+" depot spanning structures present");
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
   const bx=center+34;
   for(const y of [frontY+8,16])for(const t of m.tracks)for(let i=1;i<t.points.length;i++)
    if(segRect(t.points[i-1],t.points[i],[bx-3,y,bx+3,y+4]))stairHits++;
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
console.log("geometry-left-hand checks",checks);
