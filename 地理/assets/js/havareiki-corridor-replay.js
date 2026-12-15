/* Fictional Havareiki replay; intentionally not a real railway control system. */
(function (root, make) {
  "use strict";
  const api = make();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HavareikiCorridorReplay = api;
})(globalThis, function () {
  "use strict";
  const LINE="ハヴァレイキ線", PASS=new Set(["22","24","27","29","2C","2F"]), DAY=86400;
  const scheduleSecond=m=>Math.round(m*60);
  const duration=(a,b)=>Math.max(1,Math.ceil(b-a));
  const clip=(u,a,b)=>Math.min(b,Math.max(a,u));
  const pair=(a,b)=>a+":"+b, finite=Number.isFinite;
  const dirName=d=>d>0?"down":"up";
  function curve(f, rampIn, rampOut){
    const u=clip(f,0,1), z=1-rampOut, area=1-(rampIn+rampOut)/2;
    if(rampIn&&u<rampIn)return {position:u*u/(2*rampIn*area),rate:u/rampIn/area};
    if(rampOut&&u>z){const left=1-u;return {position:1-left*left/(2*rampOut*area),rate:left/rampOut/area};}
    return {position:(u-rampIn/2)/area,rate:1/area};
  }
  const rush=s=>(s>=21600&&s<32400)||(s>=61200&&s<72000);
  function headway(a,b,t){return a+"-"+b==="20-05"||a+"-"+b==="05-20" ?
    (rush(((t%DAY)+DAY)%DAY)?180:300):300;}
  function latestAt(list,t,key="start"){
    let lo=0,hi=list.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(list[mid][key]<=t)lo=mid+1;else hi=mid;}
    return lo?list[lo-1]:null;
  }
  function create(network,{trains=[],blocks:given=[],possessions=[],day=0,maxMinute=1800}={}){
    const line=network?.lines?.find(x=>x.name===LINE);
    if(!line||line.stations.length!==22||line.segments.length!==21
      ||line.stations[0][2]!=="20"||line.stations.at(-1)[2]!=="34")throw Error("ハヴァレイキ線の線形不明");
    let km=0;
    const stations=line.stations.map(([name,mark,code],i)=>{
      if(i){const d=Number(line.segments[i-1][0]);if(!finite(d)||d<=0)throw Error("距離不明");km+=d;}
      return {name,mark,code,index:i,km,passing:PASS.has(code)};
    });
    const byCode=new Map(stations.map(x=>[x.code,x])), legs=new Map(), blocks=[], resources=new Map();
    const resource=(id,kind,meta={})=>{
      if(resources.has(id))throw Error("重複設備 "+id);
      const r={id,kind,...meta,owner:null,since:0,history:[]};resources.set(id,r);return r;
    };
    const platforms=new Map(), throats=new Map();
    for(const a of stations)for(const d of [-1,1]){
      if(a.index+d<0||a.index+d>=stations.length)continue;
      const z=stations[a.index+d], key=pair(a.code,z.code), dir=dirName(d), options=given.filter(b=>b.from===a.code&&b.to===z.code&&!b.locked&&!b.branch);
      const len=Math.abs(z.km-a.km), count=options.length||Math.ceil(len/2);
      const entry=options.map(b=>b.entryKm), usable=entry.length>1&&entry.every(finite)
        &&entry.every((x,i)=>x>=Math.min(a.km,z.km)-1e-6&&x<=Math.max(a.km,z.km)+1e-6&&(!i||d*(x-entry[i-1])>1e-6));
      const out=[];
      for(let i=0;i<count;i++){
        const entryKm=i===0?a.km:(usable?entry[i]:a.km+d*len*i/count);
        const exitKm=i===count-1?z.km:(usable?entry[i+1]:a.km+d*len*(i+1)/count);
        const base=options[i]||{},id=base.id||"HVR-"+a.code+"-"+z.code+"-"+(i+1);
        const b=resource(id,"block",{...base,id,from:a.code,to:z.code,direction:dir,entryKm,exitKm,index:i,
          lengthKm:Math.abs(exitKm-entryKm),segmentId:d>0?a.code+"-"+z.code:z.code+"-"+a.code,
          startFraction:(Math.min(entryKm,exitKm)-Math.min(a.km,z.km))/len,
          endFraction:(Math.max(entryKm,exitKm)-Math.min(a.km,z.km))/len});
        out.push(b);blocks.push(b);
      }
      legs.set(key,{key,from:a,to:z,d,dir,len,blocks:out,minIndex:Math.min(a.index,z.index),
        noAuthority:options.some(b=>b.east===true&&b.native===false)});
    }
    for(const st of stations)for(const d of [-1,1]){
      const k=pair(st.code,dirName(d));
      platforms.set(k,[resource("HP-"+k+"-1","platform",{station:st.code,direction:dirName(d)})]
        .concat(st.passing?[resource("HP-"+k+"-2","passing",{station:st.code,direction:dirName(d)})]:[]));
      throats.set(k,resource("HT-"+k,"throat",{station:st.code,direction:dirName(d)}));
    }
    function normalizePossessions(list){
      return list.map((p,i)=>{
        const a=byCode.get(p.from),b=byCode.get(p.to);let start=scheduleSecond(p.start),end=scheduleSecond(p.end);
        if(!a||!b||a===b||!finite(start)||!finite(end)||start===end||
          (p.direction!=null&&!["down","up"].includes(p.direction)))throw Error("保線閉鎖範囲不明");
        if(end<start)end+=DAY;
        if(end-start>DAY)throw Error("保線閉鎖時刻不明");
        return {id:String(p.id??"WORK-"+i),group:String(p.jobId??p.id??"WORK-"+i),
          lo:Math.min(a.index,b.index),hi:Math.max(a.index,b.index),
          direction:p.direction??null,start,end,allow:new Set(p.workTrainIds??[])};
      }).filter(Boolean);
    }
    const works=normalizePossessions(possessions);
    for(const l of legs.values())l.works=works.filter(w=>l.minIndex>=w.lo&&l.minIndex<w.hi&&(!w.direction||l.dir===w.direction));
    const issues=[], roster=[], indexed=new Map(), duplicates=new Set();
    for(const trip of trains){
      if(!trip?.id||!Array.isArray(trip.events)||trip.events.length<2)continue;
      const events=trip.events.map(e=>({code:e.code,name:e.name??byCode.get(e.code)?.name,
        plannedArr:Number(e.arr),plannedDep:Number(e.dep),actualArr:null,actualDep:null,track:e.track,stop:e.stop!==false}));
      if(events.some(e=>!byCode.has(e.code))){
        if(trip.line===LINE)issues.push({id:trip.id,reason:"線外進路"});
        continue;
      }
      const route=events.slice(1).map((e,i)=>legs.get(pair(events[i].code,e.code)));
      if(route.some(l=>!l)||events.some((e,i)=>!finite(e.plannedArr)||!finite(e.plannedDep)||e.plannedDep<e.plannedArr
        ||(i&&events[i-1].plannedDep>=e.plannedArr))){
        if(trip.line===LINE||trip.type==="freight")issues.push({id:trip.id,reason:"進路またはダイヤ不明"});
        continue;
      }
      const id=String(trip.id);
      if(indexed.has(id)){duplicates.add(id);issues.push({id,reason:"列車ID重複"});continue;}
      const q={id,trip,unit:trip.unit==null?null:String(trip.unit),predecessor:trip.predecessor??null,events,route,
        first:scheduleSecond(events[0].plannedDep),i:0,j:-1,stage:"pending", held:[],odo:0,
        lengthKm:clip(Number(trip.lengthM??trip.length_m??(trip.type==="freight"?210:80))||80,1,1000)/1000,
        runs:route.map((l,i)=>scheduleSecond(events[i+1].plannedArr-events[i].plannedDep)),
        pieces:[],reason:"",current:null,platform:null,doneAt:null};
      indexed.set(id,q);roster.push(q);
    }
    for(const q of roster)if(duplicates.has(q.id))q.stage="reject";
    const dayEnd=finite(maxMinute)?Math.max(DAY,scheduleSecond(maxMinute)):108000;
    roster.sort((a,b)=>a.first-b.first||a.id.localeCompare(b.id,"en"));
    const fleet=new Map(),unitReady=new Map(),departures=new Map(),futureTimed=[],pending=roster.filter(q=>q.stage!=="reject");
    const active=[], heldReasons={}, holdExamples=[], stationRoutes=new Map();
    let scans=0, advances=0, maxDelay=0, maxArrivalDelay=0, holds=0, completed=0, maxSimTime=0;
    function setOwner(r,q,t){
      if(r.owner&&r.owner!==q)throw Error("重複占用 "+r.id);
      if(!r.owner){r.owner=q;r.since=t;}
    }
    function release(r,q,t){
      if(r.owner!==q)return;
      if(t>r.since)r.history.push({start:r.since,end:t,id:q.id,unit:q.unit??q.id});
      r.owner=null;r.since=0;
    }
    function addPiece(q,p){
      const a=q.pieces.at(-1);
      if(a&&a.end==null)a.end=p.start;
      if(a&&a.start===p.start&&!a.moving)q.pieces.pop();
      q.pieces.push(p);
    }
    function snap(q,t,phase,reason="",station=null,target=null){
      const leg=q.route[Math.min(q.i,q.route.length-1)];
      const pos=station!==null?byCode.get(station).km:q.current?.exitKm??byCode.get(q.events[q.i].code).km;
      const f=clip(Math.abs(pos-leg.from.km)/leg.len,0,1);
      const planned=q.events[q.i].plannedDep+f*((q.events[q.i+1]?.plannedArr??q.events[q.i].plannedDep)-q.events[q.i].plannedDep);
      addPiece(q,{start:t,end:null,from:leg.from.code,to:leg.to.code,direction:leg.dir,
        phase,reason,x:pos,y:pos,blockId:q.current?.id??null,at:station,
        track:q.platform?.kind==="passing"?"passing":"main",
        planned:target??(station?q.events[q.i].plannedDep:planned)});
    }
    function wait(q,t,reason,at=null){
      if(q.reason===reason&&q.pieces.at(-1)?.phase==="held")return;
      q.reason=reason;holds++;heldReasons[reason]=(heldReasons[reason]??0)+1;
      snap(q,t,"held",reason,at);
      if(holdExamples.length<24&&!holdExamples.some(x=>x.reason===reason&&x.id===q.id)){
        holdExamples.push({id:q.id,start:t/60,reason,mark:at??q.current?.id??"不明"});
      }
    }
    function allPossessions(l,t){
      return l.works.filter(w=>workAt(w,t));
    }
    const inside=(w,l)=>l.minIndex>=w.lo&&l.minIndex<w.hi&&(!w.direction||w.direction===l.dir);
    const permits=(w,q)=>w.allow.has(q.id)||w.allow.has(q.unit);
    const hasEarlierWindows=works.some(w=>w.start<0);
    const workAt=(w,t)=>(t>=w.start&&t<w.end)||(!hasEarlierWindows&&t>=0&&t<DAY
      &&w.start>=0&&t+DAY>=w.start&&t+DAY<w.end);
    function segmentOccupiedByOthers(w,q,t){
      // A work job covering successive sections takes them as one group, or none.
      const group=works.filter(p=>p.group===w.group&&workAt(p,t));
      return [...legs.values()].some(l=>group.some(p=>inside(p,l)
        &&l.blocks.some(r=>r.owner&&r.owner!==q&&!permits(p,r.owner))));
    }
    function protection(q,l,t,entering){
      if(l.noAuthority)return "連動進路未設定";
      for(const w of allPossessions(l,t)){
        if(w.allow.has(q.id)||w.allow.has(q.unit)){
          if(segmentOccupiedByOthers(w,q,t))return "保線進路の明渡し待ち";
        }else if(entering)return "保線閉鎖・入線待ち";
        // Existing entrants must be able to drain; work activation remains pending.
      }
      if(entering)for(const w of l.works)if(!w.allow.has(q.id)&&!w.allow.has(q.unit)){
        const seconds=q.runs[q.i]+40;
        const wstart=w.start;
        if(wstart>t&&wstart<=t+seconds)return "保線閉鎖前の進路保護";
      }
      return "";
    }
    function pointResource(st,dir){return throats.get(pair(st.code,dir));}
    function stationPlatform(st,dir,q,arrival=false){
      const list=platforms.get(pair(st.code,dir));
      const wantsPassing=q.events[q.i+(arrival?1:0)]?.track==="passing";
      if(wantsPassing)return list?.find(x=>x.kind==="passing"&&!x.owner);
      if(st.passing&&["local","freight","semi","rapid","airport"].includes(q.trip.type)){
        return list?.find(x=>x.kind==="passing"&&!x.owner)||list?.find(x=>!x.owner);
      }
      return list?.find(x=>!x.owner);
    }
    function lockThroat(r,q,t,span=8,points="main"){
      if(r.owner&&r.owner!==q)return false;
      setOwner(r,q,t);futureTimed.push({r,q,end:t+span});
      if(!stationRoutes.has(pair(r.station,r.direction)))stationRoutes.set(pair(r.station,r.direction),[]);
      stationRoutes.get(pair(r.station,r.direction)).push({start:t,end:t+span,tripId:q.id,kind:"station",points});
      return true;
    }
    function moveInto(q, leg, block, t){
      setOwner(block,q,t);
      const startKm=block.entryKm,endKm=block.exitKm,d=block.lengthKm;
      const segmentRun=q.runs[q.i];
      // Apportion integer seconds by cumulative chainage, not independent block rounding.
      const sec=Math.max(1,Math.round(segmentRun*Math.abs(endKm-leg.from.km)/leg.len)
        -Math.round(segmentRun*Math.abs(startKm-leg.from.km)/leg.len));
      const easing=Math.min(.19,4/sec), next=leg.blocks[q.j+1];
      const rampIn=(q.stage==="station"&&q.events[q.i].stop)||q.reason?easing:0;
      const rampOut=(!next&&q.events[q.i+1].stop)||(next?.owner&&next.owner!==q)?easing:0;
      q.drive={start:t,end:t+sec,odo0:q.odo,odo1:q.odo+d,rampIn,rampOut};
      addPiece(q,{start:t,end:t+sec,x:startKm,y:endKm,from:leg.from.code,to:leg.to.code,rampIn,rampOut,
        direction:leg.dir,phase:"running",reason:"",at:null,blockId:block.id,
        planned:q.events[q.i].plannedDep+(q.events[q.i+1].plannedArr-q.events[q.i].plannedDep)
          *Math.abs(startKm-leg.from.km)/leg.len,
        plannedEnd:q.events[q.i].plannedDep+(q.events[q.i+1].plannedArr-q.events[q.i].plannedDep)
          *Math.abs(endKm-leg.from.km)/leg.len,track:"main",moving:true});
      q.reason="";q.current=block;q.stage="moving";advances++;
    }
    function startHoldTail(q,r,exitOdo){
      if(r)q.held.push({r,until:exitOdo+q.lengthKm+.02});
    }
    function clearTail(q,t,front){
      for(let i=q.held.length-1;i>=0;i--)if(front+1e-9>=q.held[i].until){
        release(q.held[i].r,q,t);q.held.splice(i,1);
      }
    }
    function finishAt(q,t,arr,leg){
      const platform=stationPlatform(arr,leg.dir,q,true), throat=pointResource(arr,leg.dir);
      if(!platform)return "着線待ち";
      if(throat.owner&&throat.owner!==q)return "到着進路鎖錠";
      setOwner(platform,q,t);lockThroat(throat,q,t,9,platform.kind==="passing"?"passing":"main");
      // The displayed station coordinate is beyond the platform throat; by the
      // end of this station entry interval the complete consist clears it.
      const arrivalClear=Math.max(8,Math.ceil(q.lengthKm/(15/3600)));
      for(const h of q.held)futureTimed.push({r:h.r,q,end:t+arrivalClear});
      if(q.current)futureTimed.push({r:q.current,q,end:t+arrivalClear});
      q.held.length=0;q.current=null;q.platform=platform;q.i++;q.j=-1;q.clearAt=t+arrivalClear;q.reason="";
      const ev=q.events[q.i];ev.actualArr=t/60;
      maxArrivalDelay=Math.max(maxArrivalDelay,ev.actualArr-ev.plannedArr);
      if(q.i===q.events.length-1){
        ev.actualDep=ev.actualArr;q.stage="terminal";
        snap(q,t,"arrived","",ev.code,ev.plannedArr);
      }else{
        // A through train crosses the platform without a scheduled stop; the
        // inbound blocks and turnout are still retained while its tail clears.
        if(!ev.stop)q.clearAt=t;
        q.stage="station";
        snap(q,t,ev.stop?"dwell":"pass","",ev.code);
      }
      return "";
    }
    function spawn(q,t){
      if(q.predecessor&&indexed.get(String(q.predecessor))?.stage!=="done")return false;
      if(q.unit&&(fleet.has(q.unit)||(unitReady.get(q.unit)??-Infinity)+(q.trip.outsideBeforeSec||0)>t))return false;
      const l=q.route[0],p=stationPlatform(l.from,l.dir,q);
      if(!p)return false;
      setOwner(p,q,t);if(q.unit)fleet.set(q.unit,q);
      q.platform=p;q.stage="station";q.clearAt=t;
      q.events[0].actualArr=t/60;
      snap(q,t,"dwell","",q.events[0].code);
      return true;
    }
    const priority=q=>({limited:5,intl:5,rapid:4,semi:3,airport:3,local:2,freight:1})[q.trip.type]??2;
    function passingHold(q,l,t){
      if(!l.from.passing||q.platform?.kind!=="passing")return false;
      if(q.passingIndex===q.i&&t>=q.passingUntil)return false;
      // At an existing loop, give way if the following faster train is
      // predicted to catch this service before the next passing station.
      const horizon=(x,i)=>{
        const at=x.events[i].code;let run=0;
        for(let j=i;j<x.route.length;j++){
          run+=x.runs[j];
          if(x.route[j].to.passing||j===x.route.length-1)return [x.route[j].to.code,run];
          run+=scheduleSecond(x.events[j+1].plannedDep-x.events[j+1].plannedArr);
        }
        return [at,run];
      };
      const [limit,own]=horizon(q,q.i);
      const follower=active.some(x=>{
        if(x===q||priority(x)<=priority(q)||x.stage==="terminal")return false;
        const at=x.events.findIndex((ev,i)=>i>=x.i&&ev.code===l.from.code);
        if(at<0||!x.route[at]||x.route[at].dir!==l.dir)return false;
        const [end,express]=horizon(x,at);
        if(end!==limit)return false;
        let eta=0;
        if(x.i===at)eta=Math.max(0,scheduleSecond(x.events[at].plannedDep)-t);
        else {
          const incoming=x.route[x.i];if(!incoming)return false;
          const remain=x.current?Math.abs(incoming.to.km-x.current.exitKm)/incoming.len:1;
          eta=x.runs[x.i]*remain;
          for(let j=x.i+1;j<at;j++)eta+=x.runs[j]+scheduleSecond(x.events[j].plannedDep-x.events[j].plannedArr);
        }
        return eta<=840&&eta+express+headway(l.from.code,l.to.code,t)<own+120;
      });
      if(!follower)return false;
      if(q.passingIndex!==q.i){q.passingIndex=q.i;q.passingUntil=t+900;}
      return t<q.passingUntil;
    }
    function advanceStation(q,t){
      const at=q.events[q.i];
      const ready=Math.max(scheduleSecond(at.plannedDep),
        scheduleSecond(at.actualArr)+scheduleSecond(at.plannedDep-at.plannedArr),q.clearAt);
      if(t<ready)return;
      const l=q.route[q.i], b=l.blocks[0],th=pointResource(l.from,l.dir),protectionReason=protection(q,l,t,true);
      const previous=departures.get(l.key);
      const nextReason=protectionReason|| (passingHold(q,l,t)?"待避線で通過待ち":previous&&t-previous.at<headway(l.from.code,l.to.code,t)?"発車間隔確保":
        th.owner&&th.owner!==q?"出発進路鎖錠":b.owner&&b.owner!==q?"停止現示・閉塞占有":"");
      if(nextReason){wait(q,t,nextReason,at.code);return;}
      at.actualDep=t/60;maxDelay=Math.max(maxDelay,at.actualDep-at.plannedDep);
      departures.set(l.key,{at:t,id:q.id});
      lockThroat(th,q,t,Math.max(8,Math.ceil(q.lengthKm/(20/3600))),q.platform.kind==="passing"?"passing":"main");
      startHoldTail(q,q.platform,q.odo);q.platform=null;q.j=0;
      moveInto(q,l,b,t);
    }
    function advanceEdge(q,t){
      const l=q.route[q.i];
      const next=l.blocks[q.j+1];
      if(next){
        if(next.owner&&next.owner!==q){wait(q,t,"停止現示・閉塞占有");return;}
        const reason=protection(q,l,t,false);
        if(reason){wait(q,t,reason);return;}
        startHoldTail(q,q.current,q.odo);
        q.j++;moveInto(q,l,next,t);return;
      }
      const reason=finishAt(q,t,l.to,l);
      if(reason)wait(q,t,reason);
    }
    for(let t=Math.min(pending[0]?.first??0,0);t<=dayEnd;t++){
      if(!pending.length&&!active.length&&!futureTimed.length)break;
      maxSimTime=t;
      for(let i=futureTimed.length-1;i>=0;i--)if(futureTimed[i].end<=t){
        const h=futureTimed[i];release(h.r,h.q,t);
        futureTimed[i]=futureTimed.at(-1);futureTimed.pop();
      }
      for(let i=active.length-1;i>=0;i--){
        const q=active[i];
        if(q.stage==="terminal"&&t>=q.clearAt){
          release(q.platform,q,t);if(q.unit){
            fleet.delete(q.unit);
            unitReady.set(q.unit,Math.max(t,scheduleSecond(q.events.at(-1).actualArr)+(q.trip.turnSeconds||0)+(q.trip.outsideAfterSec||0)));
          }
          const p=q.pieces.at(-1);if(p&&p.end==null)p.end=t;
          q.stage="done";q.doneAt=t;completed++;active.splice(i,1);continue;
        }
        if(q.stage!=="moving")continue;
        const m=q.drive, front=m.odo0+(m.odo1-m.odo0)*curve((t-m.start)/(m.end-m.start),m.rampIn,m.rampOut).position;
        if(q.held.length)clearTail(q,t,front);
        if(t>=m.end){q.odo=m.odo1;q.stage="edge";}
      }
      for(let i=0;i<pending.length;i++){
        const q=pending[i];if(t<q.first)break;
        if(spawn(q,t)){active.push(q);pending.splice(i,1);i--;}
      }
      // Process old edges before new departures. Neither an occupied red block
      // nor a waiting train's own block may be used to authorize the next block.
      for(const q of active)if(q.stage==="edge"){scans++;advanceEdge(q,t);}
      for(const q of active)if(q.stage==="station"){scans++;advanceStation(q,t);}
    }
    for(const r of resources.values())if(r.owner)release(r,r.owner,maxSimTime+1);
    for(const q of roster){
      if(q.stage!=="done"&&q.stage!=="reject"){
        issues.push({id:q.id,reason:"再生時間内に運行未完了"});
        if(q.pieces.at(-1)?.end==null&&q.pieces.length)q.pieces.at(-1).end=maxSimTime+1;
      }
    }
    const overlap=[];
    for(const r of resources.values()){
      for(let i=1;i<r.history.length;i++)if(r.history[i-1].end>r.history[i].start)overlap.push(r.id);
    }
    function eventsFor(id){return indexed.get(String(id))?.events.map(e=>({...e}))??null;}
    function frame(minute){
      if(!finite(minute))return {minute:null,trains:[],blocks:blocks.map(b=>({id:b.id,aspect:"red",reason:"時刻不明"})),stations:[],possessions:[]};
      const t=minute*60;
      const trains=[];
      for(const q of roster){
        const p=latestAt(q.pieces,t);if(!p||t>=p.end)continue;
        const motion=p.moving?curve((t-p.start)/(p.end-p.start),p.rampIn,p.rampOut):null;
        const xKm=motion?p.x+(p.y-p.x)*motion.position:p.x;
        const from=byCode.get(p.from),to=byCode.get(p.to);
        const progress=p.at?0:clip(Math.abs(xKm-from.km)/Math.abs(to.km-from.km),0,1);
        const plannedMinute=p.moving?p.planned+(p.plannedEnd-p.planned)*clip((t-p.start)/(p.end-p.start),0,1):p.planned;
        trains.push({id:q.id,tripId:q.trip.sourceTripId??q.id,unit:q.unit??q.id,trip:q.trip,type:q.trip.type,at:p.at,from:p.from,to:p.to,
          progress,xKm,phase:p.phase,reason:p.reason,direction:p.direction,blockId:p.blockId,track:p.track??"main",
          speed:motion?motion.rate*Math.abs(p.y-p.x)*3600/(p.end-p.start):0,
          plannedMinute,delayMinutes:plannedMinute==null?null:Math.max(0,minute-plannedMinute)});
      }
      const held=new Map();
      for(const b of blocks){
        const x=latestAt(b.history,t);
        if(x&&t<x.end)held.set(b.id,x);
      }
      const activeWorks=works.filter(w=>workAt(w,t));
      const checked=activeWorks.map(w=>{
        const group=activeWorks.filter(p=>p.group===w.group);
        const occupied=blocks.some(b=>{
          const l=legs.get(pair(b.from,b.to)),x=held.get(b.id);
          return x&&group.some(p=>inside(p,l)&&!p.allow.has(x.id)&&!p.allow.has(x.unit));
        });
        return {...w,status:occupied?"pending":"active"};
      });
      const preview=blocks.map(b=>{
        const l=legs.get(pair(b.from,b.to)),x=held.get(b.id);
        const locked=checked.filter(w=>l.minIndex>=w.lo&&l.minIndex<w.hi&&(!w.direction||l.dir===w.direction));
        const next=l.blocks[b.index+1];
        const aspect=x||locked.length||l.noAuthority?"red":!next||held.has(next.id)?"yellow":"green";
        const {history,owner,since,...meta}=b;
        return {...meta,aspect,reason:x?"閉塞占有":locked.length?"保線閉鎖":l.noAuthority?"連動進路未設定":aspect==="yellow"?"次閉塞に注意":"空き閉塞",
          trainIds:x?[x.id]:[],possessionIds:locked.map(w=>w.id)};
      });
      const s=stations.map(st=>({...st,routes:[-1,1].map(d=>{
        const dir=dirName(d),to=stations[st.index+d];if(!to)return null;
        const k=pair(st.code,dir),routes=stationRoutes.get(k)||[],p=latestAt(routes,t);
        const routeSet=p&&t<p.end;const falling=trains.find(q=>q.at===st.code&&q.direction===dir&&q.phase==="held");
        const kind=routeSet?"駅進路設定":falling?.reason??"駅進路未設定";
        return {id:"HT-"+k,from:st.code,to:to.code,direction:dir,aspect:routeSet?(p.points==="passing"?"yellow":"green"):"red",
          locked:Boolean(routeSet),points:routeSet?p.points:"none",reason:kind,trainIds:routeSet?[p.tripId]:falling?[falling.id]:[]};
      }).filter(Boolean)}));
      return {minute,trains,blocks:preview,stations:s,possessions:checked.map(w=>({id:w.id,status:w.status}))};
    }
    const todayHoldExamples=roster.flatMap(q=>q.pieces.filter(p=>p.phase==="held"&&p.start>=0
      &&p.start<DAY&&p.end-p.start>=3).map(p=>({id:q.id,start:p.start/60,end:p.end/60,
        reason:p.reason,mark:p.at??p.blockId??"不明",phase:p.phase}))).sort((a,b)=>a.start-b.start).slice(0,40);
    const audit={trains:roster.length,completed,advanceCount:advances,holds,heldReasons,
      maxDelayMinutes:maxDelay,maxArrivalDelayMinutes:maxArrivalDelay,checks:scans,overlaps:overlap,holdExamples,todayHoldExamples,
      stations:stations.length,sections:stations.length-1,blocks:blocks.length,issues,lastSecond:maxSimTime,day};
    return {stations,blocks:blocks.map(({owner,since,history,...b})=>({...b})),frame,eventsFor,audit};
  }
  return {create};
});
