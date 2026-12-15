"use strict";
const fs=require("node:fs"),path=require("node:path"),read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8"),n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),H=require("../js/havareiki-depot.js"),G=require("../js/havareiki-geometry.js"),A=require("../js/havareiki-approaches.js"),D=require("../js/darfley-depot.js"),Y=require("../js/yashaan-depot.js"),B=require("../js/border-corridor.js"),tr=t.build(n.lines,n.ST,n.BT),engine=e.create(d,tr),mainline=m.createCorridor(engine,k,tr),fleet=F.create(tr,mainline),plan=H.create(tr,fleet,k),ret=plan.returnRun,locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),"D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)},east=B.create(n,tr,fleet,k,locals,ret),R=require("../js/radeiki-depot.js"),RA=require("../js/radeiki-approaches.js"),W=require("../js/mountain-corridor.js"),M=require("../js/mountain-control.js"),rd=RA.extend(R.create(tr,fleet,k),fleet,k),mountain=W.extend(east,rd,n,tr,fleet,k);
mainline.depotService=require("../js/maridia-depot-service.js").create(engine,mainline,fleet,k);
mountain.control=M.extend(require("../js/east-control.js").create(east,k),mountain,k);
mainline.triportService=require("../js/triport-depot-service.js").create(engine,mainline,fleet,k);
const central=require("../js/central-corridor.js").extend(mountain,rd,n,tr,fleet,k,F.attach(mainline,fleet),engine);
central.control=require("../js/central-control.js").extend(mountain.control,central,k);
const old=require("../js/urban-corridor.js").extend(central,n,tr,fleet,F.attach(mainline,fleet),engine);
const freight=require("../js/havareiki-freight.js"),loco=require("../railway/klv-l16-design.js"),model=freight.extend(old,loco);
const HMaintenance=require("../js/havareiki-maintenance.js"),portFreight=require("../js/triport-freight.js").create(engine,freight.designs(loco)),port=HMaintenance.triport(portFreight,loco),next=HMaintenance.extend(model,loco);
function verifyMaintenance(next,old,port){
 const ok=(v,m)=>{if(!v)throw Error(m)},q=next.maintenance,stock=q.stock.concat(port.stock),ids=stock.flatMap(s=>s.cars.map(c=>c.id));
 ok(q.sites.length===10&&port.sites.length===1&&q.tracks.length+port.tracks.length===33,"Bases and tracks");
 ok(ids.length===66&&new Set(ids).size===66&&stock.length===33,"Vehicles");
 ok(next.frame===old.frame&&next.mapPosition===old.mapPosition,"Operations unchanged");
 ok(old.tracks.every((t,i)=>next.tracks[i]===t)&&next.platforms===old.platforms,"Existing tracks and platforms");
 ok(q.switches.every(s=>s.locked)&&port.switches.every(s=>s.locked)&&!q.routeState().permitted&&!port.routeState().permitted,"Locked");
 const km=[0,...q.sites.map(s=>s.km),687.2],max=Math.max(...km.slice(1).map((x,i)=>x-km[i]));
 ok(Math.abs(max-105.4)<1e-8,"Coverage");
 for(const b of [q,port])for(const s of b.stock){
  ok(s.speed===0&&!s.tripId,"No schedule");
  const t=b.tracks.find(t=>t.id===s.track);
  for(const c of s.cars){
   const on=t.points.some((p,i)=>i&&p[1]===c.p[1]&&t.points[i-1][1]===c.p[1]&&Math.min(p[0],t.points[i-1][0])<=c.p[0]-c.design.length/2&&Math.max(p[0],t.points[i-1][0])>=c.p[0]+c.design.length/2);
   ok(on,"Off track "+c.id);
  }
 }
 let gap=Infinity,checks=0,signals=0;
 for(const st of q.sites)for(const t of q.tracks.filter(t=>st.tracks.includes(t.id)))for(let i=1;i<t.points.length;i++){
 const [p,r]=[t.points[i-1],t.points[i]],lo=Math.min(p[0],r[0]),hi=Math.max(p[0],r[0]);
 for(const plat of old.platforms){const half=(plat.length||old.spec.platformLength||340)/2;if(hi<plat.x-half||lo>plat.x+half)continue;
 for(const x of [Math.max(lo,plat.x-half),Math.min(hi,plat.x+half)]){const y=p[1]+(r[1]-p[1])*(x-p[0])/(r[0]-p[0]),edge=plat.y+(plat.edgeSide||1)*1.8,outer=edge+(plat.edgeSide||1)*2.4,g=Math.max(Math.min(edge,outer)-y,y-Math.max(edge,outer),0);gap=Math.min(gap,g);ok(g>=1.9,"Platform "+t.id)}}
 }
 for(let t=0;t<86400;t+=15){const states=next.frame(t,0);
 for(const s of states.concat(old.freight?.stock||[]))for(const p of q.stock){if(Math.abs(s.p[0]-p.p[0])>200)continue;for(const c of s.cars)for(const d of p.cars){checks++;ok(Math.abs(c.p[0]-d.p[0])>((c.design?.length||20)+d.design.length)/2||Math.abs(c.p[1]-d.p[1])>((c.design?.width||2.9)+d.design.width)/2,"Collision "+d.id)}}
 for(const s of q.signals){ok(next.control.liveAspect(s.id,t,states).aspect==="red","Signal");signals++}
 }
 return {bases:11,vehicles:66,tracks:33,signals:q.signals.length+port.signals.length,gap,checks,signalsChecked:signals,max};
}
console.log(verifyMaintenance(next,model,port));
