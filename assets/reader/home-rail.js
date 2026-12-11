(() => {
"use strict";
const preview=document.getElementById("home-rail-preview");
if(!preview)return;
const layer=preview.querySelector("#home-rail-trains"),clock=preview.querySelector("#home-rail-clock"),status=preview.querySelector("#home-rail-status"),pause=preview.querySelector("#home-rail-pause");
if(typeof RailNetwork==="undefined"||typeof RailTimetable==="undefined")return;
const {lines,ST,BT}=RailNetwork;
const trains=RailTimetable.build(lines,ST,BT).filter(t=>!t.line.startsWith("地下鉄"));
const types={local:"普通",rapid:"急行",semi:"区間特急",limited:"特急",intl:"国際特急",airport:"空港急行",brt:"BRT",freight:"貨物"};
function position(t,m){const e=t.events;if(m<e[0].dep||m>=e.at(-1).arr)return null;for(let i=0;i<e.length-1;i++){const a=e[i],b=e[i+1];if(m>=a.arr&&m<a.dep)return {x:a.xy[0],y:a.xy[1],at:a.name,next:e.slice(i+1).find(x=>x.stop)?.name};if(m>=a.dep&&m<b.arr){let f=(m-a.dep)/(b.arr-a.dep),u=a.xy,v=b.xy,mid=t.segments[i].mid;if(mid){if(f<.5){v=mid;f*=2}else{u=mid;f=(f-.5)*2}}return {x:u[0]+(v[0]-u[0])*f,y:u[1]+(v[1]-u[1])*f,from:a.name,to:b.name,next:e.slice(i+1).find(x=>x.stop)?.name}}}return null}
const nodes=new Map();
const svg=(tag,attrs={})=>{const n=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
let paused=window.matchMedia("(prefers-reduced-motion: reduce)").matches,visible=true,timer=null;
function draw(){
 const d=new Date(),m=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;
 const hh=String(d.getHours()).padStart(2,"0"),mm=String(d.getMinutes()).padStart(2,"0");
 clock.textContent=hh+":"+mm;clock.dateTime=hh+":"+mm;
 const active=new Set();
 for(const tr of trains){
  const p=position(tr,m);if(!p)continue;
  active.add(tr.id);let n=nodes.get(tr.id);
  if(!n){n=svg("g");const circle=svg("circle",{r:7,fill:tr.color,stroke:"#fff","stroke-width":2,"vector-effect":"non-scaling-stroke"});const title=svg("title");title.textContent=tr.line+" "+types[tr.type]+" "+tr.events.at(-1).name+"行";n.append(circle,title);nodes.set(tr.id,n);layer.append(n);}
  n.setAttribute("transform","translate("+p.x+" "+p.y+")");
 }
 for(const [id,n] of nodes)if(!active.has(id)){n.remove();nodes.delete(id)}
 status.textContent=active.size?"運行中 "+active.size+"本":m<300?"営業開始前":"運行中の列車はありません";
}
function sync(){
 if(timer!==null){clearInterval(timer);timer=null}
 pause.textContent=paused?"再生":"一時停止";pause.setAttribute("aria-pressed",String(paused));
 if(!paused&&visible&&!document.hidden){draw();timer=setInterval(draw,1000)}
}
pause.hidden=false;pause.onclick=()=>{paused=!paused;sync()};
document.addEventListener("visibilitychange",sync);
if("IntersectionObserver" in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{rootMargin:"100px"}).observe(preview)}
draw();sync();
})();
