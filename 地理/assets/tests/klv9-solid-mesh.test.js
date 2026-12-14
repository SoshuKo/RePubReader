"use strict";
const fs=require("node:fs"),path=require("node:path"),design=require("../railway/klv-9-design.js");
function verifyMesh(src,design){
 const {buildKLV9Mesh,paintKLV9}=new Function(src+";return {buildKLV9Mesh,paintKLV9}")();
 const ok=(x,m)=>{if(!x)throw Error(m)};let writes=0;
 class E{constructor(tag){this.tag=tag;this.children=[];this.attrs={}}setAttribute(k,v){ok(!/NaN|Infinity/.test(String(v)),"finite");this.attrs[k]=String(v);writes++}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}}
 const details={};for(const type of ["mc","m"]){const mesh=buildKLV9Mesh(design,type==="mc");for(const f of mesh){ok(Math.hypot(...f.n)>0,"face normal");for(const p of f.pts){ok(Math.abs(p[0])<=10.00001&&Math.abs(p[1])<=1.45001&&p[2]>=0&&p[2]<=5.10001,"envelope");}}details[type]={faces:mesh.length};}
 let count=0;for(const [oblique,depth,slope,height] of [[.65,.63,.14,1],[.34,.94,.06,.66]])for(const flip of [false,true])for(const type of ["mc","m"])for(const up of [true,false])for(const heading of [-.4,-.2,0,.2,.4]){
 const g=new E("g"),svg=t=>new E(t),project=(x,y,z)=>{const a=x*Math.cos(heading)-y*Math.sin(heading),b=x*Math.sin(heading)+y*Math.cos(heading);return [a+oblique*b,-slope*a+depth*b-height*z]};
 paintKLV9(g,svg,project,type,flip,design,up);const groups=g.children.slice(),ids=groups.map(q=>q.attrs["data-part"]);ok(ids.some(id=>id.startsWith("shell-"))&&ids.some(id=>id.startsWith("hvac-0"))&&ids.some(id=>id.startsWith("hvac-1")),"body and both roof units");ok(ids.some(id=>id.startsWith("bogie-")),"bogie");if(type==="m"){ok(ids.includes("pan-frame"),"pantograph");ok(g.attrs["data-pantograph"]===(up?"raised":"lowered"),"pantograph state");}if(type==="mc")ok(ids.some(id=>id==="cab-front"||id.startsWith("gangway-end")),"end");const prev=writes;paintKLV9(g,svg,project,type,flip,design,up);ok(writes===prev,"no redundant updates");paintKLV9(g,svg,(x,y,z)=>project(x+1,y,z),type,flip,design,up);ok(g.children.every((q,i)=>q===groups[i]),"node identity on translation");ok(writes-prev===1,"translation only");count++;}
 return {details,projectionCases:count,translationAttributeUpdates:1};
}
console.log(verifyMesh(fs.readFileSync(path.join(__dirname,"../js/local-rail-scene.js"),"utf8"),design));
