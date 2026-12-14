// Radeiki local station and depot operations. Full-line approach trajectories are not part of this model.
function createRadeikiDepot(trips,fleet,vehicle){
 const spec={station:"29",chainageKm:275.3,storageTracks:11,storageLength:180,spacing:6,terminalTracks:4,throughTracks:2,gaugeMm:1468.5,voltage:1500,speedKmh:20,clearance:30,railLevel:0};
 const N=vehicle.cars_per_unit,L=vehicle.length_m,tracks=[],nodes={},paths=new Map(),pt=(x,y)=>[x,y],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),line=(id,a,b,kind)=>{tracks.push({id,points:[a,b],kind});return [a,b]},curve=(id,a,b,s0,s1,kind)=>{const dx=b[0]-a[0],n=Math.ceil(Math.abs(dx)/2),p=Array.from({length:n+1},(_,i)=>{const t=i/n;return [a[0]+dx*t,a[1]+(b[1]-a[1])*t*t*(3-2*t)+s0*dx*t*(1-t)**2-s1*dx*t*t*(1-t)]});tracks.push({id,points:p,kind});return p};
 const platforms=Array.from({length:4},(_,i)=>({id:"RD-P"+(i+3),y:12+i*6})),tap=i=>pt(350+i*100,33+i*15);
 for(const [i,y] of [0,4.2].entries())line("RD-P"+(i+1),pt(-650,y),pt(650,y),"main");
 const platformPaths=platforms.map((p,i)=>{const k=3-i;line(p.id,pt(-170,p.y),pt(170,p.y),"terminal");return curve(p.id+"-fan",pt(170,p.y),tap(k),0,.15,"throat")});
 const ladder=Array.from({length:3},(_,i)=>line("RD-platform-ladder-"+i,tap(i),tap(i+1),"throat"));
 // Proposed station approaches; local train trajectories begin/end at the platform.
 for(const [i,y] of [0,4.2].entries()){line("RD-west-main-"+i,pt(-1300,y),pt(-650,y),"main");line("RD-east-main-"+i,pt(650,y),pt(1500,y),"main")}
 for(const [i,p] of platforms.entries())curve(p.id+"-west",pt(-650-i*100,4.2),pt(-170,p.y),0,0,"approach");
 curve("RD-east-access",tap(3),pt(1250,4.2),.15,0,"approach");
 curve("RD-west-crossover",pt(-1250,0),pt(-1050,4.2),0,0,"approach");
 curve("RD-east-crossover",pt(1280,4.2),pt(1480,0),0,0,"approach");
 const roadTap=i=>pt(1050+i*64,105+i*6);
 const lead=curve("RD-lead",tap(3),roadTap(0),.15,6/64,"lead");
 const roadLadder=Array.from({length:10},(_,i)=>line("RD-yard-ladder-"+i,roadTap(i),roadTap(i+1),"throat"));
 const roads=Array.from({length:11},(_,i)=>{const id="RD-S"+String(i+1).padStart(2,"0"),a=roadTap(i),b=pt(a[0]+150,a[1]-6),c=pt(b[0]+180,b[1]);const branch=curve(id+"-fan",a,b,6/64,0,"throat");line(id,b,c,"storage");const center=pt(b[0]+90,b[1]);nodes[id]=center;return {id,branch,b,center,c}});
 function path(i,j){const key=i+":"+j;if(paths.has(key))return paths.get(key);const r=roads[j],p=platforms[i],parts=[[pt(-60,p.y),pt(170,p.y)],platformPaths[i],...ladder.slice(3-i),lead,...roadLadder.slice(0,j),r.branch,[r.b,r.center,r.c]],points=[],cum=[0];for(const part of parts){if(points.length&&dist(points.at(-1),part[0])>1e-7)throw Error("Disconnected "+key);for(const q of part){if(points.length){const d=dist(points.at(-1),q);if(d<1e-8)continue;cum.push(cum.at(-1)+d)}points.push(q)}}const start=60,end=cum.at(-1)-90,D=end-start,a=.25,b=.35,k=1/a+1/b,limit=spec.speedKmh/3.6,T=Math.ceil(D/limit+limit*k/2)+5,v=2*D/(T+Math.sqrt(T*T-2*k*D));const out={points,cum,start,end,D,T,v,a,b};paths.set(key,out);return out}
 function sample(p,d){d=Math.max(0,Math.min(p.cum.at(-1),d));let lo=0,hi=p.points.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(p.cum[m]<d)lo=m;else hi=m}const a=p.points[lo],b=p.points[hi],D=p.cum[hi]-p.cum[lo],f=(d-p.cum[lo])/D;return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],u:[(b[0]-a[0])/D,(b[1]-a[1])/D]}}
 function motion(p,t){t=Math.max(0,Math.min(p.T,t));const {v,a,b,D,T}=p,ta=v/a,tb=v/b;if(t<ta)return [p.start+a*t*t/2,a*t];if(t>T-tb)return [p.end-b*(T-t)**2/2,b*(T-t)];return [p.start+v*(t-ta/2),v]}
 const first=fleet.roles.filter(r=>r.initial==="29"),last=fleet.roles.filter(r=>r.final==="29").sort((a,b)=>b.jobs.at(-1).end-a.jobs.at(-1).end),assign=new Map(last.map((r,i)=>[r.next,i])),moves=[],visits=[],reservations=platforms.map(()=>[]);
 function reserve(i,start,end){reservations[i].push({start,end})}
 function free(i,start,end){return reservations[i].every(r=>end+spec.clearance<=r.start+1e-7||start>=r.end+spec.clearance-1e-7)}
 for(const r of fleet.roles)for(let i=1;i<r.jobs.length;i++){const a=r.jobs[i-1],b=r.jobs[i];if(a.to==="29"){visits.push({role:r.index,start:a.end-30,end:b.start+30,arrival:a.id,departure:b.id})}}
 for(const v of visits.sort((a,b)=>a.start-b.start)){const i=platforms.findIndex((_,i)=>free(i,v.start,v.end));if(i<0)throw Error("Day platform capacity");v.platform=i;reserve(i,v.start,v.end)}
 const pending=first.map(r=>({kind:"out",role:r.index,trip:r.jobs[0].id,handoff:r.jobs[0].start,road:assign.get(r.index)})).sort((a,b)=>b.handoff-a.handoff).concat(last.map(r=>({kind:"in",role:r.index,trip:r.jobs.at(-1).id,handoff:r.jobs.at(-1).end,road:assign.get(r.next)})).sort((a,b)=>a.handoff-b.handoff));
 for(const m of pending){let chosen;for(let shift=0;shift<=1200&&!chosen;shift+=5)for(let i=0;i<4&&!chosen;i++){const p=path(i,m.road),out=m.kind==="out",start=out?m.handoff-30-p.T-shift:m.handoff+30+shift,end=start+p.T,pa=out?start:m.handoff-30,pb=out?m.handoff+30:end;if(start<0||end>=86400||!free(i,pa,pb)||moves.some(q=>start<q.end+30&&end+30>q.start))continue;chosen={...m,start,end,p,platform:i};reserve(i,pa,pb)}if(!chosen)throw Error("No depot slot "+m.trip);moves.push(chosen)}
 const byTrip=new Map(fleet.jobs.map(j=>[j.id,j])),through=trips.flatMap(t=>{const i=t.events.findIndex(e=>e.code==="29");if(i<=0||i>=t.events.length-1)return [];const j=byTrip.get(t.id),q=t.events[i],dir=t.events[i-1].code==="28"?0:1;return [{trip:t.id,start:q.arr*60+(j?.delay||0),end:q.dep*60+(j?.delay||0),dir}]});
 function frame(t,day=0){const ids=fleet.assignments(day),states=[];const stock=(unit,p,d,v,status,track)=>{const q=sample(p,d);states.push({unit,p:q.p,speed:v*3.6,status,track,cars:Array.from({length:N},(_,i)=>{const q=sample(p,d+(i-(N-1)/2)*L);return {id:unit+"-"+(i+1),p:q.p,u:q.u}})})};
 for(const m of moves){const out=m.kind==="out",active=t>=m.start&&t<m.end,parked=out?t<m.start:t>=m.end,wait=out?t>=m.end&&t<m.handoff:t>=m.handoff&&t<m.start;if(!active&&!parked&&!wait)continue;const [d,v]=active?motion(m.p,out?m.end-t:t-m.start):[wait?m.p.start:m.p.end,0];stock(ids[m.role].unit,m.p,d,v,active?(out?"出庫回送":"入庫回送"):wait?"駅待機":"留置",active?"連絡線":wait?platforms[m.platform].id:roads[m.road].id)}
 for(const q of visits)if(t>=q.start+30&&t<q.end-30){const p=path(q.platform,0);stock(ids[q.role].unit,p,p.start,0,"折返し待機",platforms[q.platform].id)}
 for(const q of through)if(t>=q.start&&t<q.end){const y=q.dir===0?0:4.2,p={points:[[-60,y],[60,y]],cum:[0,120]};stock(fleet.unitFor(day,q.trip)||q.trip,p,60,0,"途中停車","RD-P"+(q.dir+1))}
 const p=path(0,10);stock("HV-R03",p,p.end,0,"予備","RD-S11");return states}
 return {spec,tracks,nodes,roads,platforms,moves,visits,through,frame,sample,motion,reservations};
}
const RadeikiDepot={create:createRadeikiDepot};
if(typeof module!=='undefined')module.exports=RadeikiDepot;
