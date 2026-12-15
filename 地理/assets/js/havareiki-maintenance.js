// Fictional RePubS replay only. Layout/rolling-stock names below are new domestic design,
// not claims about the surveyed railway or instructions for actual railway control.
const HavareikiMaintenance = (() => {
  "use strict";
  const DAY=1440, CYCLE=26, LINE="ハヴァレイキ線", GUARD=5;
  const classes={
    tamper:{name:"軌道整正車",lengthM:24,widthM:2.8,body:"#d9a824",roof:"#3c4140",deck:"#ab8017",pieces:[[-10,4,2.9,"cab"],[-6,4,2.5,"engine"],[0,5,1.1,"tamping"],[5,4,1.65,"operator"],[9.5,4,2.7,"cab"]],tools:[[-2.1,-.85],[0,-.85],[2.1,-.85],[-2.1,.85],[0,.85],[2.1,.85]]},
    regulator:{name:"バラスト整理車",lengthM:18,widthM:2.7,body:"#d78925",roof:"#48403b",deck:"#b46b20",pieces:[[-7,4,2.8,"cab"],[-2,5,2.1,"engine"],[3,4,1.1,"brush"],[6,3,1.8,"hopper"]],tools:[[-4.0,-1.3],[-4.0,1.3],[4.0,-1.3],[4.0,1.3]]},
    inspection:{name:"保線軌道車",lengthM:15,widthM:2.65,body:"#dfba49",roof:"#3c4346",deck:"#b38137",pieces:[[-5,4,2.85,"cab"],[-1,2,1.25,"toolbox"],[1.5,1.75,1.1,"toolbox"],[4,4,1.35,"crane"]],tools:[[3.7,0]]}
  };
  // Offsets are along/lateral relative to the station datum (metres), never passenger platforms.
  const definitions=[
    ["20",1720,38,"港湾・空港連絡部","inspection","tamper"],
    ["22",-1720,-40,"郊外幹線・資材補給","tamper","regulator"],
    ["24",1720,41,"中部線路・路盤","regulator","tamper"],
    ["27",-1720,-42,"中部幹線・架線点検","inspection","tamper"],
    ["29",1720,42,"山地西口・整正","tamper","inspection"],
    ["2C",-1720,-45,"山地中間・排水・道床","regulator","inspection"],
    ["30",2220,-56,"盆地・山地東口","tamper","regulator"],
    ["D0",-2220,-44,"東部渓谷・構造物点検","inspection","tamper"],
    ["31",2220,46,"東部平地・道床","regulator","tamper"],
    ["33",2220,46,"国境寄り平地・道床","tamper","regulator"],
    ["34",-2220,-48,"国内線東端・線路点検","inspection","tamper"]
  ];
  const jobs=[
    ["軌道・分岐器巡回","inspection",18],
    ["軌道整正","tamper",22],
    ["道床整理","regulator",20],
    ["軌道・排水巡回","inspection",18],
    ["軌道整正","tamper",22],
    ["道床整理","regulator",20]
  ];
  const min=Math.min,max=Math.max;
  const mod=(x,n)=>((x%n)+n)%n;
  const pair=(a,b)=>[a,b].sort().join("|");
  const intersects=(a,b,c,d)=>a<d&&c<b;
  const interpolate=(a,b,t)=>a+(b-a)*t;
  function makeBase(name,code,km,offset,side,purpose,types,i){
    const id="HV-MB"+String(i+1).padStart(2,"0"), sign=Math.sign(side);
    const tracks=types.map((_,n)=>({id:id+"-M"+(n+1),kind:n?"materials":"service",points:[[offset-94,side+7*n*sign],[offset+94,side+7*n*sign]]}));
    const spur=(id,from,to)=>({id,kind:"lead",points:Array.from({length:25},(_,k)=>{let q=k/24;return [interpolate(from[0],to[0],q),interpolate(from[1],to[1],q*q*(3-2*q))]})});
    const facing=Math.sign(offset), mainY=side>0?4.2:0;
    const tap=[offset-179*facing,side], terminal=tracks[1].points[facing>0?0:1];
    const turnout=offset-520*facing;
    const trunk=spur(id+"-J",[turnout,mainY],tap);
    const leads=[trunk,spur(id+"-L1",tap,tracks[0].points[facing>0?0:1]),spur(id+"-L2",tap,terminal)];
    const assets=[
      {kind:"inspection-shed",x:offset+16,y:side+11*sign,length:56,width:11,height:6},
      {kind:"ballast-bins",x:offset-41,y:side+18*sign,length:34,width:9,height:3},
      {kind:"rail-rack",x:offset+60,y:side+18*sign,length:28,width:5,height:1},
      {kind:"staff-room",x:offset-80,y:side+20*sign,length:12,width:6,height:4}
    ];
    const vehicles=types.map((type,n)=>{
      const home=[offset+(n?26:-10),tracks[n].points[0][1]], road=leads[n+1];
      return {id:id+"-"+(n+1),type,station:code,baseId:id,track:tracks[n].id,home,geometry:classes[type],
        access:[...trunk.points,...road.points.slice(1),home]};
    });
    const absolute=(x)=>km*1000+x;
    return {id,station:code,stationName:name,name:name+"保線基地",km,xM:absolute(0),accessKm:km+turnout/1000,mainY,purpose,
      tracks:[...tracks,...leads].map(t=>({...t,worldPoints:t.points.map(([x,y])=>[absolute(x),y])})),
      assets:assets.map(o=>({...o,xM:absolute(o.x)})),vehicles,status:"国内区間・追加設計"};
  }
  function create(network,{trips=[],returnRun=null,freightTrips=[],delayMinutes=0,fleet=null}={}){
    const line=network?.lines?.find(l=>l.name===LINE);
    if(!line||line.stations.length!==22||line.segments.length!==21||line.stations[0][2]!=="20"||line.stations.at(-1)[2]!=="34")throw Error("ハヴァレイキ線の既存線路データが必要です");
    const stations=[], by=new Map(), segments=[];let km=0;
    for(const [i,[name,,code]] of line.stations.entries()){
      const s={name,code,km,index:i};stations.push(s);by.set(code,s);
      if(i<line.segments.length)km+=line.segments[i][0];
    }
    for(let i=0;i<21;i++){
      const a=stations[i],b=stations[i+1];
      segments.push({index:i,from:a.code,to:b.code,fromKm:a.km,toKm:b.km,km:b.km-a.km,window:i<2?[90,270]:[0,300]});
    }
    const bases=definitions.map(([code,offset,side,purpose,...types],i)=>{const s=by.get(code);return makeBase(s.name,code,s.km,offset,side,purpose,types,i)});
    const vehicles=bases.flatMap(b=>b.vehicles), occupied=new Map(segments.map(s=>[pair(s.from,s.to),[]]));
    const offsets=new Map(fleet?.jobs?.map(j=>[j.id,(j.delay||0)/60])||[]);
    function collect(events,id,factor,delay=0){
      for(let i=1;i<events.length;i++){
        const a=events[i-1],b=events[i],k=pair(a.code??a.station,b.code??b.station);
        if(!occupied.has(k))continue;
        // Include adjacent station dwell and protect both ends rather than assume the track is empty.
        const start=(a.arr??a.arr_min??a.dep??a.dep_min)*factor+delay;
        const end=(b.dep??b.dep_min??b.arr??b.arr_min)*factor+delay;
        if(!(Number.isFinite(start)&&Number.isFinite(end)&&end>=start))throw Error("不正な時刻: "+id);
        for(const off of [-DAY,0,DAY])occupied.get(k).push({id,start:start+off,end:end+off});
      }
    }
    for(const t of [...trips,...freightTrips]){
      if(t.events?.length>1)collect(t.events,t.id,1,(offsets.get(t.id)||0)+(t.type==="freight"?0:delayMinutes));
    }
    if(returnRun?.events?.length>1)collect(returnRun.events,"HV-R01",1/60);
    else for(const s of segments.slice(16))occupied.get(pair(s.from,s.to)).push({id:"HV-R01",start:30,end:193});
    function candidates(s,preferred){
      const targetKm=(s.fromKm+s.toKm)/2;
      return bases.flatMap(base=>base.vehicles.map(vehicle=>{
        const from=by.get(base.station).index, end=s.index;
        const entry=base.accessKm<base.km?from-1:from;
        const at=min(entry,end), last=max(entry,end);
        const covered=segments.slice(at,last+1);
        const distance=Math.abs(base.accessKm-targetKm);
        const penalty=vehicle.type===preferred?0:vehicle.type==="inspection"?35:16;
        return {base,vehicle,targetKm,covered,distance,score:distance+penalty};
      })).sort((a,b)=>a.score-b.score||a.base.id.localeCompare(b.base.id)||a.vehicle.id.localeCompare(b.vehicle.id));
    }
    function plan(s){
      const [preferredTask,preferredType,workMin]=jobs[s.index%jobs.length];
      const preferLate=s.index>=16;
      for(const c of candidates(s,preferredType)){
        const open=max(...c.covered.map(a=>a.window[0]),0),close=min(...c.covered.map(a=>a.window[1]),300);
        const travel=Math.ceil(c.distance/(55/60))+5;
        const duration=2*travel+workMin+10;
        const first=Math.ceil(open+GUARD);
        const latest=Math.floor(close-GUARD-duration);
        if(latest<first)continue;
        for(let i=0;i<=latest-first;i++){
          const start=preferLate?latest-i:first+i,end=start+duration;
          if(c.covered.some(p=>occupied.get(pair(p.from,p.to)).some(q=>intersects(start-GUARD,end+GUARD,q.start,q.end))))continue;
          const work=c.vehicle.type===preferredType?preferredTask:c.vehicle.type==="inspection"?"軌道・構造物巡回":c.vehicle.type==="tamper"?"軌道整正":"道床整理";
          const id="HV-M"+String(s.index+1).padStart(2,"0");
          return {id,day:s.index,segment:s,task:work,start,end,base:c.base,vehicle:c.vehicle,targetKm:c.targetKm,travel,workMin,
            possessions:c.covered.map(p=>({id:id+"-"+p.index,jobId:id,day:s.index,from:p.from,to:p.to,start,end,both:true,reason:"保線作業・入出区",track:"both",workTrainIds:[id,c.vehicle.id]}))};
        }
      }
      return {id:"HV-M"+String(s.index+1).padStart(2,"0"),day:s.index,segment:s,status:"作業枠未設定",possessions:[]};
    }
    const schedule=segments.map(plan), possessions=schedule.flatMap(s=>s.possessions);
    function samplePath(points,f){
      if(f<=0)return points[0];
      if(f>=1)return points.at(-1);
      const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
      let remaining=f*lengths.reduce((a,b)=>a+b,0);
      for(let i=0;i<lengths.length;i++){
        if(remaining<=lengths[i]||i===lengths.length-1){
          const q=lengths[i]?min(1,remaining/lengths[i]):0;
          return [interpolate(points[i][0],points[i+1][0],q),interpolate(points[i][1],points[i+1][1],q)];
        }
        remaining-=lengths[i];
      }
      return points.at(-1);
    }
    function frame(minute,day=0){
      if(!Number.isFinite(minute)||!Number.isInteger(day))throw Error("保線表示時刻が不正です");
      const t=mod(minute,DAY), today=mod(day+Math.floor(minute/DAY),CYCLE), job=schedule[today];
      const active=job?.start!==undefined&&t>=job.start&&t<job.end;
      const displayed=vehicles.map(v=>{
        const base=bases.find(b=>b.id===v.baseId);
        const at=(x,sideM,extra={})=>({...v,km:x,xM:x*1000,sideM,speed:0,status:"待機",...extra});
        if(!active||v.id!==job.vehicle.id)return at(base.km+v.home[0]/1000,v.home[1]);
        const delta=t-job.start, from=base.accessKm, to=job.targetKm, dir=Math.sign(to-from);
        const a=5,b=a+job.travel,c=b+job.workMin,d=c+job.travel;
        if(delta<a||delta>=d){
          const out=delta<a, f=out?1-delta/a:(delta-d)/a;
          const [x,y]=samplePath(v.access,f);
          return at(base.km+x/1000,y,{status:out?"出区":"入区",direction:out?-Math.sign(v.home[0]):Math.sign(v.home[0])});
        }
        // Use a single replay strand on the closed track in both directions to avoid a lane teleport.
        const common={sideM:base.mainY,onMain:true,tripId:job.id,unit:v.id};
        if(delta>=b&&delta<c)return at(to,common.sideM,{...common,status:job.task,direction:dir});
        const out=delta<b,u=out?(delta-a)/job.travel:(delta-c)/job.travel;
        return at(out?interpolate(from,to,u):interpolate(to,from,u),common.sideM,{...common,direction:out?dir:-dir,speed:Math.abs(to-from)*60/job.travel,status:out?"作業地点へ移動":"基地へ帰区"});
      });
      return {day:today,minute:t,job:job??null,vehicles:displayed,possessions:active?job.possessions:[]};
    }
    return {stations,segments,bases,fleet:vehicles,schedule,possessions,occupied,frame,cycleDays:CYCLE};
  }
  return {create,classes};
})();
if(typeof module!=="undefined")module.exports=HavareikiMaintenance;
