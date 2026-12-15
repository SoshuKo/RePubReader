function extendSupport(old,loco){
 const tracks=old.tracks.slice(),nodes={...old.nodes},roads=old.roads.slice(),sites=[],stock=[],signals=[],buildings=[],surfaces=[],equipment=[],base=Math.round(old.spec.chainageKm*1000);
 const designs={
 L16:{id:"KLV-L16",length:loco.length_over_couplers_mm/1000,width:loco.width_mm/1000,height:loco.roof_height_mm/1000,mass:loco.mass_t,body:loco.livery.body,stripe:loco.livery.stripe,kind:"locomotive",axles:[-6,-3.6,3.6,6],traction:loco.max_tractive_effort_kn,continuous:loco.wire_continuous_kw,gauge:loco.gauge_mm},
 FC20:{id:"KLV-FC20",length:20,width:2.8,height:3.95,mass:22,payload:48,body:"#67756f",kind:"container",axles:[-7.4,-5,5,7.4],gauge:1468.5},
 BH16:{id:"KLV-BH16",length:16,width:2.8,height:3.45,mass:24,payload:40,body:"#8e7b5f",kind:"ballast",axles:[-5.6,-3.2,3.2,5.6],gauge:1468.5},
 MW12:{id:"KLV-MW12",length:12,width:2.65,height:3.5,mass:28,payload:4,body:"#c5a14a",kind:"inspection",axles:[-3.8,3.8],gauge:1468.5}
 };
 const layout=[["24",12.2],["2C",12.2],["31",4.2]],smooth=u=>u*u*(3-2*u);
 for(const [idx,[code,mainY]] of layout.entries()){
  const st=old.stations.find(s=>s.code===code),cx=st.x-base,id="SUP-"+code;
  const add=(key,points,kind="storage",wire=true)=>{const name=id+"-"+key;tracks.push({id:name,kind,wire,points:points.map(p=>[p[0]+cx,p[1]]),support:true});return name};
  const curve=(a,b)=>Array.from({length:41},(_,i)=>{const t=i/40;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*smooth(t)]});
  const receiving=add("R",[...curve([-1100,mainY],[-700,25]),[700,25],...curve([700,25],[1100,mainY]).slice(1)],"throat");
  const loading=add("F",[...curve([-650,25],[-450,34]),[650,34]],"storage",false);
  const maintenance=add("M",[...curve([-420,34],[-220,43]),[650,43]],"storage",false);
  const depot=add("L",[...curve([-180,43],[20,52]),[650,52]],"storage",false);
  const lead=add("H",[[700,25],[980,25]],"storage",true);
  const ids=[receiving,loading,maintenance,depot,lead],places=[{id:id+"-freight",label:st.name+"貨物扱所",p:[cx+160,29]},{id:id+"-maintenance",label:st.name+"保線基地",p:[cx+180,44]},{id:id+"-depot",label:st.name+"機関区",p:[cx+250,53]}];
  for(const [key,y,x] of [[receiving,25,300],[loading,34,300],[maintenance,43,300],[depot,52,300],[lead,25,900]]){nodes[key]=[cx+x,y];roads.push({id:key,support:true})}
  const rect=(kind,x,y,w,d,h=0)=>({kind,x:cx+x,y,w,d,h});
  surfaces.push(rect("paved",-440,28,1070,37),rect("road",-480,66,1160,7),rect("ballast",-210,46,840,4));
  buildings.push(rect("freight",90,37,145,3.6,5.5),rect("workshop",340,55,100,8,6),rect("office",-140,57,45,8,4),rect("materials",-115,46,75,4,3));
  equipment.push(rect("gantry",40,30,20,8,7),rect("gantry",280,30,20,8,7),rect("container",260,37,12,2.6,2.6),rect("container",275,37,12,2.6,2.6),rect("ballastPile",-110,47,22,3,1.6),rect("servicePit",340,51,90,2,0),rect("shed",335,48.6,105,6.8,5.8),rect("charger",325,55.2,2,1.5,1.7));
  for(const [j,p] of [[0,[-685,22]],[1,[685,28]],[2,[-455,30]],[3,[-225,40]],[4,[25,49]],[5,[710,28]]])signals.push({id:id+"-S"+(j+1),x:cx+p[0],y:p[1],dir:j===1?-1:1,branch:false,locked:true});
  // Newly designed allocations: parked stock only, with no timetable or movement events.
  const freightL="L16-"+String(3+idx*2).padStart(2,"0"),workL="L16-"+String(4+idx*2).padStart(2,"0");
  function parked(unit,types,y,start,track,status){let x=cx+start;const cars=types.map(([carId,key])=>{const design=designs[key],p=[x+design.length/2,y];x+=design.length;return {id:carId,p,u:[1,0],design,type:design.id}});const p=[(cars[0].p[0]+cars.at(-1).p[0])/2,y];stock.push({unit,p,cars,speed:0,status,track,staticSupport:true});}
  parked(freightL,[[freightL,"L16"],...Array.from({length:4},(_,i)=>["FC-"+(idx*4+i+1).toString().padStart(3,"0"),"FC20"])],25,100,receiving,"貨物編成・留置（運行未定）");
  parked(workL,[[workL,"L16"],["BH-"+(idx*2+1).toString().padStart(3,"0"),"BH16"],["BH-"+(idx*2+2).toString().padStart(3,"0"),"BH16"],["MW-"+(idx+1).toString().padStart(3,"0"),"MW12"]],43,100,maintenance,"保線編成・留置（運行未定）");
  sites.push({id,code,name:st.name,km:st.x/1000,center:cx,mainY,tracks:ids,places,receivingLength:1400,loadingLength:1100,maintenanceLength:870,depotLength:630,headshuntLength:280,switches:[{x:cx-1100,y:mainY,normal:"main",locked:true},{x:cx+1100,y:mainY,normal:"main",locked:true},{x:cx-650,y:25,normal:"reception",locked:true},{x:cx-420,y:34,normal:"loading",locked:true},{x:cx-180,y:43,normal:"maintenance",locked:true},{x:cx+700,y:25,normal:"reception",locked:true}],freightUnit:freightL,maintenanceUnit:workL});
 }
 const signalIds=new Set(signals.map(s=>s.id)),red={aspect:"red",permitted:0,reason:"貨物・保線進路未設定／鎖錠"},prior=old.control;
 const control={...prior,signals:[...prior.signals,...signals],aspect:(id,t)=>signalIds.has(id)?red:prior.aspect(id,t),liveAspect:(id,t,states)=>signalIds.has(id)?red:prior.liveAspect(id,t,states),nearbySignals:(lo,hi,branch)=>prior.nearbySignals(lo,hi,branch).concat(branch?[]:signals.filter(s=>s.x>=lo&&s.x<=hi))};
 return {...old,tracks,roads,nodes,control,support:{sites,stock,signals,buildings,surfaces,equipment,designs,observations:sites.flatMap(s=>s.places),routeState:()=>({locked:true,permitted:false,reason:"運行未設定・本線側鎖錠"}),policy:"既存旅客ダイヤ保持。貨物・保線の運行ダイヤ・移動イベントは未設定。新設設備と留置配置のみ確定。"}};
}
const HavareikiSupport={extend:extendSupport};if(typeof module!=="undefined")module.exports=HavareikiSupport;
