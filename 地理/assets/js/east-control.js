// Fictional railway simulation: fixed block reservation, three-aspect indication and traction supply sizing.
function createEastControl(model,vehicle,{audit=false}={}){
 const day=86400,half=vehicle.length_m*vehicle.cars_per_unit/2,mass=vehicle.loaded_mass_t*1000,g=9.81,roll=vehicle.rolling_resistance_permille/1000,clearance=30,blockMax=500,limit=100/3.6,brake=vehicle.brake_m_s2-g*model.spec.vertical.maxGradePermille/1000,reaction=2;
 const stationSignals=[],stationById=new Map();const stations=model.stations.map(s=>({...s,rel:s.x-model.stations[0].x})),blocks=[],groups=[],byPair=new Map(),signals=[],districts=[],branch=model.spec.branch,dx=stations.find(s=>s.code==="D0").rel;
 const stopDistance=v=>v*reaction+v*v/(2*brake),speedForDistance=d=>Math.max(0,-brake*reaction+Math.sqrt((brake*reaction)**2+2*brake*Math.max(0,d)));
 function lineBlocks(id,start,end,dir,y,isBranch=false){
  const n=Math.ceil(Math.abs(end-start)/blockMax),a=[];for(let i=0;i<n;i++){const entry=start+(end-start)*i/n,exit=start+(end-start)*(i+1)/n,b={id:id+"-"+String(i+1).padStart(3,"0"),entry,exit,dir,y,branch:isBranch,reservations:[],length:Math.abs(exit-entry)};b.signal={id:b.id,x:entry,y:y+(dir>0?-2.9:2.9),dir,branch:isBranch};a.push(b);blocks.push(b);signals.push(b.signal)}groups.push(a);for(let i=0;i<a.length;i++){a[i].group=a;a[i].index=i}return a
 }
 for(let i=1;i<stations.length;i++){const a=stations[i-1],b=stations[i];for(const [from,to,dir,y] of [[a,b,1,0],[b,a,-1,4.2]]){const rs=model.sections.filter(r=>r.from===from.code&&r.to===to.code),entry=dir*Math.max(...rs.map(r=>dir*r.a.x))+dir*half,exit=dir*Math.min(...rs.map(r=>dir*r.b.x))-dir*half;const group=lineBlocks(from.code+"-"+to.code+"-"+(dir>0?"D":"U"),entry,exit,dir,y);group.destination=to.code;byPair.set(from.code+":"+to.code,group)}}
 const branchStart=model.branchX(3500),branchEnd=branch.endX;
 lineBlocks("DT-D",branchStart,branchEnd,1,-180,true);lineBlocks("DT-U",branchEnd,branchStart,-1,-175.8,true);
 const timeAt=(r,d)=>{let l=0,h=r.T;for(let i=0;i<42;i++){const m=(l+h)/2;if(r.curve.at(m).d<d)l=m;else h=m}return r.start+(l+h)/2};
 for(const r of model.sections){const a=byPair.get(r.from+":"+r.to);if(!a)throw Error("No block group "+r.trip);for(const b of a){const s=r.dir*(b.entry-r.a.x)-half,e=r.dir*(b.exit-r.a.x)+half;if(s< -1e-6||e>r.D+1e-6)throw Error("Block outside continuous run "+r.trip);const enter=timeAt(r,s),leave=timeAt(r,e);b.reservations.push({trip:r.trip,enter,leave,release:leave+clearance})}}
 let minGap=Infinity,occupancyCount=0;for(const b of blocks){b.reservations.sort((a,b)=>a.enter-b.enter);for(let i=0;i<b.reservations.length;i++){const a=b.reservations[i];occupancyCount++;if(i){const p=b.reservations[i-1],gap=a.enter-p.leave;minGap=Math.min(minGap,gap);if(a.enter<p.release-1e-6)throw Error("Block conflict "+b.id+" "+p.trip+" "+a.trip+" gap "+gap)}}}
 const byId=new Map(blocks.map(b=>[b.id,b]));
 function occupied(b,t){return b.reservations.find(r=>t>=r.enter&&t<r.release)||null}
 function aspect(id,t){const local=stationAspect(id,t);if(local)return local;const b=byId.get(id);if(!b||b.branch)return {aspect:"red",permitted:0,reason:"進路閉鎖"};let distance=0;for(let j=b.index;j<Math.min(b.group.length,b.index+3);j++){const q=b.group[j];if(occupied(q,t))break;distance+=q.length}
  if(distance===0)return {aspect:"red",permitted:0,reason:"閉塞占有"};
  // A 120 m terminal overlap is granted only when the existing scheduled
  // inbound approach is already reserved (60 seconds before its start).
  if(b.index+Math.round(distance/b.length)>=b.group.length){const end=b.group.at(-1),routes=model.models[b.group.destination]?.runs||[],r=end.reservations.find(r=>r.enter>=t-1e-6&&r.enter<=t+1);if(r&&routes.some(q=>q.kind==="in"&&q.trip===r.trip&&t>=q.start-60&&t<q.end))distance+=120}
  const permitted=Math.min(limit,speedForDistance(distance));return {aspect:distance>=stopDistance(limit)+blockMax?"green":"yellow",permitted:permitted*3.6,reason:"空き閉塞"}}
 let passes=0,minSpeedMargin=Infinity;for(const b of blocks)for(const q of b.reservations){const a=aspect(b.id,q.enter-1e-4),r=model.sections.find(r=>r.trip===q.trip&&q.enter>=r.start&&q.enter<=r.end),v=r.curve.at(q.enter-r.start).v*3.6;if(a.aspect==="red"||v>a.permitted+1e-5)throw Error("Signal approach conflict "+JSON.stringify({b:b.id,q,a,v}));minSpeedMargin=Math.min(minSpeedMargin,a.permitted-v);passes++}
 function supply(line,start,end){const n=Math.ceil((end-start)/10000);for(let i=0;i<n;i++){const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;districts.push({id:line+"-"+String(i+1).padStart(2,"0"),line,start:a,end:b,center:(a+b)/2,peakKw:0,peakCurrentA:0,units:0,unitKw:3000})}}
 supply("HV",0,model.spec.lengthM);supply("DT",0,branch.lengthM);
 const hv=districts.filter(d=>d.line==="HV"),dt=districts.filter(d=>d.line==="DT");
 const districtFor=(x)=>hv[Math.max(0,Math.min(hv.length-1,Math.floor(x/model.spec.lengthM*hv.length)))];
 const efficiency=.9,auxKw=120,continuousKw=vehicle.motors*vehicle.continuous_motor_kw,peakKw=vehicle.motors*vehicle.peak_motor_kw;
 function traction(v,a,grade){const force=mass*(a+g*(grade+roll))/1000;return {force,tractionKw:Math.max(0,force*v),brakeKn:Math.max(0,-force),supplyKw:Math.max(0,force*v)/efficiency+auxKw}}
 function demand(r,t){const u=Math.max(0,Math.min(r.T,t-r.start)),q=r.curve.at(u),a0=Math.max(0,u-.025),a1=Math.min(r.T,u+.025),a=(r.curve.at(a1).v-r.curve.at(a0).v)/(a1-a0),x=r.a.x+r.dir*q.d,grade=model.gradeAt(model.spec.vertical.mainKnots,x).grade*r.dir;return {...traction(q.v,a,grade),x,v:q.v,a,grade}}
 let maxForce=0,maxBrake=0,maxPower=0,maxPeakSeconds=0,tractionSamples=0,energyKwh=0;if(audit)for(const r of model.sections){let high=0,energy=0;for(let i=0;i<=Math.ceil(r.T*4);i++){const t=r.start+Math.min(r.T,i/4),q=demand(r,t);maxForce=Math.max(maxForce,q.force);maxBrake=Math.max(maxBrake,q.brakeKn);maxPower=Math.max(maxPower,q.tractionKw);if(q.tractionKw>continuousKw)high+=.25;energy+=q.supplyKw*Math.min(.25,Math.max(0,r.end-t))/3600;tractionSamples++}maxPeakSeconds=Math.max(maxPeakSeconds,high);energyKwh+=energy}
 if(maxForce>vehicle.max_tractive_force_kn+1e-5||maxPower>peakKw+1e-5||maxPeakSeconds>vehicle.peak_duration_s)throw Error("Traction exceeds design "+JSON.stringify({maxForce,maxPower,maxPeakSeconds}));
 // Sample coincident section load and station-local rolling stock. No credit for regenerated energy.
 let previous=new Map(),maxLocalForce=0,maxLocalPower=0,localSamples=0;
 if(audit)for(let t=0;t<day;t++){const loads=new Map(),states=model.frame(t),active=new Map(model.sections.filter(r=>t>=r.start&&t<r.end).map(r=>[r.trip,r]));for(const s of states){let q,r=active.get(s.tripId);if(r)q=demand(r,t);else{const prev=previous.get(s.unit),v=s.speed/3.6,a=prev?Math.max(-vehicle.brake_m_s2,Math.min(vehicle.accel_m_s2,v-prev.speed/3.6)):0,dir=prev?Math.sign(s.p[0]-prev.p[0]):0,grade=model.gradeAt(model.spec.vertical.mainKnots,s.p[0]).grade*dir;q={...traction(v,a,grade),x:s.p[0]};maxLocalForce=Math.max(maxLocalForce,q.force);maxLocalPower=Math.max(maxLocalPower,q.tractionKw);localSamples++}const d=districtFor(q.x);loads.set(d,(loads.get(d)||0)+q.supplyKw)}
 for(const [d,p] of loads)d.peakKw=Math.max(d.peakKw,p);previous=new Map(states.map(s=>[s.unit,s]))}
 // The frozen nominal peak loads below are the one-second audit results conservatively rounded upward by 1–2 kW,
 // revalidated when the timetable or rolling stock is changed. Runtime does not repeat
 // the complete all-day traction audit during initial page load.
 const auditedHV=[6106,1101,5978,983,971,417,417,4114,622,601,513,3978,4114,779,501,511,4587,4634];
 for(const [i,d] of hv.entries()){if(!audit)d.peakKw=auditedHV[i];else if(d.peakKw>auditedHV[i]+1e-6)throw Error("Supply sizing must be recalculated "+d.id+" "+d.peakKw)}
 for(const d of districts){const designLoad=d.line==="DT"?peakKw/efficiency+auxKw:d.peakKw;d.designKw=Math.ceil(designLoad*1.25/100)*100;d.units=Math.ceil(d.designKw/d.unitKw)+1;d.peakCurrentA=d.peakKw*1000/vehicle.voltage_v;d.installedKw=d.units*d.unitKw;d.nMinusOneKw=(d.units-1)*d.unitKw}
 function districtAt(x,y){if(y< -90&&x>=branchStart){const km=model.branchKm(x);return dt[Math.max(0,Math.min(dt.length-1,Math.floor(km/branch.lengthM*dt.length)))]}return districtFor(x)}
 for(const st of stations){const m=model.models[st.code];for(const r of m.runs){const out=r.kind==="out",q=m.sample(r.p,out?100:r.p.cum.at(-1)-1),p=q.p,dir=(q.u[0]<0?-1:1)*(out?1:-1),id=st.code+":"+r.kind+":"+Math.round(p[0]*1000)+":"+Math.round(p[1]*1000)+":"+dir,v=m.motionApproach(r,out?r.end-1e-7:r.start+1e-7).speed;
  let signal=stationById.get(id);if(!signal){signal={id,x:st.rel+p[0],y:p[1]+(dir>0?-2.9:2.9),dir,branch:false,station:st.code,routes:[]};stationById.set(id,signal);stationSignals.push(signal)}
  // Scheduled route is set before the first axle reaches the signal and held
  // through the move. Platform/depot reservations remain the existing authority.
  signal.routes.push({trip:r.trip,start:r.start-(r.kind==="in"?60:30),end:r.end,limit:v>35?(v>70?80:70):30,kind:r.kind});
 }}
 for(const s of stationSignals){s.routes.sort((a,b)=>a.start-b.start);for(let i=1;i<s.routes.length;i++)if(s.routes[i].start<s.routes[i-1].end-1e-6)throw Error("Station signal route conflict "+s.id)}
 function stationAspect(id,t){const s=stationById.get(id);if(!s)return null;const q=s.routes.find(r=>t>=r.start&&t<r.end);return q?{aspect:q.limit===30?"yellow":"green",permitted:q.limit,reason:"駅進路設定",trip:q.trip}:{aspect:"red",permitted:0,reason:"駅進路未設定"}}
 function nearbySignals(lo,hi,branchOnly){return (branchOnly?signals.filter(s=>s.branch):signals.filter(s=>!s.branch).concat(stationSignals)).filter(s=>s.x>=lo&&s.x<=hi)}
 function nearSubstations(lo,hi,branchOnly){return districts.filter(d=>branchOnly?d.line==="DT":d.line==="HV").map(d=>({...d,x:d.line==="DT"?model.branchX(d.center):d.center,y:d.line==="DT"?-210:30})).filter(d=>d.x>=lo&&d.x<=hi)}
 return {blocks,signals,stationSignals,districts,aspect,nearbySignals,nearSubstations,districtAt,demand,summary:{stationSignalCount:stationSignals.length,stationRouteCount:stationSignals.reduce((n,s)=>n+s.routes.length,0),blockCount:blocks.length,mainBlocks:blocks.filter(b=>!b.branch).length,branchBlocks:blocks.filter(b=>b.branch).length,occupancyCount,minGap,passes,minSpeedMargin,stopDistanceM:stopDistance(limit),tractionSamples,maxForce,maxBrake,maxPower,maxPeakSeconds,energyKwh,localSamples,maxLocalForce,maxLocalPower,districtCount:districts.length,maxDistrictKw:Math.max(...districts.map(d=>d.peakKw)),maxInstalledKw:Math.max(...districts.map(d=>d.installedKw)),audit},spec:{blockMax,clearance,limitKmh:100,reaction,brake,efficiency,auxKw,stationProtection:"local approaches and train half-length handoff",terminalOverlapM:120,branchLocked:true}};
}
const EastControl={create:createEastControl};if(typeof module!=="undefined")module.exports=EastControl;
