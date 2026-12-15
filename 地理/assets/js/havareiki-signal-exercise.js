// A validated, timetable-recoverable signal-stop exercise on the existing bridge.
const HavareikiSignalExercise=(()=>{
 function create(main,engine,vehicle){
  const L=vehicle.length_m*vehicle.cars_per_unit/2,a=vehicle.accel_m_s2,b=vehicle.brake_m_s2,cap=vehicle.corridor.design_speed_kmh/3.6,clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),kin=1/a+1/b,margin=5,options=[60,180,300];
  const reservations=new Map();for(const r of main.reservations){if(!reservations.has(r.key))reservations.set(r.key,[]);reservations.get(r.key).push(r)}
  function segment(length,v){const ta=v/a,tb=v/b,T=length/v+(ta+tb)/2;return {length,v,ta,tb,T,at(t){t=clamp(t,0,T);if(t<ta)return [a*t*t/2,a*t,a];if(t>T-tb){const u=T-t;return [length-b*u*u/2,b*u,-b]}return [v*(t-ta/2),v,0]},time(d){d=clamp(d,0,length);if(d<v*ta/2)return Math.sqrt(2*d/a);if(length-d<v*tb/2)return T-Math.sqrt(2*(length-d)/b);return d/v+ta/2}}}
  function plan(j,seconds,index){
   const path=j.profile.p,n=Math.ceil(path.length/500),boundary=index*path.length/n,stop=boundary-L-margin,total=j.profile.T-seconds,disc=total*total-4*kin*path.length;if(disc<0)return null;
   const v=2*path.length/(total+Math.sqrt(disc));if(v>cap||v*v*kin/2>Math.min(stop,path.length-stop))return null;
   const p=segment(stop,v),q=segment(path.length-stop,v),holdStart=j.start+p.T,release=holdStart+seconds;
   const motion=t=>{const u=clamp(t-j.start,0,j.profile.T);if(u<p.T)return p.at(u);if(u<p.T+seconds)return [stop,0,0];const [d,s,acc]=q.at(u-p.T-seconds);return [stop+d,s,acc]};
   const timeAt=d=>{d=clamp(d,0,path.length);return j.start+(d<=stop?p.time(d):p.T+seconds+q.time(d-stop))},rs=[];
   for(let i=0;i<n;i++){const key=j.seg+":"+j.dir+":"+i,enter=timeAt(i*path.length/n-L),end=timeAt((i+1)*path.length/n+L)+30;if((reservations.get(key)||[]).some(r=>r.id!==j.id&&enter<r.end-1e-7&&end>r.start+1e-7))return null;rs.push({key,id:j.id,start:enter,end})}
   let high=0,maxForce=0,maxPower=0,maxBrake=0,maxLateral=0;
   for(let t=j.start;t<=j.end;t+=.25){const [d,v,acc]=motion(t),s=engine.sample(path,d),force=vehicle.loaded_mass_t*(acc+9.81*(s.u[2]+vehicle.rolling_resistance_permille/1000)),power=Math.max(0,force*v);maxForce=Math.max(maxForce,force);maxBrake=Math.max(maxBrake,-force);maxPower=Math.max(maxPower,power);if(power>vehicle.motors*vehicle.continuous_motor_kw)high+=.25;const l=engine.sample(path,Math.max(0,d-5)),r=engine.sample(path,Math.min(path.length,d+5)),theta=Math.abs(Math.atan2(l.u[0]*r.u[1]-l.u[1]*r.u[0],l.u[0]*r.u[0]+l.u[1]*r.u[1]));if(theta>1e-8)maxLateral=Math.max(maxLateral,v*v*theta/Math.hypot(...l.p.map((x,i)=>x-r.p[i])))}
   if(maxForce>vehicle.max_tractive_force_kn||maxPower>vehicle.motors*vehicle.peak_motor_kw||high>vehicle.peak_duration_s||maxLateral>1)return null;
   const signal="UR-"+j.seg.replace(",","-")+"-"+j.dir+"-"+String(index+1).padStart(3,"0"),signalStart=j.start,point=engine.sample(path,stop).p;
   if((reservations.get(j.seg+":"+j.dir+":"+index)||[]).some(r=>r.id!==j.id&&r.start<release&&r.end>signalStart))return null;return {trip:j.id,seg:j.seg,dir:j.dir,seconds,signal,signalStart,holdStart,release,stop,point,start:j.start,end:j.end,motion,reservations:rs,maxForce,maxPower,maxBrake,maxLateral,peakSeconds:high,peakSpeed:v*3.6,margin};
  }
  // Keep the same train and signal for all offered durations. Prefer the first feasible scheduled train.
  let plans=null;for(const j of main.jobs.filter(j=>j.seg==="05,20"&&j.profile.T>=540).sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id))){for(const index of [5,6,4,7,3]){const candidates=options.map(s=>plan(j,s,index));if(candidates.every(Boolean)){plans=new Map(candidates.map(p=>[p.seconds,p]));break}}if(plans)break}
  let mode=0,revision=0;return {options:plans?options:[],get revision(){return revision},get active(){return plans?.get(mode)||null},set(seconds){if(seconds!==0&&!plans?.has(seconds))throw Error("Unvalidated exercise");if(mode!==seconds){mode=seconds;revision++}return this.active},get(seconds){return plans?.get(seconds)||null}};
 }
 return {create};
})();if(typeof module!=="undefined")module.exports=HavareikiSignalExercise;
