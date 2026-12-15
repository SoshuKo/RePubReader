// Energy test for the existing stationary battery vehicles. No new freight
// or maintenance movement, no assertion about an unknown real initial SOC.
// KLV-9 is overhead-powered and is not assigned fictional battery capacity.
const HavareikiBattery=(()=>{
 function create(model,loco,extras=[]){
  const e=loco.energy,capacity=loco.battery_kwh,byId=new Map();
  const stock=[...(model.freight?.stock||[]),...(model.maintenance?.stock||[]),...extras.flatMap(q=>q.stock||[])];
  const chargers=[...(model.freight?.equipment||[]),...(model.maintenance?.equipment||[]),...extras.flatMap(q=>q.equipment||[])].filter(q=>q.kind==="charger");
  // Standalone L16 at existing depot charger: the certified design supplies
  // DC power only while stopped and uncoupled. Work vehicles have capacity
  // but no defined charger interface; their SOC is tracked in test mode only.
  for(const s of stock)for(const c of s.cars||[]){
   if(byId.has(c.id))continue;
   const type=c.design?.id||c.type,cap=type==="KLV-L16"?capacity:c.design?.batteryKwh;
   if(!(cap>0))continue;
   const near=chargers.find(q=>Math.hypot(c.p[0]-q.x,c.p[1]-q.y)<=15);
   const enabled=type==="KLV-L16"&&!!near&&s.cars.length===1&&s.speed===0;
   byId.set(c.id,{id:c.id,type,unit:s.unit,track:s.track,capacity:cap,chargeEligible:enabled,charger:enabled?near:null,reason:enabled?"既存充電器・単機停車":s.cars.length>1?"連結留置・充電不可":type==="KLV-L16"?"所定充電位置外":"充電仕様未確定"});
  }
  let active=false;
  // Test starts at 40% for all battery vehicles. Unconnected vehicles are
  // shut down, with no invented duty cycle or parasitic discharge. Connected
  // L16 units use their documented standby load and charging efficiency.
  function setEnabled(v){active=!!v;return active}
  function state(t){const sec=Math.max(0,Math.min(86400,t));return [...byId.values()].map(r=>{
   if(!active)return {...r,soc:null,kwh:null,gridKw:0,batteryKw:0,charging:false,status:"実残量未設定"};
   const init=.4*r.capacity,max=e.soc_max*r.capacity,rate=e.charger.dc_output_kw,finish=(max-init)*3600/rate,kwh=r.chargeEligible?Math.min(max,init+rate*sec/3600):init,charging=r.chargeEligible&&sec<finish;
   return {...r,soc:kwh/r.capacity,kwh,gridKw:r.chargeEligible?(charging?rate/e.charger.efficiency:0)+e.standby_aux_kw:0,batteryKw:charging?-rate:0,charging,status:charging?"充電中":r.chargeEligible?"充電完了・地上給電":r.reason,finish:r.chargeEligible?finish:null};
  })}
  function report(t){const rows=state(t);return {active,rows,charging:rows.filter(r=>r.charging).length,gridKw:rows.reduce((a,r)=>a+r.gridKw,0),eligible:rows.filter(r=>r.chargeEligible).length}}
  return {state,report,setEnabled,enabled:()=>active};
 }
 return {create};
})();if(typeof module!=="undefined")module.exports=HavareikiBattery;
