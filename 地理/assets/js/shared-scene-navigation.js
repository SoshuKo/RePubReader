// One persistent navigation surface for the Havareiki and metro detailed renderers.
const SharedSceneNavigation=(()=>{
 const fields=["place","position","km","location","camera","zoom","follow","jump","caption","root"],cap=k=>k[0].toUpperCase()+k.slice(1);
 const tsapaFields={place:"Scene",position:"Position",km:"Km",location:"PositionLabel",
  camera:"Camera",zoom:"Zoom",follow:"Follow",jump:"Jump",caption:"Readout",root:""};
 function catalog(lines,views,legacy){
  const groups=[],seen=new Set();
  for(const [line,label] of [["ハヴァレイキ線","ハヴァレイキ線・旅客駅"],["湾岸線","湾岸線・旅客駅"],["KIRT貨物短絡線","KIRT旅客短絡線・旅客駅"],["KMRTゴネイキ線","KMRTゴネイキ線・旅客駅"],["セラン線","セラン線・旅客駅"],["地下鉄1号線","地下鉄1号線・旅客駅"],["地下鉄2号線","地下鉄2号線・旅客駅"]]){
   const key=line==="ハヴァレイキ線"?"border":line==="湾岸線"?"coast":line==="KIRT貨物短絡線"?"kirt":line==="KMRTゴネイキ線"?"kmrt":line==="セラン線"?"seran":line==="地下鉄1号線"?"metro1":"metro2";if(!views[key])continue;
   const items=(lines.find(l=>l.name===line)?.stations||[]).map(([name,,id])=>({value:(key==="kirt"||key==="kmrt"||key==="coast"||key==="seran"?key+":station:":"station:")+id,label:name+"駅"+(line==="ハヴァレイキ線"&&["20","05","27"].includes(id)?"（幹線）":line==="KIRT貨物短絡線"&&id==="05"?"（KIRT）":line==="KMRTゴネイキ線"&&id==="53"?"（KMRT）":line==="湾岸線"&&["05","0A","0E"].includes(id)?"（湾岸線）":line==="セラン線"&&["0E","42","27"].includes(id)?"（セラン線）":id==="M1-0"?"（地下鉄1号線）":""),key,code:id}));groups.push({label,items});
  }
  if(views.rail)groups.push({label:"ツァパ線",items:[
   ...lines.find(l=>l.name==="ツァパ線").stations.map(([name,,code])=>
    ({value:"rail:station:"+code,label:name+"駅",key:"rail",code})),
   ...[...legacy.rail.place.options].filter(o=>["D","N","B01"].includes(o.value)).map(o=>
    ({value:"rail:"+o.value,label:o.textContent,key:"rail",code:o.value}))
  ]});
  for(const [key,label] of [["metro1","都市圏・地下鉄1号線の施設"],["metro2","アーケイ・地下鉄2号線の施設"],["border","幹線・貨物駅・機関区・保線基地・車庫・支線など"],["kirt","KIRT・車両基地・待避線・KMRT接続など"],["kmrt","KMRT・車両基地・待避線・接続境界など"],["coast","湾岸線・車両基地・待避線・接続境界など"],["seran","セラン線・車両基地・信号場・接続境界など"]]){
   if(!views[key])continue;const items=[];
   for(const o of legacy[key].place.options){const id=o.value;if(!id||id==="free"||id==="overview"||id.startsWith("line:")||/^M[12]-\d+$/.test(id)||["triportMain","yila","maridia","gijeikini","arkei"].includes(id)||lines.some(l=>["ハヴァレイキ線","湾岸線","KIRT貨物短絡線","KMRTゴネイキ線","セラン線"].includes(l.name)&&l.stations.some(s=>s[2]===id)))continue;
    if(key==="border"&&seen.has(id))continue;seen.add(id);items.push({value:key+":"+id,label:o.textContent,key,code:id});
   }
   if(items.length)groups.push({label,items});
  }
  const overview=[];if(views.border)overview.push({value:"border:overview",label:"ハヴァレイキ線 全線俯瞰",key:"border",code:"overview"});if(views.kirt)overview.push({value:"kirt:overview",label:"KIRT旅客短絡線 全線俯瞰",key:"kirt",code:"overview"});if(views.kmrt)overview.push({value:"kmrt:overview",label:"KMRTゴネイキ線 全線俯瞰",key:"kmrt",code:"overview"});if(views.coast)overview.push({value:"coast:overview",label:"湾岸線 全線俯瞰",key:"coast",code:"overview"});if(views.seran)overview.push({value:"seran:overview",label:"セラン線 全線俯瞰",key:"seran",code:"overview"});if(overview.length)groups.push({label:"全体表示",items:overview});
  return groups;
 }
 function mount(doc,host,views,lines,callbacks,gestures){
  const $=id=>doc.getElementById(id),legacy={},controls=Object.fromEntries(fields.filter(k=>k!=="root").map(k=>[k,$("sharedScene"+cap(k))])),surface=$("sharedSceneViewport"),available=Object.keys(views).filter(k=>views[k]);
  let active="",followKey="",editing=false,rangeActive=false,refreshQueued=false,world=null;
  const inWorld=(key=active)=>!!world&&(!key||world.supports(key));
  for(const key of available){const a=legacy[key]=Object.fromEntries(fields.map(k=>
   [k,$(key==="rail"?"railDiorama"+tsapaFields[k]:key+cap(k))]));const old=a.root.closest(".op-diorama");old.hidden=true;old.classList.add("shared-scene-original");surface.append(a.root);a.root.hidden=true;a.root.style.display="none";}
  const max=Math.round((lines.find(l=>l.name==="ハヴァレイキ線")?.segments||[]).reduce((s,p)=>s+p[0]*1000,0));
  const opt=(value,label)=>{const el=doc.createElement("option");el.value=value;el.textContent=label;return el};
  const groups=catalog(lines,views,legacy);
  if(callbacks.world)groups.push({label:"全路線",items:[{value:"world:overview",label:"全路線の全景",key:"world",code:"overview"}]});
  const items=new Map(groups.flatMap(g=>g.items).map(x=>[x.value,x]));
  controls.place.replaceChildren(opt("","移動先を選択"));for(const g of groups){const group=doc.createElement("optgroup");group.label=g.label;for(const o of g.items)group.append(opt(o.value,o.label));controls.place.append(group)}
  function fire(el,type){el.dispatchEvent(new Event(type,{bubbles:true}))}
  function navigation(){const s=views[active].navState();return callbacks.navigation?.(active,s)||s}
  function refresh(){
   if(inWorld()){
    const s=world.state(),m=Number.isFinite(s.meters)?s.meters:0;
    controls.location.textContent=s.overview?"全路線":s.lineLabel+" ｜ "+(m/1000).toFixed(3)+" km";
    controls.caption.textContent=s.caption;
    if(!rangeActive){controls.position.min="0";controls.position.max=String(s.maxMeters);controls.position.value=String(Math.round(m))}
    controls.km.min="0";controls.km.max=String(s.maxMeters/1000);
    if(!editing)controls.km.value=(m/1000).toFixed(3);
    controls.camera.value=s.camera;
    if(gestures)gestures.setZoom(controls.zoom,s.zoom);else controls.zoom.value=String(s.zoom);
    const sig=s.units.join("|");
    if(sig!==followKey){followKey=sig;controls.follow.replaceChildren(opt("","自由移動"),...s.units.map(u=>opt(u,u)))}
    controls.follow.value=s.target;
    return;
   }
   if(!active)return;const a=legacy[active],s=navigation(),main=s.main;
   controls.location.textContent=s.locationLabel||
    (main?(s.lineLabel||"ハヴァレイキ線")+" 全線｜":"")+a.location.textContent;
   controls.caption.textContent=a.caption.textContent;
   const lineMax=s.maxMeters||max,min=main?0:Number(a.position.min),end=main?lineMax:Number(a.position.max),v=main?s.meters:Number(a.position.value);
   if(!rangeActive){controls.position.min=String(min);controls.position.max=String(end);controls.position.value=String(Math.max(min,Math.min(end,Math.round(v))))}
   controls.km.min=String(main?0:a.km.min);controls.km.max=String(main?lineMax/1000:a.km.max);if(!editing)controls.km.value=main?(s.meters/1000).toFixed(3):a.km.value;
   controls.camera.value=a.camera.value;
   const z=String(a.zoom.value||"1");if(!Array.from(controls.zoom.options).some(o=>o.value===z)){const el=opt(z,z+"倍");el.dataset.gesture="yes";controls.zoom.append(el)}for(const o of Array.from(controls.zoom.options))if(o.dataset.gesture==="yes"&&o.value!==z)o.remove();controls.zoom.value=z;
   const follow=Array.from(a.follow.options).map(o=>[o.value,o.textContent,o.disabled]);
   if(main&&active!=="kirt"&&active!=="kmrt"&&active!=="coast"&&active!=="seran"&&callbacks.mainlineUnits){
    const existing=new Set(follow.map(o=>o[0]));
    for(const unit of callbacks.mainlineUnits)if(!existing.has(unit))follow.push([unit,unit,false]);
   }
   const sig=JSON.stringify(follow);
   if(sig!==followKey){followKey=sig;controls.follow.replaceChildren(...follow.map(([v,l,d])=>{const o=opt(v,l);o.disabled=d;return o}))}controls.follow.value=a.follow.value;
   controls.position.setAttribute("aria-label",main?(s.lineLabel||"ハヴァレイキ線")+" 全線観察位置":"観察位置");
  }
  function activate(key){
   const next=legacy[key]?key:"";if(next===active&&!host.hidden)return;
   active=next;const global=inWorld();host.hidden=!global&&!active;
   for(const [k,a] of Object.entries(legacy)){const show=!global&&k===active;a.root.hidden=!show;a.root.style.display=show?"block":"none"}
   world?.activate(active,global);followKey="";refresh();
  }
  function seek(value,isKm){
   if(!Number.isFinite(value))return;
   if(inWorld()){controls.place.value="";world.seek(value*(isKm?1000:1));return}
   if(!active)return;const a=legacy[active],s=navigation();controls.place.value="";if(s.main)callbacks.seek(Math.max(0,Math.min(s.maxMeters||max,value*(isKm?1000:1))),active,s);else{const el=isKm?a.km:a.position;el.value=String(value);fire(el,isKm?"change":"input")}refresh();
  }
  controls.position.addEventListener("pointerdown",()=>{rangeActive=true});for(const e of ["pointerup","pointercancel","lostpointercapture","change","blur"])controls.position.addEventListener(e,()=>{rangeActive=false;refresh()});controls.position.addEventListener("input",()=>seek(Number(controls.position.value),false));
  controls.km.addEventListener("focus",()=>{editing=true});controls.km.addEventListener("blur",()=>{editing=false;refresh()});controls.km.addEventListener("change",()=>{editing=false;seek(Number(controls.km.value),true)});
  controls.place.addEventListener("change",()=>{const item=items.get(controls.place.value);
   if(!item)return;
   if(world?.place(item.key,item.code)){callbacks.world.place(item);refresh();return}
   callbacks.place(item);refresh();
  });
  for(const key of ["camera","zoom","follow"])controls[key].addEventListener("change",()=>{
   if(inWorld()){world.choice(key,controls[key].value);return}
   if(!active)return;const el=legacy[active][key],value=controls[key].value;if(key==="follow"&&views[active].navState().main&&callbacks.follow?.(value,active)){refresh();return}if(key==="zoom"&&gestures)gestures.setZoom(el,Number(value));else el.value=value;fire(el,"change");refresh();
  });
  controls.jump.addEventListener("click",()=>{if(inWorld())world.jump();else if(active){fire(legacy[active].jump,"click");refresh()}});
  // The active renderer updates its camera during RAF, including train following.
  if(typeof MutationObserver!=="undefined"){const observer=new MutationObserver(()=>{if(!refreshQueued){refreshQueued=true;queueMicrotask(()=>{refreshQueued=false;refresh()})}});for(const a of Object.values(legacy))observer.observe(a.root,{attributes:true,attributeFilter:["data-chainage","data-camera-x","data-camera-y","data-zoom","viewBox"]})}
  host.hidden=true;
  if(callbacks.world){
   world=callbacks.world.mount(surface,refresh);
   activate("");
  }
  if(gestures)gestures.bridge(surface,[...available.map(k=>legacy[k].root),...(world?[world.gestureRoot]:[])],
   ()=>inWorld()?world.gestureRoot:legacy[active]?.root,()=>{controls.place.value="";refresh()});
  return {activate,refresh,groups,max,inWorld,world,
   suspend(){host.hidden=true;world?.activate("",false)},
   openWorldStation(key,code){if(!world||!world.supports(key))return false;activate(key);return world.place(key,code)}};
 }
 return {mount,catalog};
})();if(typeof module!=="undefined")module.exports=SharedSceneNavigation;
