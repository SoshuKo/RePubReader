// Optional non-revenue transfer exercise; physical reserve and locomotive IDs retained.
function createTransfer(engine,design,trips,options={}){
 const byId=new Map(engine.tracks.map(t=>[t.id,t.points])),node=id=>engine.nodes.get(id),rev=a=>a.slice().reverse(),track=(id,reverse=false)=>reverse?rev(byId.get(id)):byId.get(id),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),P=(...ps)=>{const points=ps.flat().filter((p,i,arr)=>i===0||dist(p,arr[i-1])>1e-8),cum=[0];for(let i=1;i<points.length;i++)cum.push(cum[i-1]+dist(points[i],points[i-1]));return {points,cum,length:cum.at(-1)}},sample=(p,d)=>engine.sample(p,d);
 const waiting=node("HV-MZ-R"),receiver=node("MZ-T1"),route=P(track("HV-MZ-R"),track("HV-reception"),track("M2-TL-1"),track("M2-TL-2"),track("M2-TL-3"),track("MZ-T1-west",true),track("MZ-T1",true),track("MZ-T1-east",true),track("MZ-TH"));
 function at(p,q){let best={error:Infinity,d:0};for(let i=1;i<p.points.length;i++){const a=p.points[i-1],b=p.points[i],v=b.map((x,j)=>x-a[j]),len=dist(a,b),f=Math.max(0,Math.min(1,v.reduce((s,x,j)=>s+x*(q[j]-a[j]),0)/(len*len))),r=a.map((x,j)=>x+v[j]*f),error=dist(q,r);if(error<best.error)best={error,d:p.cum[i-1]+f*len}}if(best.error>1e-6)throw Error("Position off rail");return best.d}
 const wait=at(route,[waiting[0]+8,waiting[1],waiting[2]]),receive=at(route,receiver),delta=68,locWait=wait-delta,locReceive=receive-delta;
 const storage=node("MZ-S6"),fan=node("MZ-F"),head=[fan[0]+110,fan[1],fan[2]],p1=P(track("MZ-S6",true),track("MZ-S6-fan",true),[fan,head]),p2=P([head,fan],track("MZ-transfer-access"),track("MZ-T1-east"),track("MZ-T1")),storageD=at(p1,storage),headD=p1.length,receiveD=at(p2,receiver);
 const westPoint=[node("MZ-TL-J")[0]-30,node("MZ-TL-J")[1],node("MZ-TL-J")[2]],eastPoint=[node("MZ-TH")[0]+30,node("MZ-TH")[1],node("MZ-TH")[2]],west=at(route,westPoint),east=at(route,eastPoint),eastCouple=receive+delta;
 const bypass=P([westPoint,node("MZ-TL-J")],track("MZ-TB-west",true),track("MZ-TB",true),track("MZ-TB-east",true),track("MZ-TH")),bypassEast=at(bypass,eastPoint);
 const back=P(route.points.slice(0,route.cum.findIndex(d=>d>=west)),[westPoint,node("MZ-TL-J")],track("MZ-TB-west",true),track("MZ-TB",true),track("MZ-TB-east",true),track("MZ-TH")),backWait=at(back,sample(route,locWait).p),backEast=at(back,eastPoint);
 const planned=[],hold=(p,d)=>({p,from:d,to:d}),move=(p,from,to)=>({p,from,to}),S=hold(p1,storageD),H=hold(p1,headD),R=hold(route,receive),W=hold(route,wait),LW=hold(route,locWait),LR=hold(route,locReceive);
 function action(start,end,kind,metro,loco,coupled=false){planned.push({start:start*60,end:end*60,kind,metro,loco,coupled})}
 action(0,60,"待機",S,LW);action(60,65,"受渡線へ入換",move(p1,storageD,headD),LW);action(65,67,"進行方向変更",H,LW);action(67,73,"受渡線へ入換",move(p2,0,receiveD),LW);action(73,74,"受渡線停車",R,LW);action(74,86,"機関車入場",R,move(route,locWait,locReceive));action(86,90,"連結・ブレーキ試験",R,LR);action(90,104,"牽引出場",move(route,receive,wait),move(route,locReceive,locWait),true);action(104,109,"折返し・ブレーキ試験",W,LW,true);action(109,123,"推進入場",move(route,wait,receive),move(route,locWait,locReceive),true);action(123,125,"連結解放・留置ブレーキ",R,LR);
 action(125,127,"機回し・西側引上",R,move(route,locReceive,west));action(127,128,"機回し・方向変更",R,hold(route,west));
 action(128,132,"機回し線走行",R,move(bypass,0,bypassEast));action(132,133,"機回し・方向変更",R,hold(route,east));
 action(133,135,"反対側へ連結",R,move(route,east,eastCouple));action(135,137,"反対側連結・ブレーキ試験",R,hold(route,eastCouple),true);
 action(137,139,"連結解放・東側引上",R,move(route,eastCouple,east));action(139,140,"機回し・方向変更",R,hold(route,east));
 action(140,154,"機回し線経由・機関車出場",R,move(back,backEast,backWait));action(154,155,"受渡線停車",R,LW);
 action(155,161,"留置線へ入換",move(p2,receiveD,0),LW);action(161,163,"進行方向変更",H,LW);action(163,168,"留置線へ入換",move(p1,headD,storageD),LW);action(168,1440,"待機",S,LW);
 // Route requests are conservative: reserve the entire relevant corridor, not just the front car.
 const closure=Number(options.closureSeconds??0);if(!Number.isInteger(closure)||closure<0||closure>600)throw Error("Closure outside permitted window");
 const restrictions=closure?[{resource:"transfer",start:5400,end:5400+closure,owner:"指令閉鎖"}]:[],reservations=[],actions=[];
 const resource=a=>a.metro.from!==a.metro.to&&(a.metro.p===p1||a.metro.p===p2)?"yard":a.loco.from!==a.loco.to||a.metro.from!==a.metro.to||a.kind==="機回し・方向変更"||a.kind==="反対側連結・ブレーキ試験"?"transfer":null;
 let delay=0;
 for(const a of planned){
  const length=a.end-a.start,start=a.start+delay,key=resource(a);let granted=start;
  if(key){for(const lock of [...restrictions,...reservations].filter(r=>r.resource===key).sort((a,b)=>a.start-b.start)){if(granted<lock.end&&granted+length>lock.start)granted=lock.end}}
  if(granted>start){
   actions.push({start,end:granted,kind:"信号停止・進路待ち",metro:hold(a.metro.p,a.metro.from),loco:hold(a.loco.p,a.loco.from),coupled:a.coupled,waitingFor:key,delaySeconds:delay});
   delay+=granted-start;
  }
  const end=a.end===86400?86400:granted+length;
  if(end>10800&&a.end!==86400&&a.start>=3600)throw Error("Transfer movement exceeds approved window");
  const b={...a,start:granted,end,resource:key,delaySeconds:delay};actions.push(b);
  if(key)reservations.push({resource:key,start:granted,end,owner:"M2-X01"});
 }
 function authority(t){
  const a=actions.find(a=>a.start<=t&&t<a.end);
  const closed=restrictions.some(r=>r.start<=t&&t<r.end);
  const lock=reservations.find(r=>r.start<=t&&t<r.end);
  return {aspect:closed?"stop":lock?"proceed":"stop",resource:lock?.resource||a?.waitingFor||null,owner:closed?"指令閉鎖":lock?.owner||null,waiting:!!a?.waitingFor,delaySeconds:(a?.delaySeconds||0)+(a?.waitingFor?Math.max(0,t-a.start):0),departureAspect:!closed&&lock&&a?.kind==="牽引出場"?"proceed":"stop",closed};
 }
 function motion(m,T,t,acc,brake){const D=Math.abs(m.to-m.from),sgn=Math.sign(m.to-m.from);if(!D)return {d:m.from,speed:0};const k=1/acc+1/brake,disc=T*T-2*k*D;if(disc<0)throw Error("insufficient time");const v=2*D/(T+Math.sqrt(disc)),ta=v/acc,tb=v/brake;if(v*3.6>20+1e-7)throw Error("speed");let q,s;if(t<ta){q=acc*t*t/2;s=acc*t}else if(t>T-tb){const r=T-t;q=D-brake*r*r/2;s=brake*r}else{q=v*(t-ta/2);s=v}return {d:m.from+sgn*q,speed:s*3.6}}
 function car(m,d,offset,id,type,flip=false){const k=sample(m.p,d),sign=k.u[0]<0?-1:1,q=sample(m.p,d+offset*sign);return {id,type,flip,p:q.p,u:q.u[0]<0?q.u.map(v=>-v):q.u}}
 function frame(day,t){t=Math.max(0,Math.min(86399.999,t));const a=actions.find(a=>a.start<=t&&t<a.end),T=a.end-a.start,elapsed=t-a.start,mm=motion(a.metro,T,elapsed,a.coupled?.15:.3,a.coupled?.3:.4),lm=motion(a.loco,T,elapsed,a.coupled?.15:.3,a.coupled?.3:.4),base=engine.frame(day,t),metro=base.find(s=>s.unit===design.transfer.metro_unit),unit=metro.unit,lid=design.transfer.locomotive;
 const m={...metro,kind:"transfer",transferStatus:a.kind,authority:authority(t),coupled:a.coupled,tripId:null,node:null,p:sample(a.metro.p,mm.d).p,speed:mm.speed,cars:Array.from({length:6},(_,i)=>car(a.metro,mm.d,(i-2.5)*20,unit+"-"+(i+1),i===0||i===5?"Tc":"M",i===5))},l={unit:lid,kind:"transfer",transferStatus:a.kind,authority:authority(t),coupled:a.coupled,tripId:null,node:null,p:sample(a.loco.p,lm.d).p,speed:lm.speed,cars:[car(a.loco,lm.d,0,lid,"L16")]};return base.filter(s=>s.unit!==unit).concat(m,l)}
 const [lo,hi]=design.transfer.window_min;for(const t of trips)for(let i=1;i<t.events.length;i++){const a=t.events[i-1],b=t.events[i];if([a.code,b.code].sort().join(",")==="26,27"&&a.dep<hi&&b.arr>lo)throw Error("Mainline occupation")}for(const m of engine.data.schedule.yardMoves)if(m.site==="MZ"&&m.start<hi&&m.end>lo)throw Error("Yard occupation");
 return {frame,actions,route,wait,receive,design,authority,reservations,restrictions,completion:actions.at(-1).start};
}
const Metro2Transfer={create:createTransfer};
if(typeof module!=='undefined')module.exports=Metro2Transfer;
