// Daley non-revenue transfer exercise.
function createDaleyTransfer(engine,design,trips){
 "use strict";
 const d=engine.data, tr=d.transfer_link, spec=d.transfer_operation, T=new Map(engine.tracks.map(t=>[t.id,t.points])),node=id=>engine.nodes.get(id),track=(id,reverse=false)=>{const p=T.get(id);if(!p)throw Error("Missing track "+id);return reverse?p.slice().reverse():p},dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 function P(...parts){for(let i=1;i<parts.length;i++)if(dist(parts[i-1].at(-1),parts[i][0])>1e-7)throw Error("Disconnected route");const points=parts.flat().filter((p,i,a)=>!i||dist(p,a[i-1])>1e-8),cum=[0];for(let i=1;i<points.length;i++)cum.push(cum[i-1]+dist(points[i],points[i-1]));return {points,cum,length:cum.at(-1)}}
 const at=(p,q)=>{let best={error:Infinity,d:0};for(let i=1;i<p.points.length;i++){const a=p.points[i-1],b=p.points[i],v=b.map((x,j)=>x-a[j]),l=dist(a,b),f=Math.max(0,Math.min(1,v.reduce((s,x,j)=>s+x*(q[j]-a[j]),0)/(l*l))),r=a.map((x,j)=>x+v[j]*f),error=dist(q,r);if(error<best.error)best={error,d:p.cum[i-1]+f*l}}if(best.error>1e-6)throw Error("Off track "+q);return best.d};
 const sample=engine.sample,p1=P(track("DL-S8",true),track("DL-S8-fan",true),track("DL-lead",true)),p2=P(track("DL-lead"),track("DL-transfer-access"),track("DL-T1-west"),track("DL-T1"),track("DL-T1-east"));
 const route=P(track("DL-T1-west"),track("DL-T1"),track("DL-T1-east"),track("M1-TL-3",true),track("M1-TL-2",true),track("M1-TL-1",true),track("HV-reception"),track("HV-DL-R"));
 const head=[15320,0,-12],store=at(p1,node("DL-S8")),head1=at(p1,head),head2=at(p2,head),receiver=at(route,node("DL-T1")),receiver2=at(p2,node("DL-T1")),wait=at(route,[node("HV-DL-R")[0]-15,61,5]),delta=68,locReceive=receiver+delta,locWait=wait+delta;
 const hold=(p,d)=>({p,from:d,to:d}),move=(p,from,to)=>({p,from,to}),S=hold(p1,store),H=hold(p1,head1),R=hold(route,receiver),W=hold(route,wait),LW=hold(route,locWait),LR=hold(route,locReceive),actions=[];
 function action(a,b,kind,metro,loco,coupled=false){actions.push({start:a*60,end:b*60,kind,metro,loco,coupled})}
 action(0,60,"待機",S,LW);action(60,65,"留置線から引上",move(p1,store,head1),LW);action(65,67,"方向変更",H,LW);action(67,74,"受渡線へ入換",move(p2,head2,receiver2),LW);action(74,75,"受渡線停車",R,LW);
 action(75,94,"機関車入場",R,move(route,locWait,locReceive));action(94,98,"連結・ブレーキ試験",R,LR,true);action(98,117,"牽引出場",move(route,receiver,wait),move(route,locReceive,locWait),true);action(117,121,"折返し・ブレーキ試験",W,LW,true);action(121,140,"推進入場",move(route,wait,receiver),move(route,locWait,locReceive),true);action(140,144,"解放・留置ブレーキ",R,LR);action(144,163,"機関車出場",R,move(route,locReceive,locWait));action(163,170,"留置線へ入換",move(p2,receiver2,head2),LW);action(170,172,"方向変更",H,LW);action(172,177,"留置線復帰",move(p1,head1,store),LW);action(177,1440,"待機",S,LW);
 function motion(m,T,t,acc,brake){const D=Math.abs(m.to-m.from),sgn=Math.sign(m.to-m.from);if(!D)return {d:m.from,speed:0};const k=1/acc+1/brake,disc=T*T-2*k*D;if(disc<0)throw Error("Insufficient time");const v=2*D/(T+Math.sqrt(disc)),ta=v/acc,tb=v/brake;if(v*3.6>20+1e-7)throw Error("Speed limit");let q,s;if(t<ta){q=acc*t*t/2;s=acc*t}else if(t>T-tb){const r=T-t;q=D-brake*r*r/2;s=brake*r}else{q=v*(t-ta/2);s=v}return {d:m.from+sgn*q,speed:s*3.6}}
 function position(a,m,t){return motion(m,a.end-a.start,t-a.start,a.coupled?.15:.3,a.coupled?.3:.4)}
 function car(m,d,offset,id,type,flip=false){const k=sample(m.p,d),sign=k.u[0]<0?-1:1,q=sample(m.p,d+offset*sign);return {id,type,flip,p:q.p,u:q.u[0]<0?q.u.map(v=>-v):q.u}}
 function frame(day,t){t=Math.max(0,Math.min(86399.999,t));const a=actions.find(a=>a.start<=t&&t<a.end),mm=position(a,a.metro,t),lm=position(a,a.loco,t),base=engine.frame(day,t),metro=base.find(s=>s.unit===spec.metro_unit),unit=metro.unit,lid=spec.locomotive;
 return base.filter(s=>s.unit!==unit).concat({...metro,kind:"transfer",transferStatus:a.kind,coupled:a.coupled,tripId:null,node:null,p:sample(a.metro.p,mm.d).p,speed:mm.speed,cars:Array.from({length:6},(_,i)=>car(a.metro,mm.d,(i-2.5)*20,unit+"-"+(i+1),i===0||i===5?"Tc":"M",i===5))},{unit:lid,kind:"transfer",transferStatus:a.kind,coupled:a.coupled,tripId:null,node:null,p:sample(a.loco.p,lm.d).p,speed:lm.speed,cars:[car(a.loco,lm.d,0,lid,"L16")]})}
 const [lo,hi]=tr.planned_window_min;for(const t of trips)for(let i=1;i<t.events.length;i++){const a=t.events[i-1],b=t.events[i];if([a.code,b.code].sort().join(",")==="05,22"&&a.dep<hi&&b.arr>lo)throw Error("Mainline occupation")}
 for(const m of d.schedule.moves)if(m.site==="DL"&&m.start<hi&&m.end>lo)throw Error("Yard occupation");
 return {frame,actions,route,wait,receiver,spec,design,completion:177*60};
}
const Metro1Transfer={create:createDaleyTransfer};
if(typeof module!=='undefined')module.exports=Metro1Transfer;
