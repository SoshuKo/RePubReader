// Maridia depot maintenance exercise, independent of the revenue timetable.
function createWorkshop(engine,vehicle,loco,trips){
 const spec=engine.data.maridia_depot.workshop,T=new Map(engine.tracks.map(t=>[t.id,t.points])),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),L=vehicle.length_m,N=vehicle.cars_per_unit,half=L*N/2,lh=loco.length_over_couplers_mm/2000,gap=half+lh;
 function path(id){const parts=[T.get("MD-access"),T.get(id+"-fan"),T.get(id)],points=[],cum=[0];for(const part of parts){if(points.length&&dist(points.at(-1),part[0])>1e-7)throw Error("Disconnected "+id);for(const p of part){if(points.length){const d=dist(points.at(-1),p);if(d<1e-9)continue;cum.push(cum.at(-1)+d)}points.push(p)}}return {id,points,cum,length:cum.at(-1),center:cum.at(-1)-dist(T.get(id)[0],T.get(id).at(-1))/2}}
 const P=Object.fromEntries(["MD-L1","MD-R1","MD-I1","MD-W1","MD-S1","MD-R2"].map(id=>[id,path(id)])),lead=150,lhLead=lead-gap,at=(p,d)=>({p,d}),st=id=>at(P[id],P[id].center),reversal=p=>at(p,lead),lr=p=>at(p,lhLead),lAt=p=>at(p,p.center-gap);
 let train=st("MD-R1"),enginePos=st("MD-L1"),actions=[],t=3600;
 function add(minutes,label,trainTo=train,locoTo=enginePos,coupled=false,trainLabel=label,locoLabel=label){
  const T=minutes*60,move=(a,b)=>{if(a.p!==b.p)throw Error("Path");return {p:a.p,from:a.d,to:b.d}},tm=move(train,trainTo),lm=move(enginePos,locoTo);
  if(coupled&&(tm.p!==lm.p||Math.abs(tm.from-lm.from-gap)>1e-7||Math.abs(tm.to-lm.to-gap)>1e-7))throw Error("Coupling geometry");
  actions.push({start:t,end:t+T,label,trainLabel,locoLabel,train:tm,loco:lm,coupled});t+=T;train=trainTo;enginePos=locoTo;
 }
 const lSwitch=p=>{enginePos=at(p,enginePos.d)},tSwitch=p=>{train=at(p,train.d)};
 add(4,"機関車引上",train,lr(P["MD-L1"]),false,"受入待ち");lSwitch(P["MD-R1"]);
 add(2,"方向変更",train,enginePos,false,"受入待ち");
 add(4,"受渡線へ入換",train,lAt(P["MD-R1"]),false,"受入待ち");
 add(4,"連結・ブレーキ試験",train,enginePos,true);
 add(5,"検修線へ牽引・引上",reversal(P["MD-R1"]),lr(P["MD-R1"]),true);
 tSwitch(P["MD-I1"]);lSwitch(P["MD-I1"]);
 add(2,"方向変更",train,enginePos,true);
 add(5,"検修線へ推進",st("MD-I1"),lAt(P["MD-I1"]),true);
 add(4,"解放・留置ブレーキ",train,enginePos,true);
 add(4,"機関車引上",train,lr(P["MD-I1"]),false,"日常検査");lSwitch(P["MD-L1"]);
 add(2,"方向変更",train,enginePos,false,"日常検査");
 add(4,"機関車帰区",train,st("MD-L1"),false,"日常検査");
 add(20,"日常検査",train,enginePos,false,"日常検査","留置・充電");
 function self(to,label,minutes=4){const from=train.p;add(minutes,label+"・引上",reversal(from),enginePos,false,label+"・引上","留置・充電");tSwitch(P[to]);add(2,"方向変更",train,enginePos,false,"方向変更","留置・充電");add(minutes,label,st(to),enginePos,false,label,"留置・充電")}
 self("MD-W1","洗浄線へ");add(10,"外板洗浄",train,enginePos,false,"外板洗浄","留置・充電");
 self("MD-S1","留置線へ");add(10,"留置・出庫点検",train,enginePos,false,"留置・出庫点検","留置・充電");
 self("MD-R2","出庫線へ");const completion=t;
 if(completion>10800)throw Error("Workshop outside night window");
 const initialTrain=st("MD-R1"),initialLoco=st("MD-L1"),finalTrain=train,finalLoco=enginePos;
 function profile(m,T,t,coupled){const D=Math.abs(m.to-m.from);if(!D)return {d:m.from,v:0};const a=coupled?.15:.3,b=coupled?.3:.4,k=1/a+1/b,disc=T*T-2*k*D;if(disc<0)throw Error("Time");const v=2*D/(T+Math.sqrt(disc));if(v*3.6>spec.speed_kmh+1e-7)throw Error("Speed");let q,s;if(t<v/a){q=.5*a*t*t;s=a*t}else if(t>T-v/b){const r=T-t;q=D-.5*b*r*r;s=b*r}else{q=v*(t-v/a/2);s=v}return {d:m.from+Math.sign(m.to-m.from)*q,v:s}}
 function motion(a,m,t){return profile(m,a.end-a.start,t-a.start,a.coupled)}
 function get(t){const a=actions.find(a=>a.start<=t&&t<a.end);if(a){const tr=motion(a,a.train,t),lo=motion(a,a.loco,t);return {a,train:{p:a.train.p,...tr},loco:{p:a.loco.p,...lo},trainLabel:a.trainLabel,locoLabel:a.locoLabel,coupled:a.coupled}}const tr=t<3600?initialTrain:finalTrain,lo=t<3600?initialLoco:finalLoco;return {train:{...tr,v:0},loco:{...lo,v:0},trainLabel:t<3600?"受入待ち":"出庫準備完了",locoLabel:"留置",coupled:false}}
 function car(p,d,id,type,flip=false){const q=engine.sample(p,d);return {id,type,flip,p:q.p,u:q.u,family:type==="L16"?undefined:"KLV-9"}}
 function frame(day,t){const s=get(t),a=s.train,b=s.loco,unit=spec.train,lid=spec.locomotive;return engine.frame(day,t).concat({unit,kind:"workshop",workshop:true,transferStatus:s.trainLabel,coupled:s.coupled,p:engine.sample(a.p,a.d).p,speed:a.v*3.6,cars:Array.from({length:N},(_,i)=>car(a.p,a.d+(i-(N-1)/2)*L,unit+"-"+(i+1),i===0||i===N-1?"Mc":"M",i===N-1))},{unit:lid,kind:"workshop",workshop:true,transferStatus:s.locoLabel,coupled:s.coupled,p:engine.sample(b.p,b.d).p,speed:b.v*3.6,cars:[car(b.p,b.d,lid,"L16")]})}
 for(const a of actions)for(const m of [a.train,a.loco]){if(Math.min(m.from,m.to)<20||Math.max(m.from,m.to)>m.p.length)throw Error("Lead limit")}
 for(const a of actions)if(a.coupled){const force=(vehicle.loaded_mass_t+loco.mass_t)*(.15+9.81*.003);if(force>loco.max_tractive_effort_kn||force>loco.couplers.adapter_rating_kn)throw Error("Traction limit")}
 return {frame,get,actions,completion,spec,paths:P,gap};
}
const Metro1Workshop={create:createWorkshop};
if(typeof module!=='undefined')module.exports=Metro1Workshop;
