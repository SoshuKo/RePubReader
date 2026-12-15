// Domestic 1500 V DC equivalent-circuit estimate, aligned with the existing eastern design.
const HavareikiUrbanPower=(()=>{
 function create(main,engine,vehicle,base,seam,peaks=[10426,9771,562,559,558,483,558,558]){
  const limit=seam+base,edges=[-2500,2500,7500,12500,17500,22500,27500,32500,limit],centers=[0,5000,10000,15000,20000,25000,30000,33750],efficiency=.9,auxKw=120,electrical={sourceV:vehicle.voltage_v,minV:1200,loopOhmPerKm:.004,sourceOhm:.002,capacityMargin:1.25},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  if(Math.abs(limit-35000)>1e-5)throw Error("Unexpected urban power boundary "+limit);
  const districts=centers.map((x,i)=>({id:"UR-P"+String(i+1).padStart(2,"0"),line:"HV",start:edges[i]-base,end:edges[i+1]-base,center:x-base,peakKw:peaks?.[i]||0,unitKw:3000}));
  function districtAt(x){return districts.find(d=>x>=d.start&&x<d.end)||(x<districts[0].start?districts[0]:districts.at(-1))}
  const raw=(t,day)=>main.frame(t,day).concat(main.triportService?.frame(t,day)||[],main.depotService?.frame(t,day)||[]);
  function physical(s){return [engine.mainlineX(s.p[0]),s.p[1],s.p[2]]}
  function supplyDemand(states,previous){const out=new Map();for(const s of states){const p=physical(s),x=p[0]-base;if(x>=seam)continue;const prior=previous.get(s.unit),q=prior&&physical(prior),v=s.speed/3.6,a=prior?clamp(v-prior.speed/3.6,-vehicle.brake_m_s2,vehicle.accel_m_s2):0,distance=q?Math.hypot(...p.map((u,i)=>u-q[i])):0,grade=distance>.01?(p[2]-q[2])/distance:0,force=vehicle.loaded_mass_t*(a+9.81*(grade+vehicle.rolling_resistance_permille/1000)),kw=Math.max(0,force*v)/efficiency+auxKw,d=districtAt(x);out.set(d.id,(out.get(d.id)||0)+kw)}return out}
  function unique(states){const m=new Map();for(const s of states)if(!m.has(s.unit))m.set(s.unit,s);return m}
  function loads(t,day=0){const states=unique(raw(t,day)),prev=unique(raw(Math.max(0,t-1),day));return supplyDemand([...states.values()],prev)}
  function voltageAt(d,kw){const R=electrical.sourceOhm+electrical.loopOhmPerKm*Math.max(d.center-d.start,d.end-d.center)/1000,disc=electrical.sourceV**2-4*R*kw*1000,voltage=disc<0?0:(electrical.sourceV+Math.sqrt(disc))/2;return {voltage,current:voltage?kw*1000/voltage:Infinity,resistance:R,ok:voltage>=electrical.minV&&kw<=d.nMinusOneKw}}
  for(const d of districts){d.designKw=Math.ceil(d.peakKw*electrical.capacityMargin/100)*100;d.units=Math.ceil(d.designKw/d.unitKw)+1;d.installedKw=d.units*d.unitKw;d.nMinusOneKw=(d.units-1)*d.unitKw;d.worstVoltage=voltageAt(d,d.designKw);if(peaks&&!d.worstVoltage.ok)throw Error("Urban N-1 voltage "+d.id)}
  let key="",cache;function liveSupply(t,day,x){const sec=Math.floor(t),k=day+":"+sec+":"+(main.exercise?.revision||0);if(k!==key){key=k;cache=loads(sec,day)}const d=districtAt(x),kw=cache.get(d.id)||0;return {district:d.id,kw,installedKw:d.installedKw,...voltageAt(d,kw)}}
  function audit(day,start=0,end=86400){let prev=unique(raw(Math.max(0,start-1),day)),max=Array(districts.length).fill(0);for(let t=start;t<end;t++){const curr=unique(raw(t,day)),q=supplyDemand([...curr.values()],prev);for(const [i,d] of districts.entries())max[i]=Math.max(max[i],q.get(d.id)||0);prev=curr}return max}
  return {districts,districtAt,loads,liveSupply,audit,voltageAt,electrical};
 }
 function extend(model,main,engine,vehicle){
  if(!model?.urban||!model.control)return model;
  const old=model.control,power=create(main,engine,vehicle,model.spec.chainageKm*1000,model.urban.seam);
  return {...model,control:{...old,urbanPower:power,districts:old.districts.concat(power.districts),districtAt:(x,y)=>x<model.urban.seam?power.districtAt(x):old.districtAt(x,y),liveSupply:(t,day,x,y)=>x<model.urban.seam?power.liveSupply(t,day,x):old.liveSupply(t,day,x,y)}};
 }
 return {create,extend};
})();if(typeof module!=="undefined")module.exports=HavareikiUrbanPower;
