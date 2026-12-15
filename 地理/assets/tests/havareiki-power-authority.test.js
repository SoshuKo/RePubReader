"use strict";
const assert=require("node:assert/strict"),N=require("../js/rail-network.js"),T=require("../js/rail-timetable.js"),D=require("../railway/metro1-design.js"),K=require("../railway/klv-9-design.js"),E=require("../js/metro1-operation.js"),M=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),C=require("../js/havareiki-control.js"),P=require("../js/havareiki-power.js"),Y=require("../js/havareiki-yard-control.js");
const trips=T.build(N.lines,N.ST,N.BT),engine=E.create(D,trips),corridor=M.createCorridor(engine,K,trips),fleet=F.create(trips,corridor);
corridor.triportService=require("../js/triport-depot-service.js").create(engine,corridor,fleet,K);corridor.depotService=require("../js/maridia-depot-service.js").create(engine,corridor,fleet,K);
const main=F.attach(corridor,fleet),base=514300,origin=engine.nodes.get("MD-station"),shift=p=>[engine.mainlineX(p[0])-base,p[1]-origin[1]],convert=s=>({...s,p:shift(s.p),cars:s.cars.map(c=>({...c,p:shift(c.p)}))}),frame=(t,d)=>main.frame(t,d).concat(corridor.triportService.frame(t,d),corridor.depotService.frame(t,d)).map(convert),seam=35000-base,start=-base,surface=x=>engine.mainlineSurface(Math.max(0,Math.min(origin[0],engine.mainlineAxis(x+base))))||[0,-47.3,8],
 urban={start,seam,end:38000-base,frame:(t,d)=>frame(t,d).filter(s=>s.p[0]<seam),center:x=>surface(x)[1]-origin[1]+2.1},tracks=engine.tracks.filter(t=>/^(HTP-|MD-|HV-)/.test(t.id)).map(t=>({...t,points:t.points.map(shift)}));
const prior={blocks:[],signals:[],districts:[],stationSignals:[],nearbySignals:()=>[],nearSubstations:()=>[],aspect:()=>({aspect:"red"}),voltageAt:(d,kw)=>{const R=.002+.004*Math.max(d.center-d.start,d.end-d.center)/1000,disc=1500**2-4*R*kw*1000,v=(1500+Math.sqrt(Math.max(0,disc)))/2;return {voltage:v,current:kw*1000/v,ok:disc>=0&&v>=1200&&kw<=d.nMinusOneKw}},districtAt:()=>({id:"CE-fixture"}),liveSupply:()=>({district:"CE-fixture"})};
const old={urban,central:{laneY:()=>0},west:{laneY:()=>0},spec:{chainageKm:514.3,vertical:{maxGradePermille:10}},tracks,control:prior,frame,elevation:x=>surface(x)[2]},q=P.extend(C.extend(old,main,engine,K),K),c=q.control,ds=c.urbanPower.districts,peak=ds.map(()=>0),yard=Y.create(tracks);
assert.equal(q.frame,frame);assert.equal(q.tracks,tracks);assert.equal(ds.length,7);assert.equal(c.liveSupply(0,0,seam,0).district,"CE-fixture");assert.equal(c.districtAt(start-1,0).id,ds[0].id);
let loads=0,rows=0,min=1500;for(let t=0;t<86400;t+=5){for(const [i,d] of ds.entries()){const a=c.liveSupply(t,0,d.center,0);assert.ok(a.ok,d.id+" "+t);peak[i]=Math.max(peak[i],a.kw);min=Math.min(min,a.voltage);loads++}if(t%60===0){const s=c.snapshot(0,t);for(const r of yard.snapshot(s.states,s.activeRoutes)){assert.notEqual(r.state,"conflict",r.id+" "+t);rows++}}}
const b=c.urban.blocks.find(b=>!b.platform&&b.dir===1&&b.index===8),x=(b.entry+b.exit)/2,y=b.points[Math.floor(b.points.length/2)][1],unit="fixture",st={unit,tripId:"fixture",cars:[{p:[x,y]}]},a=c.movementAuthority({trip:"fixture",unit,x,y,dir:1,t:0,speed:80,states:[st],faults:[b.id]});
assert.equal(a.permitted,0);assert.ok(a.brake);assert.ok(a.covered);
for(const speed of [30,100,130,160])for(const dir of [1,-1]){
 const brake=1-9.81*.02,v=speed/3.6,expected=2*v+v*v/(2*brake);let state={x:0,speed,dir},steps=0;
 while(state.speed>0&&steps++<500){state=c.atsStep(state,{permitted:0,distance:expected-dir*state.x,brake:true},.25);assert.ok(!state.overrun)}
 assert.ok(Math.abs(dir*state.x-expected)<1e-6);assert.ok(state.stopped);
}
assert.ok(c.atsStep({x:0,speed:100,dir:1},{permitted:0,distance:1,brake:true},1).overrun);
const fx=Y.create([{id:"FR-test",kind:"storage",freight:true,points:[[0,0],[100,0]]},{id:"S1",kind:"storage",points:[[0,5],[100,5]]},{id:"S2",kind:"storage",points:[[0,10],[100,10]]}]);
const s=fx.snapshot([{unit:"L16",cars:[{p:[20,0]}]},{unit:"U1",cars:[{p:[50,5]}]}],[{id:"M",unit:"U2",points:[[0,5],[100,5]]}]);
assert.deepEqual(s.map(r=>r.state),["locked","conflict","free"]);
console.log({districts:ds.length,loads,min,peak,roads:yard.roads.length,rows,atsCases:8});
