"use strict";
const fs=require("node:fs"),path=require("node:path"),R=require("../js/station-scene.js");
function testStationScene(router,source,assert){
 const ok=(v,m)=>{if(!v)throw Error(m)};const avail={rail:true,metro1:true,metro2:true,radeiki:true,havareiki:true,yashaan:true,darfley:true};
 const cases=[...["0A","70","71","72","73","74"].map(code=>[code,"rail","rail",code]),...Array.from({length:7},(_,i)=>["M1-"+i,"metro","metro1","M1-"+i]),...Array.from({length:5},(_,i)=>["M2-"+i,"metro","metro2","M2-"+i]),["29","rail","radeiki","station"],["30","rail","havareiki","station"],["34","rail","yashaan","station"],["D0","rail","darfley","station"],["20","rail","metro1","M1-0"],["05","rail","metro1","yila"],["22","rail","metro1","maridia"]];
 for(const [code,mode,key,place] of cases){const q=router.select(code,mode,avail);ok(q?.key===key&&q?.place===place,"station "+code)}
 const interchange={...avail,shared:true,coast:true,seran:true};
 for(const [metro,place,key] of [["M1-0","20","metro1"],["M1-1","05","coast"],["M2-0","27","seran"]]){
  ok(router.select(metro,"metro",interchange)?.place===metro,"Metro platform "+metro);
  ok(router.select(place,"metro",interchange)?.key===key,"Surface platform link "+place);
 }
 ok(router.select("31","rail",avail)===null&&router.select("29","rail",{})===null,"Unsupported station");
 class El{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.handlers={};this.value="";this.textContent="";this.style={};this.options=undefined}setAttribute(k,v){ok(!/NaN|Infinity/.test(String(v)),"Finite "+k);this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}addEventListener(k,f){(this.handlers[k]??=[]).push(f)}getBoundingClientRect(){return {left:0,top:0,width:960,height:350}}emit(k,p={}){for(const f of this.handlers[k]||[])f(p)}}
 const doc={createElement:t=>new El(t),createElementNS:(n,t)=>new El(t)},G=new Function("document",source+";return LocalRailScene")(doc);
 const model={spec:{gaugeMm:1468.5,throughTracks:2},tracks:[{points:[[-1200,0],[1600,0]],kind:"main"},{points:[[-170,12],[170,12]],kind:"terminal"},{points:[[610,36],[790,36]],kind:"storage"}],roads:[{id:"S1"}],nodes:{S1:[700,36]},platforms:[{y:12}],frame(t){return [{unit:"HV-01",p:[t,12],speed:1,track:"P1",status:"営業発車",tripId:"test",cars:Array.from({length:4},(_,i)=>({id:"c"+i,p:[t+(i-1.5)*20,12],u:[1,0]}))}]}};
 const fleet={units:[{id:"HV-01",pool:"domestic"}],reserves:[]},els=Object.fromEntries(["root","panel","place","follow","rows","status","position","km","location","caption","camera","zoom","jump"].map(k=>[k,new El(k)])),ui=G.mount(model,fleet,els,{name:"駅",km:514.3,west:[-850,7],westName:"西",east:[1160,10],eastName:"東",lead:[430,30]});
 ui.sync(0,0,true);const collect=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(c=>collect(c,tag))];ok(els.root.children.length===6,"Six layers");ok(collect(els.root,"text").length===0,"No overlay text");ok(collect(els.root,"image").some(e=>e.attrs.href.includes("detail-body.svg")),"Side artwork");ok(collect(els.root,"g").some(e=>e.attrs["data-part"]==="shell-0-5"),"Roof artwork");ok(els.rows.children.length===1,"Table");
 const before=collect(els.root,"image")[0].attrs.transform;els.camera.value="overhead";els.camera.emit("change");ok(collect(els.root,"image")[0].attrs.transform!==before,"View change");
 els.zoom.value="2.5";els.zoom.emit("change");ok(+els.root.attrs.viewBox.split(" ")[2]===184,"Zoom");
 ui.place("S1");ok(+els.root.attrs["data-camera-x"]===700,"Depot shortcut");els.position.value="100";els.position.emit("input");ok(+els.root.attrs["data-camera-x"]===100,"Slider");els.follow.value="HV-01";els.follow.emit("change");ui.sync(0,35,true);ok(+els.root.attrs["data-camera-x"]===35,"Follow");ui.place("station");ok(+els.root.attrs["data-camera-x"]===0,"Station shortcut");
 return {routes:cases.length,sceneChecks:11};
}
console.log(testStationScene(R,fs.readFileSync(path.join(__dirname,"../js/local-rail-scene.js"),"utf8")));
