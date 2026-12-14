"use strict";
const fs=require("node:fs"),path=require("node:path"),design=require("../railway/klv-9-design.js");
function verifyStock(local,design){
 const ok=(v,m)=>{if(!v)throw Error(m)};let created=0,hrefWrites=0,detached=0,attrWrites=0;
 class E{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.handlers={};this.value="";this.textContent="";this.style={};this.parentNode=null;if(tag==="image")created++}setAttribute(k,v){ok(!/NaN|Infinity/.test(String(v)),"nonfinite "+k);this.attrs[k]=String(v);attrWrites++;if(k==="href")hrefWrites++}getAttribute(k){return this.attrs[k]}append(...n){for(const q of n)this.insertBefore(q,null)}insertBefore(n,at){if(n===at)return;if(n.parentNode)n.parentNode.removeChild(n);const i=at?this.children.indexOf(at):this.children.length;this.children.splice(i,0,n);n.parentNode=this}removeChild(n){this.children.splice(this.children.indexOf(n),1);n.parentNode=null;if(n.tag==="g"&&n.attrs["data-car"])detached++;return n}replaceChildren(...n){for(const q of this.children.slice())this.removeChild(q);this.append(...n)}addEventListener(k,f){(this.handlers[k]??=[]).push(f)}emit(k){for(const f of this.handlers[k]||[])f({})}}
 const doc={createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)},M=new Function("document","KLV9Design",local+";return {LocalRailScene,RailStockRenderer}")(doc,design);
 let position=0,include=false;const cars=Array.from({length:4},(_,i)=>({id:"HV-23-"+(i+1),p:[(i-1.5)*20,12],u:[1,0]}));
 const model={spec:{gaugeMm:1468.5,throughTracks:2},tracks:[{points:[[-1200,0],[1600,0]],kind:"main"},{points:[[-170,12],[170,12]],kind:"terminal"},{points:[[610,36],[790,36]],kind:"storage"}],roads:[{id:"S1"}],nodes:{S1:[700,36]},platforms:[{y:12}],frame(){return [{unit:"HV-23",p:[position,12],speed:position===0?0:5,track:"P1",status:"留置",cars:cars.map(q=>({...q,p:[q.p[0]+position,q.p[1]]}))},...(include?[{unit:"HV-24",p:[120,24],speed:0,status:"留置",track:"P2",cars:cars.map(q=>({...q,id:q.id.replace("23","24"),p:[q.p[0]+120,24]}))}]:[])]}};
 const els=Object.fromEntries(["root","panel","place","follow","rows","status","position","km","location","caption","camera","zoom","jump"].map(k=>[k,new E(k)])),ui=M.LocalRailScene.mount(model,{units:[{id:"HV-23",pool:"domestic"},{id:"HV-24",pool:"domestic"}],reserves:[]},els,{name:"試験駅",km:514.3,west:[-850,7],westName:"西",east:[1160,10],eastName:"東",lead:[430,30]});
 const find=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(q=>find(q,tag))],stock=()=>find(els.root,"g").filter(g=>g.attrs["data-car"]);
 ui.sync(0,0,true);const originals=stock(),images=find(els.root,"image"),initCreated=created,initHref=hrefWrites,initDetach=detached,initWrites=attrWrites;
 ok(originals.length===4&&images.length===8,"four detailed cars "+originals.length+" "+images.length);
 ok(find(els.root,"text").length===0,"no text");ok(originals.some(g=>g.children.some(q=>q.attrs["data-part"]==="cab-front")),"both cab ends");
 for(let i=0;i<1200;i++)ui.sync(0,i/2,true);
 ok(created===initCreated&&hrefWrites===initHref&&detached===initDetach,"stationary image churn");ok(attrWrites===initWrites,"stationary redundant attribute writes");ok(stock().every((g,i)=>g===originals[i]),"stationary identity");
 for(let i=1;i<=240;i++){position=i/10;ui.sync(0,600+i/10,true)}ok(created===initCreated&&hrefWrites===initHref&&detached===initDetach,"moving image churn");
 include=true;ui.sync(0,700,true);ok(originals.every(g=>stock().includes(g)),"new train identity");include=false;ui.sync(0,701,true);ok(originals.every(g=>stock().includes(g)),"departing train identity");
 const before=images[0].attrs.transform;els.camera.value="overhead";els.camera.emit("change");ok(stock().every((g,i)=>g===originals[i]),"camera identity");ok(find(els.root,"image")[0].attrs.transform!==before,"camera transform");
 const preZoom=created;els.zoom.value="6";els.zoom.emit("change");els.zoom.value="1";els.zoom.emit("change");ok(created===preZoom&&originals.every(g=>stock().includes(g)),"zoom identity");
 return {stationaryFrames:1200,movingFrames:240,initialImageNodes:initCreated,stationaryImageWrites:0,stationaryAttributeWrites:0,stationaryDetaches:0,movingImageWrites:0,checks:11}
}
console.log(verifyStock(fs.readFileSync(path.join(__dirname,"../js/local-rail-scene.js"),"utf8"),design));
