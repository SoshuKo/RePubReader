const test=require("node:test");
const assert=require("node:assert/strict");
const net=require("../地理/assets/js/rail-network");
const timetables=require("../地理/assets/js/rail-timetable");
const freight=require("../地理/assets/js/havareiki-freight");
const Terminal=require("../地理/assets/js/triport-cargo-terminal");
const trips=timetables.build(net.lines,net.ST,net.BT);
const model=freight.create(net,trips);
const yard=model.yards.find(y=>y.station==="20");
const terminal=Terminal.create(yard);
const close=(a,b)=>Math.abs(a-b)<1e-7;
test("all three yard spurs connect along the existing straight headshunt, south of mainlines",()=>{
 assert.equal(terminal.station,"20");
 assert.equal(terminal.tracks.length,3);
 for(const tr of terminal.tracks){
  const source=yard.tracks.find(t=>t.id===tr.parentTrack);
  assert(source);
  const a=source.points.at(-2),b=source.points.at(-1),p=tr.points[0];
  assert(close(a[1],p[1])&&close(b[1],p[1]));
  assert(p[0]>a[0]&&p[0]<b[0]);
  assert(tr.points.every(([x,y],i)=>y<0&&(!i||tr.points[i-1][0]<x)));
  assert(tr.points.at(-1)[0]-tr.points.at(-2)[0]>=350);
  assert(tr.loadZone[0]>=tr.points.at(-2)[0]&&tr.loadZone[1]<=tr.points.at(-1)[0]);
 }
 assert.equal(model.unscheduled.length,0);
 assert.equal(model.trains.filter(t=>t.events[0].code==="20"||t.events.at(-1).code==="20").length,2);
});

test("apron, gate, separate refrigerated blocks and quayside are identifiable and contain no overlapping stack cells",()=>{
 assert.equal(terminal.berths.length,2);
 assert.equal(terminal.buildings.filter(a=>a.type==="warehouse").length,3);
 assert.equal(terminal.gantries.filter(a=>a.type==="quay").length,3);
 assert.equal(terminal.gantries.filter(a=>a.type==="rail").length,2);
 assert.equal(terminal.stackBlocks.length,12);
 assert(terminal.boxes.length>180);
 assert(terminal.boxes.some(a=>a.reef));
 const boxes=terminal.boxes;
 for(let i=0;i<boxes.length;i++){
  const a=boxes[i];
  assert(terminal.stackBlocks.some(b=>b.id===a.block));
  for(let j=i+1;j<boxes.length;j++){
   const b=boxes[j];
   assert(!(a.x<b.x+b.l&&b.x<a.x+a.l&&a.y<b.y+b.w&&b.y<a.y+a.w&&a.z<b.z+b.h&&b.z<a.z+a.h));
  }
 }
 assert(terminal.ship.y<-284);
 assert(terminal.observed.every(o=>o.p[0]>=terminal.bounds.lo&&o.p[0]<=terminal.bounds.hi&&o.p[1]>=terminal.bounds.lowY));
});

function renderer(){
 const create=(tag)=>({tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(node){this.children.push(node)}});
 const root=create("svg");
 root.ownerDocument={createElementNS:(ns,tag)=>{assert.equal(ns,"http://www.w3.org/2000/svg");return create(tag)}};
 return root;
}
const project=(x,y,h)=>[x+.65*y,-.14*x+.63*y-h];
test("SVG overlays are deterministic, cull distant scenes, contain finite geometry and no scene text",()=>{
 const root=renderer();
 assert.equal(terminal.draw(root,project,10000,10500,{layer:"all"}),0);
 assert.equal(root.children.length,0);
 assert.equal(terminal.draw(root,project,-300,745,{layer:"ground",lowY:10}),0);
 const area=[-300,745];
 const bg=terminal.draw(root,project,...area,{layer:"ground",lowY:-400,highY:0});
 const fg=terminal.draw(root,project,...area,{layer:"furniture",lowY:-400,highY:0,detail:false});
 assert(bg>30&&fg>250);
 assert.equal(root.children[0].attrs["data-triport-terminal"],"ground");
 assert.equal(root.children[1].attrs["data-triport-terminal"],"furniture");
 for(const g of root.children)for(const node of g.children){
  assert(["polygon","polyline"].includes(node.tag));
  assert(!/NaN|Infinity/.test(node.attrs.points));
 }
 const a=renderer(),b=renderer();
 terminal.draw(a,project,...area,{layer:"all",detail:false});
 terminal.draw(b,project,...area,{layer:"all",detail:false});
 assert.equal(JSON.stringify(a.children),JSON.stringify(b.children));
 const detail=renderer();
 const detailed=terminal.draw(detail,project,...area,{layer:"furniture",detail:true});
 assert(detailed>fg&&detailed<6000);
});
