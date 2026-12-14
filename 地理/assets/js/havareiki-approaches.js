// Continuous station approach and departure trajectories; no change to the revenue timetable.
function extendHavareiki(base,fleet,vehicle){
 const L=vehicle.length_m,N=vehicle.cars_per_unit,T=new Map(base.tracks.map(t=>[t.id,t.points])),rev=id=>T.get(id).slice().reverse(),jobs=new Map(fleet.jobs.map(j=>[j.id,j])),runs=[],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function makePath(parts){const points=[],cum=[0];for(const part of parts){if(points.length&&dist(points.at(-1),part[0])>1e-7)throw Error("Disconnected approach");for(const p of part){if(points.length){const d=dist(p,points.at(-1));if(d<1e-8)continue;cum.push(cum.at(-1)+d)}points.push(p)}}return {points,cum}}
 function add(trip,kind,platform,handoff,west,parts,through=false){
  const p=makePath(parts),D=p.cum.at(-1)-100,a=through?.6:.4,limit=(through?70:30)/3.6,Tm=Math.ceil(D/limit+limit/(2*a)),v=2*D/(Tm+Math.sqrt(Tm*Tm-2*D/a));
  if(v>limit+1e-7)throw Error("Approach speed");
  if(trip==="HV-R01"){const ret=jobs.get(trip),s=base.returnRun.segments.at(-1);if(D>s.terminal.zone)throw Error("Return arrival zone");let lo=s.start,hi=ret.end;for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(base.returnRun.distance-base.returnRun.frame(mid).position>D)lo=mid;else hi=mid}const start=(lo+hi)/2;runs.push({trip,kind,platform,handoff,west,p,D,T:handoff-start,start,end:handoff,through,a,v,returnRun:true});return}
  const out=kind==="out";runs.push({trip,kind,platform,handoff,west,p,D,T:Tm,start:out?handoff:handoff-Tm,end:out?handoff+Tm:handoff,through,a,v})
 }
 function terminal(trip,kind,platform,handoff){const j=jobs.get(trip),out=kind==="out",west=(out?j.to:j.from)!=="34",pi=base.platforms.findIndex(p=>p.id===platform),y=base.platforms[pi].y,id=platform,k=3-pi;let parts;
  if(west){const a=T.get(id+"-west")[0];parts=[[[50,y],[0,y],[-170,y]],rev(id+"-west")];if(out)parts.push([a,[-1300,4.2],[-1350,4.2]]);else parts.push([a,[-1050,4.2]],rev("HV-west-crossover"),[[-1250,0],[-1300,0],[-1350,0]])}
  else{parts=[[[-50,y],[0,y],[170,y]],T.get(id+"-fan"),...Array.from({length:3-k},(_,i)=>T.get("HV-platform-ladder-"+(k+i))),T.get("HV-east-access")];if(out)parts.push([[1250,4.2],[1280,4.2]],T.get("HV-east-crossover"),[[1480,0],[1500,0],[1550,0]]);else parts.push([[1250,4.2],[1500,4.2],[1550,4.2]])}
  add(trip,kind,id,handoff,west,parts)
 }
 for(const q of base.moves)terminal(q.trip,q.kind,q.platform,q.handoff);
 for(const q of base.visits){terminal(q.arrival,"in",q.platform,q.start);terminal(q.departure,"out",q.platform,q.end)}
 for(const q of base.through){const dir=q.platform==="HV-P2"?1:0,y=dir?4.2:0;for(const kind of ["in","out"]){const out=kind==="out",west=(dir?-1:1)*(out?1:-1)<0;add(q.trip,kind,"HV-P"+(dir+1),out?q.end:q.start,west,[[[west?50:-50,y],[0,y],[west?-1300:1500,y],[west?-1350:1550,y]]],true)}}
 function motion(r,t){if(r.returnRun){const q=base.returnRun.frame(t);return q?{d:50+base.returnRun.distance-q.position,speed:q.speed}:{d:50,speed:0}}const u=Math.max(0,Math.min(r.T,r.kind==="out"?t-r.start:r.end-t)),ta=r.v/r.a;return {d:50+(u<ta?r.a*u*u/2:r.v*(u-ta/2)),speed:Math.min(r.v,r.a*u)*3.6}}
 function frame(t,day=0){const states=base.frame(t,day).slice();for(const r of runs){if(t<r.start||t>=r.end)continue;const unit=fleet.unitFor(day,r.trip);if(!unit)throw Error("No unit "+r.trip);if(states.some(s=>s.unit===unit))throw Error("Duplicate approach "+unit);const {d,speed}=motion(r,t),q=base.sample(r.p,d),sign=r.west?-1:1;states.push({unit,p:q.p,speed,status:r.trip==="HV-R01"?"回送接近":r.kind==="out"?"営業発車":"営業接近",track:r.platform,tripId:r.trip,cars:Array.from({length:N},(_,i)=>{const c=base.sample(r.p,d+(i-(N-1)/2)*L*sign),u=c.u[0]<0?c.u.map(v=>-v):c.u;return {id:unit+"-"+(i+1),p:c.p,u}})})}return states}
 const extra=[{id:"HV-west-extension-down",points:[[-1350,0],[-1300,0]],kind:"main"},{id:"HV-west-extension-up",points:[[-1350,4.2],[-1300,4.2]],kind:"main"},{id:"HV-east-extension-down",points:[[1500,0],[1550,0]],kind:"main"},{id:"HV-east-extension-up",points:[[1500,4.2],[1550,4.2]],kind:"main"}];
 return {...base,tracks:base.tracks.concat(extra),frame,runs,motionApproach:motion,approachSpec:{westM:-1300,eastM:1500,terminalSpeedKmh:30,throughSpeedKmh:70,scope:"駅前後2.8km。駅間全体の走行は別工程。"}}
}
const HavareikiApproaches={extend:extendHavareiki};
if(typeof module!=='undefined')module.exports=HavareikiApproaches;
