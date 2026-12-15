// RePubS fictional replay utility. The dispatch engine supplies route and occupancy proof;
// this component never grants a mainline train movement or clears a route on the timetable alone.
const HavareikiWorkInterlocks=(()=>{
 "use strict";
 const DAY=1440,GUARD=5;
 const mod=(x,n)=>((x%n)+n)%n;
 const overlap=(a,b,c,d)=>a<d&&c<b;
 const pair=(a,b)=>[a,b].sort().join("|");
 const section=(a,b)=>"section:"+pair(a,b);
 const throat=station=>"throat:"+station;
 const unique=xs=>[...new Set(xs)];
 function resourcesFor(legs){
  return unique(legs.flatMap(p=>[section(p.from,p.to),throat(p.from),throat(p.to)]));
 }
 function create(maintenance){
  if(!Array.isArray(maintenance?.schedule)||!Array.isArray(maintenance.segments)||!Number.isInteger(maintenance.cycleDays))throw Error("保線当日の設定が不明です");
  const segments=new Map(maintenance.segments.map(s=>[pair(s.from,s.to),s]));
  function request(day){
   if(!Number.isInteger(day))throw Error("保線当日が不明です");
   const rotation=mod(day,maintenance.cycleDays),job=maintenance.schedule[rotation];
   if(!job?.possessions?.length)return null;
   const legs=job.possessions.map(p=>{
    const s=segments.get(pair(p.from,p.to));
    if(!s)throw Error("閉鎖区間が不明です");
    return {...p,start:undefined,end:undefined,window:s.window};
   });
   const duration=job.end-job.start,offset=DAY*day;
   const earliest=Math.max(job.start,...legs.map(x=>x.window[0]+GUARD))+offset;
   const deadline=Math.min(...legs.map(x=>x.window[1]-GUARD))+offset;
   return {id:job.id+"@"+day,job,day,rotation,legs,duration,offset,earliest,deadline,latestStart:deadline-duration,
    resources:resourcesFor(legs),workTrainIds:unique(legs.flatMap(p=>p.workTrainIds??[job.id]))};
  }
  function newState(day){
   const r=request(day);
   return {request:r,phase:r?"scheduled":"off-duty",at:-Infinity,grantedAt:null,releasedAt:null,waitReason:null};
  }
  const claimsValid=(items)=>Array.isArray(items)&&items.every(x=>x&&typeof x.id==="string"&&x.id.length>0&&
     Array.isArray(x.resources)&&x.resources.length>0&&x.resources.every(r=>typeof r==="string"&&r.length>0));
  const match=(a,b)=>a.some(r=>b.includes(r));
  function step(state,input){
   const at=input?.at; if(!Number.isFinite(at)||at<state.at)throw Error("連動時刻は順送りのみです");
   const copy={...state,at}, r=state.request;
   if(!r||["cleared","skipped"].includes(state.phase))return copy;
   if(at<r.earliest)return copy;
   const scoped=x=>match(x.resources,r.resources);
   const known=input.proven===true&&claimsValid(input.occupied)&&claimsValid(input.reserved);
   const conflicts=known?input.occupied.concat(input.reserved).filter(scoped):[];
   if(state.grantedAt===null){
    if(at>r.latestStart)return {...copy,phase:"skipped",waitReason:"保守時間内に全作業を収められません"};
    if(!known)return {...copy,phase:"requested",waitReason:"在線・鎖錠未確認"};
    if(conflicts.length)return {...copy,phase:"requested",waitReason:"在線・既許可進路の開通待ち",waitingFor:unique(conflicts.map(c=>c.id))};
    return {...copy,phase:"active",grantedAt:at,waitReason:null,waitingFor:[]};
   }
   const plannedReturn=state.grantedAt+r.duration;
   if(at<plannedReturn)return {...copy,phase:"active",waitReason:null};
   if(!known||input.workComplete!==true||conflicts.length)return {...copy,phase:"releasing",waitReason:"退避・工具撤去・解錠未確認"};
   return {...copy,phase:"cleared",releasedAt:at,waitReason:null};
  }
  function holds(state, resources, {trainId=null, incumbent=false}={}){
   if(!state.request||!["requested","active","releasing"].includes(state.phase)||!Array.isArray(resources)||
     !match(resources,state.request.resources))return false;
   // A pending request cannot trap an already granted move; it bars only new grants.
   if(incumbent&&state.phase==="requested")return false;
   if(state.phase==="active"&&state.request.workTrainIds.includes(trainId))return false;
   return true;
  }
  function snapshot(state){
   const r=state.request;
   if(!r||state.grantedAt===null||["cleared","skipped"].includes(state.phase)){
    const idle=maintenance.frame(720,r?.day??0);
    return {...idle,job:r?.job??null,phase:state.phase,possessions:[],closed:[],workMinute:null};
   }
   const relative=Math.min(r.duration,Math.max(0,state.at-state.grantedAt));
   // The work scene uses the same grant clock, never the stale nominal timetable origin.
   const frame=maintenance.frame(r.job.start+relative,r.day);
   const begin=state.grantedAt-r.offset;
   // A signal snapshot must continue to show red if a delayed/failed retreat overruns its slot.
   const end=Math.max(begin+r.duration,state.at-r.offset+1/60);
   const possessions=r.legs.map(({window,...p})=>({...p,start:begin,end,both:true}));
   return {...frame,phase:state.phase,possessions,closed:r.resources,workMinute:r.job.start+relative};
  }
  function fit(day,traffic,{proven=false}={}){
   const r=request(day);
   if(!r)return {phase:"off-duty",request:null};
   if(!proven||!claimsValid(traffic)||traffic.some(t=>!Number.isFinite(t.start)||!Number.isFinite(t.end)||t.end<t.start))return {phase:"unknown",request:r};
   const other=traffic.filter(t=>match(t.resources,r.resources));
   let start=r.earliest;
   // Jump to the next proven clearing, then re-check all routes. Time is continuous.
   while(start<=r.latestStart){
    const busy=other.filter(t=>overlap(start-GUARD,start+r.duration+GUARD,t.start,t.end));
    if(!busy.length)return {phase:"planned",request:r,start,end:start+r.duration};
    const next=Math.max(...busy.map(t=>t.end+GUARD));
    if(next<=start)throw Error("在線時刻の照合が進みません");
    start=next;
   }
   return {phase:"skipped",request:r};
  }
  return {request,newState,step,snapshot,holds,fit};
 }
 return {create,section,throat,resourcesFor};
})();
if(typeof module!=="undefined")module.exports=HavareikiWorkInterlocks;
