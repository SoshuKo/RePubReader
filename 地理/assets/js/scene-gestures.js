// Shared native pointer and wheel gestures. No external dependencies.
const SceneGestures=(()=>{
 const controllers=new WeakMap(),managed=new WeakSet();
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),box=root=>root.getAttribute("viewBox").trim().split(/[ ,]+/).map(Number);
 function metrics(root){const b=box(root),r=root.getBoundingClientRect(),s=Math.min(r.width/b[2],r.height/b[3]);return {s,cx:r.left+r.width/2,cy:r.top+r.height/2}}
 function shift(root,g,ratio){const {s,cx,cy}=metrics(root);if(!Number.isFinite(s)||s<=0)return [0,0];return [((g.x-g.dx-cx)*(1-1/ratio)-g.dx/ratio)/s,((g.y-g.dy-cy)*(1-1/ratio)-g.dy/ratio)/s]}
 function centered(root,scale=1,dx=0,dy=0){const r=root.getBoundingClientRect();return {scale,dx,dy,x:r.left+r.width/2,y:r.top+r.height/2}}
 function setZoom(select,value){const z=String(Math.round(clamp(value,1,8)*1000)/1000);if(select.options){let option=[...select.options].find(o=>o.value===z);for(const o of [...select.options])if(o.dataset?.gesture==="yes"&&o!==option)o.remove();if(!option){option=document.createElement("option");option.value=z;option.textContent=z+"倍";option.dataset.gesture="yes";select.append(option)}}select.value=z;return Number(z)}
 function install(root,change,reset,arrows=false){
  const active=new Map();let moved=false,suppress=0,tap=null;
  const listen=(name,fn,opts)=>root.addEventListener(name,e=>{if(!managed.has(root))fn(e)},opts),capture=id=>{try{root.setPointerCapture?.(id)}catch(_){}};
  if(root.style){root.style.touchAction="none";root.style.cursor="grab"}
  const p=e=>({x:e.clientX,y:e.clientY}),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  listen("pointerdown",e=>{if(e.pointerType!=="touch"&&e.button!==0)return;if(!active.size){moved=false;suppress=0;tap=e.pointerType==="touch"?e.target?.closest?.("[data-car],[data-unit]"):null}const q=p(e);active.set(e.pointerId,{...q,start:q});if(e.pointerType==="touch")capture(e.pointerId);if(active.size>1){moved=true;tap=null;for(const id of active.keys())capture(id)}});
  listen("pointermove",e=>{const old=active.get(e.pointerId);if(!old)return;const q=p(e),other=[...active].find(([id])=>id!==e.pointerId)?.[1];if(!moved&&!other&&dist(old.start,q)<4)return;
   if(!moved){moved=true;tap=null;capture(e.pointerId)}if(root.style)root.style.cursor="grabbing";e.preventDefault();
   if(other){const a=mid(old,other),b=mid(q,other),d0=dist(old,other),d1=dist(q,other);change({dx:b.x-a.x,dy:b.y-a.y,x:b.x,y:b.y,scale:d0>4&&d1>4?clamp(d1/d0,.5,2):1})}
   else change({dx:q.x-old.x,dy:q.y-old.y,x:q.x,y:q.y,scale:1});active.set(e.pointerId,{...q,start:old.start});
  });
  const end=(e,up=false)=>{if(!active.delete(e.pointerId))return;if(up&&!moved&&tap?.isConnected&&typeof MouseEvent!=="undefined"){tap.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true}));suppress=Date.now()+450}else if(moved)suppress=Date.now()+450;if(!active.size){tap=null;moved=false;if(root.style)root.style.cursor="grab"}};
  listen("pointerup",e=>end(e,true));for(const n of ["pointercancel","lostpointercapture","pointerleave"])listen(n,e=>{if(n==="lostpointercapture"&&e.target&&e.target!==root)return;if(n!=="pointerleave"||!root.hasPointerCapture?.(e.pointerId))end(e)});
  listen("click",e=>{if(Date.now()<suppress){e.preventDefault();e.stopImmediatePropagation()}},true);
  listen("wheel",e=>{e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1);change({dx:0,dy:0,x:e.clientX,y:e.clientY,scale:Math.exp(-clamp(delta,-200,200)*.0025)})},{passive:false});
  listen("keydown",e=>{if(e.defaultPrevented)return;if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();change(centered(root,e.key==="-"?1/1.25:1.25))}else if(e.key==="0"){e.preventDefault();reset()}else if(arrows&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();const step=e.shiftKey?120:40;change(centered(root,1,e.key==="ArrowLeft"?step:e.key==="ArrowRight"?-step:0,e.key==="ArrowUp"?step:e.key==="ArrowDown"?-step:0))}});
  const controller={zoom:scale=>change(centered(root,scale)),reset,change};controllers.set(root,controller);return controller;
 }
 function localBox(root,g,bounds,minWidth=35){const b=box(root),w=clamp(b[2]/g.scale,minWidth,bounds[2]),ratio=b[2]/w,h=b[3]/ratio,[dx,dy]=shift(root,g,ratio),cx=b[0]+b[2]/2+dx,cy=b[1]+b[3]/2+dy;
  const fit=(p,l,size,span)=>span>=size?l+size/2:clamp(p,l+span/2,l+size-span/2);return [fit(cx,bounds[0],bounds[2],w)-w/2,fit(cy,bounds[1],bounds[3],h)-h/2,w,h]}
 function bridge(host,roots,active,after=()=>{}){for(const root of roots)managed.add(root);return install(host,g=>{controllers.get(active())?.change(g);after()},()=>{controllers.get(active())?.reset();after()},true)}
 return {install,bridge,box,shift,centered,setZoom,localBox};
})();if(typeof module!=="undefined")module.exports=SceneGestures;
