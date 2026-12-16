"use strict";
const assert=require("node:assert/strict");
const Layout=require("../js/rail-world-layout.js");
const Renderer=require("../js/rail-world-renderer.js");
function model(last,xy){
 const stations=[{code:"05",name:"イラー中央",x:0,xy:[452,262]},last];
 return {
  spec:{lengthM:last.x,gaugeMm:1468.5,name:last.name},
  stations,alignment:Layout.stationAlignment(stations),elevation:()=>20,
  tracks:[{id:"D",kind:"main",points:[[-100,0],[last.x,0]]}],
  platforms:[{id:"05-D",x:0,y:0,edgeSide:-1,length:160}]
 };
}
const coast=model({code:"06",name:"湾岸線",x:30000,xy:[409,268]});
const kirt=model({code:"50",name:"KIRT旅客短絡線",x:39000,xy:[457,276]});
const shared={stationRoutes:{"05":[{
 host:"coast",key:"kirt",origin:[0,0],geometry:{code:"05"},
 projection:{point:([x,y])=>[x,y,0]}
}]}};
const metro={
 key:"metro1",name:"地下鉄1号線",
 engine:{data:{line:{length_m:2500,stations:[{id:"M1-1",name:"ナラター",chainage_m:0,platform_length_m:130,
  station_box_internal_width_m:17,track_offsets_m:[-2.1,2.1]}]}},elevation:()=>-22,
  tracks:[{id:"M1-D",kind:"main",points:[[0,-2.1,-22],[2500,-2.1,-22]]}]},
 depth:()=>22,point:([x,y,z],world)=>world("coast",[x,y,z])
};
const layout=Layout.create({coast,kirt},shared,[metro]);
assert.equal(layout.routes.size,3);
assert.equal(layout.stations.get("05").route.key,"coast");
assert.deepEqual(layout.routes.get("coast").point([120,0]),layout.routes.get("kirt").point([120,0]));
assert.equal(layout.routes.get("metro1").point([120,0,-22])[2],-2);
assert.equal(layout.tiles.get(layout.cell(...layout.routes.get("coast").point([0,0]))).tracks
 .some(q=>q.route.key==="kirt"),false,"The common platform road is drawn only once");
const guest=layout.routes.get("kirt");
for(const x of [1999,2000,2001,6599,6600,6601]){
 assert(Layout.distance(guest.point([x,0]),guest.point([x+1,0]))<5,"A continuous projection through the shared approach");
}
const view=Renderer.projection("oblique"),p=[12,18,3];
const [dx,dy]=view.shift(0,view.v[2]);
const above=[p[0]-dx,p[1]-dy,p[2]+1];
for(let axis=0;axis<2;axis++)assert(Math.abs(view.screen(p)[axis]-view.screen(above)[axis])<1e-9);
assert(view.depth(above)>view.depth(p),"A roof on a camera ray covers the lower vehicle");
console.log("Common station, continuous projection, metro depth and camera-space occlusion verified");
