
"use strict";
const $=id=>document.getElementById(id), {lines,ST,BT}=RailNetwork;
const trains=RailNetwork.buildTimetable(RailTimetable), types={local:"普通",rapid:"急行",semi:"区間特急",limited:"特急",intl:"国際特急",airport:"空港急行",brt:"BRT",freight:"貨物"};
const canonical=n=>({"ナラター":"イラー中央","マラゼイ":"アーケイ中央"}[n]||n);
const fmt=(n,day=false)=>{n=Math.floor(n+1e-7);const d=Math.floor(n/1440);return (day&&d?"翌"+(d>1?d+"日 ":""):"")+String(Math.floor((n%1440)/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")};
const now=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()+(d.getSeconds()+d.getMilliseconds()/1000)/60};
const readTime=v=>{const [h,m]=v.split(":").map(Number);return h*60+m};
const metro=l=>l.startsWith("地下鉄");
const title=t=>t.line+" "+types[t.type]+(t.name&&t.name!==t.line?" "+t.name:"");
const terminal=t=>t.events.at(-1).name;
const svg=(tag,attrs={},txt="")=>{const node=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);if(txt)node.textContent=txt;return node};
const map=$("map");
const lcd=RailLCD.mount($("trainLCD"),lines);
const departureBoard=RailDepartureBoard.mount($("stationBoard"),trains,lines,t=>actualTrain(t));
let mode="rail",selectedStation=null,selectedTrain=null,following=false,minute=now(),last=performance.now(),paused=false,view={x:0,y:0,w:1428,h:1005},bounds={w:1428,h:1005};
let stationsGroup,trainsGroup,stationNodes=new Map(),trainNodes=new Map();
let operationDay=0,operationLastMinute=null,operationEngine=null,operationView=null,metroDay=0,metroEngine=null,metroView=null,metroDispatch={},metro1Engine=null,metro1View=null,metro1Day=0,railDay=0,railCoordination=null,radeikiView=null,havareikiView=null,yashaanView=null,darfleyView=null,borderView=null,borderModel=null,borderReturn=null,kirtView=null,kirtModel=null,kmrtView=null,kmrtModel=null,coastView=null,coastModel=null,seranView=null,seranModel=null,havareikiFleet=null,selectedReturn=false,selectedDetail=null;
try {
 if(typeof RailOperation!=="undefined"&&typeof RailOperationData!=="undefined"&&typeof RailOperationView!=="undefined"&&typeof RailDispatch!=="undefined"){
  const scheduled=RailOperation.create(RailOperationData),engine=RailDispatch.create(scheduled,RailOperationData),tt=trains.filter(t=>t.line==="ツァパ線");
  if(tt.length!==18||engine.days.some(d=>d.trips.length!==tt.length||tt.some(t=>{const p=d.tripMap.get(t.id);return !p||JSON.stringify(p.events.map(e=>[e.station,e.arr_min,e.dep_min]))!==JSON.stringify(t.events.map(e=>[e.code,e.arr,e.dep]));})))throw Error("詳細運行のダイヤが現行ダイヤと一致しません");
  engine.setDelay(0);operationEngine=engine;
  operationView=RailOperationView.mount(engine,d=>{operationDay=d;clearSelection();operationView.reset();infoKey="";tick(false)},()=>{if(mode!=="rail")return;$("line").value="ツァパ線";$("line").onchange();$("railOperation").scrollIntoView({block:"start"});},()=>{clearSelection();operationView.reset();infoKey="";tick(false)});
 }
}catch(error){operationEngine=null;operationView=null;console.error("ツァパ線詳細運行:",error);}

try{if(typeof Metro2Operation!=="undefined"&&typeof Metro2Design!=="undefined"&&typeof Metro2View!=="undefined"){metroEngine=Metro2Operation.create(Metro2Design,trains);for(const [key,seconds] of [["delay3",180],["delay5",300]])Object.defineProperty(metroDispatch,key,{enumerable:true,get(){const v=Metro2Operation.create(Metro2Design,trains,{incident:{tripId:"metro2-down-420",station:"M2-0",seconds}});Object.defineProperty(metroDispatch,key,{value:v,enumerable:true});return v}});const transfer=typeof Metro2Transfer!=="undefined"&&typeof KLVL16Design!=="undefined"?Metro2Transfer.create(metroEngine,KLVL16Design,trains):null;if(transfer)Object.defineProperty(transfer,"delayed",{enumerable:true,get(){const v=Metro2Transfer.create(metroEngine,KLVL16Design,trains,{closureSeconds:180});Object.defineProperty(transfer,"delayed",{value:v,enumerable:true});return v}});metroView=Metro2View.mount(metroEngine,Object.fromEntries(["panel","day","place","follow","position","km","zoom","camera","jump","root","caption","location","blocks","rows","status","scenario","authority","energy"].map(k=>[k,$("metro2"+k[0].toUpperCase()+k.slice(1))])),d=>{metroDay=d;clearSelection();infoKey="";tick(false)},()=>{if(mode!=="metro")return;$("line").value="地下鉄2号線";$("line").onchange();$("metro2Panel").scrollIntoView({block:"start"})},transfer,(enabled,delayed)=>{clearSelection();infoKey="";if(enabled||delayed){$("mode").value="manual";$("manual").disabled=false;$("manual").value=enabled?"01:00":"07:00";minute=enabled?60:420;paused=true;$("pause").textContent="再開";}tick(false)},metroDispatch);}}catch(error){metroEngine=null;metroView=null;console.error("地下鉄2号線:",error)}

try{if(typeof Metro1Operation!=="undefined"&&typeof Metro1Design!=="undefined"&&typeof Metro1View!=="undefined"){metro1Engine=Metro1Operation.create(Metro1Design,trains);let mainline=typeof Metro1Mainline!=="undefined"&&typeof KLV9Design!=="undefined"?Metro1Mainline.createCorridor(metro1Engine,KLV9Design,trains):null;if(mainline&&typeof HavareikiFleet!=="undefined"){const fleet=havareikiFleet=HavareikiFleet.create(trains,mainline),borderLocals={};if(typeof MaridiaDepotService!=="undefined")mainline.depotService=MaridiaDepotService.create(metro1Engine,mainline,fleet,KLV9Design);if(typeof TriportDepotService!=="undefined")mainline.triportService=TriportDepotService.create(metro1Engine,mainline,fleet,KLV9Design);mainline=HavareikiFleet.attach(mainline,fleet);if(typeof YashaanDepot!=="undefined"&&typeof YashaanView!=="undefined"){try{const ret=borderReturn=HavareikiDepot.create(trains,fleet,KLV9Design).returnRun;yashaanView=YashaanView.mount(borderLocals["34"]=YashaanDepot.create(fleet,KLV9Design,ret),fleet,{panel:$("yashaanPanel"),root:$("yashaanRoot"),place:$("yashaanPlace"),follow:$("yashaanFollow"),rows:$("yashaanRows"),status:$("yashaanStatus"),camera:$("yashaanCamera"),zoom:$("yashaanZoom"),position:$("yashaanPosition"),km:$("yashaanKm"),location:$("yashaanLocation"),caption:$("yashaanCaption"),jump:$("yashaanJump")});}catch(error){console.error("ヤシャーン:",error)}}if(typeof DarfleyDepot!=="undefined"&&typeof DarfleyView!=="undefined"){try{const ret=borderReturn|| (borderReturn=HavareikiDepot.create(trains,fleet,KLV9Design).returnRun);darfleyView=DarfleyView.mount(borderLocals.D0=DarfleyDepot.create(trains,fleet,KLV9Design,ret),fleet,Object.fromEntries(["panel","root","place","follow","rows","status","camera","zoom","position","km","location","caption","jump"].map(k=>[k,$("darfley"+k[0].toUpperCase()+k.slice(1))])));}catch(error){console.error("ダーフレイ:",error)}}if(typeof HavareikiGeometry!=="undefined"&&typeof HavareikiView!=="undefined"){try{havareikiView=HavareikiView.mount(borderLocals["30"]=HavareikiApproaches.extend(HavareikiGeometry.create(HavareikiDepot.create(trains,fleet,KLV9Design),fleet,KLV9Design),fleet,KLV9Design),fleet,{panel:$("havareikiPanel"),root:$("havareikiRoot"),place:$("havareikiPlace"),follow:$("havareikiFollow"),rows:$("havareikiRows"),status:$("havareikiStatus"),camera:$("havareikiCamera"),zoom:$("havareikiZoom"),position:$("havareikiPosition"),km:$("havareikiKm"),location:$("havareikiLocation"),caption:$("havareikiCaption"),jump:$("havareikiJump")});}catch(error){console.error("ハヴァレイキ:",error)}}let radeikiModel=null;if(typeof RadeikiDepot!=="undefined"&&typeof RadeikiView!=="undefined"){try{radeikiModel=RadeikiApproaches.extend(RadeikiDepot.create(trains,fleet,KLV9Design),fleet,KLV9Design);radeikiView=RadeikiView.mount(radeikiModel,fleet,{panel:$("radeikiPanel"),root:$("radeikiRoot"),place:$("radeikiPlace"),follow:$("radeikiFollow"),rows:$("radeikiRows"),status:$("radeikiStatus"),camera:$("radeikiCamera"),zoom:$("radeikiZoom"),position:$("radeikiPosition"),km:$("radeikiKm"),location:$("radeikiLocation"),caption:$("radeikiCaption"),jump:$("radeikiJump")});}catch(error){console.error("ラデイキ:",error)}}if(typeof BorderCorridor!=="undefined"&&typeof BorderCorridorView!=="undefined"&&Object.keys(borderLocals).length===3){try{borderModel=BorderCorridor.create(RailNetwork,trains,fleet,KLV9Design,borderLocals,borderReturn);if(typeof EastControl!=="undefined")borderModel.control=EastControl.create(borderModel,KLV9Design);if(radeikiModel&&typeof MountainCorridor!=="undefined"&&typeof MountainControl!=="undefined"){try{const extended=MountainCorridor.extend(borderModel,radeikiModel,RailNetwork,trains,fleet,KLV9Design);if(borderModel.control)extended.control=MountainControl.extend(borderModel.control,extended,KLV9Design);borderModel=extended}catch(error){console.error("山岳区間連続情景:",error)}}if(radeikiModel&&borderModel.west&&typeof CentralCorridor!=="undefined"&&typeof CentralControl!=="undefined"){try{const central=CentralCorridor.extend(borderModel,radeikiModel,RailNetwork,trains,fleet,KLV9Design,mainline,metro1Engine);central.control=CentralControl.extend(borderModel.control,central,KLV9Design);borderModel=central}catch(error){console.error("中部区間連続情景:",error)}}if(borderModel.central&&typeof UrbanCorridor!=="undefined"){try{borderModel=UrbanCorridor.extend(borderModel,RailNetwork,trains,fleet,mainline,metro1Engine)}catch(error){console.error("都市圏連続情景:",error)}}if(borderModel.central&&borderModel.west&&typeof HavareikiFreight!=="undefined"&&typeof KLVL16Design!=="undefined"){try{borderModel=HavareikiFreight.extend(borderModel,KLVL16Design)}catch(error){console.error("貨物駅・機関区:",error)}}if(borderModel.central&&borderModel.west&&typeof HavareikiMaintenance!=="undefined"&&typeof KLVL16Design!=="undefined"){try{borderModel=HavareikiMaintenance.extend(borderModel,KLVL16Design)}catch(error){console.error("保線基地:",error)}}if(borderModel.urban&&typeof HavareikiControl!=="undefined"&&typeof HavareikiScenery!=="undefined"){try{borderModel=HavareikiScenery.extend(HavareikiControl.extend(borderModel,mainline,metro1Engine,KLV9Design,radeikiModel));if(typeof HavareikiPower!=="undefined")borderModel=HavareikiPower.extend(borderModel,KLV9Design);if(typeof HavareikiDispatch!=="undefined")borderModel=HavareikiDispatch.extend(borderModel,fleet,KLV9Design);if(typeof HavareikiTimetableDispatch!=="undefined")borderModel=HavareikiTimetableDispatch.extend(borderModel,fleet,KLV9Design,trains)}catch(error){console.error("全線信号・景観:",error)}}const els=Object.fromEntries(["panel","root","place","follow","rows","status","camera","zoom","position","km","location","caption","jump"].map(k=>[k,$("border"+k[0].toUpperCase()+k.slice(1))]));borderView=BorderCorridorView.mount(borderModel,fleet,els)}catch(error){console.error("国境方面連続情景:",error)}}}const daleyTransfer=typeof Metro1Transfer!=="undefined"&&typeof KLVL16Design!=="undefined"?Metro1Transfer.create(metro1Engine,KLVL16Design,trains):null;if(daleyTransfer){daleyTransfer.depot=Metro1Transfer.createDepot(metro1Engine,KLVL16Design,trains);if(typeof Metro1Workshop!=="undefined"&&typeof KLV9Design!=="undefined")daleyTransfer.workshop=Metro1Workshop.create(metro1Engine,KLV9Design,KLVL16Design,trains)}let triportFreight=null;if(typeof TriportFreight!=="undefined"&&typeof HavareikiFreight!=="undefined"&&typeof KLVL16Design!=="undefined"&&metro1Engine.nodes.has("HTP-center")){try{triportFreight=TriportFreight.create(metro1Engine,HavareikiFreight.designs(KLVL16Design))}catch(error){console.error("トライポート貨物:",error)}}let maintenance=[];if(typeof HavareikiMaintenance!=="undefined"&&typeof KLVL16Design!=="undefined"){try{maintenance=[HavareikiMaintenance.triport(triportFreight,KLVL16Design),HavareikiMaintenance.detail(metro1Engine,borderModel)].filter(Boolean)}catch(error){console.error("詳細保線基地:",error)}}if(borderModel&&triportFreight){const datum=metro1Engine.nodes.get("MD-station"),base=borderModel.spec.chainageKm*1000,p=q=>[metro1Engine.mainlineX(q[0])-base,q[1]-datum[1]],source=[triportFreight,...maintenance.filter(q=>q.land)];borderModel.portDiagram=source.map(q=>({equipment:(q.equipment||[]).map(e=>{const a=p([e.x,e.y]);return {...e,x:a[0],y:a[1]}}),tracks:q.tracks.map(t=>({...t,points:t.points.map(p)})),stock:q.stock.map(s=>({...s,p:p(s.p),cars:s.cars.map(c=>({...c,p:p(c.p)}))})),signals:(q.signals||[]).map(s=>{const a=p(s.p);return {...s,x:a[0],y:a[1],locked:true}})}))}metro1View=Metro1View.mount(metro1Engine,Object.fromEntries(["panel","day","place","follow","position","km","zoom","camera","jump","root","caption","location","blocks","rows","status","mainline","scenario","transferStatus","fleetRows"].map(k=>[k,$("metro1"+k[0].toUpperCase()+k.slice(1))])),d=>{setTrunkDay(d);clearSelection();infoKey="";tick(false)},()=>{if(mode!=="metro")return;$("line").value="地下鉄1号線";$("line").onchange();$("metro1Panel").scrollIntoView({block:"start"})},mainline,daleyTransfer,enabled=>{clearSelection();infoKey="";if(enabled){$("mode").value="manual";$("manual").disabled=false;$("manual").value="01:00";minute=60;paused=true;$("pause").textContent="再開"}tick(false)},triportFreight,maintenance);}}catch(error){metro1Engine=null;metro1View=null;console.error("地下鉄1号線:",error)}
function initKirt(){try{if(typeof KirtCorridor!=="undefined"&&typeof KirtControl!=="undefined"&&typeof KirtDispatch!=="undefined"&&typeof KirtView!=="undefined"&&typeof LRP20000Design!=="undefined"&&havareikiFleet){kirtModel=KirtCorridor.create(RailNetwork,trains,havareikiFleet,KLV9Design,LRP20000Design);const kirtControl=KirtControl.create(kirtModel);KirtDispatch.create(kirtModel,kirtControl);kirtModel.dispatch.setScenario("normal");kirtView=KirtView.mount(kirtModel,havareikiFleet,Object.fromEntries(["panel","root","place","follow","rows","status","camera","zoom","position","km","location","caption","jump"].map(k=>[k,$("kirt"+k[0].toUpperCase()+k.slice(1))])));}}catch(error){kirtModel=null;kirtView=null;reportRailInitError("KIRT旅客短絡線",error)}}
// One urban detailed view from either map or the full-line camera.
const sharedUrban=metro1View&&borderView?StationScene.sharedUrban(metro1Engine,borderModel,trains):null;
const sharedArkei=metroView&&borderView?StationScene.sharedArkei(metroEngine,borderModel,KLV9Design):null;
const hvBlocks=borderModel?.control?.snapshot&&typeof HavareikiBlockView!=="undefined"?HavareikiBlockView.mount(document,borderModel,$("hvBlockView"),$("hvBlockSummary")):null;
const hvBattery=borderModel&&typeof HavareikiBattery!=="undefined"&&typeof KLVL16Design!=="undefined"?HavareikiBattery.create(borderModel,KLVL16Design,borderModel.portDiagram||[]):null;
const hvRoute=(()=>{if(!borderModel?.control?.snapshot||typeof HavareikiRouteView==="undefined")return null;return HavareikiRouteView.mount(document,borderModel,$("hvRouteView"),$("hvRouteSummary"),borderModel.portDiagram||[])})();
function initKmrt(){try{if(typeof KmrtCorridor!=="undefined"&&typeof KmrtControl!=="undefined"&&typeof KmrtDispatch!=="undefined"&&typeof KmrtView!=="undefined"&&typeof KLVF12Design!=="undefined"&&kirtModel){kmrtModel=KmrtCorridor.create(RailNetwork,trains,kirtModel,KLV9Design,KLVF12Design);const kmrtControl=KmrtControl.create(kmrtModel);KmrtDispatch.create(kmrtModel,kmrtControl,kirtModel);kmrtModel.dispatch.setScenario("normal");kirtModel.setCoupledProvider(kmrtModel.coupledCarsForKirt);kmrtView=KmrtView.mount(kmrtModel,havareikiFleet,Object.fromEntries(["panel","root","place","follow","rows","status","camera","zoom","position","km","location","caption","jump"].map(k=>[k,$("kmrt"+k[0].toUpperCase()+k.slice(1))])));}}catch(error){kmrtModel=null;kmrtView=null;reportRailInitError("KMRTゴネイキ線",error)}}
function initCoast(){try{if(typeof CoastCorridor!=="undefined"&&typeof CoastControl!=="undefined"&&typeof CoastDispatch!=="undefined"&&typeof CoastView!=="undefined"&&typeof KLV7Design!=="undefined"&&kirtModel){coastModel=CoastCorridor.create(RailNetwork,trains,kirtModel,KLV9Design,KLV7Design);const coastControl=CoastControl.create(coastModel);CoastDispatch.create(coastModel,coastControl,kirtModel);coastModel.dispatch.setScenario("normal");coastView=CoastView.mount(coastModel,havareikiFleet,Object.fromEntries(["panel","root","place","follow","rows","status","camera","zoom","position","km","location","caption","jump"].map(k=>[k,$("coast"+k[0].toUpperCase()+k.slice(1))])));}}catch(error){coastModel=null;coastView=null;reportRailInitError("湾岸線",error)}}
function initSeran(){try{if(typeof SeranCorridor!=="undefined"&&typeof SeranControl!=="undefined"&&typeof SeranDispatch!=="undefined"&&typeof SeranView!=="undefined"&&typeof KLV9Design!=="undefined"){seranModel=SeranCorridor.create(RailNetwork,trains,KLV9Design);const seranControl=SeranControl.create(seranModel);SeranDispatch.create(seranModel,seranControl);seranModel.dispatch.setScenario("normal");seranView=SeranView.mount(seranModel,havareikiFleet,Object.fromEntries(["panel","root","place","follow","rows","status","camera","zoom","position","km","location","caption","jump"].map(k=>[k,$("seran"+k[0].toUpperCase()+k.slice(1))])));}}catch(error){seranModel=null;seranView=null;reportRailInitError("セラン線",error)}}
function reportRailInitError(name,error){
 console.error(name+":",error);
 const el=$("railInitStatus");
 if(el){el.hidden=false;el.textContent=(el.textContent?el.textContent+"／":"")+
  name+"の詳細表示を読み込めませんでした（"+(error?.message||error)+"）。他の路線は利用できます。";}
}

// One shared operating-day counter for every system.  The branch lines
// close their formation cycles in 36 days (coast; KIRT 4, KMRT 6 and
// Seran 2 all divide 36) while Havareiki/metro-1 close in 26, and
// Alinar formations are the same physical units on both sides, so the
// counter runs over lcm(36,26)=468 days: branch models receive the
// full counter (their unitFor reduces modulo each cycle, Alinar via
// the fleet's modulo 26) and metro1Day is counter mod 26.  Independent
// counters would break Alinar formation continuity at Ira.
const RAIL_CYCLE_DAYS=468;
function setRailDay(day){
 railDay=((day%RAIL_CYCLE_DAYS)+RAIL_CYCLE_DAYS)%RAIL_CYCLE_DAYS;
 metro1Day=railDay%(metro1Engine?.cycleDays||26);
 syncRailDaySelects();
}
function setTrunkDay(day){
 // Keep the branch cycle position when parity allows (CRT), otherwise
 // move to the nearest counter value with the requested trunk day.
 let best=null;
 for(let d=0;d<RAIL_CYCLE_DAYS;d++){
  if(d%(metro1Engine?.cycleDays||26)!==day)continue;
  const score=(d%36===railDay%36?0:1000)+Math.min(Math.abs(d-railDay),RAIL_CYCLE_DAYS-Math.abs(d-railDay));
  if(best===null||score<best.score)best={d,score};
 }
 setRailDay(best.d);
}
function syncRailDaySelects(){
 for(const r of ["kirt","kmrt","coast","seran"]){const d=$(r+"DispatchDay");if(d)d.value=String(railDay)}
 const hv=$("hvDispatchDay");if(hv)hv.value=String(metro1Day);
 const m1=$("metro1Day");if(m1)m1.value=String(metro1Day);
}
// Dispatch status text for every branch line, updated on apply so a
// panel that is not selected (or a line only reached by propagated
// delay) never keeps a stale "通常運転" label.
function updateRailDispatchStatuses(){
 const notes={kirt:"閉塞・待避線・編成循環を維持",kmrt:"閉塞・待避線・分割併結・編成循環を維持",
  coast:"閉塞・待避線・編成循環を維持",seran:"閉塞・待避線・編成循環を維持"};
 for(const [route,model] of Object.entries({kirt:kirtModel,kmrt:kmrtModel,coast:coastModel,seran:seranModel})){
  const el=$(route+"DispatchStatus");if(!el||!model?.dispatch?.summary)continue;
  const summary=model.dispatch.summary;
  el.textContent=summary.label+"：影響 "+summary.affected.length+"本・最大遅れ "+
   Math.ceil(summary.maxDelay/60)+"分（"+notes[route]+"）";
 }
}
function initRailCoordination(){
// coordination and a shared operating-day selection.
try{
 const railModels={kirt:kirtModel,kmrt:kmrtModel,coast:coastModel,seran:seranModel,trunk:borderModel};
 if(typeof RailSharedPremises!=="undefined"){
  if(borderModel){
   const origin=borderModel.spec.chainageKm*1000;
   const x=code=>borderModel.stations.find(s=>s.code===code).x-origin;
   borderModel.allUnits=(borderModel.dispatch?.roster?.(0,0)||[]).map(s=>s.unit);
   borderModel.sharedPremises=[
    {code:"05",other:"coast",cx:x("05"),yDown:54,relDeg:117.3},
    {code:"05",other:"kirt",cx:x("05"),yDown:-51,relDeg:37},
    {code:"27",other:"seran",cx:x("27"),yDown:54,relDeg:-86.6}
   ];
  }
  sharedRail=RailSharedPremises.install(railModels,operationEngine,()=>operationDay);
  const alignments=Object.values(railModels).map(model=>model?.alignment).filter(Boolean);
  const surfaceOverview={
   traces:[...alignments.flatMap(a=>[...a.traces,...(a.east?[a.east]:[]),...(a.south?[a.south]:[])])],
   stations:Object.assign({},...alignments.map(a=>a.stationMap))
  };
  const tsapa=lines.find(line=>line.name==="ツァパ線")?.stations;
  if(tsapa){
   const points=tsapa.map(row=>[row[2],ST[row[2]]]).filter(([,point])=>point);
   surfaceOverview.traces.push(points.map(([,point])=>point));
   for(const [code,point] of points)surfaceOverview.stations[code]??=point;
  }
  for(const model of Object.values(railModels))if(model)model.surfaceOverview=surfaceOverview;
  for(const [key,view] of Object.entries({kirt:kirtView,kmrt:kmrtView,coast:coastView,seran:seranView}))
   view?.setSharedFocus(q=>transferSharedRail(key,key,q));
 }
 if(typeof RailCoordination!=="undefined")
  railCoordination=RailCoordination.create(railModels);
 const applyRail=(route,scenario,request={})=>{
  if(railCoordination)railCoordination.apply(route,scenario,request);
  else railModels[route].dispatch.setScenario(scenario,request);
  updateRailDispatchStatuses();
  if(typeof updateHvDispatch==="function")updateHvDispatch();
  infoKey="";tick(false);
 };
 for(const [route,model] of Object.entries(railModels)){
  const scenarioEl=$(route+"DispatchScenario"),dayEl=$(route+"DispatchDay"),
   customEl=$(route+"Custom"),holdEl=$(route+"StationHold"),
   statusEl=$(route+"DispatchStatus");
  if(!model){if(scenarioEl)scenarioEl.disabled=true;if(dayEl)dayEl.disabled=true;continue}
  if(scenarioEl)scenarioEl.disabled=false;if(dayEl)dayEl.disabled=false;
  const dispatch=model.dispatch;
  for(const id of ["CustomTrain1","CustomTrain2"]){
   const el=$(route+id);
   if(el)el.replaceChildren(new Option(id.endsWith("1")?"列車を選択":"指定なし",""),
    ...dispatch.tripOptions().map(o=>new Option(o.label,o.id)));
  }
  const holdStop=$(route+"StationHoldStop");
  if(holdStop)holdStop.replaceChildren(...dispatch.stationOptions()
   .map(o=>new Option(o.label,o.tripId+"|"+o.code)));
  if(dayEl){
   dayEl.replaceChildren(...Array.from({length:RAIL_CYCLE_DAYS},(_,i)=>
    new Option("第"+(i+1)+"日（4路線第"+(i%36+1)+"日・幹線第"+(i%26+1)+"日）",String(i))));
   dayEl.value=String(railDay);
   dayEl.addEventListener("change",()=>{
    setRailDay(Number(dayEl.value));
    clearSelection();infoKey="";tick(false);
   });
  }
  if(scenarioEl)scenarioEl.addEventListener("change",()=>{
   const value=scenarioEl.value;
   if(customEl)customEl.hidden=value!=="custom";
   if(holdEl)holdEl.hidden=value!=="stationHold";
   if(value==="custom"||value==="stationHold")return;
   try{applyRail(route,value)}
   catch(error){if(statusEl)statusEl.textContent="運転整理を開始できませんでした："+error.message;console.error(error)}
  });
  const customApply=$(route+"CustomApply");
  if(customApply)customApply.addEventListener("click",()=>{
   try{
    const delays={};
    for(const n of [1,2]){
     const id=$(route+"CustomTrain"+n)?.value,
      minutes=Number($(route+"CustomDelay"+n)?.value);
     if(!id)continue;
     if(!Number.isFinite(minutes)||minutes<=0||minutes>60)
      throw Error("追加遅延は1〜60分で指定してください");
     if(delays[id]!==undefined)throw Error("異なる営業列車を指定してください");
     delays[id]=minutes*60;
    }
    if(!Object.keys(delays).length)throw Error("列車と追加遅延を指定してください");
    applyRail(route,"custom",{delays});
   }catch(error){if(statusEl)statusEl.textContent="運転整理を開始できませんでした："+error.message;console.error(error)}
  });
  const holdApply=$(route+"StationHoldApply");
  if(holdApply)holdApply.addEventListener("click",()=>{
   try{
    const [tripId,code]=($(route+"StationHoldStop")?.value||"").split("|"),
     minutes=Number($(route+"StationHoldMinutes")?.value);
    if(!tripId||!Number.isFinite(minutes)||minutes<=0||minutes>30)throw Error("停車延長は1〜30分で指定してください");
    applyRail(route,"stationHold",{holds:[{tripId,code,seconds:minutes*60}]});
   }catch(error){if(statusEl)statusEl.textContent="運転整理を開始できませんでした："+error.message;console.error(error)}
  });
 }
 updateRailDispatchStatuses();
}catch(error){reportRailInitError("4路線運転整理",error)}

}
let kirtBlocks=null,kmrtBlocks=null,coastBlocks=null,coastRoute=null,kmrtRoute=null,seranBlocks=null,seranRoute=null,kirtRoute=null;
function initRailBlockViews(){
kirtBlocks=typeof kirtModel!=="undefined"&&kirtModel?.control?.snapshot&&typeof HavareikiBlockView!=="undefined"?HavareikiBlockView.mount(document,kirtModel,$("kirtBlockView"),$("kirtBlockSummary"),{baseMeters:0,lengthKm:316.22,rowLabels:["下り","上り"],summaryPrefix:"KIRT閉塞"}):null;
kmrtBlocks=typeof kmrtModel!=="undefined"&&kmrtModel?.control?.snapshot&&typeof HavareikiBlockView!=="undefined"?HavareikiBlockView.mount(document,kmrtModel,$("kmrtBlockView"),$("kmrtBlockSummary"),{baseMeters:0,lengthKm:341.57,rowLabels:["下り","上り"],summaryPrefix:"KMRT閉塞"}):null;
coastBlocks=typeof coastModel!=="undefined"&&coastModel?.control?.snapshot&&typeof HavareikiBlockView!=="undefined"?HavareikiBlockView.mount(document,coastModel,$("coastBlockView"),$("coastBlockSummary"),{baseMeters:0,lengthKm:568.8,rowLabels:["下り","上り"],summaryPrefix:"湾岸線閉塞"}):null;
coastRoute=typeof coastModel!=="undefined"&&coastModel?.control?.snapshot&&typeof HavareikiRouteView!=="undefined"?HavareikiRouteView.mount(document,coastModel,$("coastRouteView"),$("coastRouteSummary"),[],{baseMeters:0,lengthKm:568.8,yardRowsId:"coastYardRows",lockRowsId:"coastYardLockRows"}):null;
kmrtRoute=typeof kmrtModel!=="undefined"&&kmrtModel?.control?.snapshot&&typeof HavareikiRouteView!=="undefined"?HavareikiRouteView.mount(document,kmrtModel,$("kmrtRouteView"),$("kmrtRouteSummary"),[],{baseMeters:0,lengthKm:341.57,yardRowsId:"kmrtYardRows",lockRowsId:"kmrtYardLockRows"}):null;
seranBlocks=typeof seranModel!=="undefined"&&seranModel?.control?.snapshot&&typeof HavareikiBlockView!=="undefined"?HavareikiBlockView.mount(document,seranModel,$("seranBlockView"),$("seranBlockSummary"),{baseMeters:0,lengthKm:237.02,rowLabels:["下り","上り"],summaryPrefix:"セラン線閉塞"}):null;
seranRoute=typeof seranModel!=="undefined"&&seranModel?.control?.snapshot&&typeof HavareikiRouteView!=="undefined"?HavareikiRouteView.mount(document,seranModel,$("seranRouteView"),$("seranRouteSummary"),[],{baseMeters:0,lengthKm:237.02,yardRowsId:"seranYardRows",lockRowsId:"seranYardLockRows"}):null;
kirtRoute=typeof kirtModel!=="undefined"&&kirtModel?.control?.snapshot&&typeof HavareikiRouteView!=="undefined"?HavareikiRouteView.mount(document,kirtModel,$("kirtRouteView"),$("kirtRouteSummary"),[],{baseMeters:0,lengthKm:316.22,yardRowsId:"kirtYardRows",lockRowsId:"kirtYardLockRows"}):null;
}
const branchRoute={"KIRT貨物短絡線":"kirt","KMRTゴネイキ線":"kmrt","湾岸線":"coast","セラン線":"seran"};
let sharedRouteNavigation=null;
function bindSharedRoute(code,route,host){
 const link=sharedRail?.stationRoutes[code]?.find(r=>r.host===host&&r.key===route);
 sharedRouteNavigation=link&&(branchRouteValues.has(route)||route==="trunk"||route==="tsapa")?{route,host,link}:null;
}
const branchRouteValues=new Set(Object.values(branchRoute));
// Enter the common scene on the straight overlap, with room to reverse
// direction before its 1750 m outbound handoff.
const sharedEntryDistance=1650;
let sharedSwitching=false,sharedPending=null;
function yilaLink(){return sharedRail?.stationRoutes["05"]?.find(r=>r.host==="coast"&&r.key==="trunk")}
function sharedApproach(route,x,y){
 if(!sharedRail)return null;
 let nearest=null;
 for(const [code,routes] of Object.entries(sharedRail.stationRoutes)){
  const host=StationScene.sharedStations[code];
  const link=routes.find(r=>r.host===host&&r.key===route);
  if(!link||route===host)continue;
  const distance=Math.abs(x-link.origin[0]);
  const lateral=route==="trunk"&&borderModel.urban&&x<borderModel.urban.seam?borderModel.urban.center(x):link.origin[1]+2.1;
  if(distance>(link.entryDistance??sharedEntryDistance)||Math.abs(y-lateral)>105||nearest&&nearest.distance<=distance)continue;
  nearest={code,host,link,distance};
 }
 return nearest;
}
function enterYilaFromDetail(q){
 const link=yilaLink();
 if(!link||sharedSwitching||selectedDetail!=="metro1"||q.unit&&!q.state)return false;
 const source=sharedUrban.toCommon(q.x,q.y);
 if(Math.abs(source[0]-link.origin[0])>link.entryDistance||Math.abs(source[1]-link.origin[1])>95)return false;
 const p=link.projection.point(source);
 const reference={width:q.width,point:([a,b])=>{
   const [x,y]=sharedUrban.toDetail(...sharedRail.inverse(link,a,b).p);
   return q.screen([x,y,metro1Engine.mainlineSurface(x)[2]]);
  },center:q.center,height:p[2],cameraHeight:q.unit?p[2]:0};
 return switchShared("metro1","coast",()=>{
  bindSharedRoute("05","trunk","coast");
  coastView.focus(p[0],p[1],q.unit,q.zoom,q.camera,reference);
 });
}
function leaveYilaToDetail(view,q,point,link){
 const [x,y]=sharedUrban.toDetail(...point);
 const {screen,center,zoom,camera,unit}=q;
 const reference=screen&&{width:q.width,point:([a,b])=>screen(link.projection.point(sharedUrban.toCommon(a,b))),
  center:center||screen([q.x,q.y,q.elevation||0])};
 return switchShared(view,"metro1",()=>{
  sharedRouteNavigation=null;metro1View.normal();
  metro1View.focus(x,y,unit,reference?zoom:zoom*(960/4.15)/(q.width||460),camera,reference);
 });
}
function transferSharedRail(from,view,state){
 if(!sharedRail||sharedSwitching||selectedDetail!==view)return false;
 const views={kirt:kirtView,kmrt:kmrtView,coast:coastView,seran:seranView,trunk:borderView};
 const {x,y,unit,camera,zoom,t,screen,width=460,elevation=0}=state;
 const routeView=key=>key==="trunk"?"border":key==="tsapa"?"rail":key;
 const transfer=(key,p,screenMap,code=null)=>switchShared(view,routeView(key),()=>{
  if(code)bindSharedRoute(code,from,key);
  else sharedRouteNavigation=null;
  if(key==="tsapa")operationView.focus(p[0],p[1],unit,zoom*operationView.location().width/width,camera,screenMap);
  else views[key].focus(p[0],p[1],unit,zoom,camera,screen&&{...screenMap,width});
 });
 const approach=sharedApproach(from,x,y);
 if(approach&&views[approach.host]&&(!unit||state.state||state.lastState)){
  const {host,link,code}=approach,p=link.projection.point([x,y]);
  const reference=screen&&{point:q=>screen(sharedRail.inverse(link,q[0],q[1]).p),
   center:state.center||screen([x,y,elevation]),height:p[2],cameraHeight:unit?p[2]:0};
  return transfer(host,p,reference,code);
 }
 if(!unit){
  const exit=sharedRail.exit(from,x,y);
  if(!exit)return false;
  if(sharedUrban&&exit.link===yilaLink())return leaveYilaToDetail(view,state,exit.p,exit.link);
  return transfer(exit.key,exit.p,screen&&{point:p=>screen(exit.link.projection.point(p)),center:state.center||screen([x,y,elevation])});
 }
 // Foreign stock is handed to the owner only while it is on the same
 // shared approach. A stabled unit or a later trip cannot pull the camera
 // to a distant scene when a train reaches its destination.
 const current=state.state||state.lastState;
 if(!current)return false;
 const links=Object.values(sharedRail.stationRoutes).flat().filter(r=>r.host===from);
 for(const link of links){
  const key=link.key;
  if(key!=="tsapa"&&!views[key])continue;
  const last=sharedRail.inverse(link,x,y);
  if(last.gap>65||Math.abs(last.p[0]-link.origin[0])>3550)continue;
  const direct=sharedRail.raw[key](t,key==="trunk"?metro1Day:key==="tsapa"?operationDay:railDay).find(s=>
   s.unit===unit&&s.tripId===current.tripId);
  if(!direct||Math.abs(direct.p[0]-last.p[0])>120||Math.abs(direct.p[1]-last.p[1])>14)continue;
  if(state.state&&(!state.state.sharedPremise||state.state.sharedPremise!==key||
     Math.abs(direct.p[0]-link.origin[0])<(link.exitDistance??1750)))continue;
  if(sharedUrban&&link===yilaLink())return leaveYilaToDetail(view,state,direct.p,link);
  return transfer(key,direct.p,screen&&{point:p=>screen(link.projection.point(p)),center:state.center||screen([x,y,elevation])});
 }
 return false;
}
function switchShared(from,to,action){
 if(selectedDetail!==from||sharedSwitching)return false;
 const request={from,to,action};sharedPending=request;
 queueMicrotask(()=>{if(sharedPending!==request||selectedDetail!==from)return;sharedPending=null;sharedSwitching=true;try{selectedDetail=to;action();tick(false)}finally{sharedSwitching=false}});
 return true;
}
function enterFromTsapa(){
 if(selectedDetail!=="rail"||!operationView?.location)return;
 const camera=operationView.location();
 if(camera.x>=0)transferSharedRail("tsapa","rail",{...camera,t:minute*60});
}
if(sharedUrban||sharedArkei){
 const byCode=new Map(borderModel.stations.map(s=>[s.code,s]));
 borderView.setSharedFocus(q=>{
  if(transferSharedRail("trunk","border",q))return true;
  if(!sharedRail?.stationRoutes["27"]&&sharedArkei?.owns(q.x)){const [x,y]=sharedArkei.toDetail(q.x,q.y);return switchShared("border","metro2",()=>{metroView.normal();if(q.place==="27"&&!q.unit)metroView.selectPlace("arkei");else metroView.focus(x,y,q.unit,Math.max(1,q.zoom*(960/4.15)/460),q.camera)})}
  if(!sharedUrban?.owns(q.x))return false;
  const [x,y]=sharedUrban.toDetail(q.x,q.y),place=sharedUrban.places[q.place];
  return switchShared("border","metro1",()=>{metro1View.normal();if(place&&!q.unit){metro1View.selectPlace(place,"mainline")}else {
   const reference=q.screen&&{width:q.width,point:p=>q.screen([...sharedUrban.toCommon(...p),q.elevation||0]),center:q.center};
   metro1View.focus(x,y,q.unit,reference?q.zoom:q.zoom*(960/4.15)/(q.width||460),q.camera,reference);
  }});
 });
 if(sharedUrban)metro1View.setShared({...sharedUrban,enter:enterYilaFromDetail,kmEnd:sharedUrban.end+Math.round(borderModel.spec.chainageKm*1000),
  leave:q=>switchShared("metro1","border",()=>{
   const reference=q.screen&&{width:q.width,point:p=>{
    const [x,y]=sharedUrban.toDetail(...p);
    return q.screen([x,y,sharedUrban.localZ(x)]);
   },center:q.center,cameraHeight:q.cameraHeight||0};
   borderView.focus(q.x,q.y,q.unit||"",reference?q.zoom:Math.min(8,q.zoom*460/(960/4.15)),q.camera,reference);
  }),
  openLine:code=>{if(code==="overview"||byCode.has(code))switchShared("metro1","border",()=>borderView.place(code))}
 },borderModel.stations.filter(s=>!sharedUrban.places[s.code]));
 if(sharedArkei)metroView.setShared({...sharedArkei,leave:q=>switchShared("metro2","border",()=>borderView.focus(q.x,q.y,q.unit||"",Math.min(8,q.zoom*460/(960/4.15)),q.camera)),openLine:code=>{if(code==="overview"||byCode.has(code))switchShared("metro2","border",()=>borderView.place(code))}},borderModel.stations);
}
function lineOptions(){const available=lines.filter(l=>metro(l.name)===(mode==="metro"));$("line").replaceChildren(new Option("全路線","all"),...available.map(l=>new Option(l.name,l.name)));$("tableLine").replaceChildren(...available.map(l=>new Option(l.name,l.name)));renderTable();}
function activeLine(l){return $("line").value==="all"||$("line").value===l}
function visible(t){return metro(t.line)===(mode==="metro")&&t.lines.some(activeLine)}
function fit(){view={x:0,y:0,w:bounds.w,h:bounds.h};applyView()}
function applyView(){view.x=Math.min(bounds.w-view.w,Math.max(0,view.x));view.y=Math.min(bounds.h-view.h,Math.max(0,view.y));map.setAttribute("viewBox",[view.x,view.y,view.w,view.h].join(" "))}
function zoom(f,x=view.x+view.w/2,y=view.y+view.h/2){const w=Math.max(bounds.w/8,Math.min(bounds.w,view.w*f)),ratio=w/view.w;view.x=x-(x-view.x)*ratio;view.y=y-(y-view.y)*ratio;view.w=w;view.h*=ratio;applyView()}
function coord(clientX,clientY){const p=map.createSVGPoint();p.x=clientX;p.y=clientY;return p.matrixTransform(map.getScreenCTM().inverse())}
const pointers=new Map();
map.addEventListener("wheel",e=>{e.preventDefault();const p=coord(e.clientX,e.clientY);zoom(e.deltaY>0?1.18:.85,p.x,p.y)},{passive:false});
map.addEventListener("pointerdown",e=>{if(e.target.closest(".map-station,.map-train,.map-branch"))return;map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})});
map.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];if(other){const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y),p=coord((e.clientX+other.x)/2,(e.clientY+other.y)/2);if(a>2&&b>2)zoom(a/b,p.x,p.y)}else{const p=coord(old.x,old.y),q=coord(e.clientX,e.clientY);view.x+=p.x-q.x;view.y+=p.y-q.y;applyView()}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])map.addEventListener(ev,e=>pointers.delete(e.pointerId));
$("plus").onclick=()=>zoom(.75);$("minus").onclick=()=>zoom(1.33);$("fit").onclick=fit;
map.addEventListener("keydown",e=>{if(e.key==="+"||e.key==="="){zoom(.75);e.preventDefault()}else if(e.key==="-"){zoom(1.33);e.preventDefault()}else if(e.key.startsWith("Arrow")){const d=view.w*.12;view.x+=e.key==="ArrowRight"?d:e.key==="ArrowLeft"?-d:0;view.y+=e.key==="ArrowDown"?d:e.key==="ArrowUp"?-d:0;applyView();e.preventDefault()}});
function activate(node,fn){node.addEventListener("click",fn);node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}})}
// The original railway-map artwork already contains the Deltai branch.
// Add hit areas only; do not redraw its visible tracks or invent a terminus symbol.
function appendBorderBranchMap(map,branch,showNames,select,svg,activate){
 const p=branch.mapPoints,end=p.at(-1),g=svg("g",{class:"map-branch",tabindex:"0",role:"button","aria-label":branch.name});
 g.append(svg("polyline",{class:"branch-hit",points:p.map(q=>q.join(",")).join(" "),fill:"none",stroke:"transparent","stroke-width":14,"stroke-linecap":"round","stroke-linejoin":"round","pointer-events":"stroke"}),svg("title",{},branch.name));
 if(showNames)g.append(svg("text",{x:end[0]-2,y:Math.min(...p.map(q=>q[1]))-10,"font-size":11,"text-anchor":"end","pointer-events":"none"},"デルタイ方面"));
 activate(g,()=>select("DT-East"));map.append(g);
 const frontier=svg("g",{class:"map-branch",tabindex:"0",role:"button","aria-label":branch.name+"・国内国境"});
 frontier.append(svg("circle",{class:"branch-hit",cx:end[0],cy:end[1],r:8,fill:"transparent",stroke:"none","pointer-events":"all"}),svg("title",{},branch.name+"・国内国境"));
 activate(frontier,()=>select("DT-Border"));map.append(frontier);
}
function drawMap(){map.replaceChildren();stationNodes=new Map();trainNodes=new Map();bounds=mode==="metro"?{w:1200,h:570}:{w:1428,h:1005};
 if(mode==="rail"){map.append(svg("image",{href:"assets/maps/鉄道路線図.png",width:1428,height:1005}));}
 else{map.append(svg("rect",{width:1200,height:570,fill:"#faf9f5"}));for(const l of lines.filter(l=>metro(l.name)&&activeLine(l.name))){const p=l.stations.map(s=>ST[s[2]]);map.append(svg("text",{x:40,y:p[0][1]-72,"font-size":26,"font-weight":700},l.name+(l.name.includes("1")?"　イラー":"　アーケイ")));map.append(svg("polyline",{points:p.map(x=>x.join(",")).join(" "),fill:"none",stroke:l.color,"stroke-width":9,"stroke-linecap":"round"}));}}
 if(mode==="rail"&&borderView&&activeLine("ハヴァレイキ線")){appendBorderBranchMap(map,borderModel.spec.branch,$("names").checked,place=>{showStation("D0","ダーフレイ");borderView.place(place)},svg,activate);appendBorderBranchMap(map,borderModel.spec.south,false,place=>{showStation("34","ヤシャーン");borderView.place(place==="DT-Border"?"JH-Border":"JH-East")},svg,activate)}
 stationsGroup=svg("g");trainsGroup=svg("g");map.append(stationsGroup,trainsGroup);
 for(const l of lines.filter(l=>metro(l.name)===(mode==="metro")&&activeLine(l.name))){for(const [name,mark,code] of l.stations){if(stationNodes.has(code))continue;const [x,y]=mode==="rail"&&borderModel?.alignment.stationMap[code]||ST[code],n=svg("g",{class:"map-station",transform:"translate("+x+" "+y+")",tabindex:"0",role:"button","aria-label":name});n.append(svg("circle",{r:mode==="metro"?9:mark==="hub"?6:4.8}),svg("title",{},name));if($("names").checked)n.append(svg("text",{x:mode==="metro"?0:8,y:mode==="metro"?32:-7,"font-size":mode==="metro"?16:12,"text-anchor":mode==="metro"?"middle":"start"},name));activate(n,()=>{showStation(code,name);departureBoard.open({code,name},minute)});stationsGroup.append(n);stationNodes.set(code,n);}}
 $("legend").replaceChildren(...lines.filter(l=>metro(l.name)===(mode==="metro")&&activeLine(l.name)).map(l=>{const el=document.createElement("span");el.className="line-key";el.style.setProperty("--line",l.color);const bar=document.createElement("i");el.append(bar,document.createTextNode(l.name));return el}));fit();tick(false);
}
function selectedMetroEngine(){return metroDispatch[$("metro2Scenario")?.value]||metroEngine;}
function actualTrain(t){if(t.line==="Á-Lĭnar"&&railCoordination?.assembleAlinar){const assembled=railCoordination.assembleAlinar(t);if(assembled)return assembled}if(seranModel?.hasTrip(t.id))return seranModel.actualTrip(t);if(kmrtModel?.hasTrip(t.id))return kmrtModel.actualTrip(t);if(coastModel?.hasTrip(t.id)&&(t.line==="湾岸線"||coastModel.delayOf(t.id)>0))return coastModel.actualTrip(t);if(kirtModel?.hasTrip(t.id)&&(t.line!=="Á-Lĭnar"||kirtModel.delayOf(t.id)>0))return kirtModel.actualTrip(t);if(borderModel?.dispatch&&["ハヴァレイキ線","Á-Lĭnar"].includes(t.line))return borderModel.actualTrip(t);if(metroEngine&&t.line==="地下鉄2号線")return selectedMetroEngine().actualTrip(t);return operationEngine&&t.line==="ツァパ線"?operationEngine.actualTrip(operationDay,t):t;}
function position(t,m){if(metro1Engine&&t.line==="地下鉄1号線")return metro1Engine.position(metro1Day,m*60,t);if(metroEngine&&t.line==="地下鉄2号線")return selectedMetroEngine().position(metroDay,m*60,t);if(operationEngine&&t.line==="ツァパ線"){const p=operationEngine.mapPosition(operationDay,m*60,t);if(p?.at==="キラゴー"&&operationEngine.frame(operationDay,m*60).filter(s=>s.kind==="dwell"&&s.station==="71").length===2)p.x+=t.service==="tsapa-down"?-8:8;return p;}if(seranModel?.hasTrip(t.id)){const q=seranModel.mapPosition(railDay,m*60,t);if(q)return q}if(kmrtModel?.hasTrip(t.id)){const q=kmrtModel.mapPosition(railDay,m*60,t);if(q)return q}if(coastModel?.hasTrip(t.id)){const q=coastModel.mapPosition(railDay,m*60,t);if(q)return q}if(kirtModel?.hasTrip(t.id)){const q=kirtModel.mapPosition(railDay,m*60,t);if(q)return q}if(borderModel&&["ハヴァレイキ線","Á-Lĭnar"].includes(t.line)){const q=borderModel.mapPosition(metro1Day,m*60,t);if(q)return q;if(borderModel.dispatch?.plan?.())m=borderModel.dispatch.referenceTime(t.id,m*60)/60;if(borderModel.operatingDelay)m-=borderModel.operatingDelay(t)/60;t=borderModel.maridiaArrival?.(t)||t}const e=t.events;if(m<e[0].dep||m>=e.at(-1).arr)return null;for(let i=0;i<e.length-1;i++){const a=e[i],b=e[i+1];if(m>=a.arr&&m<a.dep)return {x:a.xy[0],y:a.xy[1],at:a.name,next:e.slice(i+1).find(x=>x.stop)?.name};if(m>=a.dep&&m<b.arr){let f=(m-a.dep)/(b.arr-a.dep),u=a.xy,v=b.xy,mid=t.segments[i].mid;if(mid){if(f<.5){v=mid;f*=2}else{u=mid;f=(f-.5)*2}}return {x:u[0]+(v[0]-u[0])*f,y:u[1]+(v[1]-u[1])*f,from:a.name,to:b.name,next:e.slice(i+1).find(x=>x.stop)?.name}}}return null}
function clearSelection(){selectedReturn=false;departureBoard.close();lcd.close();selectedStation=null;selectedTrain=null;following=false;$("followTools").hidden=true;$("announce").checked=false;$("announcement").hidden=true;$("details").innerHTML="<p>地図上の駅または列車を選択してください。</p>"}
function showStation(code,name){if(typeof ensureRailLines==="function")ensureRailLines();if(typeof sharedPending!=="undefined")sharedPending=null;clearSelection();selectedStation={code,name};stationInfo();const s=StationScene.select(code,mode,{shared:true,rail:!!operationView,metro1:!!metro1View,metro2:!!metroView,radeiki:!!radeikiView,havareiki:!!havareikiView,yashaan:!!yashaanView,darfley:!!darfleyView,border:!!borderView,kirt:typeof kirtView!=="undefined"&&!!kirtView,kirtPreferred:typeof document!=="undefined"&&document.getElementById?.("line")?.value==="KIRT貨物短絡線",kmrt:typeof kmrtView!=="undefined"&&!!kmrtView,kmrtPreferred:typeof document!=="undefined"&&document.getElementById?.("line")?.value==="KMRTゴネイキ線",coast:typeof coastView!=="undefined"&&!!coastView,coastPreferred:typeof document!=="undefined"&&document.getElementById?.("line")?.value==="湾岸線",seran:typeof seranView!=="undefined"&&!!seranView,seranPreferred:typeof document!=="undefined"&&document.getElementById?.("line")?.value==="セラン線",trunkPreferred:typeof document!=="undefined"&&document.getElementById?.("line")?.value==="ハヴァレイキ線",tsapaPreferred:typeof document!=="undefined"&&document.getElementById?.("line")?.value==="ツァパ線",mountain:!!borderModel?.west,central:!!borderModel?.central,urban:!!borderModel?.urban,arkei:typeof sharedArkei!=="undefined"&&!!sharedArkei,gij:typeof sharedUrban!=="undefined"&&!!sharedUrban?.extension});selectedDetail=s?.key||null;if(s){if(typeof bindSharedRoute==="function")bindSharedRoute(code,$("line").value==="ハヴァレイキ線"?"trunk":branchRoute[$("line").value],s.key);const id={rail:"railOperation",metro1:"metro1Panel",metro2:"metro2Panel",radeiki:"radeikiPanel",havareiki:"havareikiPanel",yashaan:"yashaanPanel",darfley:"darfleyPanel",border:"borderPanel",kirt:"kirtPanel",kmrt:"kmrtPanel",coast:"coastPanel",seran:"seranPanel"}[s.key],panel=$(id);panel.hidden=false;if(s.key==="metro1"){if(mode==="rail")metro1View.normal?.();metro1View.selectPlace(s.place,s.mainline||mode==="rail"?"mainline":"metro");tick(false)}else if(s.key==="border"){borderView.place(s.place);tick(false)}else if(s.key==="kirt"&&typeof kirtView!=="undefined"&&kirtView){kirtView.place(s.place);tick(false)}else if(s.key==="kmrt"&&typeof kmrtView!=="undefined"&&kmrtView){kmrtView.place(s.place);tick(false)}else if(s.key==="coast"&&typeof coastView!=="undefined"&&coastView){coastView.place(s.place);tick(false)}else if(s.key==="seran"&&typeof seranView!=="undefined"&&seranView){seranView.place(s.place);tick(false)}else if(s.key==="metro2"){if(mode==="rail")metroView.normal?.();metroView.selectPlace(s.place);tick(false)}else{tick(false);if(s.key==="rail")operationView.selectPlace(s.place);else ({radeiki:radeikiView,havareiki:havareikiView,yashaan:yashaanView,darfley:darfleyView})[s.key].place(s.place)}}else tick(false)}
function stationInfo(){if(!selectedStation)return;const {code,name}=selectedStation,pair=StationScene.stationLabel(code,lines);const departures=trains.filter(visible).filter(t=>t.type!=="freight").map(actualTrain).flatMap(t=>t.events.slice(0,-1).filter(e=>e.code===code&&e.stop&&e.dep>=minute).map(e=>({t,e}))).sort((a,b)=>a.e.dep-b.e.dep).slice(0,7);$("details").innerHTML="<strong>"+(pair?pair.own.name+"（"+pair.own.line+"）":name)+"</strong>"+(pair?"<p class=\"fine\">乗換："+pair.other.line+" "+pair.other.name+"駅</p>":"")+"<p>次の発車</p>"+(departures.length?'<ul class="departures">'+departures.map(({t,e})=>"<li><time>"+fmt(e.dep)+"</time><span>"+title(t)+"<br>"+terminal(t)+" 行</span></li>").join("")+"</ul>":"<p>本日の運行は終了しました。</p>")+"<button id='stationBoardOpen' type='button'>発車標を見る</button><button id='stationRoute'>この駅から検索</button>";$("stationBoardOpen").onclick=()=>{if(selectedStation)departureBoard.open(selectedStation,minute)};$("stationRoute").onclick=()=>{$("from").value=name;location.hash="route"};addInterchangeControls(selectedStation)}
function addInterchangeControls(station){
 const pair=StationScene.interchanges.find(ids=>ids.includes(station.code));
 if(!pair)return;
 const line=pair[1].startsWith("M1")?1:2;
 const metroScene=line===1?metro1View:metroView;
 if(!metroScene)return;
 const controls=document.createElement("div");
 controls.className="station-platform-links";
 const surface=document.createElement("button"),underground=document.createElement("button");
 surface.type=underground.type="button";
 surface.textContent="地上の鉄道ホーム";
 underground.textContent="地下鉄"+line+"号線ホーム";
 surface.onclick=()=>{
  const row=lines.flatMap(l=>l.stations).find(st=>st[2]===pair[0]);
  showStation(pair[0],row[0]);
 };
 underground.onclick=()=>{
  sharedPending=null;
  selectedDetail=line===1?"metro1":"metro2";
  metroScene.normal?.();metroScene.selectPlace(pair[1],"metro");
  tick(false);
 };
 controls.append(surface,underground);
 $("stationRoute").before(controls);
}

function showTrain(t){if((["湾岸線","セラン線","KIRT貨物短絡線","KMRTゴネイキ線","Á-Lĭnar"].includes(t.line)||/^(duram|intl)-/.test(t.service))&&typeof ensureRailLines==="function")ensureRailLines();clearSelection();selectedTrain=t;$("followTools").hidden=false;$("follow").textContent="列車を追跡";trainInfo(position(t,minute));lcd.open(actualTrain(t),minute)}
function refreshUnitInfo(p){const el=$("railUnitDetails");if(!el||!selectedTrain)return;if(seranModel?.hasTrip(selectedTrain.id)){const s=seranModel.frame(minute*60,railDay).find(s=>s.tripId===selectedTrain.id);el.textContent=s?"KLV-9形　"+s.unit+"　"+s.speed.toFixed(1)+" km/h"+(s.delaySeconds?"　遅れ "+Math.ceil(s.delaySeconds/60)+"分":"")+(s.waitReason?"　"+s.waitReason:""):"KLV-9形　"+seranModel.unitFor(railDay,selectedTrain.id)+"　運行時間外";return;}if(kmrtModel?.hasTrip(selectedTrain.id)){const s=kmrtModel.frame(minute*60,railDay).find(s=>s.tripId===selectedTrain.id);el.textContent=s?"KLV-F12形　"+s.unit+"　"+s.speed.toFixed(1)+" km/h"+(s.delaySeconds?"　遅れ "+Math.ceil(s.delaySeconds/60)+"分":"")+(s.waitReason?"　"+s.waitReason:""):"KLV-F12形　"+kmrtModel.unitFor(railDay,selectedTrain.id)+"　運行時間外";return;}if(coastModel?.hasTrip(selectedTrain.id)){const s=coastModel.frame(minute*60,railDay).find(s=>s.tripId===selectedTrain.id);if(s){const family=selectedTrain.service.startsWith("intl-frikau-")?"KLV-7形300番台":"KLV-9形";el.textContent=family+"　"+s.unit+"　"+s.speed.toFixed(1)+" km/h"+(s.delaySeconds?"　遅れ "+Math.ceil(s.delaySeconds/60)+"分":"")+(s.waitReason?"　"+s.waitReason:"");return;}if(selectedTrain.line==="湾岸線"){el.textContent=(selectedTrain.service.startsWith("intl-frikau-")?"KLV-7形300番台":"KLV-9形")+"　"+coastModel.unitFor(railDay,selectedTrain.id)+"　運行時間外";return;}}
if(kirtModel?.hasTrip(selectedTrain.id)){const s=kirtModel.frame(minute*60,railDay).find(s=>s.tripId===selectedTrain.id);const family=selectedTrain.service.startsWith("kirt-")?"LRP-20000形5000番台":"KLV-9形";el.textContent=s?family+"　"+s.unit+"　"+s.speed.toFixed(1)+" km/h"+(s.delaySeconds?"　遅れ "+Math.ceil(s.delaySeconds/60)+"分":"")+(s.waitReason?"　"+s.waitReason:""):family+"　"+kirtModel.unitFor(railDay,selectedTrain.id)+"　運行時間外";return;}if(borderModel&&["ハヴァレイキ線","Á-Lĭnar"].includes(selectedTrain.line)){const s=borderModel.frame(minute*60,metro1Day).find(s=>s.tripId===selectedTrain.id);el.textContent=s?"KLV-9形　"+s.unit+"　"+s.speed.toFixed(1)+" km/h"+(s.delaySeconds?"　遅れ "+Math.ceil(s.delaySeconds/60)+"分":"")+(s.waitReason?"　"+s.waitReason:""):"運行時間外";return;}if(metro1Engine&&selectedTrain.line==="地下鉄1号線"){const role=metro1Engine.byTrip.get(selectedTrain.id),unit=metro1Engine.dayMaps[metro1Day].get(role);el.textContent=unit?"KLV-M2形100番台　"+unit+(p?"　"+p.speed.toFixed(1)+" km/h":"　運行時間外"):"";return;}if(metroEngine&&selectedTrain.line==="地下鉄2号線"){const role=metroEngine.byTrip.get(selectedTrain.id),unit=metroEngine.dayMaps[metroDay].get(role);el.textContent=unit?"KLV-M2形　"+unit+(p?"　"+p.speed.toFixed(1)+" km/h"+(p.delaySeconds?"　遅れ "+Math.ceil(p.delaySeconds/60)+"分":"")+(p.waitReason?"　"+p.waitReason:""):"　運行時間外"):"";return;}if(!operationEngine)return;const trip=operationEngine.days[operationDay].tripMap.get(selectedTrain.id);el.textContent=trip?"KLV-EV1形　"+trip.unit+(p?"　"+p.speed.toFixed(1)+" km/h"+(p.soc===null?"":"　SOC "+p.soc.toFixed(1)+"%")+(p.delaySeconds?"　遅れ "+Math.floor(p.delaySeconds/60)+"分":"")+(p.waitReason?"　"+p.waitReason:"") : "　運行時間外"):"";}
function trainInfo(p){if(!selectedTrain)return;const t=actualTrain(selectedTrain);const stops=t.events.filter(e=>e.stop);$("details").innerHTML="<strong>"+title(t)+"</strong><p>"+t.events[0].name+" 発 "+fmt(t.events[0].dep)+"<br>"+terminal(t)+" 行 "+fmt(t.events.at(-1).arr)+" 着</p><p>"+(p?(p.at?p.at+" 停車中":p.from+" → "+p.to+" 走行中"):"運行時間外")+"</p><details><summary>停車駅と時刻</summary><ul class='departures'>"+stops.map((e,i)=>"<li><time>"+fmt(i===stops.length-1?e.arr:e.dep)+"</time><span>"+e.name+"</span></li>").join("")+"</ul></details>";if(operationEngine&&t.line==="ツァパ線"||metroEngine&&t.line==="地下鉄2号線"||metro1Engine&&t.line==="地下鉄1号線"||borderModel&&["ハヴァレイキ線","Á-Lĭnar"].includes(t.line)||kirtModel?.hasTrip(t.id)||kmrtModel?.hasTrip(t.id)||coastModel?.hasTrip(t.id)||seranModel?.hasTrip(t.id)){const el=document.createElement("p");el.id="railUnitDetails";$("details").append(el);refreshUnitInfo(p);}const old=$("announcement");old.hidden=!($("announce").checked&&p);if(!old.hidden)old.textContent=p.at?"この列車は、"+types[t.type]+"、"+terminal(t)+"行きです。":"次は、"+p.next+"、"+p.next+"です。"}
$("lcdOpen").onclick=()=>{if(selectedTrain)lcd.open(actualTrain(selectedTrain),minute)};
$("follow").onclick=()=>{following=!following;$("follow").textContent=following?"追跡解除":"列車を追跡"};$("announce").onchange=()=>{if(selectedTrain)trainInfo(position(selectedTrain,minute))};
let infoKey="";
const returnPosition=()=>borderModel?borderModel.mapReturn(minute*60,metro1Day):borderReturn?.mapFrame(minute*60,metro1Day);
function returnInfo(p){$("details").innerHTML="<strong>国境回送 HV-R01</strong><p>ヤシャーン 00:30 発<br>ハヴァレイキ 03:13 着（計画）</p><p>"+(p?"KLV-9形　"+p.unit+"<br>"+(p.at?p.at+" 停車中":p.from+" → "+p.to)+"<br>"+p.speed.toFixed(1)+" km/h"+(p.atsPhase&&p.atsPhase!=="normal"?"<br>"+p.status+"・遅れ "+Math.ceil(p.delaySeconds)+" 秒":""):"運行時間外")+"</p><p>非営業列車</p>"}
let sharedRail=null,unifiedNav=null,followHvFleetUnit=()=>false;
function tick(advance=true){const t=performance.now();if(advance&&!paused){if($("mode").value==="live"&&+$("speed").value===1)minute=now();else minute=(minute+(t-last)/60000*(+$("speed").value))%1440;}last=t;if(advance&&!paused&&operationLastMinute!==null&&operationLastMinute-minute>720){if(operationEngine)operationDay=(operationDay+1)%operationEngine.days.length;if(metroEngine)metroDay=(metroDay+1)%metroEngine.cycleDays;setRailDay(railDay+1);clearSelection();operationView?.reset();infoKey="";}operationLastMinute=minute;departureBoard.update(minute);$("clock").textContent=fmt(minute);$("clockMode").textContent=$("mode").value==="live"&&+$("speed").value===1&&!paused?"現在時刻":paused?"停止中":"表示時刻";if(!trainsGroup)return;unifiedNav?.activate(selectedDetail);const live=new Set();let count=0;
 for(const tr of trains){if(!visible(tr))continue;const p=position(tr,minute);if(!p)continue;count++;live.add(tr.id);let n=trainNodes.get(tr.id);if(!n){n=svg("g",{class:"map-train",role:"button",tabindex:0,"aria-label":title(tr)+" "+terminal(tr)+"行"});n.append(svg("circle",{r:mode==="metro"?10:7,fill:tr.color}),svg("title",{},title(tr)+" "+terminal(tr)+"行"));activate(n,()=>showTrain(tr));trainNodes.set(tr.id,n);trainsGroup.append(n)}n.setAttribute("transform","translate("+p.x+" "+p.y+")");n.firstChild.setAttribute("stroke",selectedTrain?.id===tr.id?"#141b17":"#fff");if(following&&selectedTrain?.id===tr.id){view.x=p.x-view.w/2;view.y=p.y-view.h/2;applyView()}}
 const rp=mode==="rail"&&activeLine("ハヴァレイキ線")?(returnPosition()):null;if(rp){const id="HV-R01";live.add(id);let n=trainNodes.get(id);if(!n){n=svg("g",{class:"map-train",role:"button",tabindex:0,"aria-label":"国境回送 HV-R01"});n.append(svg("circle",{r:7,fill:"#fff",stroke:"#4e5550","stroke-width":2,"stroke-dasharray":"3 2"}),svg("title",{},"国境回送 HV-R01"));activate(n,()=>{clearSelection();selectedReturn=true;returnInfo(returnPosition())});trainsGroup.append(n);trainNodes.set(id,n)}n.setAttribute("transform","translate("+rp.x+" "+rp.y+")");n.lastChild.textContent="国境回送 "+rp.unit+"　"+rp.speed.toFixed(1)+" km/h"}
 for(const [id,n] of trainNodes)if(!live.has(id)){n.remove();trainNodes.delete(id)}$("count").textContent=(count?"運行中 "+count+"本":minute<300?"営業開始前":"運行中の列車はありません")+(rp?"　回送1本":"");if(selectedReturn)returnInfo(rp);
 if(selectedTrain){lcd.update(actualTrain(selectedTrain),minute);const p=position(selectedTrain,minute),key=selectedTrain.id+"|"+(p?.at||p?.from||"")+"|"+(p?.to||"");if(key!==infoKey){infoKey=key;trainInfo(p)}refreshUnitInfo(p)}else if(selectedStation&&infoKey!==selectedStation.code+"|"+Math.floor(minute)){infoKey=selectedStation.code+"|"+Math.floor(minute);stationInfo()}
 if(operationView){
  operationView.render(operationDay,minute*60,mode==="rail"&&selectedDetail==="rail",mode==="rail",paused?0:+$("speed").value,t,advance);
  enterFromTsapa();
 }
 for(const [key,v] of [["radeiki",radeikiView],["havareiki",havareikiView],["yashaan",yashaanView],["darfley",darfleyView],["border",borderView],["kirt",kirtView],["kmrt",kmrtView],["coast",coastView],["seran",seranView]]){const visible=!!v&&selectedDetail===key;$(key+"Panel").hidden=!visible;v?.sync(["kirt","kmrt","coast","seran"].includes(key)?railDay:metro1Day,minute*60,visible,paused?0:+$("speed").value,t,advance)}
 if(metro1View)metro1View.sync(metro1Day,minute*60,selectedDetail==="metro1",paused?0:+$("speed").value,t,advance);
 if(metroView)metroView.sync(metroDay,minute*60,selectedDetail==="metro2",paused?0:+$("speed").value,t,advance,metro1Day);
 unifiedNav?.refresh();
 const joined=sharedRouteNavigation?.host===selectedDetail?sharedRouteNavigation:null;
 const observed=joined?.route||selectedDetail,nav=joined?unifiedNav?.navState():null;
 if(hvBlocks){
  const active=({border:borderView,metro1:metro1View,metro2:metroView})[observed];
  const n=observed==="trunk"?nav:active?.navState?.(),visible=!!n?.main;
  $("hvBlockSection").hidden=!visible;
  if(visible){hvBlocks.render(metro1Day,minute*60,n.meters/1000,true);hvRoute?.render(metro1Day,minute*60,hvYardMeters(n.diagramMeters??n.meters),true);updateHvDispatch();updateHvBattery()}
 }
 for(const [key,v,blocks,routes,update] of [
  ["kirt",kirtView,kirtBlocks,kirtRoute,updateKirtDispatch],["kmrt",kmrtView,kmrtBlocks,kmrtRoute,updateKmrtDispatch],
  ["coast",coastView,coastBlocks,coastRoute,updateCoastDispatch],["seran",seranView,seranBlocks,seranRoute,updateSeranDispatch]
 ]){
  if(!blocks)continue;
  const n=observed===key?(nav||v?.navState?.()):null,visible=!!n?.main;
  $(key+"BlockSection").hidden=!visible;
  if(visible){blocks.render(railDay,minute*60,n.meters/1000,true);routes?.render(railDay,minute*60,n.meters,true);update(n.meters)}
 }
}
$("mode").onchange=()=>{$("manual").disabled=$("mode").value!=="manual";minute=$("manual").disabled?now():readTime($("manual").value);tick(false)};$("manual").oninput=()=>{if($("manual").value){minute=readTime($("manual").value);tick(false)}};$("speed").onchange=()=>{last=performance.now();tick(false)};$("pause").onclick=()=>{paused=!paused;$("pause").textContent=paused?"再開":"一時停止";last=performance.now();tick(false)};
$("line").onchange=()=>{
 const station=selectedStation;
 const pair=station&&StationScene.interchanges.find(ids=>ids.includes(station.code));
 const shared=station&&StationScene.sharedStations[pair?.[0]||station.code];
 const keep=!!shared&&selectedDetail===shared&&lines.some(l=>activeLine(l.name)&&l.stations.some(s=>s[2]===station.code));
 const saved={...view};
 if(!keep){sharedPending=null;clearSelection()}
 else bindSharedRoute(pair?.[0]||station.code,$("line").value==="ハヴァレイキ線"?"trunk":branchRoute[$("line").value],shared);
 drawMap();
 view=saved;applyView();
 if(keep)stationInfo();
};$("names").onchange=()=>{const saved={...view};drawMap();view=saved;applyView()};$("tableLine").onchange=renderTable;
function renderTable(){const name=$("tableLine").value,groups=new Map();for(const t of trains.filter(t=>t.lines.includes(name))){const key=t.service;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t)}$("lineTimes").innerHTML=[...groups.values()].map(ts=>{const t=ts[0];return '<details class="schedule-row"><summary>'+types[t.type]+' '+t.events[0].name+' → '+terminal(t)+'</summary><b>'+ts.length+'本／日</b><span>'+ts.map(x=>fmt(x.events[0].dep)).join("　")+'</span></details>'}).join("")}
const stationNames=[...new Set(lines.flatMap(l=>l.stations.map(s=>s[0])))].sort((a,b)=>a.localeCompare(b,"ja"));for(const id of ["from","to"])$(id).replaceChildren(...stationNames.map(n=>new Option(n,n)));$("from").value="イラー中央";$("to").value="セラン中央";$("depart").value=fmt(now());$("swap").onclick=()=>{const a=$("from").value;$("from").value=$("to").value;$("to").value=a};
function distance(l){return l.tr.segments.slice(l.i,l.j).reduce((s,e)=>s+e.distance,0)}
function fare(l,seat){const d=distance(l),t=l.tr;if(metro(t.line))return .25;if(t.type==="brt")return d*.2;const a=t.events[l.i].code,b=t.events[l.j].code,urban=lines[1].stations.slice(0,10).map(s=>s[2]);let f=t.type==="local"&&t.line==="ハヴァレイキ線"&&urban.includes(a)&&urban.includes(b)?.5:d*.05;if(["limited","semi","intl"].includes(t.type))f+=d*.5+(seat==="アルター"?d*.5:seat==="ガネット"?d:0)+(t.type==="intl"?25:0);else if(t.type==="airport"&&seat==="アルター")f+=d*.5;return f}
function renderRoute(legs,label,start){const div=document.createElement("article");div.className="route-option";const end=legs.at(-1).arr,km=legs.reduce((s,l)=>s+distance(l),0);div.innerHTML="<h3>"+label+"</h3><div class='summary'><strong>"+fmt(legs[0].dep,true)+" 発 → "+fmt(end,true)+" 着</strong><span>"+Math.ceil(end-start)+"分（待ち時間含む）</span><span>"+(legs.length-1)+"回乗換</span><span>"+km.toFixed(1)+" km</span><strong class='total'></strong></div>";const seats=legs.map(()=>"標準");function total(){div.querySelector(".total").textContent=legs.reduce((s,l,i)=>s+fare(l,seats[i]),0).toFixed(2)+" K"}
 legs.forEach((l,i)=>{const t=l.tr,a=t.events[l.i],b=t.events[l.j],part=document.createElement("section");part.className="leg";part.style.setProperty("--line",t.color);part.innerHTML="<div class='leg-head'><strong>"+title(t)+"</strong><span>"+terminal(t)+"行</span><span class='leg-fare'></span></div><p><time>"+fmt(l.dep,true)+"</time>　"+a.name+" 発<br><time>"+fmt(l.arr,true)+"</time>　"+b.name+" 着</p><details><summary>途中駅・通過時刻</summary><ol>"+t.events.slice(l.i+1,l.j).map(e=>"<li>"+fmt(e.arr+l.day*1440,true)+"　"+e.name+(e.stop?" 停車":" 通過")+"</li>").join("")+"</ol></details>";const cost=()=>{part.querySelector(".leg-fare").textContent=fare(l,seats[i]).toFixed(2)+" K";total()};if(["limited","semi","intl","airport"].includes(t.type)){const sel=document.createElement("select");sel.setAttribute("aria-label","座席クラス");sel.replaceChildren(...(t.type==="airport"?["標準","アルター"]:["標準","アルター","ガネット"]).map(n=>new Option(n,n)));sel.onchange=()=>{seats[i]=sel.value;cost()};part.querySelector(".leg-head").append(sel)}div.append(part);cost()});return div}
$("routeForm").onsubmit=e=>{e.preventDefault();const from=$("from").value,to=$("to").value,start=readTime($("depart").value),out=$("routeResult");out.replaceChildren();if(canonical(from)===canonical(to)){out.textContent="出発駅と到着駅は同一です。";return}const fast=RailTimetable.journey(trains,from,to,start),normal=RailTimetable.journey(trains,from,to,start,true);if(!fast){out.textContent="経路が見つかりません。";return}out.append(renderRoute(fast,"最早到着",start));if(normal&&normal.map(l=>l.tr.id).join()!==fast.map(l=>l.tr.id).join())out.append(renderRoute(normal,"普通・空港急行・BRT利用",start))};
const parishSelect=$("parishSelect");
parishSelect.replaceChildren(new Option("教区を選択",""),...Object.entries(parishDatabase).map(([id,p])=>new Option(p.name,id)));
const parishArticle=$("parishArticle"),parishArticleContent=$("parishArticleContent");
let articleRequest=null,articleId=null;
const articleCache=new Map();
function hideParishArticle(){
 if(articleRequest)articleRequest.abort();
 articleRequest=null;articleId=null;parishArticle.hidden=true;parishArticleContent.replaceChildren();
}
function showParish(id){
 const p=parishDatabase[id];if(!p)return;
 if(articleId!==id)hideParishArticle();
 parishSelect.value=id;
 document.querySelectorAll(".parish-point").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.id===id)));
 $("parishDetails").innerHTML="<strong>"+p.name+"</strong><table class='parish-stats'><tr><th>大教区</th><td>"+p.archdiocese+"</td></tr><tr><th>州</th><td>"+p.state+"</td></tr><tr><th>人口</th><td>"+p.population+"</td></tr></table>"+(p.pageUrl?"<p><a class='parish-read' href='#geo/"+id+"'>教区の詳細を読む</a></p>":"");
 const link=$("parishDetails").querySelector(".parish-read");
 if(link)link.addEventListener("click",e=>{e.preventDefault();if(location.hash!=="#geo/"+id)location.hash="geo/"+id;else openParishArticle(id,true);});
}
async function openParishArticle(id,scroll=false){
 const p=parishDatabase[id];if(!p?.pageUrl)return;
 if(articleId===id&&!parishArticle.hidden){if(scroll){$("parishArticleTitle").focus({preventScroll:true});parishArticle.scrollIntoView({block:"start"});}return;}
 hideParishArticle();articleId=id;
 $("parishArticleTitle").textContent=p.name;$("parishArticleRegion").textContent=p.archdiocese+" / "+p.state;
 parishArticle.hidden=false;
 if(scroll){$("parishArticleTitle").focus({preventScroll:true});parishArticle.scrollIntoView({block:"start"});}
 const controller=new AbortController();articleRequest=controller;
 const content=parishArticleContent;
 content.textContent="記事を読み込んでいます。";
 try{
  if(!articleCache.has(id)){
   const url=new URL(p.pageUrl.includes("/")?p.pageUrl:"pages/stations/"+p.pageUrl,location.href);
   const response=await fetch(url,{signal:controller.signal});
   if(!response.ok)throw Error("記事を取得できません");
   const doc=new DOMParser().parseFromString(await response.text(),"text/html"),main=doc.querySelector("main");
   if(!main)throw Error("本文がありません");
   main.querySelectorAll("script,style,iframe,object,embed").forEach(n=>n.remove());
   for(const node of main.querySelectorAll("[href],[src],[poster]")){
    for(const attr of ["href","src","poster"]){
     const value=node.getAttribute(attr);if(!value||value.startsWith("#"))continue;
     const absolute=new URL(value,url);
     if(["http:","https:","mailto:","tel:"].includes(absolute.protocol))node.setAttribute(attr,absolute.href);else node.removeAttribute(attr);
    }
   }
   for(const node of main.querySelectorAll("h2,h3,h4,h5")){
    const heading=doc.createElement("h"+(Number(node.tagName.slice(1))+1));
    for(const attr of node.attributes)heading.setAttribute(attr.name,attr.value);
    heading.append(...node.childNodes);node.replaceWith(heading);
   }
   articleCache.set(id,main.innerHTML);
  }
  if(articleId!==id||controller.signal.aborted)return;
  content.innerHTML=articleCache.get(id);
 }catch(err){
  if(controller.signal.aborted||articleId!==id)return;
  content.textContent="記事を読み込めませんでした。";
  const retry=document.createElement("button");retry.type="button";retry.textContent="再読み込み";retry.onclick=()=>{hideParishArticle();openParishArticle(id,false)};content.append(" ",retry);
 }finally{if(articleRequest===controller)articleRequest=null}
}
function selectParish(id){
 id=String(id);
 if(location.hash.startsWith("#geo/"))history.replaceState(null,"",location.pathname+location.search+"#geo");
 hideParishArticle();
 if(!parishDatabase[id]){parishSelect.value="";document.querySelectorAll(".parish-point").forEach(b=>b.setAttribute("aria-pressed","false"));$("parishDetails").innerHTML="<p>地図の教区または一覧から選択してください。</p>";return}
 showParish(id);
}
parishSelect.onchange=()=>selectParish(parishSelect.value);
for(const id of ["parishBack","parishBackBottom"])$(id).addEventListener("click",e=>{
 e.preventDefault();hideParishArticle();history.replaceState(null,"",location.pathname+location.search+"#geo");
 parishSelect.focus({preventScroll:true});$("geoTitle").scrollIntoView({block:"start"});
});
for(const b of document.querySelectorAll("[data-image]"))b.onclick=()=>{for(const other of document.querySelectorAll("[data-image]"))other.setAttribute("aria-pressed",String(other===b));$("geoImage").src="assets/maps/"+b.dataset.image;$("geoImage").alt="カラベイ"+b.textContent};
const mask=new Image();mask.onload=()=>{const c=document.createElement("canvas");c.width=mask.naturalWidth;c.height=mask.naturalHeight;const ctx=c.getContext("2d");ctx.drawImage(mask,0,0);const d=ctx.getImageData(0,0,c.width,c.height).data,points=new Map();for(let i=0;i<d.length;i+=4){if(!d[i+3]||d[i]||d[i+1])continue;const h=d[i+2].toString(16);if(!/^\d+$/.test(h)||!parishDatabase[+h])continue;const p=points.get(h)||{x:0,y:0,n:0};p.x+=(i/4)%c.width;p.y+=Math.floor(i/4/c.width);p.n++;points.set(h,p)}for(const [id,p] of points){const b=document.createElement("button");b.className="parish-point";b.dataset.id=id;b.style.left=p.x/p.n/c.width*100+"%";b.style.top=p.y/p.n/c.height*100+"%";b.setAttribute("aria-label",parishDatabase[+id].name);b.setAttribute("aria-pressed",String(parishSelect.value===String(+id)));b.onclick=()=>selectParish(String(+id));$("geoPoints").append(b)}};mask.src="assets/maps/カラーコード.png";
function switchTab(){sharedPending=null;const key=location.hash.slice(1),articleMatch=/^geo\/(\d+)$/.exec(key),tab=articleMatch?"geo":["rail","metro","route","geo"].includes(key)?key:"rail";for(const a of document.querySelectorAll("[data-tab]")){if(a.dataset.tab===tab)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}$("operation").hidden=!["rail","metro"].includes(tab);if($("operation").hidden){departureBoard.close();selectedDetail=null;for(const [key,v] of [["radeiki",radeikiView],["havareiki",havareikiView],["yashaan",yashaanView],["darfley",darfleyView],["border",borderView],["kirt",kirtView],["kmrt",kmrtView],["coast",coastView],["seran",seranView]]){$(key+"Panel").hidden=true;v?.stop()}operationView?.render(operationDay,minute*60,false,false,0);metroView?.sync(metroDay,minute*60,false,0);metro1View?.sync(metro1Day,minute*60,false,0);}$("route").hidden=tab!=="route";$("geo").hidden=tab!=="geo";if(tab==="geo"){if(articleMatch&&parishDatabase[articleMatch[1]]?.pageUrl){showParish(articleMatch[1]);openParishArticle(articleMatch[1],true)}else hideParishArticle()}if(tab==="rail"||tab==="metro"){mode=tab;selectedDetail=null;operationView?.reset();$("mapTitle").textContent=tab==="metro"?"地下鉄運行図":"鉄道運行マップ";clearSelection();lineOptions();drawMap()}}
// The observation window can see past a route boundary without changing
// artwork, even while its controls are still using the incoming chainage.
function observeSharedApproach(views){
 let cached=null;
 const viewKey=key=>key==="tsapa"?"rail":key==="trunk"?"border":key;
 const panelId=key=>key==="rail"?"railOperation":key+"Panel";
 const local=(key,p)=>key==="metro1"?sharedUrban.toDetail(...p):p;
 const common=(key,p)=>key==="metro1"?sharedUrban.toCommon(...p):p;
 const level=(key,p)=>key==="metro1"?(metro1Engine.mainlineSurface(p[0])?.[2]??sharedUrban.localZ(p[0])):0;
 const railDayFor=key=>key==="rail"?operationDay:key==="metro1"||key==="border"?metro1Day:railDay;
 function preview(key,point,pose){
  const view=views[key],day=railDayFor(key),t=Math.floor(minute*60*10)/10;
  const old=view.sceneViewport?.();
  const moved=!old||Math.abs(old.x-point[0])>65||Math.abs(old.y-point[1])>40||old.camera!==pose.camera;
  const sceneChanged=moved||cached?.view!==view||cached?.day!==day||cached?.t!==t;
  if(sceneChanged){
   const panel=$(panelId(key)),hidden=panel?.hidden,locked=sharedSwitching;
   sharedSwitching=true;
   try{
    if(moved)view.focus(point[0],point[1],"",1.5,pose.camera);
    if(key==="rail")view.preview(day,t);
    else view.sync(day,t,true,0);
    cached={view,day,t};
   }finally{
    if(panel)panel.hidden=hidden;
    sharedSwitching=locked;
   }
  }
  return view.sceneViewport?.();
 }
 return active=>{
  if(!sharedRail||!views[active])return null;
  const pose=views[active].sceneViewport?.();
  if(!pose)return null;
  const half=pose.width/pose.zoom*.6;
  let best=null;
  for(const [station,routes] of Object.entries(sharedRail.stationRoutes)){
   const owner=StationScene.sharedStations[station];
   for(const link of routes){
    if(viewKey(link.host)!==owner)continue;
    const host=owner,guest=station==="05"&&link.key==="trunk"&&sharedUrban?"metro1":viewKey(link.key);
    if(active!==host&&active!==guest||!views[guest]?.sceneViewport||!views[host]?.sceneViewport)continue;
    if(active===host&&Math.abs(pose.x-link.geometry.cx)>3900)continue;
    const position=active===guest?{p:common(guest,[pose.x,pose.y]),gap:0}:sharedRail.inverse(link,pose.x,pose.y);
    if(active===host){
     const route=sharedRouteNavigation;
     const bound=route?.host===host&&sharedRail.inverse(route.link,pose.x,pose.y).gap<=35;
     if(bound&&route.link!==link)continue;
     const center=host==="border"&&borderModel.urban&&pose.x<borderModel.urban.seam?borderModel.urban.center(pose.x):2.1;
     if(!bound&&position.gap+4>=Math.abs(pose.y-center))continue;
    }
    const d=position.p[0]-link.origin[0],direction=Math.sign(d);
    const side=link.geometry.terminalSide;
    if(!direction||side&&direction!==side||link.geometry.join&&direction<0&&host!=="kmrt")continue;
    const x=link.origin[0]+direction*((link.entryDistance??1650)+(link.exitDistance??1750))/2;
    const y=station==="05"&&guest==="metro1"?borderModel.urban.center(x):link.origin[1]+2.1;
    const native=active===guest?Math.abs(position.p[1]-y):position.gap;
    const distance=Math.hypot(position.p[0]-x,native);
    if(native>half+65||distance>half+125||best&&distance>=best.distance)continue;
    best={link,host,guest,x,y,direction,distance};
   }
  }
  if(sharedUrban&&(active==="metro1"||active==="border")){
   const [cx,cy]=common(active,[pose.x,pose.y]),x=sharedUrban.edge,y=2.1;
   const distance=Math.hypot(cx-x,cy-y);
   if(distance<=half+125&&(!best||distance<best.distance)){
    // The already-engineered Maridia extension and central corridor
    // use the same chainage; only their SVG origins are different.
    best={link:{projection:{point:([x,y])=>[x,y,0]}},host:"border",guest:"metro1",x,y,direction:-1,distance};
   }
  }
  if(!best)return {primary:pose};
  const {link,host,guest,x,y,direction}=best,primarySide=active===host?"station":"approach";
  const companion=active===host?guest:host;
  const anchor=[x+direction*(companion===guest?100:-100),y];
  const other=preview(companion,companion===guest?local(guest,anchor):link.projection.point(anchor),pose);
  if(!other)return {primary:pose};
  const station=active===host?pose:other,approach=active===guest?pose:other;
  return {primary:pose,primarySide,
   station:{...station,screen:p=>station.screen(link.projection.point(p))},
   approach:{...approach,screen:p=>{
    const q=local(guest,p);return approach.screen([...q,level(guest,q)]);
   }},
   section:[[x,y-12],[x,y+12],[x-direction*8,y],[x+direction*8,y]],
   branch:link.key!==undefined};
 };
}

// Global chainage remains independent of the renderer's local coordinate system.
function initUnifiedNav(){if(unifiedNav)return;
if(borderView&&borderModel?.urban&&typeof SharedSceneNavigation!=="undefined"){
 operationView?.setWorldView();
 const mainlineUnits=new Set((borderModel.dispatch?.roster?.(0,0)||[]).map(row=>row.unit).filter(id=>!id.startsWith("AL-")));
 const views={border:borderView,metro1:metro1View,metro2:metroView,kirt:kirtView,kmrt:kmrtView,coast:coastView,seran:seranView,rail:operationView},base=Math.round(borderModel.spec.chainageKm*1000);
 function navigate(key,action){sharedPending=null;const old=selectedDetail;sharedSwitching=true;try{selectedDetail=key;unifiedNav?.activate(key);action(old);tick(false)}finally{sharedSwitching=false}}
 function navigation(active,state){
  const link=sharedRouteNavigation;
  if(!link||link.host!==active)return state;
  const trunk=link.route==="trunk";
  const route=(trunk?views.border:link.route==="tsapa"?views.rail:views[link.route]).navState(),root=$(active+"Root");
  const x=Number(root.dataset.cameraX),y=Number(root.dataset.cameraY);
  if(!Number.isFinite(x)||!Number.isFinite(y))return state;
  const position=sharedRail.inverse(link.link,x,y);
  if(position.gap>145||Math.abs(position.p[0]-link.link.origin[0])>3400){
   if(!sharedSwitching)sharedRouteNavigation=null;
   return state;
  }
  const meters=Math.max(0,Math.min(route.maxMeters,position.p[0]+(trunk?base:0)));
  const station=lines.flatMap(l=>l.stations).find(row=>row[2]===link.link.geometry.code)?.[0];
  return {...state,main:true,lineLabel:route.lineLabel,maxMeters:route.maxMeters,meters,
   locationLabel:route.lineLabel+" ｜ "+station+"構内 ｜ "+(meters/1000).toFixed(3)+" km"};
 }
 function seek(m,active){
  if(active==="rail"){
   const q=operationView.location();
   navigate("rail",()=>operationView.focus(m,undefined,"",q.zoom,q.camera));return;
  }
  const route=sharedRouteNavigation;
  if(route&&route.host===active&&route.route!=="trunk"){
   const current=views[active].navState(),camera=$(active+"Camera").value;
   if(Math.abs(m-route.link.origin[0])<=(route.link.exitDistance??1750)){
    const root=$(active+"Root");
    const [a,b]=sharedRail.inverse(route.link,Number(root.dataset.cameraX),Number(root.dataset.cameraY)).p;
    const p=route.link.projection.point([m,Math.abs(a-m)<500?b:route.link.origin[1]+2.1]);
    views[active].moveCamera(p[0],p[1]);tick(false);
   }else{
    if(route.route==="tsapa"){
     navigate("rail",()=>views.rail.focus(m,2.1,"",current.zoom*views.rail.location().width/current.width,camera));
    }else navigate(route.route,()=>views[route.route].focus(m,2.1,"",current.zoom,camera,{width:current.width}));
    tick(false);
   }
   return;
  }
  if(branchRouteValues.has(active)&&route?.route!=="trunk"){
   sharedPending=null;
   views[active].seekMain(m);tick(false);
   return;
  }
  const cx=m-base,old=selectedDetail,s=views[old]?.navState(),camera=$(old+"Camera")?.value||"oblique";
  const width=s?.width??(old==="metro1"||old==="metro2"?960/4.15:460);
  const lateral=borderModel.urban&&cx<borderModel.urban.seam?borderModel.urban.center(cx):2.1;
  const shared=typeof sharedApproach==="function"?sharedApproach("trunk",cx,lateral):null;
  if(shared&&views[shared.host]){
   const [x,y]=shared.link.projection.point([cx,lateral]);
   bindSharedRoute(shared.code,"trunk",shared.host);
   if(old===shared.host){views[old].moveCamera(x,y);tick(false)}
   else if((old==="metro1"&&shared.code==="05"||old==="border")&&Math.abs(s?.meters-m)<500){
    // A short drag of the distance slider uses the same camera handoff as panning.
    views[old].seekMain(m);tick(false);
   }else navigate(shared.host,()=>views[shared.host].focus(x,y,"",s?.zoom||1,camera,{width}));
   return;
  }
  sharedRouteNavigation=null;
  const key=sharedArkei?.owns(cx)?"metro2":sharedUrban?.owns(cx)?"metro1":"border";
  navigate(key,()=>{if(old===key&&s?.main){views[key].seekMain(m);return}const zoom=Math.max(1,Math.min(8,(s?.zoom||1)*(key==="border"?460:960/4.15)/width));if(key==="border")borderView.focus(cx,borderModel.urban&&cx<borderModel.urban.seam?borderModel.urban.center(cx):2.1,"",zoom,camera);else{const a=key==="metro1"?sharedUrban:sharedArkei,cy=key==="metro1"&&cx<borderModel.urban.seam?borderModel.urban.center(cx):2.1,[x,y]=a.toDetail(cx,cy);views[key].normal?.();views[key].focus(x,y,"",zoom,camera)}})
 }
 function place(item){
  if(item.value.includes("station:")){
   const code=item.code,rail=!code.startsWith("M"),s=StationScene.select(code,rail?"rail":"metro",{shared:true,rail:!!operationView,metro1:!!metro1View,metro2:!!metroView,border:!!borderView,kirt:!!kirtView,kmrt:!!kmrtView,coast:!!coastView,seran:!!seranView,kirtPreferred:item.key==="kirt",kmrtPreferred:item.key==="kmrt",coastPreferred:item.key==="coast",seranPreferred:item.key==="seran",trunkPreferred:item.key==="border",tsapaPreferred:item.key==="rail",central:!!borderModel.central,urban:!!borderModel.urban,mountain:!!borderModel.west,arkei:!!sharedArkei,gij:!!sharedUrban?.extension});
   if(!s)return;bindSharedRoute(code,item.key==="border"?"trunk":item.key==="rail"?"tsapa":item.key,s.key);clearSelection();const line=lines.find(l=>l.stations.some(st=>st[2]===code));if((rail&&mode==="rail")||(!rail&&mode==="metro")){selectedStation={code,name:line.stations.find(st=>st[2]===code)[0]};stationInfo()}
   navigate(s.key,()=>{if(s.key==="border")borderView.place(s.place);else if(s.key==="kirt")kirtView.place(s.place);else if(s.key==="kmrt")kmrtView.place(s.place);else if(s.key==="coast")coastView.place(s.place);else if(s.key==="seran")seranView.place(s.place);else if(s.key==="rail")operationView.selectPlace(s.place);else{views[s.key].normal?.();views[s.key].selectPlace(s.place,s.mainline||rail?"mainline":"metro")}});return
  }
  sharedRouteNavigation=null;
  if(item.key==="metro1"&&item.code==="yila"&&yilaLink()){
   bindSharedRoute("05","trunk","coast");
   navigate("coast",()=>coastView.place("05"));return;
  }
  const facilityRoute=item.key==="border"?"trunk":item.key;
  const facility=views[item.key]?.scenePlace?.(item.code);
  const shared=facility&&sharedApproach(facilityRoute,...facility);
  if(shared&&views[shared.host]){
   const depot=shared.code==="53"&&item.code==="KI-depot"?views.kmrt.scenePlace("KM-bilaytsa-depot"):null;
   const [x,y]=depot||shared.link.projection.point(facility);
   bindSharedRoute(shared.code,facilityRoute,shared.host);
   const camera=$(selectedDetail+"Camera")?.value||"oblique";
   navigate(shared.host,()=>views[shared.host].focus(x,y,"",1,camera));
   return;
  }
  const p=item.key==="border"?borderModel.nodes[item.code]:null;if(p&&(sharedUrban?.owns(p[0])||sharedArkei?.owns(p[0]))){const key=sharedArkei?.owns(p[0])?"metro2":"metro1",a=key==="metro2"?sharedArkei:sharedUrban,[x,y]=a.toDetail(...p);navigate(key,()=>{views[key].normal?.();views[key].focus(x,y,"",1,$(key+"Camera").value||"oblique")});return}navigate(item.key,()=>{if(item.key==="border")borderView.place(item.code);else if(item.key==="kirt")kirtView.place(item.code);else if(item.key==="kmrt")kmrtView.place(item.code);else if(item.key==="coast")coastView.place(item.code);else if(item.key==="seran")seranView.place(item.code);else if(item.key==="rail")operationView.selectPlace(item.code);else{if(item.code.startsWith("TF-")||item.code.startsWith("MWB-"))views[item.key].normal?.();views[item.key].selectPlace(item.code)}})
 }
 followHvFleetUnit=(unit,active)=>{
  if(active==="kirt"||active==="kmrt"||active==="coast"||active==="seran")return false;
  if(!mainlineUnits.has(unit))return false;
  const state=borderModel.frame(minute*60,metro1Day).find(s=>s.unit===unit);
  const previous=views[selectedDetail]?.navState();
  const x=state?.p[0]??(previous?.meters??0)-base,y=state?.p[1]??2.1;
  const camera=$(selectedDetail+"Camera")?.value||"oblique";
  const shared=sharedApproach("trunk",x,y);
  if(shared&&views[shared.host]){
   const p=shared.link.projection.point([x,y]);
   bindSharedRoute(shared.code,"trunk",shared.host);
   navigate(shared.host,()=>views[shared.host].focus(p[0],p[1],unit,previous?.zoom||1,camera,{width:previous?.width}));
   return true;
  }
  const key=sharedArkei?.owns(x)?"metro2":sharedUrban?.owns(x)?"metro1":"border";
  const scale=(key==="border"?460:960/4.15)/(selectedDetail==="border"?460:960/4.15);
  const zoom=Math.max(1,Math.min(8,(previous?.zoom||1)*scale));
  navigate(key,()=>{
   if(key==="border")borderView.focus(x,y,unit,zoom,camera);
   else{
    const [detailX,detailY]=(key==="metro1"?sharedUrban:sharedArkei).toDetail(x,y);
    views[key].normal?.();views[key].focus(detailX,detailY,unit,zoom,camera);
   }
  });
  return true;
 };
 const overlap=typeof SharedSceneOverlap!=="undefined"?
  SharedSceneOverlap.mount(document,$("sharedSceneViewport"),observeSharedApproach(views)):null;
 // The route's diagnostic tables follow the observation viewport. In
 // particular Tsapa must not insert its tables above a captured drag.
 const tsapaPanel=$("railOperation");
 if(tsapaPanel)$("sharedScenePanel").after(tsapaPanel);
 unifiedNav=SharedSceneNavigation.mount(document,$("sharedScenePanel"),views,lines,{seek,place,navigation,mainlineUnits,follow:followHvFleetUnit,overlap,pan:enterFromTsapa},SceneGestures);
}}
// Four branch lines are built after first paint, one route per idle
// slice; any station/train interaction forces synchronous completion
// first, so routing, coordination and the shared navigation catalog
// always see the finished models.  Until then the map uses timetable
// interpolation for those trains and their dispatch controls stay
// disabled.
let railInitStep=0,railInitReady=false;
const railInitSteps=[initKirt,initKmrt,initCoast,initSeran,
 initRailCoordination,initRailBlockViews,initUnifiedNav,()=>{
  railInitReady=true;
  if(railCoordination&&borderModel?.dispatch?.mode?.()!=="normal")
   railCoordination.apply("kirt","normal");
  updateRailDispatchStatuses();
  if(trainsGroup)tick(false);
  document.dispatchEvent(new Event("rail-scenes-ready"));
 }];
for(const route of ["kirt","kmrt","coast","seran"]){
 const scenarioEl=$(route+"DispatchScenario"),dayEl=$(route+"DispatchDay");
 if(scenarioEl)scenarioEl.disabled=true;
 if(dayEl)dayEl.disabled=true;
}
function ensureRailLines(){
 while(railInitStep<railInitSteps.length)railInitSteps[railInitStep++]();
}
function scheduleRailInit(){
 if(railInitStep>=railInitSteps.length)return;
 const next=()=>{if(railInitStep<railInitSteps.length){
   railInitSteps[railInitStep++]();scheduleRailInit();}};
 if(typeof requestIdleCallback==="function")
  requestIdleCallback(next,{timeout:1500});
 else setTimeout(next,50);
}
function hvYardMeters(fallback){const site=$("hvYardSite")?.value;if(!site)return fallback;const st=borderModel?.stations.find(s=>s.code===site);return st?st.x+({"20":-800,"22":-200,"29":1000,"30":1000,"D0":350,"34":400}[site]||0):fallback}
function updateHvBattery(){if(!hvBattery)return;const report=hvBattery.report(minute*60),el=$("hvBatterySummary"),rows=$("hvBatteryRows");if(!el||!rows)return;const key=String(hvBattery.enabled())+":"+Math.floor(minute);if(key===hvBatteryKey)return;hvBatteryKey=key;el.textContent=report.active?"充電試験：初期40%・対象"+report.eligible+"両・充電中"+report.charging+"両・地上電源 "+report.gridKw.toFixed(1)+" kW":"通常運用：KLV-9は架線車。固定留置の蓄電池車両は実残量未設定。";rows.replaceChildren(...report.rows.map(s=>{const r=document.createElement("tr");for(const v of [s.id,s.type,s.track,s.capacity+" kWh",s.soc===null?"未設定":(s.soc*100).toFixed(1)+"%",s.status,s.gridKw.toFixed(1)+" kW"]){const d=document.createElement("td");d.textContent=v;r.append(d)}return r}))}
let hvBatteryKey="",hvRosterKey="";
const hvRosterRows=new Map();
function updateHvRoster(){
 const table=$("hvRosterRows");
 if(!table||!$("hvRoster")?.open||!borderModel?.dispatch?.roster)return;
 const key=metro1Day+":"+Math.floor(minute*60)+":"+borderModel.dispatch.revision();
 if(key===hvRosterKey)return;
 const roster=borderModel.dispatch.roster(metro1Day,minute*60);
 hvRosterKey=key;
 const rows=[];
 for(const s of roster){
  let entry=hvRosterRows.get(s.unit);
  if(!entry){
   const row=document.createElement("tr"),name=document.createElement("th");
   name.scope="row";
   if(s.unit.startsWith("AL-"))name.textContent=s.unit;
   else{
    const follow=document.createElement("button");
    follow.type="button";
    follow.textContent=s.unit;
    follow.setAttribute("aria-label",s.unit+"を追跡");
    follow.addEventListener("click",()=>followHvFleetUnit(s.unit));
    name.append(follow);
   }
   const cells=Array.from({length:6},()=>document.createElement("td"));
   row.append(name,...cells);
   entry={row,cells};hvRosterRows.set(s.unit,entry);
  }
  const values=[s.trip||"—",s.track||"—",s.waitReason||s.status,s.speed===null?"—":s.speed.toFixed(1)+" km/h",
   s.delay===null?"—":Math.ceil(s.delay/60)+"分",s.nextDeparture===null?"—":fmt(s.nextDeparture/60)];
  for(const [i,value] of values.entries())if(entry.cells[i].textContent!==value)entry.cells[i].textContent=value;
  rows.push(entry.row);
 }
 if(rows.some((r,i)=>table.children[i]!==r))table.replaceChildren(...rows);
}
let kirtRosterKey="";
function updateKirtDispatch(meters){
 if(!kirtModel)return;
 const summary=kirtModel.dispatch.summary,el=$("kirtDispatchStatus");
 const text=summary.label+"：影響 "+summary.affected.length+"本・最大遅れ "+Math.ceil(summary.maxDelay/60)+"分（閉塞・待避線・編成循環を維持）";
 if(el&&el.textContent!==text)el.textContent=text;
 const power=kirtModel.control.liveSupply(minute*60,railDay,meters),pel=$("kirtPowerSummary");
 if(pel)pel.textContent="給電区 "+power.district+"　負荷 "+Math.round(power.kw)+" kW／N-1容量 "+power.n1Kw/1000+" MW　推定電圧 "+Math.round(power.voltage)+" V"+(power.ok?"":"（給電限界超過）");
 const table=$("kirtRosterRows");
 if(!table||!$("kirtRoster")?.open)return;
 const key=kirtModel.revision+":"+railDay+":"+Math.floor(minute*60);
 if(key===kirtRosterKey)return;kirtRosterKey=key;
 const rows=kirtModel.roster(railDay,minute*60).map(s=>{
  const tr=document.createElement("tr");
  for(const value of [s.unit,s.family,s.trip||"—",s.location,s.status,s.speed===null?"—":s.speed.toFixed(1)+" km/h",s.delay===null?"—":Math.ceil(s.delay/60)+"分",s.nextDeparture===null?"—":fmt(s.nextDeparture/60)]){
   const cell=document.createElement("td");cell.textContent=value;tr.append(cell);
  }
  return tr;
 });
 table.replaceChildren(...rows);
}
let kmrtRosterKey="";
function updateKmrtDispatch(meters){
 if(!kmrtModel)return;
 const summary=kmrtModel.dispatch.summary,el=$("kmrtDispatchStatus");
 const text=summary.label+"：影響 "+summary.affected.length+"本・最大遅れ "+Math.ceil(summary.maxDelay/60)+"分（閉塞・待避線・分割併結・編成循環を維持）";
 if(el&&el.textContent!==text)el.textContent=text;
 const power=kmrtModel.control.liveSupply(minute*60,railDay,meters),pel=$("kmrtPowerSummary");
 if(pel)pel.textContent="給電区 "+power.district+"　負荷 "+Math.round(power.kw)+" kW／N-1容量 "+power.n1Kw/1000+" MW　推定電圧 "+Math.round(power.voltage)+" V"+(power.ok?"":"（給電限界超過）");
 const table=$("kmrtRosterRows");
 if(!table||!$("kmrtRoster")?.open)return;
 const key=kmrtModel.revision+":"+railDay+":"+Math.floor(minute*60);
 if(key===kmrtRosterKey)return;kmrtRosterKey=key;
 const rows=kmrtModel.roster(railDay,minute*60).map(s=>{
  const tr=document.createElement("tr");
  for(const value of [s.unit,s.family,s.trip||"—",s.location,s.status+(s.coupledUnit?"（"+s.coupledUnit+"）":""),s.speed===null?"—":s.speed.toFixed(1)+" km/h",s.delay===null?"—":Math.ceil(s.delay/60)+"分",s.nextDeparture===null?"—":fmt(s.nextDeparture/60)]){
   const cell=document.createElement("td");cell.textContent=value;tr.append(cell);
  }
  return tr;
 });
 table.replaceChildren(...rows);
}
let coastRosterKey="";
function updateCoastDispatch(meters){
 if(!coastModel)return;
 const summary=coastModel.dispatch.summary,el=$("coastDispatchStatus");
 const text=summary.label+"：影響 "+summary.affected.length+"本・最大遅れ "+Math.ceil(summary.maxDelay/60)+"分（閉塞・待避線・編成循環を維持）";
 if(el&&el.textContent!==text)el.textContent=text;
 const power=coastModel.control.liveSupply(minute*60,railDay,meters),pel=$("coastPowerSummary");
 if(pel)pel.textContent="給電区 "+power.district+"　負荷 "+Math.round(power.kw)+" kW／N-1容量 "+power.n1Kw/1000+" MW　推定電圧 "+Math.round(power.voltage)+" V"+(power.ok?"":"（給電限界超過）");
 const table=$("coastRosterRows");
 if(!table||!$("coastRoster")?.open)return;
 const key=coastModel.revision+":"+railDay+":"+Math.floor(minute*60);
 if(key===coastRosterKey)return;coastRosterKey=key;
 const rows=coastModel.roster(railDay,minute*60).map(s=>{
  const tr=document.createElement("tr");
  for(const value of [s.unit,s.family,s.trip||"—",s.location,s.status,s.speed===null?"—":s.speed.toFixed(1)+" km/h",s.delay===null?"—":Math.ceil(s.delay/60)+"分",s.nextDeparture===null?"—":fmt(s.nextDeparture/60)]){
   const cell=document.createElement("td");cell.textContent=value;tr.append(cell);
  }
  return tr;
 });
 table.replaceChildren(...rows);
}
let seranRosterKey="";
function updateSeranDispatch(meters){
 if(!seranModel)return;
 const summary=seranModel.dispatch.summary,el=$("seranDispatchStatus");
 const text=summary.label+"：影響 "+summary.affected.length+"本・最大遅れ "+Math.ceil(summary.maxDelay/60)+"分（閉塞・待避線・編成循環を維持）";
 if(el&&el.textContent!==text)el.textContent=text;
 const power=seranModel.control.liveSupply(minute*60,railDay,meters),pel=$("seranPowerSummary");
 if(pel)pel.textContent="給電区 "+power.district+"　負荷 "+Math.round(power.kw)+" kW／N-1容量 "+power.n1Kw/1000+" MW　推定電圧 "+Math.round(power.voltage)+" V"+(power.ok?"":"（給電限界超過）");
 const table=$("seranRosterRows");
 if(!table||!$("seranRoster")?.open)return;
 const key=seranModel.revision+":"+railDay+":"+Math.floor(minute*60);
 if(key===seranRosterKey)return;seranRosterKey=key;
 const rows=seranModel.roster(railDay,minute*60).map(s=>{
  const tr=document.createElement("tr");
  for(const value of [s.unit,s.family,s.trip||"—",s.location,s.status,s.speed===null?"—":s.speed.toFixed(1)+" km/h",s.delay===null?"—":Math.ceil(s.delay/60)+"分",s.nextDeparture===null?"—":fmt(s.nextDeparture/60)]){
   const cell=document.createElement("td");cell.textContent=value;tr.append(cell);
  }
  return tr;
 });
 table.replaceChildren(...rows);
}
function updateHvDispatch(){
 const el=$("hvDispatchStatus"),d=borderModel?.dispatch?.state(minute*60,metro1Day),summary=borderModel?.dispatch?.summary?.();
 if(!el)return;
 updateHvRoster();
 if(hvDay&&hvDay.value!==String(metro1Day))hvDay.value=String(metro1Day);
 const plan=borderModel?.dispatch?.plan?.(),rowsKey=(borderModel?.dispatch?.revision()||0)+":"+metro1Day;
 if($("hvDispatchDetails"))$("hvDispatchDetails").hidden=!plan;
 if(plan&&rowsKey!==hvDispatchRowsKey){hvDispatchRowsKey=rowsKey;const rows=[];for(const [id,delay] of plan.delay){if(delay<=1e-6)continue;const tr=trains.find(t=>t.id===id);if(!tr)continue;const actual=borderModel.actualTrip(tr),unit=borderModel.dispatch.unitForTrip(metro1Day,id),r=document.createElement("tr");for(const value of [tr.name||id,unit||"—",fmt(tr.events[0].dep),fmt(actual.events[0].dep),fmt(actual.events.at(-1).arr),Math.ceil(delay/60)+"分"]){const cell=document.createElement("td");cell.textContent=value;r.append(cell)}rows.push(r)}$("hvDispatchRows")?.replaceChildren(...rows)}
 if(summary){const text=(summary.stationHold?"途中駅停車延長："+summary.stationHold.id+" "+(borderModel.stations.find(s=>s.code===summary.stationHold.code)?.name||summary.stationHold.code)+" "+Math.ceil(summary.stationHold.seconds/60)+"分　｜　":summary.exercise?"営業列車信号停止："+d.unit+" / "+d.fault+" / "+({normal:"試験開始前",approach:"接近",brake:"ATS制動",hold:"停止信号待ち",restart:"再加速",delayed:"遅延整理中"}[d.phase]||d.phase)+" / "+d.speed.toFixed(1)+" km/h / 遅れ "+Math.ceil(d.delaySeconds)+"秒　｜　":"営業列車遅延整理：")+"影響 "+summary.affected+"本・最大 "+Math.ceil(summary.maxDelay/60)+"分（既存進路・編成循環を維持）";if(el.textContent!==text)el.textContent=text;return}
 const phases={approach:"閉塞故障・接近",brake:"ATS制動",hold:"停止信号待ち",restart:"進路開通・再加速",delayed:"遅延回復中"};
 const phase=d?(phases[d.phase]||(minute*60<borderModel.dispatch.onset?"試験開始前":"定刻運用に復帰")):"";
 const message=d?d.unit+" / "+d.fault+" / "+phase+" / "+d.speed.toFixed(1)+" km/h / 遅れ "+Math.ceil(d.delaySeconds)+" 秒 / "+(d.closed?"閉鎖中":"開通")+"（04:00までに留置時間で回復）":"通常運転：既定ダイヤ";
 if(el.textContent!==message)el.textContent=message;
}
const hvScenario=$("hvDispatchScenario"),hvDay=$("hvDispatchDay"),hvCustom=$("hvCustom"),hvStationHold=$("hvStationHold"),hvYardSite=$("hvYardSite"),hvBatteryMode=$("hvBatteryMode");
if(hvDay&&metro1Engine){hvDay.disabled=false;hvDay.replaceChildren(...Array.from({length:metro1Engine.cycleDays},(_,i)=>new Option("第"+(i+1)+"日",String(i))));hvDay.addEventListener("change",()=>{setTrunkDay(Number(hvDay.value));clearSelection();infoKey="";tick(false)})}
if(hvYardSite)hvYardSite.addEventListener("change",()=>tick(false));
if(hvBatteryMode&&hvBattery){hvBatteryMode.disabled=false;hvBatteryMode.addEventListener("change",()=>{hvBattery.setEnabled(hvBatteryMode.checked);hvBatteryKey="";updateHvBattery()})}
let hvDispatchRowsKey="";
if(hvScenario&&borderModel?.dispatch&&borderView){
 hvScenario.disabled=false;const jobs=borderModel.dispatch.jobs?.()||[];
 for(const id of ["hvCustomTrain1","hvCustomTrain2"]){const el=$(id);if(!el)continue;el.replaceChildren(new Option(id.endsWith("1")?"列車を選択":"指定なし",""),...jobs.filter(j=>j.revenue).sort((a,b)=>a.start-b.start).map(j=>{const tr=trains.find(t=>t.id===j.id);return new Option(fmt(j.start/60)+" "+(tr?.name||j.id)+" "+j.id,j.id)}))}
 function applyScenario(scenario,request){
  try{
   const d=borderModel.dispatch;
   if(railCoordination?.applyTrunk){railCoordination.applyTrunk(scenario,request);updateRailDispatchStatuses()}
   else d.setScenario(scenario,request);
   if(scenario!=="normal"){
    const ex=d.summary?.()?.exercise,j=scenario==="custom"?jobs.find(j=>j.id===Object.keys(request)[0]):null,start=ex?ex.onset:scenario==="hvR01"?d.onset:scenario==="stationHold"?d.summary().stationHold.arr:j?Math.max(0,j.start-600):18000;
    $("mode").value="manual";$("manual").disabled=false;minute=Math.floor(start/60);$("manual").value=fmt(minute);paused=true;$("pause").textContent="再開";
    clearSelection();sharedPending=null;
    if(ex||scenario==="hvR01"){const id=ex?d.unitForTrip(metro1Day,ex.id):d.unit(metro1Day),s=borderModel.frame(start,metro1Day).find(s=>s.unit===id);if(s){selectedDetail="border";unifiedNav?.activate("border");borderView.focus(s.p[0],s.p[1],s.unit,4,$("borderCamera").value||"oblique")}}
    else if(scenario==="stationHold"){const st=borderModel.stations.find(st=>st.code===request.code);if(st){selectedDetail="border";unifiedNav?.activate("border");borderView.place(st.code)}}else if(scenario!=="custom"){selectedDetail="metro1";unifiedNav?.activate("metro1");metro1View?.normal?.();metro1View?.selectPlace("M1-0","mainline")}
   }
   infoKey="";tick(false);updateHvDispatch();
  }catch(error){borderModel.dispatch.setEnabled(false);hvScenario.value="normal";if(hvCustom)hvCustom.hidden=true;if(hvStationHold)hvStationHold.hidden=true;tick(false);$("hvDispatchStatus").textContent="試験を開始できませんでした："+error.message;console.error("HV dispatch:",error)}
 }
 hvScenario.addEventListener("change",()=>{const value=hvScenario.value;if(hvCustom)hvCustom.hidden=value!=="custom";if(hvStationHold)hvStationHold.hidden=value!=="stationHold";if(value==="stationHold"){const el=$("hvStationHoldStop");try{if(!el.options.length)el.replaceChildren(...borderModel.dispatch.stationOptions().sort((a,b)=>a.arr-b.arr).map(o=>new Option(fmt(o.arr/60)+" "+(borderModel.stations.find(s=>s.code===o.code)?.name||o.code)+" "+o.id,o.id+"|"+o.code)))}catch(e){$("hvDispatchStatus").textContent=e.message}}else if(value!=="custom")applyScenario(value)});
 $("hvStationHoldApply")?.addEventListener("click",()=>{const [id,code]=$("hvStationHoldStop").value.split("|");if(id&&code)applyScenario("stationHold",{id,code,seconds:Number($("hvStationHoldMinutes").value)*60})});
 $("hvRoster")?.addEventListener("toggle",()=>updateHvRoster());
 $("hvCustomApply")?.addEventListener("click",()=>{const a=$("hvCustomTrain1").value,b=$("hvCustomTrain2").value;if(!a||a===b){$("hvDispatchStatus").textContent="異なる営業列車を指定してください";return}const request={[a]:Number($("hvCustomDelay1").value)*60};if(b)request[b]=Number($("hvCustomDelay2").value)*60;applyScenario("custom",request)});
}
window.addEventListener("hashchange",switchTab);switchTab();scheduleRailInit();setInterval(()=>{if(!$("operation").hidden)tick();else last=performance.now()},500);
