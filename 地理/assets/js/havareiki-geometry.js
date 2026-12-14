// Local station/depot geometry based on the established Radeiki track design method.
// The station geometry is newly designed; geographic survey and through approach running are separate.
function createHavareikiGeometry(plan,fleet,vehicle){
 const spec={station:"30",chainageKm:514.3,storageTracks:6,storageLength:180,spacing:6,terminalTracks:4,throughTracks:2,gaugeMm:1468.5,voltage:1500,speedKmh:25,clearance:30,railLevel:0};
 const N=vehicle.cars_per_unit,L=vehicle.length_m,tracks=[],nodes={},paths=new Map(),pt=(x,y)=>[x,y],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),line=(id,a,b,kind)=>{tracks.push({id,points:[a,b],kind});return [a,b]},curve=(id,a,b,s0,s1,kind)=>{const dx=b[0]-a[0],n=Math.ceil(Math.abs(dx)/2),p=Array.from({length:n+1},(_,i)=>{const t=i/n;return [a[0]+dx*t,a[1]+(b[1]-a[1])*t*t*(3-2*t)+s0*dx*t*(1-t)**2-s1*dx*t*t*(1-t)]});tracks.push({id,points:p,kind});return p};
 const platforms=Array.from({length:4},(_,i)=>({id:"HV-P"+(i+3),y:12+i*6})),tap=i=>pt(350+i*100,33+i*15);
 for(const [i,y] of [0,4.2].entries())line("HV-P"+(i+1),pt(-650,y),pt(650,y),"main");
 const platformPaths=platforms.map((p,i)=>{const k=3-i;line(p.id,pt(-170,p.y),pt(170,p.y),"terminal");return curve(p.id+"-fan",pt(170,p.y),tap(k),0,.15,"throat")});
 const ladder=Array.from({length:3},(_,i)=>line("HV-platform-ladder-"+i,tap(i),tap(i+1),"throat"));
 // Proposed station approaches; local train trajectories begin/end at the platform.
 for(const [i,y] of [0,4.2].entries()){line("HV-west-main-"+i,pt(-1300,y),pt(-650,y),"main");line("HV-east-main-"+i,pt(650,y),pt(1500,y),"main")}
 for(const [i,p] of platforms.entries())curve(p.id+"-west",pt(-650-i*100,4.2),pt(-170,p.y),0,0,"approach");
 curve("HV-east-access",tap(3),pt(1250,4.2),.15,0,"approach");
 curve("HV-west-crossover",pt(-1250,0),pt(-1050,4.2),0,0,"approach");
 curve("HV-east-crossover",pt(1280,4.2),pt(1480,0),0,0,"approach");
 const roadTap=i=>pt(1050+i*64,105+i*6);
 const lead=curve("HV-lead",tap(3),roadTap(0),.15,6/64,"lead");
 const roadLadder=Array.from({length:5},(_,i)=>line("HV-yard-ladder-"+i,roadTap(i),roadTap(i+1),"throat"));
 const roads=Array.from({length:6},(_,i)=>{const id="HV-S"+String(i+1),a=roadTap(i),b=pt(a[0]+150,a[1]-6),c=pt(b[0]+180,b[1]);const branch=curve(id+"-fan",a,b,6/64,0,"throat");line(id,b,c,"storage");const center=pt(b[0]+90,b[1]);nodes[id]=center;return {id,branch,b,center,c}});
 function path(i,j){const key=i+":"+j;if(paths.has(key))return paths.get(key);const r=roads[j],p=platforms[i],parts=[[pt(-60,p.y),pt(170,p.y)],platformPaths[i],...ladder.slice(3-i),lead,...roadLadder.slice(0,j),r.branch,[r.b,r.center,r.c]],points=[],cum=[0];for(const part of parts){if(points.length&&dist(points.at(-1),part[0])>1e-7)throw Error("Disconnected "+key);for(const q of part){if(points.length){const d=dist(points.at(-1),q);if(d<1e-8)continue;cum.push(cum.at(-1)+d)}points.push(q)}}const start=60,end=cum.at(-1)-90,D=end-start,a=.25,b=.35,k=1/a+1/b,limit=spec.speedKmh/3.6,T=plan.spec.moveSeconds,v=2*D/(T+Math.sqrt(T*T-2*k*D));if(!Number.isFinite(v)||v>limit)throw Error('Yard speed '+key+' '+v);const out={points,cum,start,end,D,T,v,a,b};paths.set(key,out);return out}
 function sample(p,d){d=Math.max(0,Math.min(p.cum.at(-1),d));let lo=0,hi=p.points.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(p.cum[m]<d)lo=m;else hi=m}const a=p.points[lo],b=p.points[hi],D=p.cum[hi]-p.cum[lo],f=(d-p.cum[lo])/D;return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],u:[(b[0]-a[0])/D,(b[1]-a[1])/D]}}
 function motion(p,t){t=Math.max(0,Math.min(p.T,t));const {v,a,b,D,T}=p,ta=v/a,tb=v/b;if(t<ta)return [p.start+a*t*t/2,a*t];if(t>T-tb)return [p.end-b*(T-t)**2/2,b*(T-t)];return [p.start+v*(t-ta/2),v]}

 const roadsBy=new Map(roads.map((r,i)=>[r.id,i])),platformBy=new Map(platforms.map((p,i)=>[p.id,i]));
 const moves=plan.moves.map(m=>({...m,p:path(platformBy.get(m.platform),roadsBy.get(m.road))}));
 function frame(t,day=0){const states=plan.frame(t,day),ids=fleet.assignments(day);return states.map(s=>{
  const m=moves.find(m=>ids[m.role].unit===s.unit&&t>=m.start&&t<m.end);
  let p,d,v=0;if(m){p=m.p;[d,v]=motion(p,m.kind==="out"?m.end-t:t-m.start)}
  else if(roadsBy.has(s.track)){p=path(0,roadsBy.get(s.track));d=p.end}
  else if(platformBy.has(s.track)){p=path(platformBy.get(s.track),0);d=p.start}
  else if(s.track==="HV-P1"||s.track==="HV-P2"){const y=s.track==="HV-P1"?0:4.2;p={points:[[-60,y],[60,y]],cum:[0,120]};d=60}
  else throw Error("Unmapped berth "+s.track);
  const q=sample(p,d);return {...s,p:q.p,speed:v*3.6,status:m?(m.kind==="out"?"出庫回送":"入庫回送"):s.unit==="HV-R04"?"予備":s.status,cars:Array.from({length:N},(_,i)=>{const c=sample(p,d+(i-(N-1)/2)*L);return {id:s.unit+"-"+(i+1),p:c.p,u:c.u}})};
 }) }
 return {...plan,spec:{...plan.spec,...spec},tracks,nodes,roads,platforms,moves,frame,sample,motion};
}
const HavareikiGeometry={create:createHavareikiGeometry};
if(typeof module!=="undefined")module.exports=HavareikiGeometry;
