"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),R=require("../js/station-scene.js");
const a={metro1:true,metro2:true,border:true,urban:true,central:true,mountain:true,rail:true,radeiki:true};
for(const [code,place] of Object.entries(R.sharedPlaces))assert.deepEqual(R.select(code,"rail",a),{key:"metro1",place});
assert.deepEqual(R.select("M1-0","metro",a),R.select("20","rail",a));
for(const code of ["23","24","25","26","27","28","29","2A","2B","2C","2D","2E","2F","30","D0","31","32","33","34"])assert.deepEqual(R.select(code,"rail",a),{key:"border",place:code});
assert.deepEqual(R.select("20","rail",{...a,metro1:false}),{key:"border",place:"20"});
assert.deepEqual(R.select("M2-0","metro",a),{key:"metro2",place:"M2-0"});
const base=514300,origin=[38000,52,5],end=38000-base,engine={nodes:new Map([["MD-station",origin]]),mainlineAxis:x=>x,mainlineX:x=>x,mainlineSurface:x=>[x,52,5]};
const stock=(unit,x)=>({unit,p:[x,0],speed:0,tripId:"T",cars:[{id:unit+"-1",p:[x,0],u:[1,0]}]});
const s=stock("HV-01",end),other=stock("HV-02",end+101),model={spec:{chainageKm:514.3},urban:{end},central:{runs:[],frame:()=>[s,other]},frame:()=>[s,other]},r=R.sharedUrban(engine,model,[]);
for(const x of [-515000,-514300,-509300,end-1900,end,end+100])for(const y of [-120,0,4.2]){const q=r.toCommon(...r.toDetail(x,y));assert(Math.abs(q[0]-x)<1e-8&&Math.abs(q[1]-y)<1e-8)}
assert(r.owns(end+100)&&!r.owns(end+101));assert.equal(r.supplement(0,0,[s]).length,1);const extra=r.supplement(0,0,[]);assert.equal(extra.length,1);assert.deepEqual(extra[0].p,origin);assert.equal(extra[0].cars[0].id,s.cars[0].id);assert.equal(extra[0].cars[0].family,"KLV-9");assert.equal(r.outside(0,0,s.unit),null);assert.equal(r.outside(0,0,other.unit),other);
const source=fs.readFileSync(path.join(__dirname,"../js/transport.js"),"utf8");
// Extract only the shared-scene wiring; the four-line dispatch
// initialisation between hvBlocks and sharedSwitching needs browser
// globals this harness does not provide.
const part=source.slice(source.indexOf("const sharedUrban="),source.indexOf("const hvBlocks="))
 +source.slice(source.indexOf("let sharedSwitching="),source.indexOf("function lineOptions()"));
let requests=[],changes=[],ticks=0;const detail={normal(){},focus(...args){changes.push(["detail",...args])},selectPlace(p,route){changes.push(["place",p,route])},setShared(s,stations){this.shared=s;this.stations=stations}},common={setSharedFocus(f){this.focusHandler=f},focus(...args){changes.push(["common",...args])},place(p){changes.push(["line",p])}};
const api=new Function("StationScene","metro1Engine","borderModel","trains","metro1View","borderView","queueMicrotask","tick","metroView","let selectedDetail='border',sharedRail=null;"+part+";return {get selected(){return selectedDetail}}")(R,engine,{...model,stations:[{code:"20",name:"TP"},{code:"23",name:"east"}]},[],detail,common,f=>requests.push(f),()=>ticks++,null);
assert(common.focusHandler({x:end,y:0,place:"22",unit:"",day:0,t:0,zoom:1,camera:"oblique"}));assert.equal(requests.length,1);requests.shift()();assert.equal(api.selected,"metro1");assert.deepEqual(changes.pop(),["place","maridia","mainline"]);assert.equal(ticks,1);
assert(detail.shared.leave({x:end+101,y:0,unit:"HV-02",zoom:2,camera:"overhead"}));requests.shift()();assert.equal(api.selected,"border");const back=changes.pop();assert.deepEqual(back.slice(0,4),["common",end+101,0,"HV-02"]);assert(Math.abs(back[4]-2*460/(960/4.15))<1e-10);assert.equal(back[5],"overhead");assert.equal(ticks,2);
assert(!common.focusHandler({x:end+101,y:0,unit:"",zoom:1}));assert(common.focusHandler({x:end-1900,y:-20,unit:"HV-01",zoom:2,camera:"overhead"}));requests.shift()();assert.equal(api.selected,"metro1");assert.equal(changes.pop()[0],"detail");detail.shared.openLine("23");requests.shift()();assert.equal(api.selected,"border");assert.deepEqual(changes.pop(),["line","23"]);assert.equal(ticks,4);
console.log({canonicalStations:3,eastStations:19,coordinateRoundTrips:18,supplement:true,transitionCases:4});
