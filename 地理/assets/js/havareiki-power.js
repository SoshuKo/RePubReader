// Restore the audited 35 km urban feeder design, without a second set of blocks.
const HavareikiPower=(()=>{
 const peaks=[10426,6410,565,558,483,558,799],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function extend(model,vehicle){
  const old=model.control,u=model.urban;if(!old?.voltageAt||!u||!u.frame)return model;
  const count=Math.ceil((u.seam-u.start)/5000);if(count!==peaks.length)throw Error("Urban feeder length changed: re-audit required");
  const districts=peaks.map((peakKw,i)=>{
   const start=u.start+(u.seam-u.start)*i/count,end=u.start+(u.seam-u.start)*(i+1)/count,designKw=Math.ceil(peakKw*1.25/100)*100,unitKw=3000,units=Math.ceil(designKw/unitKw)+1;
   const d={id:"UR-PS-"+String(i+1).padStart(2,"0"),line:"HV",start,end,center:(start+end)/2,peakKw,designKw,unitKw,units,installedKw:units*unitKw,nMinusOneKw:(units-1)*unitKw};
   d.worstVoltage=old.voltageAt(d,designKw);if(!d.worstVoltage.ok)throw Error("Urban feeder "+d.id);return d;
  });
  const districtFor=x=>districts[clamp(Math.floor((x-u.start)/(u.seam-u.start)*count),0,count-1)];
  const isUrban=x=>x<u.seam;
  let key="",cache=new Map();
  function loads(t,day){
   const sec=Math.floor(t),k=day+":"+sec;if(k===key)return cache;
   const prev=new Map(u.frame(Math.max(0,sec-1),day).map(s=>[s.unit,s])),next=new Map(districts.map(d=>[d.id,0]));
   for(const s of u.frame(sec,day)){
    if(!isUrban(s.p[0]))continue;const p=prev.get(s.unit),v=s.speed/3.6,a=p?clamp(v-p.speed/3.6,-vehicle.brake_m_s2,vehicle.accel_m_s2):0,dx=p?Math.abs(s.p[0]-p.p[0]):0;
    const grade=p&&dx>.01?(model.elevation(s.p[0],s.p[1])-model.elevation(p.p[0],p.p[1]))/dx:0;
    const kw=Math.max(0,vehicle.loaded_mass_t*(a+9.81*(vehicle.rolling_resistance_permille/1000+grade))*v)/.9+120,d=districtFor(s.p[0]);
    next.set(d.id,next.get(d.id)+kw);
   }key=k;cache=next;return cache;
  }
  function liveSupply(t,day,x,y){if(!isUrban(x))return old.liveSupply(t,day,x,y);const d=districtFor(x),kw=loads(t,day).get(d.id);return {district:d.id,kw,installedKw:d.installedKw,nMinusOneKw:d.nMinusOneKw,designKw:d.designKw,marginKw:d.nMinusOneKw-kw,...old.voltageAt(d,kw)}}
  return {...model,control:{...old,districts:old.districts.concat(districts),districtAt:(x,y)=>isUrban(x)?districtFor(x):old.districtAt(x,y),liveSupply,nearSubstations:(lo,hi,branch)=>old.nearSubstations(lo,hi,branch).concat(branch?[]:districts.filter(d=>d.center>=lo&&d.center<=hi).map(d=>({...d,x:d.center,y:u.center(d.center)+28}))),urbanPower:{districts,loads,scope:"KLV-9幹線・留置所。地下鉄・非電化保線貨物側線は別系統。"},summary:{...old.summary,urbanDistrictCount:count}}};
 }
 return {extend};
})();if(typeof module!=="undefined")module.exports=HavareikiPower;
