const test=require("node:test"), assert=require("node:assert/strict");
const network=require("../地理/assets/js/rail-network.js");
const {create}=require("../地理/assets/js/havareiki-corridor-scenery.js");
const route=network.lines.find(l=>l.name==="ハヴァレイキ線");
const stations=route.stations.map(([name,,code],i)=>({name,code,x:Math.round(route.segments.slice(0,i).reduce((a,s)=>a+s[0],0)*1000)}));
const scene=create(stations);
test("scenery covers all 21 Havareiki segments, with an unaltered eastern handoff",()=>{
 assert.equal(stations.find(s=>s.code==="30").x,514300);
 assert.equal(stations.at(-1).x,687200);
 assert.equal(scene.sections.length,21);
 const existing=scene.sections.filter(s=>s.kind==="existing");
 assert.equal(existing.length,5);
 assert.equal(existing[0].from,"30");
 assert.equal(scene.profileAt(514299).kind,"schematic");
 assert.equal(scene.profileAt(514300).kind,"existing");
 assert.equal(scene.profileAt(687200).to,"34");
 for(const [i,p] of scene.sections.entries()){
  const next=scene.sections[i+1];
  if(next)assert.equal(next.lo,p.hi);
  assert.equal(scene.profileAt((p.lo+p.hi)/2),p);
 }
 const calls=[];
 const scene2=create(stations,{eastLandscape:(...args)=>{calls.push(args);return "woodland";}});
 assert.equal(scene2.landscape(526000,-48),"woodland");
 assert.deepEqual(calls,[[526000,-48]]);
 assert.throws(()=>create(stations.slice(1)),/22 ordered/);
});
test("western details are seeded, bounded, diverse and leave track and station clear",()=>{
 const kinds=new Set();
 for(const p of scene.sections.filter(p=>p.kind==="schematic")){
  const x=(p.lo+p.hi)/2,a=scene.features(x-500,x+500);
  assert(a.length>20);
  assert.deepEqual(a,scene.features(x-500,x+500));
  for(const f of a){
   kinds.add(f.kind);
   assert(f.x>p.lo&&f.x<p.hi);
   assert(Math.abs(f.y)>=27);
  }
  const near=scene.features(p.lo-230,p.lo+230);
  assert(near.every(f=>Math.abs(p.lo-f.x)>=230));
 }
 for(const k of ["fields","houses","quay","tank","stream","cutting","trees"])assert(kinds.has(k),k);
 assert.deepEqual(scene.features(0,687200),[]);
 assert.deepEqual(scene.features(550000,551000),[]);
});
test("SVG decoration draws only the requested metres and does not make hyperlinks or script",()=>{
 const dom={
  createDocumentFragment:()=>({children:[],appendChild(n){this.children.push(n);}}),
  createElementNS:(ns,tag)=>({tag,attrs:{},setAttribute(k,v){this.attrs[k]=v;}})
 };
 const layer={ownerDocument:dom,appendChild(fragment){this.children=fragment.children;}};
 scene.draw(layer,(x,y,z)=>[x+.1*y,y-.75*z],500,800);
 assert(layer.children.length>30);
 assert(layer.children.every(n=>["polygon","polyline","ellipse"].includes(n.tag)));
 assert(layer.children.every(n=>Object.values(n.attrs).every(v=>!String(v).includes("NaN"))));
 scene.draw(layer,(x,y,z)=>[x,y],542000,543000);
 assert.equal(layer.children.length,0);
});
