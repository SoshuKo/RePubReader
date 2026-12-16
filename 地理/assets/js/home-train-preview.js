// Reuse the actual detailed railway renderers rather than simulating a second railway.
(async () => {
 "use strict";
 if(document.documentElement.dataset.homeTrainPreview!=="true")return;
 const host=document.createElement("main"),stage=document.createElement("div"),status=document.createElement("p");
 host.id="homeTrainScene";stage.id="homeTrainStage";status.id="homeTrainStatus";
 status.textContent="鉄道情景を読み込み中…";host.append(stage,status);document.body.append(host);
 try{
  // The four lines finish building on idle callbacks. Reparent the shared
  // viewport only after it has gathered the original renderers.
  if(!railInitReady)await new Promise(resolve=>document.addEventListener("rail-scenes-ready",resolve,{once:true}));
  const operation=$("operation"), reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const sources=[
   {key:"border",label:"ハヴァレイキ線",view:borderView,frame:t=>borderModel.frame(t,metro1Day)},
   {key:"metro1",label:"地下鉄1号線",view:metro1View,frame:t=>metro1Engine.frame(metro1Day,t)},
   {key:"metro2",label:"地下鉄2号線",view:metroView,frame:t=>metroEngine.frame(metroDay,t)},
   {key:"rail",label:"ツァパ線",view:operationView,frame:t=>operationEngine.frame(operationDay,t)}
  ].filter(s=>s.view);
  if(!sources.length)throw Error("No detailed railway renderer");
  // Keep the original controls and their event handlers in the DOM. Only their
  // scene panels are relocated; shared-scene navigation may still cross seams.
  const panels=new Set(sources.map(s=>s.key==="rail"?$("railOperation"):unifiedNav?$("sharedScenePanel"):$(s.key+"Panel")));
  for(const panel of panels)stage.append(panel);
  let current=null,lastMoving=0,inView=true,running=true;
  function snapshot(){
   const t=minute*60;
   return sources.flatMap(source=>{
    try{return source.frame(t).filter(s=>s.unit&&Number.isFinite(s.speed)&&(source.key==="rail"||s.p&&s.cars?.length)).map(state=>({source,state}));}
    catch(error){console.warn("Home train preview:",source.key,error);return [];}
   });
  }
  const same=(a,b)=>a&&b&&a.source.key===b.source.key&&a.state.unit===b.state.unit;
  function focus(candidate){
   const {source,state}=candidate,key=source.key;
   sharedPending=null;selectedDetail=key;
   if(key==="border"){
    source.view.focus(state.p[0],state.p[1],state.unit,1,"oblique");
    tick(false);
   }else if(key==="rail"){
    tick(false);
    const follow=$("railDioramaFollow");
    follow.value=state.unit;follow.dispatchEvent(new Event("change"));
   }else{
    tick(false);source.view.startFollow(state.unit);
   }
  }
  function update(){
   const states=snapshot(),moving=states.filter(c=>c.state.speed>.5),existing=states.find(c=>same(c,current));
   const time=Date.now();
   if(existing?.state.speed>.5)lastMoving=time;
   // Keep following through ordinary station stops; change only after a
   // sustained stop or disappearance when another moving formation exists.
   const next=existing&&(existing.state.speed>.5||!moving.length||time-lastMoving<20000)?existing:
    moving[0]||existing||states.find(c=>c.source.key==="rail")||states[0];
   if(!next){status.textContent="現在表示できる編成がありません";return;}
   if(!same(next,current)){focus(next);lastMoving=time;}
   current=next;
   const {source,state}=next;
   status.textContent=fmt(minute)+"　"+source.label+"　"+state.unit+"　"+(state.speed>.5?state.speed.toFixed(1)+" km/h":state.status||"停車中");
  }
  function safeUpdate(){try{update()}catch(error){console.error("Home train preview:",error);status.textContent="鉄道情景を表示できません。"}}
  function sync(){
   const active=inView&&!document.hidden;
   if(!active){
    if(running){paused=true;tick(false);operation.hidden=true;running=false;}
    return;
   }
   operation.hidden=false;paused=reduced.matches;running=true;
   minute=now();tick(false);safeUpdate();
  }
  paused=reduced.matches;minute=now();safeUpdate();
  // The regular transport timer is stopped when the embed is off-screen.
  if("IntersectionObserver" in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();}).observe(host);
  document.addEventListener("visibilitychange",sync);
  reduced.addEventListener?.("change",sync);
  setInterval(()=>{if(running&&!reduced.matches)safeUpdate()},1000);
 }catch(error){console.error("Home train preview:",error);status.textContent="鉄道情景を表示できません。";}
})();
