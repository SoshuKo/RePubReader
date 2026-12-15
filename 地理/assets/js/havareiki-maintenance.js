// Static maintenance facilities. No schedules or movements.
const HavareikiMaintenance=(()=>{
 const smooth=u=>u*u*(3-2*u);
 function curve(a,b){const n=Math.ceil(Math.abs(b[0]-a[0])/5);return Array.from({length:n+1},(_,i)=>{const u=i/n;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*smooth(u)]})}
 function designs(loco){const gauge=loco.gauge_mm;return {
 L16:{id:"KLV-L16",length:loco.length_over_couplers_mm/1000,width:loco.width_mm/1000,height:loco.roof_height_mm/1000,mass:loco.mass_t,kind:"locomotive",assets:loco.assets,gauge},
 BH16:{id:"KLV-BH16",length:16,width:2.8,height:3.45,mass:24,payload:40,kind:"ballast",axles:[-5.6,-3.2,3.2,5.6],gauge},
 MW12:{id:"KLV-MW12",length:12,width:2.65,height:3.5,mass:28,payload:4,kind:"inspection",axles:[-3.8,3.8],gauge},
 MT20:{id:"KLV-MT20",length:20,width:2.8,height:3.85,mass:64,kind:"tamper",axles:[-7.4,-5,5,7.4],gauge,powerKw:450,batteryKwh:420},
 EL14:{id:"KLV-EL14",length:14,width:2.7,height:3.75,mass:42,kind:"catenary",axles:[-4.8,-2.8,2.8,4.8],gauge,powerKw:280,batteryKwh:240}
 }}
 const layout=[["23",76],["24",118.2],["26",199.9],["28",249.9],["2A",304.3],["2C",396],["2F",481.3],["31",586.7],["32",629.1],["33",672.6]];
 function empty(){return {sites:[],tracks:[],stock:[],signals:[],buildings:[],surfaces:[],equipment:[],observations:[],switches:[],routeState:()=>({locked:true,permitted:false,reason:"保線運行未設定"})}}
 function stockFor(q,d,i,point,tracks,start,y,workX,z){
 const suffix=String(i+1).padStart(2,"0"),unit="L16-"+String(12+i).padStart(2,"0"),bh=j=>"BH-"+String(i*2+j+1).padStart(3,"0");
 function park(id,types,x,yy,track){const cars=types.map(([id,key])=>{const design=d[key],p=point(x+design.length/2,yy);x+=design.length;return {id,design,type:design.id,p,u:p.length===3?[1,0,0]:[1,0]}});const p=cars[0].p.map((v,i)=>(v+cars.at(-1).p[i])/2);q.stock.push({unit:id,p,cars,speed:0,kind:"storage",maintenanceStock:true,status:"保線車両・留置（運用未設定）",transferStatus:"保線車両・留置（運用未設定）",track,tripId:null})}
 park(unit,[[unit,"L16"],[bh(0),"BH16"],[bh(1),"BH16"],["MW-"+suffix,"MW12"]],start,y,tracks[0]);
 park("MT-"+suffix,[["MT-"+suffix,"MT20"]],workX,z,tracks[1]);park("EL-"+suffix,[["EL-"+suffix,"EL14"]],workX+45,z,tracks[1]);
 }
 function extend(old,loco){
 const q=empty(),d=designs(loco),base=Math.round(old.spec.chainageKm*1000),nodes={...old.nodes},roads=old.roads.slice();
 const yAt=(t,x)=>{for(let i=1;i<t.points.length;i++){const a=t.points[i-1],b=t.points[i];if(a[0]!==b[0]&&x>=Math.min(a[0],b[0])&&x<=Math.max(a[0],b[0]))return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return null};
 for(const [i,[code,km]] of layout.entries()){
 const st=old.stations.find(s=>s.code===code),cx=st.x-base,id="MWB-"+code,mainY=km<514.3?-8:0,point=(x,y)=>[cx+x,y];
 if(Math.abs(st.x-km*1000)>1e-6)throw Error("Maintenance chainage "+code);
 const anchors=[cx-1250,cx+1250].map(x=>old.tracks.find(t=>t.kind==="main"&&Math.abs((yAt(t,x)??999)-mainY)<1e-7));if(anchors.some(t=>!t))throw Error("Maintenance main connection "+code);
 const levels=Array.from({length:101},(_,i)=>old.elevation(cx-1250+i*25,0));if(Math.max(...levels)-Math.min(...levels)>.001)throw Error("Maintenance yard grade "+code);
 const add=(key,points,kind="storage")=>{const name=id+"-"+key;q.tracks.push({id:name,kind,wire:false,maintenance:true,points:points.map(p=>point(...p))});return name};
 const r=add("R",[...curve([-1250,mainY],[-800,-24]),[800,-24],...curve([800,-24],[1250,mainY]).slice(1)],"throat"),m=add("M",[...curve([-600,-24],[-350,-32]),[650,-32]]),w=add("W",[...curve([-250,-32],[-50,-40]),[650,-40]]);
 for(const [x,y] of [[-1250,mainY],[1250,mainY],[-600,-24],[-250,-32]])q.switches.push({x:cx+x,y,locked:true});
 const switches=q.switches.slice(-4);
 for(const [j,[x,y]] of [[-820,-21.5],[820,-21.5],[-355,-29.5],[-55,-37.5]].entries())q.signals.push({id:id+"-S"+(j+1),x:cx+x,y,branch:false,locked:true,dir:j===1?-1:1});
 const obs={id,label:st.name+"保線基地",p:point(180,-35)};q.observations.push(obs);nodes[id]=obs.p;
 for(const [key,y,label] of [[r,-24,"受入線"],[m,-32,"資材・保線編成留置線"],[w,-40,"作業車検修線"]]){nodes[key]=point(180,y);roads.push({id:key,label:st.name+"保線基地 "+label,maintenance:true})}
 const rect=(kind,x,y,w,d,h=0)=>({kind,x:cx+x,y,w,d,h});
 q.surfaces.push(rect("paved",-320,-50,980,28),rect("road",-320,-19,980,5));
 q.buildings.push(rect("materials",370,-49,70,4,3.8),rect("office",460,-49,45,4,3.5));
 q.equipment.push(rect("shed",250,-43,90,6,6),rect("gantry",40,-35,18,6,6),rect("ballastPile",100,-29,22,2,1.6),rect("charger",275,-44,2,1,1.5));
 stockFor(q,d,i+1,point,[m,w],80,-32,180,-40);
 q.sites.push({id,code,name:st.name,km,center:cx,tracks:[r,m,w],switches,anchorIds:anchors.map(t=>t.id),gradePermille:0});
 }
 const prior=old.control,ids=new Set(q.signals.map(s=>s.id)),red=Object.freeze({aspect:"red",permitted:0,reason:"保線進路未設定／鎖錠"});
 const control={...prior,signals:[...prior.signals,...q.signals],aspect:(id,t)=>ids.has(id)?red:prior.aspect(id,t),liveAspect:(id,t,s)=>ids.has(id)?red:prior.liveAspect?prior.liveAspect(id,t,s):prior.aspect(id,t),nearbySignals:(lo,hi,branch)=>prior.nearbySignals(lo,hi,branch).concat(branch?[]:q.signals.filter(s=>s.x>=lo&&s.x<=hi))};
 return {...old,tracks:old.tracks.concat(q.tracks),nodes,roads,control,maintenance:{...q,designs:d}};
 }
 function triport(freight,loco){
 if(!freight)return null;const q=empty(),d=designs(loco),id="MWB-20",p=(x,y)=>[x,y,8],anchor=freight.tracks.find(t=>t.id==="TF-H").points.at(-1);
 if(anchor[0]!==-1730||anchor[1]!==-225)throw Error("Island maintenance access");
 const add=(key,points,kind="storage")=>{const name=id+"-"+key;q.tracks.push({id:name,kind,wire:false,maintenance:true,points:points.map(a=>p(...a))});return name};
 const r=add("R",[[-1730,-225],[-2380,-225]],"throat"),m=add("M",[...curve([-1930,-225],[-2130,-245]),[-2440,-245]]),w=add("W",[...curve([-2150,-245],[-2300,-265]),[-2510,-265]]);
 q.switches=[{p:p(-1730,-225),locked:true},{p:p(-1930,-225),locked:true},{p:p(-2150,-245),locked:true}];
 q.signals=[[-1740,-222],[-2140,-242],[-2310,-262]].map((a,i)=>({id:id+"-S"+(i+1),p:p(...a),aspect:"red",locked:true}));
 q.observations=[{id,label:"タネイ・トライポート保線基地",p:p(-2320,-245)},{id:id+"-W",label:"トライポート保線作業車検修線",p:p(-2400,-265)}];
 q.sites=[{id,code:"20",name:"タネイ・トライポート",km:0,tracks:[r,m,w],switches:q.switches}];
 q.surfaces=[{kind:"paved",x:-2540,y:-278,w:630,d:68},{kind:"road",x:-2540,y:-218,w:630,d:6}];
 q.buildings=[{kind:"materials",x:-2450,y:-281,w:70,d:3,h:4},{kind:"office",x:-2350,y:-281,w:40,d:3,h:3.5}];
 q.equipment=[{kind:"shed",x:-2510,y:-268,w:95,d:6,h:6},{kind:"gantry",x:-2260,y:-248,w:18,d:6,h:6},{kind:"ballastPile",x:-2390,y:-239,w:22,d:3,h:1.6},{kind:"charger",x:-2470,y:-270,w:2,d:1,h:1.5}];
 stockFor(q,d,0,p,[m,w],-2420,-245,-2500,-265);
 return {...q,designs:d,places:q.observations,land:{x0:-2550,x1:-1910,y0:-285,y1:-205,z:7.87},minX:-2550,minY:-375};
 }
 function detail(engine,model){
 const source=model?.maintenance;if(!source)return null;const st=source.sites.find(s=>s.code==="23");if(!st)return null;const base=Math.round(model.spec.chainageKm*1000),origin=engine.nodes.get("MD-station"),datum=model.elevation(model.urban.end,0);
 const p=(x,y)=>[engine.mainlineAxis(x+base),y+origin[1],origin[2]+model.elevation(x,0)-datum],inside=x=>Math.abs(x-st.center)<1400,rect=r=>({...r,x:p(r.x,r.y)[0],y:p(r.x,r.y)[1],z:p(r.x,r.y)[2],w:p(r.x+r.w,r.y)[0]-p(r.x,r.y)[0]});
 return {tracks:source.tracks.filter(t=>st.tracks.includes(t.id)).map(t=>({...t,points:t.points.map(a=>p(...a))})),stock:source.stock.filter(s=>inside(s.p[0])).map(s=>({...s,p:p(...s.p),cars:s.cars.map(c=>({...c,p:p(...c.p),u:[1,0,0],physicalU:[1,0,0]}))})),signals:source.signals.filter(s=>inside(s.x)).map(s=>({...s,p:p(s.x,s.y),aspect:"red"})),switches:st.switches.map(s=>({...s,p:p(s.x,s.y)})),places:source.observations.filter(o=>inside(o.p[0])).map(o=>({...o,p:p(...o.p)})),buildings:source.buildings.filter(r=>inside(r.x)).map(rect),surfaces:source.surfaces.filter(r=>inside(r.x)).map(rect),equipment:source.equipment.filter(r=>inside(r.x)).map(rect)};
 }
 return {extend,triport,detail,designs,layout};
})();if(typeof module!=="undefined")module.exports=HavareikiMaintenance;
