// Domestic Havareiki freight design for the RePubS simulator, not a revision of
// the passenger timetable or the historic Ilaa–Maridia freight museum.
const HavareikiFreight = (() => {
 "use strict";
 const lineName="ハヴァレイキ線", passing=new Set(["22","24","27","29"]), minutes=1440;
 const rolling={
  electric:{name:"本線用電気機関車",length:18.8,width:2.9,height:4.1,color:"#536953",roof:"#a4aca3",type:"electric"},
  shunter:{name:"入換機関車",length:13.4,width:2.7,height:3.4,color:"#a26031",roof:"#ad9d85",type:"shunter"},
  container:{name:"コンテナ車",length:19.6,width:2.85,height:3.55,color:"#865744",roof:"#a47e68",type:"container"},
  covered:{name:"有蓋車",length:15.2,width:2.82,height:3.58,color:"#777855",roof:"#9a9982",type:"covered"},
  hopper:{name:"ホッパ車",length:14.7,width:2.8,height:3.16,color:"#827c70",roof:"#ad9e86",type:"hopper"},
  flat:{name:"長物車",length:18.1,width:2.77,height:2.22,color:"#495a5e",roof:"#787e70",type:"flat"}
 };
 const premises=[
  ["20","TP-F","トライポート港貨物扱所",3,320,-1,"港湾コンテナ・機関区"],
  ["22","MD-F","マリディア新貨物扱所",3,320,1,"積替え・仕分け（鉄道博物館とは別）"],
  ["24","TN-F","ティナレイキ貨物扱所",2,280,-1,"有蓋貨車・待避"],
  ["29","RD-F","ラデイキ貨物扱所",3,300,1,"資材積卸し・機関区"],
  ["30","HV-F","ハヴァレイキ貨物扱所",3,305,-1,"内陸集配・機関車留置"],
  ["34","YS-F","ヤシャーン国内貨物扱所",2,285,1,"国内折返し・荷受け"]
 ];
 const corridors=[
  ["TP-MD","20","22","container",10,350],
  ["MD-TN","22","24","covered",10,420],
  ["TN-RD","24","29","flat",9,500],
  ["RD-HV","29","30","hopper",11,590],
  ["HV-YS","30","34","covered",10,650]
 ];
 function makeStationMap(line){
  let x=0;
  return new Map(line.stations.map(([name,kind,code],i)=>{
   if(i)x+=Math.round(line.segments[i-1][0]*1000);
   return [code,{code,name,kind,index:i,x}];
  }));
 }
 function railPath(x,sign,k,span){
  const y=sign*(24+k*6)+(sign>0?4.2:0), join=sign>0?4.2:0, lead=x-160-Math.max(0,span-280)/2, end=lead-210-k*25;
  const points=Array.from({length:33},(_,i)=>{const u=i/32;return [end+(lead-end)*u,join+(y-join)*u*u*(3-2*u)];});
  points.push([lead+span,y]);return points;
 }
 function create(network,publicTrips,{excluded=[]}={}){
  const l=network.lines.find(v=>v.name===lineName);
  if(!l)throw Error("Missing Havareiki line");
  const stations=makeStationMap(l), list=[...stations.values()];
  const yards=premises.map(([station,id,name,count,lengthM,side,role])=>{
   const x=stations.get(station).x, tracks=Array.from({length:count},(_,i)=>({id:id+"-"+(i+1),kind:"storage",points:railPath(x,side,i,lengthM),role:i===0?"着発":i===1?"積卸":(station==="20"||station==="29")?"機関車検修":"仕分け"}));
   return {station,id,name,role,count,lengthM,x,y:side*31,side,tracks,locomotiveDepot:["20","29"].includes(station),provenance:"本サイトの国内貨物運行設計"};
  });
  const edges=new Map(), records=(trip)=>trip.events.slice(1).flatMap((b,i)=>{
   const a=trip.events[i], ia=stations.get(a.code)?.index, ib=stations.get(b.code)?.index;
   if(!Number.isInteger(ia)||!Number.isInteger(ib)||Math.abs(ia-ib)!==1)return [];
   return [{a:a.code,b:b.code,t0:a.dep,t1:b.arr}];
  });
  const remember=trip=>{for(const e of records(trip)){const id=e.a+">"+e.b;if(!edges.has(id))edges.set(id,[]);edges.get(id).push(e);}};
  for(const t of publicTrips)remember(t);
  function permitted(trip){
   for(const e of records(trip)){
    const isUrban=[e.a,e.b].includes("20")&&[e.a,e.b].includes("05");
    const hr=e.t0%minutes, gap=isUrban&&(hr>=360&&hr<540||hr>=1020&&hr<1200)?3:5;
    for(const q of edges.get(e.a+">"+e.b)||[])for(const shift of [-minutes,0,minutes]){
     const h0=e.t0-q.t0-shift, h1=e.t1-q.t1-shift;
     if(Math.min(Math.abs(h0),Math.abs(h1))<gap-1e-7||h0*h1<=0)return false;
    }
    if(excluded.some(p=>((p.from===e.a&&p.to===e.b)||(p.from===e.b&&p.to===e.a))&&[0,minutes,-minutes].some(d=>e.t0<p.end+d&&e.t1>p.start+d)))return false;
   }
   return true;
  }
  const trains=[], unscheduled=[];
  for(const [service,a,b,kind,count,first] of corridors){
   const available=list.slice(stations.get(a).index,stations.get(b).index+1);
   const cars=Object.freeze([rolling.electric,...Array(count).fill(rolling[kind])]);
   for(const dir of ["down","up"]){
    const seq=dir==="down"?available:available.slice().reverse(), startMin=first+(dir==="up"?35:0);
    let accepted=null;
    for(let start=startMin;start<1290&&!accepted;start+=2)for(const cruise of [76,72,82,88,94,68,64]){
     let t=start;
     const routeSegments=[], events=seq.map((s,i)=>{
      if(i){
       const prev=seq[i-1], idx=Math.min(prev.index,s.index),[km,mid]=l.segments[idx];
       routeSegments.push({distance:km,mid:network.BT?.[mid]||null,line:lineName});
       t+=km*60/cruise+(i===1||i===seq.length-1?.75:0);
      }
      const e={code:s.code,name:s.name,xy:network.ST?.[s.code],stop:i===0||i===seq.length-1,arr:t,dep:t};
      return e;
     });
     const t0=events[0].dep,t1=events.at(-1).arr;
     const candidate={id:"HV-F-"+service+"-"+dir,service:"hav-freight-"+service+"-"+dir,line:lineName,lines:[lineName],name:"国内貨物 "+service,type:"freight",color:"#735536",events,segments:routeSegments,cars,direction:dir,cruise,t0,t1};
     if(t1<1410&&permitted(candidate)){accepted=candidate;break;}
    }
    if(accepted){trains.push(accepted);remember(accepted);}
    else unscheduled.push({service,direction:dir});
   }
  }
  const mile=code=>stations.get(code).x;
  function yardFrame(minute){
   return yards.flatMap(y=>{
    const jobs=trains.flatMap(r=>r.events[0].code===y.station?[{time:r.t0-27,kind:"積込前の入換"}]:r.events.at(-1).code===y.station?[{time:r.t1+6,kind:"到着貨車の仕分け"}]:[]).sort((a,b)=>a.time-b.time);
    // The yard pilot stays on its own handling road. No authority onto either running line.
    const job=jobs.find(j=>minute>=j.time&&minute<j.time+7);
    const road=y.tracks[1],end=road.points.at(-1),back=road.points.at(-2);
    const u=job?Math.min(1,Math.max(0,(minute-job.time)/7)):0,
      x=back[0]+48+(job?114*Math.sin(Math.PI*u)**2:0),p=[x,end[1]],dir=u>.5?-1:1;
    const cars=[{id:y.id+"-S",p,u:[dir,0],design:rolling.shunter}];
    const pilot={unit:y.id+"-S",p,speed:job?Math.abs(114*Math.PI/420*Math.sin(2*Math.PI*u))*3.6:0,status:job?.kind||"入換機留置",track:y.name+"・積卸線",cars};
    if(!y.locomotiveDepot)return [pilot];
    const target=y.tracks.at(-1).points.at(-1),loc=[target[0]-73,target[1]],id=y.id+"-L";
    return [pilot,{unit:id,p:loc,speed:0,status:"機関車検修・予備",track:y.name+"・機関区",cars:[{id,p:loc,u:[1,0],design:rolling.electric}]}];
   });
  }
  function frame(minute){
   return trains.flatMap(t=>{
    if(minute<t.t0||minute>=t.t1)return [];
    const i=t.events.findIndex((e,j)=>j<t.segments.length&&minute>=e.dep&&minute<t.events[j+1].arr);
    if(i<0)return [];
    const a=t.events[i],b=t.events[i+1], f=(minute-a.dep)/(b.arr-a.dep),dir=t.direction==="down"?1:-1,x=mile(a.code)+(mile(b.code)-mile(a.code))*f,y=dir===1?0:4.2;
    let back=-t.cars[0].length/2;
    return [{unit:t.id,tripId:t.id,p:[x,y],speed:t.segments[i].distance*60/(b.arr-a.dep),status:"国内貨物",track:a.name+" → "+b.name,
     cars:t.cars.map((design,j)=>{const c={id:t.id+"-"+j,p:[x-dir*(back+design.length/2),y],u:[dir,0],design};back+=design.length+.45;return c;})}];
   });
  }
  return {stationList:list,yards,trains,unscheduled,frame,yardFrame,rolling,passing,records};
 }
 return {create,rolling};
})();
if(typeof module!=="undefined")module.exports=HavareikiFreight;
