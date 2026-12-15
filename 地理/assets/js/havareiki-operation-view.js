// Same operation layers and conventions as the Tsapa operating diagram.
const HavareikiOperationView=(()=>{
 "use strict";
 const NS="http://www.w3.org/2000/svg";
 const labels={red:"停止",yellow:"注意",green:"進行",stop:"停止",caution:"注意",proceed:"進行"};
 const tones={red:"stop",yellow:"caution",green:"proceed",stop:"stop",caution:"caution",proceed:"proceed"};
 const svg=(tag,attrs={},txt)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!=null)el.textContent=txt;return el;};
 const fmt=t=>{if(!Number.isFinite(t))return "—";const m=(Math.floor(t+1e-6)%1440+1440)%1440;return (t>=1440?"翌 ":"")+String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");};
 function activate(el,run){el.addEventListener("click",run);el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();run();}});}
 function mount(bridge,{route,blocks,summary,range,status,wait,inspect,freightYard,maintenanceYard},jump,setMinute){
  const stations=[...bridge.stationBy.values()], smax=stations.at(-1).x/1000;
  const posKm=code=>bridge.stationBy.get(code)?.x/1000;
  const normalize=(tone)=>tones[tone]||"stop";
  const xAt=(km)=>35+1266*km/smax;
  const main=svg("g"),out=svg("g"),heads=svg("g"),markers=svg("g");
  main.append(svg("line",{x1:35,y1:93,x2:1301,y2:93,class:"op-track"}),svg("line",{x1:35,y1:146,x2:1301,y2:146,class:"op-track"}));
  main.append(svg("text",{x:2,y:96,class:"op-small"},"下り"),svg("text",{x:2,y:150,class:"op-small"},"上り"));
  const details=new Map();
  for(const [i,p] of stations.entries()){
   const x=xAt(p.x/1000),row=i%2===0?14:33;
   const g=svg("g",{role:"button",tabindex:0,"aria-label":p.name,style:"cursor:pointer"});
   const label=svg("text",{x,y:row,"text-anchor":"middle",class:"op-station"},p.name);
   g.append(svg("title",{},p.name+"　"+(p.x/1000).toFixed(1)+" km"),label,
    svg("line",{x1:x,y1:39,x2:x,y2:155,class:"op-block-guide"}),
    svg("rect",{x:x-10,y:74,width:20,height:9,class:"op-platform"}),
    svg("rect",{x:x-10,y:156,width:20,height:9,class:"op-platform"}));
   main.append(g);activate(g,()=>jump(p.code));
   for(const [dir,dx,y] of [["up",-9,155],["down",9,102]]){
    if(dir==="up"?i===0:i===stations.length-1)continue;
    const m=svg("g"),title=svg("title",{},p.name);
    const lamp=svg("circle",{cx:x+dx,cy:y,r:3.5,class:"op-signal op-stop"});
    m.append(title,svg("line",{x1:x+dx,x2:x+dx,y1:y,y2:y+8,class:"op-signal-mast"}),lamp);heads.append(m);
    details.set(p.code+":"+dir,{lamp,title});
   }
  }
  route.replaceChildren(main,out,heads,markers);
  range.add(new Option("全線", ""));
  for(let i=0;i<stations.length-1;i++)range.add(new Option(stations[i].name+" ～ "+stations[i+1].name,stations[i].code+"-"+stations[i+1].code));
  function drawYards(root,facilities,kind){
   if(!root)return;
   const g=svg("g");
   for(const [i,f] of facilities.entries()){
    const cx=13+(i%3)*180,cy=6+Math.floor(i/3)*65,rails=kind==="freight"?f.tracks:f.tracks.filter(t=>t.kind!=="lead");
    const a=svg("g",{role:"button",tabindex:0,style:"cursor:pointer","aria-label":f.name});
    a.append(svg("text",{x:cx,y:cy+13,class:"op-station"},f.name));
    a.append(svg("path",{d:"M "+cx+" "+(cy+39)+" H "+(cx+24),class:"op-track"}));
    for(const [j,t] of rails.entries()){
     const x=cx+37+j*7,y=cy+28+j*7;
     a.append(svg("path",{d:"M "+(cx+19)+" "+(cy+39)+" L "+x+" "+y+" H "+(cx+126),class:"op-track"}),
      svg("title",{},t.role||t.id));
    }
    g.append(a);activate(a,()=>jump(f.id));
   }
   root.setAttribute("viewBox","0 0 555 "+(Math.ceil(facilities.length/3)*65));
   root.replaceChildren(g);
  }
  drawYards(freightYard,bridge.view.freight.yards,"freight");drawYards(maintenanceYard,bridge.view.maintenance.bases,"maintenance");
  let cacheKey="",snapshot=null,d=0,t=0,windowKey="",cells=new Map(),renderEpoch=0;
  function slice(b){
   if(!range.value)return true;
   return b.segmentId===range.value||[b.from+"-"+b.to,b.to+"-"+b.from].includes(range.value);
  }
  function geometry(b,rows){
   const a=posKm(b.from),z=posKm(b.to),q=b.km0??b.startKm??b.entryKm??a;
   let r=b.km1??b.endKm??b.exitKm; if(!Number.isFinite(r)){const siblings=rows.filter(x=>x.from===b.from&&x.to===b.to);r=siblings[b.index+1]?.entryKm??z;}
   return [Math.min(q,r),Math.max(q,r)];
  }
  function occupation(b){
   if(b.occupiedBy||b.trainId||b.trainIds?.length||b.state==="occupied")return "occupied";
   if(b.reservedBy||b.owner||b.possessionIds?.length||b.state==="reserved"||b.state==="closed"||b.closed)return "reserved";
   return "free";
  }
  function updateWindow(s,force){
   const rows=(s.blocks||[]).filter(slice), sel=range.value, selBounds=sel?sel.split("-").map(posKm):[0,smax];
   const conv=k=>26+1270*(k-selBounds[0])/Math.max(.01,selBounds[1]-selBounds[0]);
   if(windowKey!==sel||force||!cells.size){
    const g=svg("g"),r=svg("g"),sig=svg("g");cells=new Map();
    for(const dir of ["下り","上り"])g.append(svg("text",{x:2,y:dir==="下り"?39:81,class:"op-small"},dir));
    for(const p of stations.filter(p=>p.x/1000>=selBounds[0]-.01&&p.x/1000<=selBounds[1]+.01)){
     const x=conv(p.x/1000);g.append(svg("line",{x1:x,x2:x,y1:20,y2:97,class:"op-block-guide"}));
     g.append(svg("text",{x,y:13,"text-anchor":x<36?"start":x>1277?"end":"middle",class:"op-small"},p.name));
    }
    for(const b of rows){
     const [lo,hi]=geometry(b,rows),x=conv(lo),width=Math.max(.8,conv(hi)-x),down=b.direction==="down"||b.direction===1,y=down?31:73;
     const band=svg("rect",{x,y,width,height:13,class:"op-block-free"});
     const title=svg("title",{},b.id);band.append(title);r.append(band);
     const sigTitle=svg("title",{},b.id),head=svg("circle",{cx:conv(b.entryKm??(down?lo:hi)),cy:down?25:92,r:sel?2.8:1.3,class:"op-signal op-stop"});
     head.append(sigTitle);sig.append(head);cells.set(b.id,{band,head,title,sigTitle,lo,hi});
    }
    blocks.replaceChildren(g,r,sig);windowKey=sel;
   }
   for(const b of rows){
    const c=cells.get(b.id);if(!c)continue;
    c.band.setAttribute("class","op-block-"+occupation(b));
    c.head.setAttribute("class","op-signal op-"+normalize(b.aspect));
    const desc=b.id+"　"+c.lo.toFixed(3)+"–"+c.hi.toFixed(3)+" km　"+(labels[b.aspect]||"停止")+" "+(b.reason||"");
    c.title.textContent=desc;c.sigTitle.textContent=desc;
   }
  }
  function render(day,seconds,force=false){
   if(!status)return;d=day;t=seconds;const key=day+":"+Math.floor(seconds)+":"+range.value+":"+renderEpoch;
   if(!force&&key===cacheKey)return;cacheKey=key;
   snapshot=bridge.get(day,seconds);
   const states=snapshot.trains||[],bands=snapshot.blocks||[];
   const stationRoutes=(snapshot.stations||[]).flatMap(x=>(x.routes||[]).map(q=>({...q,from:q.from||x.code})));
   const waiting=states.filter(v=>/wait|hold|queue/i.test(v.phase||""));
   const N=bands.filter(b=>occupation(b)==="occupied").length, locked=bands.filter(b=>occupation(b)==="reserved").length;
   summary.textContent="閉塞 "+bands.length+"・占有 "+N+"・進路／保線の確保 "+locked+" ／ 信号待ち "+waiting.length+"本";
   status.textContent=waiting.length?waiting.slice(0,4).map(w=>{
    const st=bridge.stationBy.get(w.at||w.from);return (w.id||w.tripId)+"　"+(st?.name||"駅間")+"・"+(w.reason||"信号待ち");
   }).join(" ／ "):"信号待ちの列車はありません。";
   for(const p of details.values()){p.lamp.setAttribute("class","op-signal op-stop");}
   for(const a of stationRoutes){
    const p=details.get(a.from+":"+a.direction);if(!p)continue;
    p.lamp.setAttribute("class","op-signal op-"+normalize(a.aspect));p.title.textContent=(labels[a.aspect]||"停止")+" "+(a.reason||"");
   }
   const groups=[], reservations=[];for(const v of states){
    const km=Number.isFinite(v.xKm)?v.xKm:posKm(v.at);
    if(!Number.isFinite(km))continue;
    const x=xAt(km),y=v.direction==="down"||v.direction===1?93:146;
    const g=svg("g",{role:"button",tabindex:0,"aria-label":v.id||v.tripId,style:"cursor:pointer"});
    const run=(b)=>b&&(b.id===v.blockId||b.id===v.reservedBlockId);
    const b=bands.find(run);if(b){const [lo,hi]=geometry(b,bands);reservations.push(svg("path",{d:"M "+xAt(lo)+" "+y+" H "+xAt(hi),class:"op-reserved"}));}
    const type=v.trip?.type||v.type,glyph=type==="freight"?"#7e5d49":type==="deadhead"?"#7d8278":"#daddd7";
    g.append(svg("title",{},(v.id||v.tripId)+" "+(v.reason||"")),svg("rect",{x:x-9,y:y-5,width:18,height:10,rx:2,fill:glyph,stroke:"#506257"}),
     svg("line",{x1:x,x2:x,y1:y-4,y2:y+4,stroke:"#586960","stroke-width":.7}));
    activate(g,()=>jump(v.at||v.from,v.id||v.tripId));groups.push(g);
   }
   markers.replaceChildren(...groups);
   out.replaceChildren(...reservations);
   updateWindow(snapshot,force);
   if(inspect&&document.activeElement!==inspect){
    const existing=inspect.value,opts=new Map([["","編成を選択"]]);
    for(const s of states)opts.set(s.id||s.tripId,s.unit||s.id||s.tripId);
    if(existing&&!opts.has(existing))opts.set(existing,existing);
    const k=[...opts.keys()].join("|");if(inspect.dataset.keys!==k){inspect.dataset.keys=k;inspect.replaceChildren(...[...opts].map(([v,q])=>new Option(q,v)));inspect.value=existing;}
   }
  }
  range.addEventListener("change",()=>render(d,t,true));
  if(inspect)inspect.addEventListener("change",()=>{const p=(snapshot?.trains||[]).find(v=>(v.id||v.tripId)===inspect.value);if(p)jump(p.at||p.from,inspect.value);});
  if(wait)wait.addEventListener("click",()=>{
   const plan=bridge.forDay(d), examples=plan.audit?.todayHoldExamples||plan.audit?.holdExamples||[];
   for(const e of examples){
    const at=e.minute??e.start;
    if(!Number.isFinite(at)||at<0||at>=1440)continue;
    const f=plan.frame(at+.002),p=f.trains?.find(v=>v.id===e.id&&/wait|hold|queue/i.test(v.phase||""));
    if(p){setMinute(at+.002,p.id);return;}
   }
   for(let a=300;a<1440;a+=1){const f=plan.frame(a), p=f.trains?.find(v=>/wait|hold|queue/i.test(v.phase||""));if(p){setMinute(a,p.id||p.tripId);return;}}
   status.textContent="この運用日に信号待ちはありません。";
  });
  return {render};
 }
 return {mount,fmt};
})();
if(typeof module!=="undefined")module.exports=HavareikiOperationView;
