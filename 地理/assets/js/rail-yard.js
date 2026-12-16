// Yard movements use the same connected centre lines as the track drawing.
const RailYard=(()=>{
 const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 const interpolate=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
 const smooth=f=>f*f*(3-2*f);
 const spacing=65;
 const depotBase=(station,side,roads)=>station+side*(1420+(roads-1)*spacing);
 const refugeOffset=(distance,second=false)=>{
  const blend=(end,start)=>smooth(Math.max(0,Math.min(1,(end-distance)/(end-start))));
  return blend(950,300)+(second?blend(625,300):0);
 };
 function secondRefuge(station,main,offset){
  const marks=Array.from({length:37},(_,i)=>625-(625-300)*i/36);
  return [...marks.map(d=>[station-d,main+offset*refugeOffset(d,true)]),
   ...marks.toReversed().map(d=>[station+d,main+offset*refugeOffset(d,true)])];
 }

 function layOut(add,curve,prefix,station,base,side,roads){
  const trunkX=station+side*975,stemY=roads[0].y;
  add(prefix+"-depot-crossover","crossover",curve(station+side*805,trunkX,0,4.2));
  const head=base-side*(roads.length-1)*spacing;
  add(prefix+"-depot-lead","throat",curve(trunkX,head,4.2,stemY));
  for(let i=0;i<roads.length;i++){
   const {id,y}=roads[i],point=head+side*i*spacing;
   add(id,"storage",[[point,y],[base+side*360,y]]);
   if(i+1<roads.length)add(prefix+"-ladder-"+(i+1),"throat",
    curve(point,point+side*spacing,y,roads[i+1].y));
  }
 }

 function pathFinder(tracks,station,span=3600){
  const edges=[],junctions=[],cache=new Map();
  const id=p=>p.map(n=>Math.round(n*1000)).join(":");
  const project=(p,a,b)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,
    ((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));
   return {p:interpolate(a,b,f),f};
  };
  for(const {points} of tracks){
   if(points.length<2||Math.max(...points.map(p=>p[0]))<station-span||
    Math.min(...points.map(p=>p[0]))>station+span)continue;
   junctions.push(points[0],points.at(-1));
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0];
    if(Math.max(a[0],b[0])<station-span||Math.min(a[0],b[0])>station+span||distance(a,b)<.001)continue;
    const f0=dx?(station-span-a[0])/dx:0,f1=dx?(station+span-a[0])/dx:1;
    const p=interpolate(a,b,Math.max(0,Math.min(f0,f1)));
    const q=interpolate(a,b,Math.min(1,Math.max(f0,f1)));
    if(distance(p,q)>.001)edges.push({a:p,b:q});
   }
  }
  function path(from,to){
   const key=id(from)+"/"+id(to);
   if(cache.has(key))return cache.get(key);
   cache.set(key,null);
   const graph=new Map(),positions=new Map();
   const snap=p=>{
    let best=null,gap=Infinity;
    for(const {a,b} of edges){
     const q=project(p,a,b).p,d=distance(p,q);
     if(d<gap){best=q;gap=d;}
    }
    return gap<.08?best:null;
   };
   const start=snap(from),finish=snap(to);
   if(!start||!finish)return null;
   const aId=id(start),bId=id(finish);
   const candidates=[...junctions,start,finish];
   for(const {a,b} of edges){
    const splits=[{p:a,f:0},{p:b,f:1}];
    for(const p of candidates){
     if(p[0]<Math.min(a[0],b[0])-.002||p[0]>Math.max(a[0],b[0])+.002)continue;
     const q=project(p,a,b);
     if(q.f>0&&q.f<1&&distance(p,q.p)<.002)splits.push({p,f:q.f});
    }
    splits.sort((a,b)=>a.f-b.f);
    for(let i=1;i<splits.length;i++){
     const u=splits[i-1].p,v=splits[i].p,uid=id(u),vid=id(v);
     if(uid===vid)continue;
     for(const [p,k,j] of [[u,uid,vid],[v,vid,uid]]){
      positions.set(k,p);
      if(!graph.has(k))graph.set(k,new Map());
      graph.get(k).set(j,distance(u,v));
     }
    }
   }
   const cost=new Map([[aId,0]]),previous=new Map(),open=new Set([aId]);
   while(open.size){
    let current=null;
    for(const k of open)if(current===null||cost.get(k)<cost.get(current))current=k;
    if(current===bId)break;
    open.delete(current);
    for(const [next,length] of graph.get(current)||[]){
     const candidate=cost.get(current)+length;
     if(candidate>=(cost.get(next)??Infinity))continue;
     previous.set(next,current);cost.set(next,candidate);open.add(next);
    }
   }
   if(!cost.has(bId))return null;
   const points=[];
   for(let k=bId;k!==undefined;k=previous.get(k))points.unshift(positions.get(k));
   const result=polyline(points.length>1?points:[start,[start[0]+.001,start[1]]]);
   cache.set(key,result);
   return result;
  }
  return path;
 }

 function polyline(points){
  const marks=[0];
  for(let i=1;i<points.length;i++)marks.push(marks.at(-1)+distance(points[i-1],points[i]));
  return {
   length:marks.at(-1),
   at(m){
    const i=Math.max(1,marks.findIndex(mark=>mark>=m));
    const j=m>marks.at(-1)?marks.length-1:i;
    const a=points[j-1],b=points[j],len=marks[j]-marks[j-1];
    return {p:interpolate(a,b,(m-marks[j-1])/len),u:[(b[0]-a[0])/len,(b[1]-a[1])/len]};
   }
  };
 }

 function at(path,f,cars){
  const m=path.length*smooth(f),center=path.at(m);
  const heading=center.u[0]<0?-1:1;
  return {p:center.p,cars:cars.map((car,i)=>{
   const spacing=cars.length>1?distance(cars[0].p,cars[1].p):0;
   const sample=path.at(m+heading*(i-(cars.length-1)/2)*spacing);
   return {...car,p:sample.p,u:sample.u.map(v=>v*heading)};
  })};
 }
 return {layOut,depotBase,pathFinder,polyline,at,refugeOffset,secondRefuge};
})();
if(typeof module!=="undefined")module.exports=RailYard;
