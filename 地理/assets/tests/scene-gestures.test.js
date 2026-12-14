"use strict";
const G=require("../js/scene-gestures.js");
function verifyGestures(G){
 const ok=(v,m)=>{if(!v)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-7;let current=[-100,-50,400,200],events={},calls=[],resets=0;
 const root={style:{},getAttribute:()=>current.join(" "),getBoundingClientRect:()=>({left:0,top:0,width:800,height:400}),addEventListener:(n,f)=>events[n]=f,setPointerCapture:()=>{}};
 function send(n,o={}){events[n]({pointerType:"touch",pointerId:1,button:0,clientX:400,clientY:200,preventDefault(){},stopImmediatePropagation(){},...o})}
 const controller=G.install(root,g=>{calls.push(g);current=G.localBox(root,g,[-1000,-500,2000,1000])},()=>resets++,true);
 send("wheel",{clientX:600,clientY:200,deltaY:-100,deltaMode:0});ok(current[2]<400,"wheel");ok(near(200,current[0]+current[2]*.75),"wheel anchor");
 current=[-100,-50,400,200];send("pointerdown",{clientX:400});send("pointermove",{clientX:402});ok(current[0]===-100,"tap threshold");send("pointermove",{clientX:480});ok(near(current[0],-140),"drag");send("pointerup");
 current=[-100,-50,400,200];send("pointerdown",{clientX:300,pointerId:1});send("pointerdown",{clientX:500,pointerId:2});send("pointermove",{clientX:600,pointerId:2});ok(near(current[2],400/1.5),"pinch");ok(near(current[0]+current[2]*.5625,100),"pinch anchor and translation");send("pointercancel",{pointerId:1});send("lostpointercapture",{pointerId:2});
 const count=calls.length;send("pointermove",{clientX:700,pointerId:2});ok(calls.length===count,"cancel cleanup");send("keydown",{key:"0"});ok(resets===1,"reset");controller.zoom(1000);ok(current[2]===35,"minimum view");controller.zoom(.00001);ok(current[2]===2000,"maximum view");ok(root.style.touchAction==="none","touch capture");
 return {gestureChanges:calls.length,checks:11};
}
console.log(verifyGestures(G));
