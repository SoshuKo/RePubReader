function freightDesigns(loco){
 const designs={
  L16:{id:"KLV-L16",length:loco.length_over_couplers_mm/1000,width:loco.width_mm/1000,height:loco.roof_height_mm/1000,mass:loco.mass_t,kind:"locomotive",assets:loco.assets,gauge:loco.gauge_mm},
  FC20:{id:"KLV-FC20",length:20,width:2.8,height:3.936,mass:22,payload:48,kind:"container",axles:[-7.4,-5,5,7.4],gauge:1468.5,axleLoad:17.5,deck:1.04,containers:[{start:-9.15,length:12.192,width:2.438,height:2.896},{start:3.25,length:6.058,width:2.438,height:2.896}],coupler:"自動連結器",brake:"連続空気ブレーキ"}
 };
 return designs;
}
// Havareiki freight infrastructure and parked vehicles. No train timetable or jobs.
function extendFreight(old,loco){
 const tracks=old.tracks.slice(),nodes={...old.nodes},roads=old.roads.slice(),sites=[],stock=[],signals=[],buildings=[],surfaces=[],equipment=[],base=Math.round(old.spec.chainageKm*1000);
 if(!old.control||!loco)throw Error("Freight requires the existing mainline control and L16 design");
 const designs=freightDesigns(loco);
 const layout=[["24",12.2,"CE--1-1"],["2C",12.2,"MT--1-1"],["31",4.2,"31-P2"]],smooth=u=>u*u*(3-2*u);
 function yAt(t,x){for(let i=1;i<t.points.length;i++){const a=t.points[i-1],b=t.points[i];if(x>=Math.min(a[0],b[0])&&x<=Math.max(a[0],b[0])&&a[0]!==b[0])return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return NaN}
 for(const [idx,[code,mainY,mainId]] of layout.entries()){
  const st=old.stations.find(s=>s.code===code);if(!st)throw Error("Missing freight host "+code);const cx=st.x-base,id="FR-"+code,offset=23;
  // The 586.7 km station's existing main is split into approach and station
  // elements. Both turnout anchors are on the actual unchanged running lane.
  const mainTracks=old.tracks.filter(t=>t.kind==="main"&&(t.id===mainId||code==="31"&&/^BC-.*31.*-4\.2$/.test(t.id)));
  const hasAnchor=x=>mainTracks.some(t=>Math.abs(yAt(t,x)-mainY)<1e-6);
  if(!hasAnchor(cx-1500)||!hasAnchor(cx+1500))throw Error("Freight turnout is not on existing main "+code);
  const grade=Math.max(...Array.from({length:60},(_,i)=>Math.abs(old.elevation(cx-1500+(i+1)*50,0)-old.elevation(cx-1500+i*50,0))/50*1000));
  if(grade>2.5)throw Error("Freight yard parking grade "+code);
  const add=(key,points,kind="storage")=>{const name=id+"-"+key;tracks.push({id:name,kind,wire:false,freight:true,points:points.map(p=>[p[0]+cx,p[1]])});return name};
  const curve=(a,b)=>Array.from({length:51},(_,i)=>{const t=i/50;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*smooth(t)]});
  const receiving=add("R",[...curve([-1500,mainY],[-1000,25+offset]),[1000,25+offset],...curve([1000,25+offset],[1500,mainY]).slice(1)],"throat");
  const loading=add("F",[...curve([-950,25+offset],[-650,39+offset]),[650,39+offset],...curve([650,39+offset],[950,25+offset]).slice(1)],"throat");
  const depot=add("L",[...curve([-500,39+offset],[-250,52+offset]),[550,52+offset]]);
  const lead=add("H",[...curve([970,25+offset],[1250,34+offset]),[1450,34+offset]]);
  const ids=[receiving,loading,depot,lead];
  // Conservative footprint for the existing substation symbol and its equipment pad.
  for(const s of old.control.nearSubstations?.(cx-1530,cx+1530,false)||[])for(const t of tracks.filter(t=>ids.includes(t.id)))for(let i=1;i<t.points.length;i++){const a=t.points[i-1],b=t.points[i],l=Math.max(Math.min(a[0],b[0]),s.x-13),h=Math.min(Math.max(a[0],b[0]),s.x+32);if(l>h)continue;const y=x=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);if(Math.max(y(l),y(h))>=s.y-10&&Math.min(y(l),y(h))<=s.y+11)throw Error("Freight/substation clearance "+code+" "+s.id)}
  const places=[{id:id+"-freight",label:st.name+"貨物駅",p:[cx+170,39+offset]},{id:id+"-depot",label:st.name+"機関区",p:[cx+305,52+offset]}];
  for(const [key,y,x,label] of [[receiving,25,0,"着発線"],[loading,39,170,"荷役線"],[depot,52,305,"機関車留置・検修線"],[lead,34,1350,"引上線"]]){nodes[key]=[cx+x,y+offset];roads.push({id:key,freight:true,label:st.name+"貨物駅 "+label})}
  for(const p of places)nodes[p.id]=p.p;
  const rect=(kind,x,y,w,d,h=0)=>({kind,x:cx+x,y:y+offset,w,d,h});
  surfaces.push(rect("paved",-620,30,1240,35),rect("road",-650,70,1320,7));
  buildings.push(rect("freight",80,43,140,4.5,5.5),rect("workshop",260,58,100,9,6),rect("office",-100,59,45,8,4));
  equipment.push(rect("gantry",110,35,20,8,7.5),rect("gantry",180,35,20,8,7.5),rect("container",240,43,12.192,2.438,2.896),rect("container",255,43,6.058,2.438,2.896),rect("servicePit",280,51,50,2,0),rect("shed",260,48.5,90,7,6.4),rect("charger",302,56,2,1.5,1.7));
  const switches=[[-1500,mainY,"main"],[1500,mainY,"main"],[-950,25,"reception"],[950,25,"reception"],[-500,39,"loading"],[970,25,"reception"]].map(([x,y,normal])=>({x:cx+x,y:normal==="main"?y:y+offset,normal,locked:true}));
  for(const [j,p] of [[0,[-1030,22.5]],[1,[1030,27.5]],[2,[-660,36.5]],[3,[660,41.5]],[4,[-240,49.5]],[5,[1260,36.5]]])signals.push({id:id+"-S"+(j+1),x:cx+p[0],y:p[1]+offset,dir:j===1||j===3?-1:1,branch:false,locked:true});
  const freightL="L16-"+String(3+idx*2).padStart(2,"0"),reserveL="L16-"+String(4+idx*2).padStart(2,"0");
  function parked(unit,types,y,start,track,status){let x=cx+start;const cars=types.map(([carId,key])=>{const design=designs[key],p=[x+design.length/2,y];x+=design.length;return {id:carId,p,u:[1,0],design,type:design.id}});const p=[(cars[0].p[0]+cars.at(-1).p[0])/2,y];stock.push({unit,p,cars,speed:0,status,track,staticFreight:true});}
  parked(freightL,[[freightL,"L16"],...Array.from({length:4},(_,i)=>["FC-"+(idx*4+i+1).toString().padStart(3,"0"),"FC20"])],39+offset,110,loading,"貨物編成・留置（ダイヤ未設定）");
  parked(reserveL,[[reserveL,"L16"]],52+offset,297,depot,"機関車・留置（運用未設定）");
  sites.push({id,code,name:st.name,km:st.x/1000,center:cx,mainY,tracks:ids,places,receivingLength:2000,loadingLength:1300,depotLength:800,headshuntLength:200,switches,freightUnit:freightL,reserveUnit:reserveL,gradePermille:grade});
 }
 const signalIds=new Set(signals.map(s=>s.id)),red=Object.freeze({aspect:"red",permitted:0,reason:"貨物進路未設定／鎖錠"}),prior=old.control;
 const control={...prior,signals:[...prior.signals,...signals],aspect:(id,t)=>signalIds.has(id)?red:prior.aspect(id,t),liveAspect:(id,t,states)=>signalIds.has(id)?red:prior.liveAspect?prior.liveAspect(id,t,states):prior.aspect(id,t),nearbySignals:(lo,hi,branch)=>prior.nearbySignals(lo,hi,branch).concat(branch?[]:signals.filter(s=>s.x>=lo&&s.x<=hi))};
 return {...old,tracks,roads,nodes,control,freight:{sites,stock,signals,buildings,surfaces,equipment,designs,observations:sites.flatMap(s=>s.places),routeState:()=>({locked:true,permitted:false,reason:"運行未設定・本線側鎖錠"}),policy:"既存旅客・回送ダイヤ不変。貨物時刻、運行本数、入換イベントは未設定。固定留置のみ。"}};
}
const HavareikiFreight={extend:extendFreight,designs:freightDesigns};if(typeof module!=="undefined")module.exports=HavareikiFreight;
