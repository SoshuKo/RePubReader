"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),N=require("../js/shared-scene-navigation.js"),G=require("../js/scene-gestures.js"),R=require("../js/rail-network.js");
const read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8");
function verifyNavigation(N,G,lines,transport,assert){
 class El{constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.listeners={};this.value="";this.min="0";this.max="1000";this.textContent="";this.classList={add(){}};this.capture=new Set()}
 get options(){return this.children.flatMap(c=>c.tag==="option"?[c]:c.options)}append(...a){for(const e of a){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);e.parent=this;this.children.push(e)}}replaceChildren(...a){this.children=[];this.append(...a)}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}closest(){return this.parent}setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]||"0 0 960 350"}addEventListener(n,f){(this.listeners[n]??=[]).push(f)}dispatchEvent(e){for(const f of this.listeners[e.type]||[])f(e);return true}emit(type,extra={}){this.dispatchEvent({type,pointerType:"touch",pointerId:1,button:0,clientX:100,clientY:100,preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){},...extra})}getBoundingClientRect(){return {left:0,top:0,width:390,height:142.1875}}setPointerCapture(i){this.capture.add(i)}hasPointerCapture(i){return this.capture.has(i)}}
 const els={},el=(id,tag)=>els[id]=new El(tag),doc={getElementById:id=>els[id],createElement:tag=>new El(tag)},option=(v,l)=>Object.assign(new El("option"),{value:v,textContent:l});
 const host=el("sharedScenePanel","section"),viewport=el("sharedSceneViewport","div"),fields=["Place","Position","Km","Location","Camera","Zoom","Follow","Jump","Caption","Root"];
 const views={},state={},gestures=[],seeks=[],places=[],follows=[];
 for(const key of ["border","metro1","metro2"]){for(const field of fields)el(key+field,field==="Root"?"svg":"select");const r=els[key+"Root"],old=new El("section");old.append(r);state[key]={main:true,meters:0,zoom:1};views[key]={navState:()=>state[key]};els[key+"Zoom"].append(option("1","全景"));els[key+"Zoom"].value="1";els[key+"Camera"].value="oblique";els[key+"Follow"].append(option("","自由移動"));G.install(r,g=>gestures.push([key,g]),()=>{});}
 for(const field of fields.filter(x=>x!=="Root"))el("sharedScene"+field,"select");els.sharedSceneZoom.append(option("1","全景"),option("2","2倍"));
 els.borderPlace.append(option("20","TP"),option("23","GIJ"),option("MD-S1","重複施設"),option("DT-East","支線"),option("overview","全体"));
 els.metro1Place.append(option("M1-0","TP"),option("triportMain","TP"),option("MD-S1","車庫"),option("line:23","GIJ"),option("gijeikini","GIJ"));
 els.metro2Place.append(option("M2-0","マラゼイ"),option("arkei","中央"),option("MZ","基地"));
 let api;api=N.mount(doc,host,views,lines,{seek:m=>{seeks.push(m);const key=m<=77800?"metro1":m>=229050&&m<=232800?"metro2":"border";state[key].meters=m;api.activate(key)},place:item=>places.push(item),mainlineUnits:["HV-01","KLV9-MD01"],follow:unit=>{
  follows.push(unit);els.metro1Follow.value=unit;api.activate("metro1");return true;
 }},G);
 const bar=els.sharedScenePosition;api.activate("metro1");assert.equal(api.max,687200);assert.equal(bar.min,"0");assert.equal(bar.max,"687200");assert.equal(api.groups.slice(0,3).map(g=>g.items.length).join(","),"22,7,5");const values=api.groups.flatMap(g=>g.items.map(o=>o.value));assert.equal(new Set(values).size,values.length);assert(!values.includes("border:MD-S1")&&!values.includes("metro1:line:23"));assert.equal(values.filter(v=>v.startsWith("station:")).length,34);
 bar.emit("pointerdown");for(const m of [38000,76000,77801,232200,687200,0]){bar.value=String(m);bar.emit("input");assert.equal(bar.max,"687200");assert.equal(bar.value,String(m));assert.equal(els.sharedScenePosition,bar)}bar.emit("pointerup");assert.deepEqual(seeks,[38000,76000,77801,232200,687200,0]);
 assert.equal(viewport.children.length,3);assert.equal(els.metro1Root.hidden,false);assert.equal(els.borderRoot.hidden,true);
 els.sharedScenePlace.value="station:M2-0";els.sharedScenePlace.emit("change");assert.equal(places.at(-1).code,"M2-0");
 api.activate("metro2");
 assert(els.sharedSceneFollow.options.some(o=>o.value==="KLV9-MD01"));
 els.sharedSceneFollow.value="KLV9-MD01";els.sharedSceneFollow.emit("change");
 assert.deepEqual(follows,["KLV9-MD01"]);assert.equal(els.metro1Root.hidden,false);
 viewport.emit("pointerdown",{target:els.metro1Root});assert(viewport.hasPointerCapture(1),"Capture immediately on stable host");viewport.emit("lostpointercapture",{target:els.metro1Root});viewport.emit("pointermove",{clientX:130});assert.equal(gestures.at(-1)[0],"metro1");assert.equal(gestures.at(-1)[1].dx,30);api.activate("border");viewport.emit("pointermove",{clientX:160});assert.equal(gestures.at(-1)[0],"border");assert.equal(gestures.at(-1)[1].dx,30);viewport.emit("pointerup");const count=gestures.length;viewport.emit("pointermove",{clientX:180});assert.equal(gestures.length,count);
 // The production seek callback routes global metres to the correct model, even on one input event.
 const source=transport.slice(transport.indexOf(" function navigate(key,action)"),transport.indexOf(" function place(item)"));const routed=[],v=key=>({navState:()=>({main:true,zoom:1}),seekMain:m=>routed.push([key,m]),focus:(x,y)=>routed.push([key,x+514300]),normal(){}}),vv={border:v("border"),metro1:v("metro1"),metro2:v("metro2")};
 const u={owns:x=>x<=77800-514300,toDetail:(x,y)=>[x,y]},a={owns:x=>x>=229050-514300&&x<=232800-514300,toDetail:(x,y)=>[x,y]};
 const seek=new Function("views","base","sharedArkei","sharedUrban","borderModel","borderView","$","tick","unifiedNav","let selectedDetail='metro1',sharedPending=null,sharedSwitching=false,sharedRouteNavigation=null;const branchRouteValues=new Set(['kirt','kmrt','coast','seran']);"+source+";return seek")(vv,514300,a,u,{urban:{seam:38000-514300,center:()=>2.1}},vv.border,()=>({value:"oblique"}),()=>{},{activate(){}});
 for(const m of [0,38100,76000,77801,232200,687200,38000])seek(m);assert.deepEqual(routed,[["metro1",0],["metro1",38100],["metro1",76000],["border",77801],["metro2",232200],["border",687200],["metro1",38000]]);
 const branchMoves=[];
 const model=key=>({navState:()=>({main:true,meters:0,zoom:4}),focus:(x,y,u,z)=>branchMoves.push([key,x,y,z]),moveCamera:(x,y)=>branchMoves.push([key,x,y,4])});
 const branchSeek=new Function("views","$","tick","unifiedNav",`
  let selectedDetail="coast",sharedPending=null,sharedSwitching=false;
  const branchRouteValues=new Set(["coast","kirt"]);
  const sharedRail={inverse:(link,x,y)=>({p:[x-142300,y]})};
  const sharedRouteNavigation={host:"coast",route:"kirt",link:{
   origin:[0,0],projection:{point:([x,y])=>[142300+x,y]}}};
  ${source};return seek;` )({coast:model("coast"),kirt:model("kirt")},()=>({value:"oblique",dataset:{cameraX:"142960",cameraY:"5.75"}}),()=>{},{activate(){}});
 branchSeek(680,"coast");branchSeek(1600,"coast");branchSeek(1700,"coast");branchSeek(1780,"coast");branchSeek(39000,"coast");
 assert.deepEqual(branchMoves,[["coast",142980,5.75,4],["coast",143900,2.1,4],["coast",144000,2.1,4],["kirt",1780,2.1,4],["kirt",39000,2.1,4]]);
 return {passengerStations:34,globalSliderSamples:6,productionRoutes:7,branchLinkSamples:5,
  pointerAcrossViews:true,stableViewport:true,duplicatesRemoved:true};
}
console.log(verifyNavigation(N,G,R.lines,read("transport.js"),assert));


// The two existing drawings meet on one cross-section, even if their
// respective SVG projections have different rotations or metres per unit.
{
 const {affine,sidePolygon,branchPolygon}=require("../js/shared-scene-overlap.js");
 const {projectScenePoint}=new Function(read("local-rail-scene.js")+";return RailStockRenderer")();
 const old=[[8,32],[27,46],[30,12]],newer=[[380,120],[380,180],[324,150]];
 const matrix=affine(old,newer);
 for(let i=0;i<old.length;i++)assert(Math.hypot(...projectScenePoint(old[i],matrix).map((v,j)=>v-newer[i][j]))<1e-8);
 assert.equal(affine([[0,0],[10,10],[20,20]],newer),null);
 const area=ps=>Math.abs(ps.reduce((sum,p,i)=>{const q=ps[(i+1)%ps.length];return sum+p[0]*q[1]-q[0]*p[1]},0))/2;
 const frame=[20,10,390,142],a=[93,10],b=[344,152];
 const inside=sidePolygon(frame,a,b,[20,85]),out=sidePolygon(frame,a,b,[410,85]);
 assert.equal(area(inside)+area(out),390*142);
 assert(inside.some(p=>p[0]===93&&p[1]===10)&&out.some(p=>p[0]===93&&p[1]===10));
 // The outbound branch must not erase the parallel native route
 // merely because the route is on the outbound side of the seam.
 const branch=branchPolygon([-50,-100,100,200],[0,-12],[0,12],[8,0]);
 assert(branch.every(([x,y])=>x>=0&&Math.abs(y)<=32+.2*x+1e-8));
 assert(branch.some(([x,y])=>x===50&&Math.abs(y-42)<1e-8));
}

{
 const {solid,sortSolids}=new Function(read("local-rail-scene.js")+";return RailStockRenderer")();
 const screen=([x,y,z])=>[x+.65*y,-.14*x+.63*y-z];
 const depth=([x,y,z])=>-.65*x+y+.721*z;
 const platform={id:"deck",depth:7,solid:solid([-12,2,0],[0,5,1.1],screen,depth)};
 const train={id:"car",depth:10,solid:solid([-14,-1.42,0],[6,1.42,4],screen,depth)};
 assert.deepEqual(sortSolids([platform,train]).map(q=>q.id),["car","deck"]);
 const roof={id:"roof",depth:2,solid:solid([-12,2,4.6],[0,5,4.9],screen,depth)};
 assert.deepEqual(sortSolids([roof,train]).map(q=>q.id),["car","roof"]);
}
