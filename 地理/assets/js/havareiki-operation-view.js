// RePubS fictional dispatch board: the map, route diagrams and indications use the same replay.
const HavareikiOperationView=(()=>{
 "use strict";
 const NS="http://www.w3.org/2000/svg";
 const labels={red:"停止",yellow:"注意",green:"進行",stop:"停止",caution:"注意",proceed:"進行"};
 const tones={red:"stop",yellow:"caution",green:"proceed",stop:"stop",caution:"caution",proceed:"proceed"};
 const dirs=[{id:"down",label:"下り",y:95,loopY:72},{id:"up",label:"上り",y:156,loopY:179}];
 const groupOf=b=>b.segmentId||(headingFor(b)==="up"?b.to+"-"+b.from:b.from+"-"+b.to);
 const headingFor=b=>b.direction==="up"||b.direction===-1?"up":"down";
 const held=v=>/wait|held|hold|queue/i.test(v.phase||"");
 const svg=(tag,attrs={},txt)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!=null)el.textContent=txt;return el;};
 const fmt=t=>{if(!Number.isFinite(t))return "—";const m=(Math.floor(t+1e-6)%1440+1440)%1440;return (t<0?"前日 ":t>=1440?"翌日 ":"")+String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");};
 const set=(el,txt)=>{if(el&&el.textContent!==txt)el.textContent=txt;};
 const tone=(aspect)=>tones[aspect]||"stop";
 const el=id=>document.getElementById(id);
 const knownAfter=(b,others)=>b.exitKm??others[b.index+1]?.entryKm;
 const line=(x1,y1,x2,y2,klass)=>svg("line",{x1,y1,x2,y2,class:klass});
 function activate(node,label,run,tab=true){
  node.setAttribute("role","button");node.setAttribute("tabindex",tab?"0":"-1");node.setAttribute("aria-label",label);node.classList.add("hv-hit");
  node.addEventListener("click",run);node.addEventListener("keydown",e=>{
   if(e.key==="Enter"||e.key===" "){e.preventDefault();run();}
  });
 }
 const typeLabel=v=>(v.trip?.type||v.type)==="freight"?"貨物":(v.trip?.type||v.type)==="deadhead"?"回送":"旅客";
 const occupation=b=>b.occupiedBy||b.trainId||b.trainIds?.length?"occupied"
  :b.reservedBy||b.owner||b.possessionIds?.length||b.closed?"reserved":"free";
 function mount(bridge,{route,blocks,summary,range,status,wait,inspect,freightYard,maintenanceYard,open},jump,setMinute){
  if(!route||!blocks||!range||!status)return null;
  const direction=el("havareikiBlockDirection"), picker=el("havareikiBlockInspect"), out=el("havareikiBlockDetail");
  const trainOut=el("havareikiTrainDetail"), prev=el("havareikiPrevSection"), next=el("havareikiNextSection");
  const sectionName=el("havareikiSectionReadout"), diagramStatus=el("havareikiRouteReadout");
  const stations=[...bridge.stationBy.values()], byCode=new Map(stations.map((p,i)=>[p.code,{...p,i,km:p.x/1000}]));
  const sections=stations.slice(1).map((p,i)=>({id:stations[i].code+"-"+p.code,a:byCode.get(stations[i].code),z:byCode.get(p.code),i}));
  const sectionBy=new Map(sections.map(x=>[x.id,x]));
  const passes=new Set((bridge.view.signals?.stations||[]).filter(st=>st.passing).map(st=>st.code));
  const yards=bridge.view.freight?.yards||[],bases=bridge.view.maintenance?.bases||[];
  const diagramW=2556, diagramH=218, px=83, dx=114;
  const stationX=code=>px+dx*byCode.get(code).i;
  const diagramX=km=>{
   const found=sections.find(x=>km>=x.a.km&&km<=x.z.km);
   if(!found)return km<0?px:stationX(stations.at(-1).code);
   return stationX(found.a.code)+dx*(km-found.a.km)/(found.z.km-found.a.km);
  };
  const main=svg("g"),legsOverlay=svg("g"),indicators=svg("g"),markers=svg("g"),mainSignals=new Map(),segmentButtons=new Map();
  const labelsForRoute=new Map();
  let d=0,t=0, snapshot=null, playingKey="",layoutKey="",currentBlock="",currentTrain="",cellNodes=new Map(),trainNodes=new Map();
  route.setAttribute("viewBox","0 0 "+diagramW+" "+diagramH);
  route.setAttribute("role","group");
  route.replaceChildren(main,legsOverlay,indicators,markers);
  function fromRange(id,focus=false){
   range.value=sectionBy.has(id)?id:"";
   currentBlock="";
   render(d,t,true);
   if(focus){el("havareikiBlocksTitle")?.focus({preventScroll:true});el("havareikiBlocksTitle")?.scrollIntoView({block:"start"});}
  }
  function chooseForStation(st){
   const s=sections[st.i]??sections.at(-1);
   if(s)fromRange(s.id);
   jump(st.code);
   set(diagramStatus,st.name+"を観察位置に設定しました。閉塞図は隣接区間を表示しています。");
  }
  function overview(){
   for(const dr of dirs){main.append(line(px,dr.y,stationX(stations.at(-1).code),dr.y,"op-track"));
    main.append(svg("text",{x:16,y:dr.y+4,class:"op-small"},dr.label));}
   for(const g of sections){
    const left=stationX(g.a.code),right=stationX(g.z.code),button=svg("g");
    const label=g.a.name+" ～ "+g.z.name;
    button.append(svg("rect",{x:left+19,y:112,width:right-left-38,height:27,rx:3,class:"hv-seg-tab hv-focus"}));
    button.append(svg("text",{x:(left+right)/2,y:129,class:"op-small","text-anchor":"middle"},(g.z.km-g.a.km).toFixed(1)+" km"));
    activate(button,label+"の閉塞を見る",()=>{fromRange(g.id,true);});
    main.append(button);segmentButtons.set(g.id,button);
   }
   for(const p of byCode.values()){
    const x=stationX(p.code),hit=svg("g"),loop=passes.has(p.code);
    hit.append(svg("title",{},p.name+"　"+p.km.toFixed(1)+" km"+(loop?"　待避線あり":"")),
      svg("rect",{x:x-55,y:7,width:110,height:43,rx:4,class:"hv-station-hit hv-focus"}),
      svg("text",{x,y:27,"text-anchor":"middle",class:"op-station"},p.name),
      svg("text",{x,y:42,"text-anchor":"middle",class:"op-small"},p.km.toFixed(1)+" km"),
      line(x,52,x,186,"op-block-guide"));
    activate(hit,p.name+"を観察",()=>chooseForStation(p)); main.append(hit);
    for(const dr of dirs){
     const mainY=dr.y, ly=dr.loopY, platY=dr.id==="down"?mainY-12:mainY+4;
     main.append(svg("rect",{x:x-13,y:platY,width:26,height:8,class:"op-platform"}));
     if(loop){
      main.append(svg("path",{d:"M "+(x-36)+" "+mainY+" L "+(x-21)+" "+ly+" H "+(x+21)+" L "+(x+36)+" "+mainY,class:"op-track hv-passing"}));
      main.append(svg("circle",{cx:x-36,cy:mainY,r:2.3,class:"hv-points"}),svg("circle",{cx:x+36,cy:mainY,r:2.3,class:"hv-points"}));
     }
     if(dr.id==="up"?p.i===0:p.i===stations.length-1)continue;
     const head=svg("g"),sx=x+(dr.id==="down"?13:-13),sy=dr.id==="down"?104:145;
     const lamp=svg("circle",{cx:sx,cy:sy,r:4,class:"op-signal op-stop hv-focus"}),title=svg("title");
     head.append(title,svg("circle",{cx:sx,cy:sy,r:10,class:"hv-target"}),line(sx,sy,sx,sy+(dr.id==="down"?7:-7),"op-signal-mast"),lamp);
     const k=p.code+":"+dr.id, initial=p.name+"・"+dr.label+"出発信号";
     labelsForRoute.set(k,initial);
     activate(head,initial,()=>{const current=(snapshot?.stations||[]).find(x=>x.code===p.code)?.routes.find(r=>r.direction===dr.id);
      set(diagramStatus,initial+"："+(labels[current?.aspect]||"停止")+"／"+(current?.reason||"連動進路未設定"));},false);
     indicators.append(head);mainSignals.set(k,{head,lamp,title});
    }
    const local=[...yards.filter(y=>y.station===p.code).map(y=>[y,"貨物"]),...bases.filter(y=>y.station===p.code).map(y=>[y,"保線"])];
    local.slice(0,2).forEach(([facility,kind],i)=>{
     const marker=svg("g"),y=202,fx=x+(local.length>1?(i===0?-25:25):0);
     const lane=(facility.side??facility.mainY??0)>0?156:95,side=i===0?-1:1;
     marker.append(svg("path",{d:"M "+(x+side*37)+" "+lane+" L "+(fx+side*30)+" "+(y-10)+" H "+fx,class:"op-track hv-yard-lead"}));
     marker.append(svg("title",{},facility.name),svg("rect",{x:fx-22,y:y-10,width:44,height:16,rx:2,class:"hv-facility hv-focus"}));
     marker.append(svg("text",{x:fx,y:y+1,"text-anchor":"middle",class:"op-small"},kind));
     activate(marker,facility.name+"を観察",()=>jump(facility.id));main.append(marker);
    });
   }
  }
  overview();
  range.replaceChildren(new Option("全線の概要",""),...sections.map(s=>new Option(s.a.name+" ～ "+s.z.name,s.id)));
  function drawYards(root,facilities,kind){
   if(!root||!facilities.length)return;
   const g=svg("g");
   for(const [i,f] of facilities.entries()){
    const cx=13+(i%3)*180,cy=6+Math.floor(i/3)*82,rails=(f.tracks||[]).filter(t=>kind==="freight"||t.kind!=="lead");
    const a=svg("g");
    a.append(svg("text",{x:cx,y:cy+13,class:"op-station"},f.name),line(cx,cy+40,cx+23,cy+40,"op-track"));
    for(const [j,r] of rails.entries()){
     const x=cx+37+j*7,y=cy+26+j*8;
     const path=svg("path",{d:"M "+(cx+20)+" "+(cy+40)+" L "+x+" "+y+" H "+(cx+137),class:"op-track"});
     path.append(svg("title",{},r.role||r.id));a.append(path,line(cx+137,y-3,cx+137,y+3,"op-buffer"));
    }
    activate(a,f.name+"を観察",()=>jump(f.id));g.append(a);
   }
   root.setAttribute("viewBox","0 0 555 "+(Math.ceil(facilities.length/3)*82));root.setAttribute("role","group");root.replaceChildren(g);
  }
  drawYards(freightYard,yards,"freight");drawYards(maintenanceYard,bases,"maintenance");

  const field=(b,siblings)=>{
   const a=byCode.get(b.from)?.km, z=byCode.get(b.to)?.km;
   const q=b.entryKm??a,r=knownAfter(b,siblings)??z;
   return [Math.min(q,r),Math.max(q,r)];
  };
  const sectorLabel=(seg)=>seg.a.name+" ～ "+seg.z.name;
  function description(b,n){
   const s=sectionBy.get(groupOf(b)), dir=headingFor(b)==="down"?"下り":"上り";
   const geometry=n&&Number.isFinite(n.lo)&&Number.isFinite(n.hi)?" ／ "+n.lo.toFixed(3)+"–"+n.hi.toFixed(3)+" km":"";
   return (s?sectorLabel(s)+"・":"")+dir+" "+b.id+geometry+" ／ "+(labels[b.aspect]||"停止")+"（"+(b.reason||"連動進路未設定")+"）";
  }
  function selectBlock(id){
   currentBlock=id;
   if(picker&&picker.value!==id)picker.value=id;
   const s=(snapshot?.blocks||[]).find(x=>x.id===id);
   for(const [id,n] of cellNodes)n.band.classList.toggle("hv-picked",id===currentBlock);
   if(s){
    const who=s.trainIds?.length?" ／ 占有編成："+s.trainIds.join("・"):"";
    const work=s.possessionIds?.length?" ／ 保線閉鎖："+s.possessionIds.join("・"):"";
    set(out,description(s,cellNodes.get(id))+who+work);
   }else set(out,range.value?"閉塞を選ぶと現示・占有編成・閉鎖理由が表示されます。":"区間を選ぶと、個々の閉塞と信号を確認できます。");
  }
  function updateWindow(s,force){
   const sel=range.value, f=direction?.value||"", segment=sectionBy.get(sel);
   const rows=(s.blocks||[]).filter(b=>(!sel||groupOf(b)===sel)&&(!f||headingFor(b)===f));
   const key=sel+":"+f;
   const occupied=rows.filter(b=>occupation(b)==="occupied").length, locked=rows.filter(b=>b.possessionIds?.length).length;
   set(sectionName,segment?sectorLabel(segment)+"｜"+(segment.z.km-segment.a.km).toFixed(1)+" km":"タネイ・トライポート ～ ヤシャーン｜21区間");
   if(prev)prev.disabled=!segment||segment.i===0;
   if(next)next.disabled=!segment||segment.i===sections.length-1;
   for(const [id,node] of segmentButtons)node.classList.toggle("hv-selected",id===sel);
   if(layoutKey!==key||!cellNodes.size){
    const guides=svg("g"),track=svg("g"),sig=svg("g");
    cellNodes=new Map();layoutKey=key;
    const drawn=f?dirs.filter(x=>x.id===f):dirs;
    const width=segment?900:diagramW;
    const origin=segment?105:px, end=segment?800:stationX(stations.at(-1).code);
    const coord=segment?k=>origin+(end-origin)*(k-segment.a.km)/Math.max(.001,segment.z.km-segment.a.km):diagramX;
    const rowY=i=>47+i*48;
    const ports=segment?[segment.a,segment.z]:[...byCode.values()];
    blocks.dataset.scope=segment?"segment":"all";
    blocks.setAttribute("viewBox","0 0 "+width+" "+(drawn.length===1?78:125));blocks.setAttribute("role","group");
    drawn.forEach((dr,i)=>guides.append(svg("text",{x:13,y:rowY(i)+9,class:"op-small"},dr.label)));
    for(const p of ports){
     const x=coord(p.km);guides.append(line(x,25,x,drawn.length===1?67:114,"op-block-guide"),
      svg("text",{x,y:17,"text-anchor":"middle",class:"op-small"},p.name));
    }
    function node(id,x,w,y,headX,select,tab){
     const n=svg("g"), title=svg("title"), band=svg("rect",{x,y,width:w,height:16,class:"op-block-free hv-focus"}),
      head=svg("circle",{cx:headX,cy:y-8,r:3.9,class:"op-signal op-stop"});
     n.append(title,svg("rect",{x,y:y-13,width:w,height:32,class:"hv-target"}),band,head);
     activate(n,id,select,tab);track.append(n);return {n,band,head,title};
    }
    if(segment){
     const lists=new Map(drawn.map(dr=>[dr.id,rows.filter(b=>headingFor(b)===dr.id).sort((a,b)=>(a.index??0)-(b.index??0))]));
     for(const [dir,list] of lists){
      const y=rowY(drawn.findIndex(dr=>dr.id===dir));
      list.forEach((b,i)=>{
       const [lo,hi]=field(b,list),x=coord(lo),w=Math.max(.7,coord(hi)-x);
       const n=node(b.id,x,w,y,coord(b.entryKm??(dir==="down"?lo:hi)),()=>selectBlock(b.id),false);
       cellNodes.set(b.id,{...n,lo,hi});if(i===0) n.n.setAttribute("tabindex","0");
       n.n.addEventListener("keydown",e=>{const delta=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(!delta)return;e.preventDefault();
        const next=list[i+(dir==="up"?-delta:delta)];if(next){n.n.tabIndex=-1;const h=cellNodes.get(next.id)?.n;if(h){h.tabIndex=0;h.focus();}}});
      });
     }
    }else for(const g of sections)for(const [i,dr] of drawn.entries()){
     const x=coord(g.a.km)+1,w=coord(g.z.km)-x-1,c=dr.id==="down"?x+5:x+w-5;
     const k=g.id+":"+dr.id;
     cellNodes.set(k,{...node(sectorLabel(g)+"・"+dr.label,x,w,rowY(i),c,()=>{if(direction)direction.value=dr.id;fromRange(g.id);},true),dir:dr.id,group:g.id});
    }
    blocks.replaceChildren(guides,track,sig);
    if(picker){picker.disabled=!segment;picker.replaceChildren(new Option(segment?"閉塞番号を選択":"先に区間を選択",""),
      ...rows.map(b=>new Option((headingFor(b)==="down"?"下り ":"上り ")+b.id,b.id))); }
    if(!rows.some(b=>b.id===currentBlock))currentBlock="";
   }
   if(segment){
    for(const b of rows){
     const c=cellNodes.get(b.id);if(!c)continue;
     c.band.setAttribute("class","op-block-"+occupation(b)+" hv-focus"+(b.id===currentBlock?" hv-picked":""));
     c.head.setAttribute("class","op-signal op-"+tone(b.aspect));set(c.title,description(b,c));c.n.setAttribute("aria-label",description(b,c));
    }
   }else{
    const grouped=new Map();for(const b of rows){const k=groupOf(b)+":"+headingFor(b);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(b);}
    for(const [k,c] of cellNodes){const same=grouped.get(k)||[], first=same.find(b=>b.index===0)??same[0];
     const count=same.filter(b=>occupation(b)==="occupied").length, work=same.filter(b=>b.possessionIds?.length).length;
     c.band.setAttribute("class","op-block-"+(count?"occupied":work?"reserved":"free")+" hv-focus");
     c.head.setAttribute("class","op-signal op-"+tone(first?.aspect));
     set(c.title,c.n.getAttribute("aria-label")+"：入口 "+(labels[first?.aspect]||"停止")+"／閉塞 "+same.length+"・占有 "+count+"・閉鎖 "+work);
    }
   }
   set(summary,(segment?"表示区間":"全線の概要")+"：閉塞 "+rows.length+" ／ 占有 "+occupied+" ／ 保線閉鎖 "+locked);
   selectBlock(currentBlock);
  }

  function chooseTrain(v,jumpTo=true){
   currentTrain=v.id||v.tripId;
   if(inspect)inspect.value=currentTrain;
   if(jumpTo)jump(v.at||v.from,v.tripId||v.id);
   updateTrainDetail(v);
  }
  function updateTrainDetail(v){
   if(!trainOut)return;
   if(!v){set(trainOut,currentTrain?"選択した編成は現在、営業線上にいません。":"編成を選ぶと、位置・速度・予定と再現時刻の差を確認できます。");return;}
   const a=byCode.get(v.at),from=byCode.get(v.from),to=byCode.get(v.to), place=a?a.name:(from?.name||"")+" → "+(to?.name||"");
   const km=Number.isFinite(v.xKm)?" ／ "+v.xKm.toFixed(2)+" km":"", speed=held(v)?0:Number(v.speedKmh??v.speed)||0;
   const delay=Number.isFinite(v.delayMinutes)?" ／ 遅れ "+v.delayMinutes.toFixed(1)+" 分":"";
   const evt=bridge.forDay(d).eventsFor(v.id||v.tripId)?.find(e=>e.code===(v.at||v.to));
   const arrival=v.at?"出発":"到着",planned=v.at?evt?.plannedDep:evt?.plannedArr,actual=v.at?evt?.actualDep:evt?.actualArr;
   const schedule=Number.isFinite(planned)?" ／ "+arrival+"：所定 "+fmt(planned)+"・再現 "+fmt(actual):"";
   set(trainOut,(v.unit||v.id)+"・"+typeLabel(v)+" ／ "+place+km+" ／ "+speed.toFixed(0)+" km/h"+delay+schedule+(v.reason?" ／ "+v.reason:""));
  }
  function render(day,seconds,force=false){
   d=day;t=seconds;
   const key=day+":"+Math.floor(seconds)+":"+range.value+":"+(direction?.value||"");
   if(!force&&key===playingKey)return;playingKey=key;
   snapshot=bridge.get(day,seconds);
   const actualPasses=(snapshot.stations||[]).filter(st=>st.passing).map(st=>st.code);
   if(actualPasses.length!==passes.size||actualPasses.some(code=>!passes.has(code))){
    passes.clear();actualPasses.forEach(code=>passes.add(code));
    main.replaceChildren();indicators.replaceChildren();mainSignals.clear();segmentButtons.clear();labelsForRoute.clear();overview();
   }
   const states=snapshot.trains||[], bands=snapshot.blocks||[], waiting=states.filter(held);
   set(status,waiting.length?"信号・進路待ち "+waiting.length+"本："+waiting.slice(0,3).map(w=>{
    const st=byCode.get(w.at),a=byCode.get(w.from),z=byCode.get(w.to);
    const place=st?.name||(a?.name&&z?.name?a.name+"～"+z.name:"駅間");
    return (w.unit||w.id)+"・"+place+"（"+(w.reason||"停止現示")+"）";
   }).join(" ／ "):"現在、信号・進路待ちの編成はありません。");
   const routes=new Map((snapshot.stations||[]).flatMap(s=>(s.routes||[]).map(q=>[(q.from||s.code)+":"+q.direction,q])));
   for(const [k,n] of mainSignals){const r=routes.get(k),label=labelsForRoute.get(k);
    n.lamp.setAttribute("class","op-signal op-"+tone(r?.aspect)+" hv-focus");set(n.title,label+"："+(labels[r?.aspect]||"停止")+"／"+(r?.reason||"連動進路未設定"));
   }
   const active=new Set(), overlays=[], shown=new Set();
   for(const r of routes.values())if(r.locked&&tone(r.aspect)!=="stop"&&byCode.has(r.from)){
    const dr=dirs.find(q=>q.id===r.direction);if(!dr)continue;
    const x=stationX(r.from), d=dr.id==="down"?1:-1;
    if(r.points==="passing")overlays.push(svg("path",{d:"M "+x+" "+dr.loopY+" H "+(x+d*21)+" L "+(x+d*37)+" "+dr.y,class:"op-reserved"}));
    else overlays.push(line(x,dr.y,x+d*37,dr.y,"op-reserved"));
   }

   for(const b of bands){
    if(occupation(b)==="free")continue;
    const s=sectionBy.get(groupOf(b));if(!s)continue;
    const key=b.id;if(shown.has(key))continue;shown.add(key);
    const dir=headingFor(b),y=dirs.find(x=>x.id===dir).y;
    const a=b.entryKm??s.a.km,z=b.exitKm??a;
    const x1=diagramX(a),x2=diagramX(z);
    overlays.push(line(x1,y,Math.abs(x2-x1)<.9?x1+.9:x2,y,occupation(b)==="occupied"?"op-occupied":"op-reserved"));
   }
   legsOverlay.replaceChildren(...overlays);
   for(const v of states){
    const km=Number.isFinite(v.xKm)?v.xKm:byCode.get(v.at)?.km;
    if(!Number.isFinite(km))continue;
    const id=v.id||v.tripId;if(!id)continue;active.add(id);
    let n=trainNodes.get(id);
    if(!n){
     const node=svg("g"), name=svg("title"), mark=svg("rect",{x:-10,y:-6,width:20,height:12,rx:2,class:"hv-car hv-focus"}),
      stripe=line(0,-4,0,4,"hv-car-stripe");
     node.append(name,svg("rect",{x:-13,y:-11,width:26,height:22,class:"hv-target"}),mark,stripe);
     n={node,name,mark,value:v};
     activate(node,id,()=>chooseTrain(n.value),false);
     markers.append(node);trainNodes.set(id,n);
    }
    n.value=v;
    const dr=dirs.find(x=>x.id===(v.direction==="up"||v.direction===-1?"up":"down")),station=byCode.get(v.at);
    const y=v.track==="passing"&&station&&passes.has(station.code)?dr.loopY:dr.y,x=diagramX(km);
    n.node.setAttribute("transform","translate("+x+" "+y+")");
    n.node.dataset.type=typeLabel(v); n.node.classList.toggle("hv-holding",held(v));n.node.classList.toggle("hv-current",id===currentTrain);
    const title=(v.unit||id)+"・"+typeLabel(v)+(held(v)?"・信号待ち":"");
    set(n.name,title+(v.reason?"："+v.reason:""));n.node.setAttribute("aria-label",title);
   }
   for(const [id,n] of trainNodes)if(!active.has(id)){n.node.remove();trainNodes.delete(id);}
   updateWindow(snapshot,force);
   const selected=states.find(x=>(x.id||x.tripId)===currentTrain);
   updateTrainDetail(selected);
   if(inspect&&document.activeElement!==inspect){
    const opts=new Map([["","編成を選択"]]);
    for(const x of states)opts.set(x.id||x.tripId,(x.unit||x.id||x.tripId)+"・"+typeLabel(x)+(held(x)?"・信号待ち":""));
    if(currentTrain&&!opts.has(currentTrain))opts.set(currentTrain,currentTrain+"（運行外）");
    const digest=JSON.stringify([...opts]);
    if(inspect.dataset.keys!==digest){
     inspect.dataset.keys=digest;inspect.replaceChildren(...[...opts].map(([v,q])=>new Option(q,v)));inspect.value=currentTrain;
    }
   }
  }
  range.addEventListener("change",()=>{currentBlock="";render(d,t,true);});
  direction?.addEventListener("change",()=>{currentBlock="";render(d,t,true);});
  picker?.addEventListener("change",()=>selectBlock(picker.value));
  prev?.addEventListener("click",()=>{const i=sectionBy.get(range.value)?.i;if(i>0)fromRange(sections[i-1].id);});
  next?.addEventListener("click",()=>{const i=sectionBy.get(range.value)?.i;if(Number.isInteger(i)&&sections[i+1])fromRange(sections[i+1].id);});
  inspect?.addEventListener("change",()=>{
   currentTrain=inspect.value;
   const p=snapshot?.trains.find(v=>(v.id||v.tripId)===currentTrain);
   if(p)chooseTrain(p);else updateTrainDetail(null);
  });
  wait?.addEventListener("click",()=>{
   const plan=bridge.forDay(d), examples=plan.audit?.todayHoldExamples||plan.audit?.holdExamples||[];
   for(const e of examples){
    const at=e.minute??e.start;
    if(!Number.isFinite(at)||at<0||at>=1440)continue;
    const minute=at+.002,f=plan.frame(minute);
    const p=f.trains?.find(v=>v.id===e.id&&held(v));
    if(p){
     currentTrain=p.id;
     const s=sectionBy.get(p.from+"-"+p.to)||sectionBy.get(p.to+"-"+p.from);
     if(s)range.value=s.id;
     currentBlock="";
     setMinute(minute,p.id);render(d,minute*60,true);return;
    }
   }
   set(status,"この運用日に表示できる信号待ちの例はありません。");
  });
  for(const [button,heading] of [["havareikiOpenRoute","havareikiRouteTitle"],["havareikiOpenBlocks","havareikiBlocksTitle"]]){
   const b=el(button);if(!b||typeof open!=="function")continue;b.hidden=false;
   b.addEventListener("click",()=>open(heading));
  }
  return {render};
 }
 return {mount,fmt,occupation,groupOf};
})();
if(typeof module!=="undefined")module.exports=HavareikiOperationView;
