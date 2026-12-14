"use strict";
const fs=require("node:fs"),path=require("node:path"),read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8"),n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),H=require("../js/havareiki-depot.js"),G=require("../js/havareiki-geometry.js"),A=require("../js/havareiki-approaches.js"),D=require("../js/darfley-depot.js"),Y=require("../js/yashaan-depot.js"),B=require("../js/border-corridor.js"),tr=t.build(n.lines,n.ST,n.BT),fleet=F.create(tr,m.createCorridor(e.create(d,tr),k,tr)),plan=H.create(tr,fleet,k),ret=plan.returnRun,locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),"D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)},model=B.create(n,tr,fleet,k,locals,ret);
const E=require("../js/east-control.js");
model.control=E.create(model,k,{audit:true});
function verifyControl(control,model,vehicle){
 const ok=(v,m)=>{if(!v)throw Error(m)},s=control.summary;ok(s.audit&&s.passes===s.occupancyCount&&s.minGap>=30&&s.minSpeedMargin>=0,"Scheduled passages");ok(s.maxForce<=vehicle.max_tractive_force_kn&&s.maxPower<=vehicle.motors*vehicle.peak_motor_kw&&s.maxPeakSeconds<=vehicle.peak_duration_s,"Traction envelope");
 let occupied=0,locked=0,routes=0;for(const b of control.blocks){ok(b.length<=500+1e-8,"Block length");if(b.locked){for(const t of [0,21600,43200,64800,86399])ok(control.aspect(b.id,t).aspect==="red","Branch lock");locked++;continue}for(const q of b.reservations){ok(control.aspect(b.id,(q.enter+q.leave)/2).aspect==="red","Occupied signal");ok(control.aspect(b.id,q.enter-1e-4).aspect!=="red","Scheduled entry");occupied++}}
 for(const s of control.stationSignals){for(const q of s.routes){ok(control.aspect(s.id,(q.start+q.end)/2).trip===q.trip,"Station route identity");routes++}}
 for(const d of control.districts){ok(d.nMinusOneKw>=d.designKw&&d.designKw>=1.25*d.peakKw-1e-7,"Supply margin");ok(d.end-d.start<=10000+1e-7,"District span")}
 return {occupied,locked,routes,districts:control.districts.length}
}
console.log(verifyControl(model.control,model,k),model.control.summary);

function verifyAlignment(model,control,ret){
 const ok=(v,m)=>{if(!v)throw Error(m)},al=model.alignment,b=model.spec.branch,s=model.spec.south,span=model.spec.lengthM,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let geometry=0,minRadius=Infinity,maxSpacingError=0,maxDistanceError=0,returnChecks=0,mapChecks=0,maxSouthGrade=0;
 for(const [start,end,ys,heading] of [[0,s.endX,[0,4.2],al.mainHeading],[b.turnouts[0].x+2050,b.endX,[-180,-175.8],al.eastHeading]])for(let x=start;x+10<=end;x+=10){const p=al.world(x,ys[0]),q=al.world(x,ys[1]),r=al.world(x+10,ys[0]),theta=heading(x+10)-heading(x),a=Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)));maxSpacingError=Math.max(maxSpacingError,Math.abs(dist(p,q)-4.2));maxDistanceError=Math.max(maxDistanceError,Math.abs(dist(p,r)-10));if(a>1e-8)minRadius=Math.min(minRadius,10/a);geometry++}
 ok(maxSpacingError<1e-7&&minRadius>600&&maxDistanceError<.1,"Alignment geometry");
 for(const st of model.stations){const x=st.x-model.stations[0].x;ok(dist(al.mainMap(x),al.stationMap[st.code])<1e-7,"Station map "+st.code)}
 for(let x=0;x<=span;x+=100){const p=al.mainMap(x),q=al.nearestMap(p);ok(q.d<1e-7,"Main trace");mapChecks++}
 for(let x=b.turnouts[0].x+2050;x<=b.endX;x+=100){const p=al.branchMap(x),q=al.nearestMap(p);ok(q.d<1e-7&&q.branch,"East trace");mapChecks++}
 for(let x=span;x<=s.endX;x+=100){const q=al.nearestMap(al.mainMap(x));ok(q.d<1e-7,"South trace");maxSouthGrade=Math.max(maxSouthGrade,Math.abs(model.gradeAt(s.knots,x-span).grade)*1000);mapChecks++}
 ok(maxSouthGrade<=20,"South grade");
 for(let t=Math.ceil(ret.events[0].dep);t<=ret.events.at(-1).arr;t++){const q=model.mapReturn(t),r=ret.frame(t);if(!r)continue;ok(q&&dist([q.x,q.y],al.mainMap(span-r.position))<1e-7,"Return map");returnChecks++}
 for(const d of control.districts)ok(d.worstVoltage.ok&&d.worstVoltage.voltage>=1200,"Voltage "+d.id);
 for(const q of control.blocks.filter(b=>b.locked)){ok(!q.reservations.length&&control.aspect(q.id,43200).aspect==="red","Locked frontier")}
 const block=control.blocks.find(b=>!b.locked&&b.index===3),r=block.reservations[0],dir=block.dir,x=block.entry-dir*700,other={unit:"TEST-UNKNOWN",p:[(block.entry+block.exit)/2,block.y]},base={trip:r.trip,unit:"TEST",x,speed:100,dir,t:r.enter-60,states:[other]},auth=control.movementAuthority(base);
 ok(control.liveOccupancy([other]).get(block.id)?.has(other.unit),"Unregistered occupation");ok(control.liveAspect(block.id,base.t,[other]).aspect==="red","Live red");ok(auth.distance<=660.001,"Occupied stop target");
 let state={x,speed:100,dir,delay:2,latched:false},braking=0;const target=block.entry-dir*40;for(let i=0;i<400&&!state.stopped;i++){const distance=Math.max(0,dir*(target-state.x));state=control.atsStep(state,{permitted:0,distance,brake:true},.1);ok(!state.overrun,"ATS overrun");braking++}ok(state.stopped&&dir*(state.x-target)<=0,"ATS stopped");
 const fault=control.movementAuthority({...base,states:[],faults:[block.id]});ok(fault.distance<=660.001,"Fault stop target");
 return {geometry,minRadius,maxSpacingError,maxDistanceError,returnChecks,mapChecks,maxSouthGrade,locked:control.blocks.filter(b=>b.locked).length,voltage:control.summary.minDesignVoltage,brakingSteps:braking,stoppingDistance:Math.abs(state.x-x)};
}
console.log(verifyAlignment(model,model.control,ret));
