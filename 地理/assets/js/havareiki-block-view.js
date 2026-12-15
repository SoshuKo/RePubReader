const HavareikiBlockView=(()=>{
 function mount(doc,model,host,summary,options={}){
  const svg=(tag,attrs={})=>{const n=doc.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n},colors={free:"#b8c0b7",reserved:"#438664",occupied:"#d3934d",locked:"#79817f",conflict:"#bf4340"},base=options.baseMeters??model.spec.chainageKm*1000,lengthKm=options.lengthKm??687.2,binsCount=Math.ceil(lengthKm);
  const overview=svg("g"),detail=svg("g"),labels=svg("g");host.replaceChildren(overview,detail,labels);const bands=new Map();for(let i=0;i<binsCount;i++){const r=svg("rect",{x:36+i*860/binsCount,y:12,width:860/binsCount+.08,height:9,fill:"#e3e1db"});overview.append(r);bands.set(i,r)}
  const marker=svg("line",{x1:36,x2:36,y1:7,y2:26,stroke:"#364941","stroke-width":1.6});overview.append(marker);let last="",detailKey="",nodes=new Map();
  function render(day,t,km,visible){if(!visible)return;const key=(model.control.dispatchRevision?.()||0)+":"+day+":"+Math.floor(t)+":"+Math.round(km*1000);if(key===last)return;last=key;const s=model.control.snapshot(day,t),rows=s.rows.filter(r=>!r.branch&&Math.max(r.entry,r.exit)+base>=0&&Math.min(r.entry,r.exit)+base<=lengthKm*1000),counts={free:0,reserved:0,occupied:0,locked:0,conflict:0},bins=new Map(),rank={free:0,locked:1,reserved:2,occupied:3,conflict:4};
   for(const r of rows){counts[r.state]++;for(let i=Math.max(0,Math.floor((Math.min(r.entry,r.exit)+base)/1000));i<=Math.min(binsCount-1,Math.floor((Math.max(r.entry,r.exit)+base)/1000));i++)if(!bins.has(i)||rank[r.state]>rank[bins.get(i)])bins.set(i,r.state)}
   for(const [i,n] of bands){const c=bins.has(i)?colors[bins.get(i)]:"#e3e1db";if(n._fill!==c){n.setAttribute("fill",c);n._fill=c}}
   const p=36+Math.max(0,Math.min(lengthKm,km))*860/binsCount;marker.setAttribute("x1",p);marker.setAttribute("x2",p);
   const start=Math.max(0,Math.min(lengthKm-10,Math.floor(km/2)*2-4)),end=start+10,dkey=start;const show=rows.filter(r=>Math.max(r.entry,r.exit)+base>=start*1000&&Math.min(r.entry,r.exit)+base<=end*1000);
   if(dkey!==detailKey){detailKey=dkey;detail.replaceChildren();labels.replaceChildren();nodes=new Map();for(const r of show){const a=Math.max(start,(Math.min(r.entry,r.exit)+base)/1000),b=Math.min(end,(Math.max(r.entry,r.exit)+base)/1000),y=34+(r.dir>0?0:2)*13+(r.lane||0)*13,n=svg("rect",{x:36+(a-start)*86,y,width:Math.max(.8,(b-a)*86-.5),height:10,rx:1});const title=svg("title");n.append(title);detail.append(n);nodes.set(r.id,{n,title})}
    for(let i=0;i<=10;i+=2){const n=svg("text",{x:36+i*86,y:102,"font-size":10,"text-anchor":i===0?"start":i===10?"end":"middle",fill:"currentColor"});n.textContent=(start+i).toFixed(1)+" km";labels.append(n)}
    for(const [i,label] of (options.rowLabels||["下普","下優","上普","上優"]).entries()){const n=svg("text",{x:3,y:42+i*13,"font-size":9,fill:"currentColor"});n.textContent=label;labels.append(n)}
   }
   for(const r of show){const o=nodes.get(r.id);if(!o)continue;const c=colors[r.state];if(o.n._fill!==c){o.n.setAttribute("fill",c);o.n._fill=c}o.title.textContent=r.id+" "+r.state+" "+r.units.join(" / ")+" "+r.trips.join(" / ")}
   const aspects={red:0,yellow:0,green:0};for(const r of show){const a=model.control.liveAspect(r.id,s.t,s.states,day).aspect;if(a in aspects)aspects[a]++}summary.textContent=(options.summaryPrefix||"収録幹線閉塞")+" "+rows.length+"　占有 "+counts.occupied+"・予約 "+counts.reserved+"・閉鎖 "+counts.locked+"・競合検知 "+counts.conflict+"　｜　表示 "+start.toFixed(1)+"–"+end.toFixed(1)+" km　現示 停止 "+aspects.red+"・注意 "+aspects.yellow+"・進行 "+aspects.green;
  }
  return {render};
 }
 return {mount};
})();if(typeof module!=="undefined")module.exports=HavareikiBlockView;
