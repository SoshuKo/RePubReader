function mountHavareiki(model,fleet,els){
 const ns="http://www.w3.org/2000/svg",svg=(tag,attrs={},content)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!==undefined)e.textContent=content;return e},add=(parent,tag,attrs,content)=>{const e=svg(tag,attrs,content);parent.append(e);return e},root=els.root;
 const ground=add(root,"g"),rails=add(root,"g"),labels=add(root,"g"),rolling=add(root,"g");
 add(ground,"rect",{x:-1380,y:-52,width:3500,height:285,fill:"#bfc6b5"});
 add(ground,"rect",{x:975,y:84,width:1085,height:104,fill:"#cbd0c4",rx:3});
 for(const [i,y] of [-3.2,7.4,15,27].entries()){const w=i<2?3.2:2.8;add(ground,"rect",{x:-160,y:y-w/2,width:320,height:w,fill:"#e0e0d5",stroke:"#93998f","stroke-width":.20});for(const e of [-1,1])add(ground,"path",{d:"M-159,"+(y+e*(w/2-.25))+"H159",stroke:"#bd9a53","stroke-width":.18});for(let p=-140;p<140;p+=26)add(ground,"rect",{x:p,y:y-.5,width:2.6,height:1,fill:"#7b8074",rx:.12})}
 add(ground,"rect",{x:-95,y:-29,width:190,height:13,rx:.4,fill:"#d6d2c4",stroke:"#879084","stroke-width":.4});add(ground,"rect",{x:-93,y:-27,width:186,height:9,fill:"#78857d"});add(ground,"path",{d:"M-93,-22.5H93",stroke:"#a5ada3","stroke-width":.35});
 add(ground,"rect",{x:-1380,y:-44,width:3500,height:7,fill:"#aaa99c"});add(ground,"path",{d:"M-1380,-40.5H2120",stroke:"#e4e0ce","stroke-width":.2,"stroke-dasharray":"4 4"});
 for(let q=-1320;q<2050;q+=33){add(ground,"circle",{cx:q,cy:-48,r:1.8,fill:"#7a9075"});add(ground,"circle",{cx:q-.45,cy:-48.4,r:1.1,fill:"#8ea186"})}
 for(const y of [7.4,15,27]){add(ground,"rect",{x:-66,y:y-.7,width:132,height:1.4,fill:"#9daaa1",opacity:.75});add(ground,"path",{d:"M-66,"+y+"H66",stroke:"#d7dbcf","stroke-width":.2})}

 const gauge=model.spec.gaugeMm/1000;
 for(const t of model.tracks){const p=t.points,d=p.map(q=>q.join(",")).join(" ");add(rails,"polyline",{points:d,fill:"none",stroke:"#a3a396","stroke-width":3.45,"stroke-linejoin":"round","stroke-linecap":"butt"});
  let sleepers="",carry=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(!len)continue;const nx=-dy/len,ny=dx/len;for(let s=carry;s<len;s+=.65){const x=a[0]+dx*s/len,y=a[1]+dy*s/len;sleepers+="M"+(x-1.25*nx).toFixed(3)+","+(y-1.25*ny).toFixed(3)+"L"+(x+1.25*nx).toFixed(3)+","+(y+1.25*ny).toFixed(3)}carry=(carry-len)%.65;if(carry<0)carry+=.65}
  add(rails,"path",{d:sleepers,fill:"none",stroke:"#777970","stroke-width":.22});
  for(const side of [-1,1]){const q=p.map((a,i)=>{const b=p[Math.max(0,i-1)],c=p[Math.min(p.length-1,i+1)],dx=c[0]-b[0],dy=c[1]-b[1],len=Math.hypot(dx,dy)||1;return [a[0]-side*dy/len*gauge/2,a[1]+side*dx/len*gauge/2].map(v=>v.toFixed(3)).join(",")}).join(" ");add(rails,"polyline",{points:q,fill:"none",stroke:"#4b5553","stroke-width":.16,"stroke-linejoin":"round"});}
  if(t.kind==="storage"){const [a,b]=p;add(rails,"path",{d:"M"+(b[0]-1)+","+(b[1]-1.3)+"v2.6",stroke:"#965b49","stroke-width":.75});for(let q=a[0]+20;q<b[0];q+=40){add(rails,"path",{d:"M"+q+","+(a[1]+2.3)+"v-4.6",stroke:"#899589","stroke-width":.45});add(rails,"circle",{cx:q,cy:a[1]+2.4,r:.35,fill:"#62776c"})}}
 }
 const label=(x,y,str,size=8)=>add(labels,"text",{x,y,fill:"#35463e","font-size":size,"font-family":"sans-serif","text-anchor":"middle"},str);
 label(-850,-12,"ノビレイ方面",12);label(1030,-12,"ダーフレイ方面",12);label(0,-12,"ハヴァレイキ駅",12);label(950,82,"車両基地",10);
 for(const [i,p] of model.platforms.entries())label(-185,p.y+1.6,String(i+3),4.4);
 for(const [i,r] of model.roads.entries())label(r.c[0]+12,r.c[1]+1.6,String(i+1),5);
 let target="",place="overview",previous=null,manualBox=null,followZoom=1;const bounds=[-1380,-52,3500,285];
 const options=[["overview","全体"],["station","駅構内"],["west","ノビレイ方面"],["east","ダーフレイ方面"],["lead","車庫連絡線"],...model.roads.map((r,i)=>[r.id,`留置${i+1}番線`])];for(const [value,name] of options){const o=document.createElement("option");o.value=value;o.textContent=name;els.place.append(o)}
 const option=(id,name)=>{const o=document.createElement("option");o.value=id;o.textContent=name;els.follow.append(o)};
 option("","追跡なし");for(const u of [...fleet.units,...fleet.reserves].filter(u=>u.pool==="domestic"))option(u.id,u.id);
 function camera(s){if(manualBox){root.setAttribute("viewBox",manualBox.join(" "));return}let p;if(target&&s)p=s.p;else if(place==="station")p=[0,15];else if(place==="west")p=[-850,7];else if(place==="east")p=[1160,10];else if(place==="lead")p=[800,75];else p=model.nodes[place];root.setAttribute("viewBox",p?`${p[0]-230/followZoom} ${p[1]-64/followZoom} ${460/followZoom} ${128/followZoom}`:"-1380 -52 3500 285")}
 function sync(day,t,visible=true){if(!visible||!els.panel.open)return;const states=model.frame(t,day),selected=states.find(s=>s.unit===target);camera(selected);rolling.replaceChildren();for(const s of states){const g=add(rolling,"g",{"data-unit":s.unit});if(s.unit===target)add(g,"rect",{x:s.p[0]-43,y:s.p[1]-3.1,width:86,height:6.2,rx:1,fill:"#f6d287",opacity:.65});for(const [i,c] of s.cars.entries()){const angle=Math.atan2(c.u[1],c.u[0])*180/Math.PI,car=add(g,"g",{transform:`translate(${c.p[0]} ${c.p[1]}) rotate(${angle+(i===s.cars.length-1?180:0)})`});add(car,"image",{href:`assets/railway/klv-9-${i===0||i===s.cars.length-1?"mc":"m"}-roof.svg`,x:-10,y:-1.45,width:20,height:2.9})}g.addEventListener("click",()=>{target=s.unit;manualBox=null;followZoom=1;els.follow.value=target;sync(day,t,visible)})}
 const key=day+":"+Math.floor(t)+":"+target+":"+place;if(key!==previous){previous=key;els.status.textContent=`留置・予備 ${states.filter(s=>["留置","予備"].includes(s.status)).length}編成　出入庫 ${states.filter(s=>s.status==="出庫回送"||s.status==="入庫回送").length}編成　営業走行 ${states.filter(s=>s.tripId&&s.tripId!=="HV-R01").length}編成　国境回送 ${states.filter(s=>s.tripId==="HV-R01").length}編成　駅停車・待機 ${states.filter(s=>["駅待機","折返し待機","途中停車"].includes(s.status)).length}編成`+(target&&!selected?"　選択編成は表示区間外":"");els.rows.replaceChildren();for(const s of states){const row=document.createElement("tr");for(const v of [s.unit,s.status,s.track,s.speed.toFixed(1)+" km/h"]){const td=document.createElement("td");td.textContent=v;row.append(td)}row.addEventListener("click",()=>{target=s.unit;manualBox=null;followZoom=1;els.follow.value=target;sync(day,t,visible)});els.rows.append(row)}}}
 let latest=[0,0,false];const refresh=()=>sync(...latest);els.place.addEventListener("change",()=>{place=els.place.value;target="";manualBox=null;followZoom=1;els.follow.value="";refresh()});els.follow.addEventListener("change",()=>{target=els.follow.value;manualBox=null;followZoom=1;refresh()});els.panel.addEventListener("toggle",refresh);
 if(typeof SceneGestures!=="undefined"){const reset=()=>{manualBox=null;followZoom=1;target="";place="overview";els.follow.value="";els.place.value=place;refresh()},gesture=SceneGestures.install(root,g=>{
  if(target&&!g.dx&&!g.dy){followZoom=Math.max(.25,Math.min(460/35,followZoom*g.scale));refresh();return}
  manualBox=SceneGestures.localBox(root,g,bounds);target="";els.follow.value="";place="free";els.place.value="free";refresh()
 },reset,true);
 const free=document.createElement("option");free.value="free";free.textContent="自由移動";els.place.append(free);
 const toolbar=els.place.parentElement?.parentElement;if(toolbar){for(const [label,action,title] of [["＋",()=>gesture.zoom(1.4),"拡大"],["−",()=>gesture.zoom(1/1.4),"縮小"],["全体",gesture.reset,"全体表示"]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-label",title);b.addEventListener("click",action);toolbar.append(b)}}}
 return {sync(day,t,visible){latest=[day,t,visible];sync(day,t,visible)}};
}
const HavareikiView={mount:mountHavareiki};
if(typeof module!=='undefined')module.exports=HavareikiView;
