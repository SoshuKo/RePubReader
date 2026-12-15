const HavareikiRouteView=(()=>{
 function mount(doc,model,host,summary,extras=[]){
  const svg=(tag,attrs={})=>{const n=doc.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n},tracks=model.tracks.concat(...extras.map(q=>q.tracks)),base=model.spec.chainageKm*1000,trackBounds=tracks.map(t=>({t,lo:Math.min(...t.points.map(p=>p[0])),hi:Math.max(...t.points.map(p=>p[0]))}));
  const background=svg("g"),routeLayer=svg("g"),signalLayer=svg("g"),stockLayer=svg("g");host.replaceChildren(background,routeLayer,signalLayer,stockLayer);let key="",last="",shown=[],signalNodes=[],carNodes=new Map(),project,window,selectedTracks=[];
  const clip=(a,b,lo,hi)=>{if(a[0]===b[0])return a[0]>=lo&&a[0]<=hi?[a,b]:null;const p=(lo-a[0])/(b[0]-a[0]),q=(hi-a[0])/(b[0]-a[0]),u=Math.max(0,Math.min(p,q)),v=Math.min(1,Math.max(p,q));return v>u?[u,v].map(i=>[a[0]+i*(b[0]-a[0]),a[1]+i*(b[1]-a[1])]):null};
  function render(day,t,meters,visible){
   if(!visible)return;const center=Math.round(meters/500)*500,cx=center-base,lo=cx-1500,hi=cx+1500,sec=Math.floor(t),k=day+":"+sec+":"+(model.control.exercise?.revision||0)+":"+center;if(k===last)return;last=k;const snap=model.control.snapshot(day,sec);
   if(key!==String(center)){key=String(center);window=[lo,hi];shown=[];signalNodes=[];selectedTracks=trackBounds.filter(q=>q.hi>=lo&&q.lo<=hi).map(q=>q.t);const segs=[];
    for(const tr of selectedTracks){if(tr.kind==="branch")continue;const points=[];for(let i=1;i<tr.points.length;i++){const p=clip(tr.points[i-1],tr.points[i],lo,hi);if(p)points.push(...p)}if(points.length)segs.push({tr,points})}
    const ys=segs.flatMap(q=>q.points.map(p=>p[1])),min=Math.min(-15,...ys)-6,max=Math.max(18,...ys)+6;project=p=>[18+(p[0]-lo)/3000*884,15+(p[1]-min)/(max-min)*145];const coords=p=>project(p).join(",");
    background.replaceChildren();for(const {tr,points} of segs){const n=svg("polyline",{points:points.map(coords).join(" "),fill:"none",stroke:tr.freight||tr.maintenance?"#78817e":"#66736b","stroke-width":1.7,"stroke-linejoin":"round"});const title=svg("title");title.textContent=tr.id;n.append(title);background.append(n);shown.push({tr,n,points})}
    for(const s of model.control.nearbySignals(lo,hi,false)){const [x,y]=project([s.x,s.y]),n=svg("circle",{cx:x,cy:y,r:2.6,stroke:"#32453d","stroke-width":.4,fill:"#a83f3d"});signalNodes.push({s,n})}signalLayer.replaceChildren(...signalNodes.map(x=>x.n));routeLayer.replaceChildren();carNodes.clear();stockLayer.replaceChildren();
   }
   const states=snap.states.concat(...extras.map(q=>q.stock||[])),local=states.filter(s=>s.cars?.some(c=>c.p[0]>=lo&&c.p[0]<=hi)),paths=[];
   for(const r of snap.activeRoutes){const points=[];for(let i=1;i<r.points.length;i++){const p=clip(r.points[i-1],r.points[i],lo,hi);if(p)points.push(...p)}if(points.length){const n=svg("polyline",{points:points.map(p=>project(p).join(",")).join(" "),fill:"none",stroke:"#438664","stroke-width":4,opacity:.75});const title=svg("title");title.textContent=r.name+" "+(r.unit||r.trip)+" "+(r.kind==="out"?"出庫":"入庫");n.append(title);paths.push(n)}}routeLayer.replaceChildren(...paths);
   for(const {s,n} of signalNodes){const a=model.control.liveAspect(s.id,sec,snap.states,day).aspect,c={red:"#bf4340",yellow:"#e5b64c",green:"#4aa879"}[a];if(n._fill!==c){n.setAttribute("fill",c);n._fill=c}}
   const visibleCars=[];for(const s of local)for(const c of s.cars){if(c.p[0]<lo||c.p[0]>hi)continue;let n=carNodes.get(c.id);if(!n){n=svg("rect",{height:5,rx:1,fill:"#d3934d",stroke:"#845f38","stroke-width":.5});const title=svg("title");title.textContent=s.unit+" "+c.id;n.append(title);carNodes.set(c.id,n)}const [x,y]=project(c.p),w=Math.max(2,(c.design?.length||20)*884/3000);n.setAttribute("x",x-w/2);n.setAttribute("y",y-2.5);n.setAttribute("width",w);visibleCars.push(n)}
   stockLayer.replaceChildren(...visibleCars);
   summary.textContent="観察範囲 "+(hi+base<=0?"起点西側構内 "+(lo+base).toFixed(0)+"–"+(hi+base).toFixed(0)+" m":(lo+base<0?"起点西側構内〜":((lo+base)/1000).toFixed(3)+"–")+Math.min(687.2,(hi+base)/1000).toFixed(3)+" km")+"　｜　線路要素 "+shown.length+"・在線 "+local.length+"編成・予約進路 "+paths.length+"　｜　全線既存構内進路予約 "+snap.activeRoutes.length;
  }
  return {render};
 }return {mount};
})();if(typeof module!=="undefined")module.exports=HavareikiRouteView;
