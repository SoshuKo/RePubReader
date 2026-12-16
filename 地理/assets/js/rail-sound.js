// Railway scene sound effects (SE), synthesized with the Web Audio API.
// One shared engine for every detailed scene (Tsapa diorama, Havareiki,
// metro 1/2, KIRT, Goneiki, coast and Seran lines): each renderer registers
// itself through its existing mount function, and the engine reads the same
// formation states the scene paints. Sound follows speed, acceleration and
// the camera (distance, pan and high-frequency loss). No audio files, no
// timetable changes, no spoken announcements.
const RailSound=(()=>{
 "use strict";
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 // --- Pure helpers (unit-tested) -------------------------------------------
 // Motor fundamental: 32 Hz at standstill, about 104 Hz at 85 km/h and
 // 117 Hz at 100 km/h, matching the approved audition balance.
 const motorFreq=kmh=>32+85*Math.pow(clamp(kmh,0,140)/100,0.82);
 // Rail joints every 25 m; seconds between joints at a given speed.
 const jointInterval=kmh=>kmh>0.5?25/(kmh/3.6):Infinity;
 // Camera distance -> gain. distNorm is the train's offset from the scene
 // centre in half-view widths; zooming in brings the listener closer.
 const distanceGain=(distNorm,zoom)=>{
  const zoomLevel=clamp(0.5+0.28*Math.log2(Math.max(zoom,0.25)),0.35,1.15);
  return zoomLevel/(1+Math.pow(Math.max(distNorm,0),2)*1.6);
 };
 const panFromScreen=(sx,width=960)=>clamp((sx-width/2)/(width/2),-0.85,0.85);
 const lowpassFor=gain=>clamp(900+15000*Math.pow(clamp(gain,0,1),1.5),900,18000);
 // Motor effort: strong under power, weak coasting, weakest regenerating.
 const motorEffort=(accel,kmh)=>{
  if(kmh<0.5)return 0;
  if(accel>0.05)return clamp(0.55+accel*0.9,0.55,1);
  if(accel<-0.05)return 0.22;
  return 0.42;
 };
 const CHIME=[659.25,783.99,880,783.99]; // E5 G5 A5 G5, no language.
 const helpers={motorFreq,jointInterval,distanceGain,panFromScreen,lowpassFor,motorEffort,CHIME};
 if(typeof document==="undefined")return helpers;

 // --- Engine ---------------------------------------------------------------
 const scenes=[]; // {kind,states(day,t),view,els,followEl,zoomEl,root,sync}
 let enabled=false,ctx=null,master=null,noiseBuffer=null,timer=null;
 const voices=[]; // persistent pool, max 3 trains
 const tracked=new Map(); // unit -> previous observation
 const eventLog=[];
 let lastDebug={voices:[],events:[]};
 const logEvent=(type,unit,extra={})=>{
  eventLog.push({type,unit,at:Date.now(),...extra});
  if(eventLog.length>80)eventLog.splice(0,eventLog.length-80);
 };

 function ensureContext(){
  if(ctx)return ctx;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  ctx=new AC();
  const comp=ctx.createDynamicsCompressor();
  comp.threshold.value=-18;comp.knee.value=18;comp.ratio.value=8;
  comp.attack.value=0.004;comp.release.value=0.24;
  master=ctx.createGain();master.gain.value=0.9;
  master.connect(comp);comp.connect(ctx.destination);
  const len=ctx.sampleRate*2;
  noiseBuffer=ctx.createBuffer(1,len,ctx.sampleRate);
  const data=noiseBuffer.getChannelData(0);
  let last=0;
  for(let i=0;i<len;i++){const white=Math.random()*2-1;last=(last+0.02*white)/1.02;data[i]=(last*3.2+white*0.35)*0.7;}
  return ctx;
 }
 function noiseSource(){
  const src=ctx.createBufferSource();src.buffer=noiseBuffer;src.loop=true;
  src.playbackRate.value=0.9+Math.random()*0.2;return src;
 }
 function makeVoice(){
  const out=ctx.createGain();out.gain.value=0;
  const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=12000;
  const pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
  filter.connect(out);
  if(pan){out.connect(pan);pan.connect(master);}else out.connect(master);
  // Motor: detuned fundamental pair + sub-octave + 2nd/3rd harmonics.
  // No broadband noise, so it stays a deep hum rather than rain-like hiss.
  const motorGain=ctx.createGain();motorGain.gain.value=0;motorGain.connect(filter);
  const motorOsc=[];
  for(const [mult,level,detune] of [[1,0.5,-4],[1,0.5,4],[0.5,0.55,0],[2,0.62,0],[3,0.3,0]]){
   const osc=ctx.createOscillator();osc.type="sine";osc.detune.value=detune;
   const g=ctx.createGain();g.gain.value=level;
   osc.connect(g);g.connect(motorGain);osc.start();
   motorOsc.push({osc,mult});
  }
  // Rolling (wheel/rail) noise: the dominant layer.
  const rollGain=ctx.createGain();rollGain.gain.value=0;
  const rollFilter=ctx.createBiquadFilter();rollFilter.type="bandpass";
  rollFilter.frequency.value=420;rollFilter.Q.value=0.55;
  const roll=noiseSource();roll.connect(rollFilter);rollFilter.connect(rollGain);rollGain.connect(filter);roll.start();
  // Wind at speed, kept modest so it never covers the rail sound.
  const windGain=ctx.createGain();windGain.gain.value=0;
  const windFilter=ctx.createBiquadFilter();windFilter.type="highpass";windFilter.frequency.value=1400;
  const wind=noiseSource();wind.connect(windFilter);windFilter.connect(windGain);windGain.connect(filter);wind.start();
  // Brake squeal while decelerating at low speed.
  const brakeGain=ctx.createGain();brakeGain.gain.value=0;
  const brakeFilter=ctx.createBiquadFilter();brakeFilter.type="bandpass";
  brakeFilter.frequency.value=2600;brakeFilter.Q.value=9;
  const brake=noiseSource();brake.connect(brakeFilter);brakeFilter.connect(brakeGain);brakeGain.connect(filter);brake.start();
  return {unit:null,out,filter,pan,motorGain,motorOsc,rollGain,rollFilter,windGain,brakeGain,brakeFilter};
 }
 const ramp=(param,value,tc=0.09)=>{if(ctx)param.setTargetAtTime(value,ctx.currentTime,tc);};

 // --- One-shot sounds --------------------------------------------------------
 function burst({at=0,dur=0.12,type="bandpass",freq=900,q=1,gain=0.3,pan=0,dropTo=null}){
  if(!ctx)return;
  const t0=ctx.currentTime+at;
  const src=noiseSource();src.loop=false;
  const f=ctx.createBiquadFilter();f.type=type;f.Q.value=q;
  f.frequency.setValueAtTime(freq,t0);
  if(dropTo)f.frequency.exponentialRampToValueAtTime(dropTo,t0+dur);
  const g=ctx.createGain();
  g.gain.setValueAtTime(0,t0);
  g.gain.linearRampToValueAtTime(gain,t0+0.008);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  src.connect(f);f.connect(g);
  if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(master);}
  else g.connect(master);
  src.start(t0);src.stop(t0+dur+0.05);
 }
 function tone({at=0,dur=0.5,freq=440,gain=0.2,pan=0,dropTo=null,type="sine"}){
  if(!ctx)return;
  const t0=ctx.currentTime+at;
  const osc=ctx.createOscillator();osc.type=type;
  osc.frequency.setValueAtTime(freq,t0);
  if(dropTo)osc.frequency.exponentialRampToValueAtTime(dropTo,t0+dur);
  const g=ctx.createGain();
  g.gain.setValueAtTime(0,t0);
  g.gain.linearRampToValueAtTime(gain,t0+0.012);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  osc.connect(g);
  if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(master);}
  else g.connect(master);
  osc.start(t0);osc.stop(t0+dur+0.05);
 }
 const playChime=(gain,pan)=>{
  CHIME.forEach((freq,i)=>{
   tone({at:i*0.34,dur:0.85,freq,gain:0.16*gain,pan});
   tone({at:i*0.34,dur:0.6,freq:freq*2,gain:0.045*gain,pan});
  });
 };
 const playJoint=(gain,pan,kmh)=>{
  // Double knock: low thump dropping 95->42 Hz plus a mid/high attack.
  const gap=clamp(14/Math.max(kmh,8),0.07,0.22);
  for(const at of [0,gap]){
   tone({at,dur:0.13,freq:95,dropTo:42,gain:0.5*gain,pan});
   burst({at,dur:0.07,freq:1500,q:1.1,gain:0.34*gain,pan});
   burst({at,dur:0.04,freq:4200,q:1.4,gain:0.16*gain,pan});
  }
 };
 const playCoupler=(gain,pan)=>{
  burst({dur:0.09,freq:700,q:2.2,gain:0.3*gain,pan});
  tone({dur:0.16,freq:180,dropTo:110,gain:0.22*gain,pan,type:"triangle"});
  burst({at:0.07,dur:0.07,freq:520,q:2.4,gain:0.2*gain,pan});
 };
 const playDoor=(gain,pan,closing)=>{
  if(closing){tone({dur:0.14,freq:1568,gain:0.07*gain,pan});tone({at:0.22,dur:0.14,freq:1568,gain:0.07*gain,pan});}
  const at=closing?0.45:0;
  burst({at,dur:0.55,type:"highpass",freq:1800,gain:0.1*gain,pan});
  burst({at:at+0.5,dur:0.08,freq:300,q:1.6,gain:0.26*gain,pan});
 };
 const playBrakeRelease=(gain,pan)=>burst({dur:0.7,type:"highpass",freq:2400,gain:0.13*gain,pan});
 const playCompressor=(gain,pan)=>{
  // Intermittent compressor: low hum with a band of air noise, about 2.4 s.
  const t0=ctx.currentTime;
  const osc=ctx.createOscillator();osc.type="sawtooth";osc.frequency.value=58;
  const f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=240;
  const g=ctx.createGain();
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(0.12*gain,t0+0.25);
  g.gain.setValueAtTime(0.12*gain,t0+1.9);g.gain.linearRampToValueAtTime(0,t0+2.4);
  osc.connect(f);f.connect(g);
  if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(master);}
  else g.connect(master);
  osc.start(t0);osc.stop(t0+2.5);
  burst({dur:2.2,freq:900,q:0.8,gain:0.05*gain,pan});
 };

 // --- Scene registration -----------------------------------------------------
 function register(scene){
  scenes.push(scene);
  const original=scene.view.sync.bind(scene.view);
  scene.view.sync=(day,t,visible=true,rate=0,sampledAt,automatic,...rest)=>{
   scene.sync={day,t,visible,rate,sampledAt:sampledAt??performance.now()};
   return original(day,t,visible,rate,sampledAt,automatic,...rest);
  };
  return scene.view;
 }
 function wrapMounts(){
  if(typeof LocalRailScene!=="undefined"&&!LocalRailScene.__railSound){
   const mount=LocalRailScene.mount;
   LocalRailScene.mount=(model,fleet,els,cfg)=>{
    const view=mount(model,fleet,els,cfg);
    return register({kind:"local",view,els,root:els.root,followEl:els.follow,zoomEl:els.zoom,
     states:(day,t)=>(model.sceneFrame?model.sceneFrame(t,day):model.frame(t,day))||[]});
   };
   LocalRailScene.__railSound=true;
  }
  for(const [name] of [["Metro1View"],["Metro2View"]]){
   const holder=window[name]||(typeof Metro1View!=="undefined"&&name==="Metro1View"?Metro1View:
    typeof Metro2View!=="undefined"&&name==="Metro2View"?Metro2View:null);
   if(holder&&!holder.__railSound){
    const mount=holder.mount;
    holder.mount=(engine,els,...rest)=>{
     const view=mount(engine,els,...rest);
     return register({kind:"metro",view,els,root:els.root,followEl:els.follow,zoomEl:els.zoom,
      states:(day,t)=>engine.frame(day,t)||[]});
    };
    holder.__railSound=true;
   }
  }
  if(typeof RailDiorama!=="undefined"&&!RailDiorama.__railSound){
   const create=RailDiorama.create;
   RailDiorama.create=(engine,data,element,selection,zoom,readout,camera,position,positionLabel,positionPanel,jump,follow,kmInput)=>{
    const view=create(engine,data,element,selection,zoom,readout,camera,position,positionLabel,positionPanel,jump,follow,kmInput);
    return register({kind:"diorama",view,root:element,followEl:follow,zoomEl:zoom,
     states:(day,t)=>engine.frame(day,t)||[]});
   };
   RailDiorama.__railSound=true;
  }
 }

 // --- Per-tick update ----------------------------------------------------------
 function audibleStates(scene,day,t){
  let states=[];
  try{states=scene.states(day,t)||[];}catch{states=[];}
  const viewport=scene.view.sceneViewport?scene.view.sceneViewport():null;
  const zoom=viewport?.zoom||Number(scene.zoomEl?.value)||1;
  const follow=scene.followEl?.value||"";
  const rootRect=scene.root?.getBoundingClientRect?.();
  return states.filter(s=>s&&s.unit&&Array.isArray(s.p)).map(s=>{
   let distNorm=1.4,pan=0;
   if(viewport?.screen){
    try{
     // screen() returns projected scene units, not pixels: subtract the
     // camera centre and convert with the local metres-per-unit scale.
     const cx=viewport.x||0,cy=viewport.y||0;
     const centre=viewport.center||viewport.screen([cx,cy,0]);
     const [sx,sy]=viewport.screen(s.p);
     const [ux,uy]=viewport.screen([cx+10,cy,0]);
     const unitsPerMeter=Math.max(Math.hypot(ux-centre[0],uy-centre[1])/10,1e-6);
     const offsetMeters=Math.hypot(sx-centre[0],sy-centre[1])/unitsPerMeter;
     const visibleHalf=Math.max(60,((viewport.width||460)/zoom)/2);
     distNorm=offsetMeters/visibleHalf;
     pan=clamp((sx-centre[0])/(visibleHalf*unitsPerMeter),-0.85,0.85);
    }catch{/* keep defaults */}
   }else if(rootRect&&rootRect.width>0){
    const car=scene.root.querySelector(`[data-unit="${CSS.escape(s.unit)}"]`);
    if(car){
     const r=car.getBoundingClientRect();
     const cx=r.left+r.width/2,cy=r.top+r.height/2;
     distNorm=Math.hypot((cx-(rootRect.left+rootRect.width/2))/(rootRect.width/2),
      (cy-(rootRect.top+rootRect.height/2))/(rootRect.height/2));
     pan=clamp((cx-(rootRect.left+rootRect.width/2))/(rootRect.width/2),-0.85,0.85);
    }
   }
   let gain=distanceGain(distNorm,zoom);
   if(!viewport)gain*=0.35; // overview/branch: camera is far away
   if(follow&&s.unit===follow)gain=Math.min(1.15,gain*1.5+0.25);
   return {state:s,gain,pan,distNorm,zoom,follow:s.unit===follow};
  }).filter(a=>a.gain>0.035).sort((a,b)=>b.gain-a.gain);
 }
 function update(){
  if(!enabled||!ctx)return;
  if(document.hidden){for(const v of voices)ramp(v.out.gain,0,0.05);return;}
  const scene=[...scenes].reverse().find(s=>s.sync?.visible);
  if(!scene){for(const v of voices)ramp(v.out.gain,0,0.08);lastDebug={voices:[],events:eventLog.slice(-30)};return;}
  const {day,t,rate,sampledAt}=scene.sync;
  const simT=t+(rate>0?rate*(performance.now()-sampledAt)/1000:0);
  const audible=audibleStates(scene,day,simT);
  const chosen=audible.slice(0,3);
  const now=performance.now();
  // Events and joint clicks for every audible train, not only voiced ones.
  audible.forEach((a,rank)=>{const near=rank<4;
   const s=a.state,prev=tracked.get(s.unit);
   const kmh=s.speed||0;
   const accel=s.accel!==undefined?s.accel:(prev&&rate>0?(kmh-prev.kmh)/3.6/Math.max((now-prev.at)/1000*rate,0.05):0);
   a.kmh=kmh;a.accel=accel;
   if(prev&&rate>0){
    const traveled=Math.hypot(s.p[0]-prev.p[0],(s.p[1]||0)-(prev.p[1]||0));
    a.jointAcc=(prev.jointAcc||0)+(kmh>2?traveled:0);
    if(a.jointAcc>=25){
     const clicks=Math.min(4,Math.floor(a.jointAcc/25));
     a.jointAcc%=25;
     if(near&&a.gain>0.08)playJoint(a.gain*(0.8+0.15*clicks),a.pan,kmh);
     logEvent("joint",s.unit,{kmh:Math.round(kmh),gain:+a.gain.toFixed(3)});
    }
    const wasStopped=prev.kmh<0.5,stopped=kmh<0.5;
    if(!wasStopped&&stopped&&s.station){
     if(near)playChime(a.gain,a.pan);logEvent("chime",s.unit,{station:s.station,gain:+a.gain.toFixed(3)});
     if(near)setTimeout(()=>{if(enabled)playDoor(a.gain,a.pan,false);},1400);
     logEvent("door-open",s.unit,{station:s.station});
     if(near)playCoupler(a.gain*0.8,a.pan);logEvent("coupler-stop",s.unit);
    }
    if(wasStopped&&!stopped&&prev.station){
     if(near)playDoor(a.gain,a.pan,true);logEvent("door-close",s.unit,{station:prev.station});
     if(near)playBrakeRelease(a.gain,a.pan);logEvent("brake-release",s.unit);
     if(near)playCoupler(a.gain,a.pan);logEvent("coupler-start",s.unit);
    }
    if(Math.sign(accel)!==Math.sign(prev.accel||0)&&Math.abs(accel)>0.25&&kmh>3){
     if(near)playCoupler(a.gain*0.55,a.pan);logEvent("coupler-accel",s.unit,{accel:+accel.toFixed(2)});
    }
   }
   if(kmh<0.5&&s.station&&rate>0){
    const lastComp=prev?.lastCompressor||0;
    if(now-lastComp>17000&&a.gain>0.07){
     if(near)playCompressor(a.gain,a.pan);logEvent("compressor",s.unit,{station:s.station});
     a.lastCompressor=now;
    }else a.lastCompressor=lastComp;
   }
   tracked.set(s.unit,{kmh,p:s.p,station:s.station||null,accel,at:now,
    jointAcc:a.jointAcc||0,lastCompressor:a.lastCompressor||prev?.lastCompressor||0});
  });
  // Continuous voices for the nearest trains.
  while(voices.length<Math.min(3,chosen.length))voices.push(makeVoice());
  voices.forEach((voice,i)=>{
   const a=chosen[i];
   if(!a||rate<=0){voice.unit=null;ramp(voice.out.gain,0,0.08);return;}
   const kmh=a.kmh??a.state.speed??0,accel=a.accel??a.state.accel??0;
   voice.unit=a.state.unit;
   const freq=motorFreq(kmh);
   for(const {osc,mult} of voice.motorOsc)ramp(osc.frequency,freq*mult,0.12);
   ramp(voice.motorGain.gain,0.16*motorEffort(accel,kmh),0.15);
   ramp(voice.rollGain.gain,0.5*clamp(kmh/85,0,1.15),0.12);
   ramp(voice.rollFilter.frequency,300+clamp(kmh,0,140)*7,0.15);
   ramp(voice.windGain.gain,0.16*Math.pow(clamp((kmh-45)/75,0,1),1.6),0.2);
   const braking=accel<-0.08&&kmh>2.5&&kmh<45;
   ramp(voice.brakeGain.gain,braking?0.055*clamp(1-kmh/50,0.25,1):0,0.1);
   if(braking)ramp(voice.brakeFilter.frequency,2100+kmh*28,0.15);
   ramp(voice.filter.frequency,lowpassFor(a.gain),0.12);
   if(voice.pan)ramp(voice.pan.pan,a.pan,0.12);
   ramp(voice.out.gain,a.gain,0.1);
  });
  lastDebug={
   scene:scene.kind,simT:Math.round(simT),rate,
   voices:chosen.map(a=>({unit:a.state.unit,kmh:Math.round(a.kmh??a.state.speed??0),
    accel:+(a.accel??0).toFixed(2),gain:+a.gain.toFixed(3),pan:+a.pan.toFixed(2),
    distNorm:+a.distNorm.toFixed(2),zoom:a.zoom,station:a.state.station||null,
    motorHz:Math.round(motorFreq(a.kmh??a.state.speed??0))})),
   events:eventLog.slice(-30)
  };
 }

 // --- Toggle UI ----------------------------------------------------------------
 const buttons=[];
 function refreshButtons(){
  for(const b of buttons){
   b.textContent=enabled?"SE オン":"SE オフ";
   b.setAttribute("aria-pressed",String(enabled));
   b.classList.toggle("rail-sound-on",enabled);
  }
 }
 function setEnabled(next){
  enabled=!!next;
  if(enabled){
   if(!ensureContext()){enabled=false;refreshButtons();return false;}
   ctx.resume?.();
   tracked.clear();
   if(!timer)timer=setInterval(update,90);
   update();
  }else{
   if(timer){clearInterval(timer);timer=null;}
   for(const v of voices)ramp(v.out.gain,0,0.03);
   tracked.clear();
  }
  refreshButtons();
  logEvent(enabled?"se-on":"se-off","");
  return enabled;
 }
 function installButtons(){
  const toolbars=document.querySelectorAll(".op-diorama-toolbar .op-controls");
  toolbars.forEach(bar=>{
   if(bar.querySelector(".rail-sound-toggle"))return;
   const b=document.createElement("button");
   b.type="button";b.className="rail-sound-toggle";
   b.setAttribute("aria-label","鉄道情景の効果音");
   b.addEventListener("click",()=>setEnabled(!enabled));
   bar.appendChild(b);buttons.push(b);
  });
  refreshButtons();
 }
 document.addEventListener("visibilitychange",()=>{
  if(!ctx)return;
  if(document.hidden)ctx.suspend?.();
  else if(enabled)ctx.resume?.();
 });
 wrapMounts();
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",installButtons);
 else installButtons();
 return {...helpers,setEnabled,toggle:()=>setEnabled(!enabled),
  get enabled(){return enabled;},
  debug:()=>JSON.parse(JSON.stringify(lastDebug)),
  sceneCount:()=>scenes.length};
})();
if(typeof module!=="undefined")module.exports=RailSound;
