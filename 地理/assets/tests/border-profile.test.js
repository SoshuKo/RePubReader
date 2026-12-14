"use strict";
const fs=require("node:fs"),path=require("node:path"),read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8"),n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),H=require("../js/havareiki-depot.js"),G=require("../js/havareiki-geometry.js"),A=require("../js/havareiki-approaches.js"),D=require("../js/darfley-depot.js"),Y=require("../js/yashaan-depot.js"),B=require("../js/border-corridor.js"),tr=t.build(n.lines,n.ST,n.BT),fleet=F.create(tr,m.createCorridor(e.create(d,tr),k,tr)),plan=H.create(tr,fleet,k),ret=plan.returnRun,locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),"D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)},model=B.create(n,tr,fleet,k,locals,ret);
function verifyProfile(model){
 const ok=(v,m)=>{if(!v)throw Error(m)},b=model.spec.branch;let gradeMax=0,branchMax=0,stationFlat=0,chainageChecks=0;
 for(let x=0;x<=172900;x+=10)gradeMax=Math.max(gradeMax,Math.abs(model.gradeAt(model.spec.vertical.mainKnots,x).grade)*1000);
 for(let x=b.turnouts[0].x;x<=b.endX-1;x+=10)branchMax=Math.max(branchMax,Math.abs(model.elevation(x+1,-177.9)-model.elevation(x,-177.9))*1000);
 for(const st of model.stations){const x=st.x-model.stations[0].x;for(let y of [0,4.2])for(let a=-1200;a<=1200;a+=100){ok(Math.abs(model.elevation(x+a,y)-model.elevation(x,y))<1e-9,"Station grade "+st.code);stationFlat++}}
 for(let km=1;km<=b.lengthM;km+=100){const x=model.branchX(km);ok(Math.abs(model.branchKm(x)-km)<1e-6,"Inverse");chainageChecks++}
 ok(gradeMax<=20.00001&&branchMax<=20.00001,"Gradient");
 const bt=model.tracks.filter(t=>t.kind==="branch"),lengths=bt.map(t=>t.points[0][0]-(model.stations[1].x-model.stations[0].x)+t.points.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-t.points[i][0],q[1]-t.points[i][1]),0));
 ok(b.lengthM===97300&&Math.abs((lengths[0]+lengths[1])/2-b.lengthM)<1e-7,"Mean branch length");ok(Math.abs(bt[0].points.at(-1)[1]-bt[1].points.at(-1)[1]+4.2)<1e-9,"Spacing");ok(b.routeLock==="closed-no-service"&&!b.foreignConnection&&b.traffic===false,"No unsupported border operations");
 return {branchLength:b.lengthM,lengths,gradeMax,branchMax,stationFlat,chainageChecks};
}
console.log(verifyProfile(model));
