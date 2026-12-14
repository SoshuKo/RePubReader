
"use strict";
const $=id=>document.getElementById(id), {lines,ST,BT}=RailNetwork;
const trains=RailTimetable.build(lines,ST,BT), types={local:"普通",rapid:"急行",semi:"区間特急",limited:"特急",intl:"国際特急",airport:"空港急行",brt:"BRT",freight:"貨物"};
const canonical=n=>({"ナラター":"イラー中央","マラゼイ":"アーケイ中央"}[n]||n);
const fmt=(n,day=false)=>{n=Math.floor(n+1e-7);const d=Math.floor(n/1440);return (day&&d?"翌"+(d>1?d+"日 ":""):"")+String(Math.floor((n%1440)/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")};
const now=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()+d.getSeconds()/60};
const readTime=v=>{const [h,m]=v.split(":").map(Number);return h*60+m};
const metro=l=>l.startsWith("地下鉄");
const title=t=>t.line+" "+types[t.type]+(t.name&&t.name!==t.line?" "+t.name:"");
const terminal=t=>t.events.at(-1).name;
const svg=(tag,attrs={},txt="")=>{const node=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);if(txt)node.textContent=txt;return node};
const map=$("map");
const lcd=RailLCD.mount($("trainLCD"),lines);
let mode="rail",selectedStation=null,selectedTrain=null,following=false,minute=now(),last=performance.now(),paused=false,view={x:0,y:0,w:1428,h:1005},bounds={w:1428,h:1005};
let stationsGroup,trainsGroup,stationNodes=new Map(),trainNodes=new Map();
let operationDay=0,operationLastMinute=null,operationEngine=null,operationView=null,metroDay=0,metroEngine=null,metroView=null,metroDispatch={},metro1Engine=null,metro1View=null,metro1Day=0,radeikiView=null,havareikiView=null,yashaanView=null;
try {
 if(typeof RailOperation!=="undefined"&&typeof RailOperationData!=="undefined"&&typeof RailOperationView!=="undefined"&&typeof RailDispatch!=="undefined"){
  const scheduled=RailOperation.create(RailOperationData),engine=RailDispatch.create(scheduled,RailOperationData),tt=trains.filter(t=>t.line==="ツァパ線");
  if(tt.length!==18||engine.days.some(d=>d.trips.length!==tt.length||tt.some(t=>{const p=d.tripMap.get(t.id);return !p||JSON.stringify(p.events.map(e=>[e.station,e.arr_min,e.dep_min]))!==JSON.stringify(t.events.map(e=>[e.code,e.arr,e.dep]));})))throw Error("詳細運行のダイヤが現行ダイヤと一致しません");
  engine.setDelay(0);operationEngine=engine;
  operationView=RailOperationView.mount(engine,d=>{operationDay=d;clearSelection();operationView.reset();infoKey="";tick(false)},()=>{if(mode!=="rail")return;$("line").value="ツァパ線";$("line").onchange();$("railOperation").scrollIntoView({block:"start"});},()=>{clearSelection();operationView.reset();infoKey="";tick(false)});
 }
}catch(error){operationEngine=null;operationView=null;console.error("ツァパ線詳細運行:",error);}

try{if(typeof Metro2Operation!=="undefined"&&typeof Metro2Design!=="undefined"&&typeof Metro2View!=="undefined"){metroEngine=Metro2Operation.create(Metro2Design,trains);for(const [key,seconds] of [["delay3",180],["delay5",300]])metroDispatch[key]=Metro2Operation.create(Metro2Design,trains,{incident:{tripId:"metro2-down-420",station:"M2-0",seconds}});const transfer=typeof Metro2Transfer!=="undefined"&&typeof KLVL16Design!=="undefined"?Metro2Transfer.create(metroEngine,KLVL16Design,trains):null;if(transfer)transfer.delayed=Metro2Transfer.create(metroEngine,KLVL16Design,trains,{closureSeconds:180});metroView=Metro2View.mount(metroEngine,Object.fromEntries(["panel","day","open","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","scenario","authority","energy"].map(k=>[k,$("metro2"+k[0].toUpperCase()+k.slice(1))])),d=>{metroDay=d;clearSelection();infoKey="";tick(false)},()=>{if(mode!=="metro")return;$("line").value="地下鉄2号線";$("line").onchange();$("metro2Panel").scrollIntoView({block:"start"})},transfer,(enabled,delayed)=>{clearSelection();infoKey="";if(enabled||delayed){$("mode").value="manual";$("manual").disabled=false;$("manual").value=enabled?"01:00":"07:00";minute=enabled?60:420;paused=true;$("pause").textContent="再開";}tick(false)},metroDispatch);}}catch(error){metroEngine=null;metroView=null;console.error("地下鉄2号線:",error)}

try{if(typeof Metro1Operation!=="undefined"&&typeof Metro1Design!=="undefined"&&typeof Metro1View!=="undefined"){metro1Engine=Metro1Operation.create(Metro1Design,trains);let mainline=typeof Metro1Mainline!=="undefined"&&typeof KLV9Design!=="undefined"?Metro1Mainline.createCorridor(metro1Engine,KLV9Design,trains):null;if(mainline&&typeof HavareikiFleet!=="undefined"){const fleet=HavareikiFleet.create(trains,mainline);if(typeof MaridiaDepotService!=="undefined")mainline.depotService=MaridiaDepotService.create(metro1Engine,mainline,fleet,KLV9Design);if(typeof TriportDepotService!=="undefined")mainline.triportService=TriportDepotService.create(metro1Engine,mainline,fleet,KLV9Design);mainline=HavareikiFleet.attach(mainline,fleet);if(typeof YashaanDepot!=="undefined"&&typeof YashaanView!=="undefined"){try{const ret=HavareikiDepot.create(trains,fleet,KLV9Design).returnRun;yashaanView=YashaanView.mount(YashaanDepot.create(fleet,KLV9Design,ret),fleet,{panel:$("yashaanPanel"),root:$("yashaanRoot"),place:$("yashaanPlace"),follow:$("yashaanFollow"),rows:$("yashaanRows"),status:$("yashaanStatus")});$("yashaanOpen").onclick=()=>{$("yashaanPanel").open=true;$("yashaanPanel").scrollIntoView({block:"start"});tick(false)}}catch(error){console.error("ヤシャーン:",error)}}if(typeof HavareikiGeometry!=="undefined"&&typeof HavareikiView!=="undefined"){try{havareikiView=HavareikiView.mount(HavareikiApproaches.extend(HavareikiGeometry.create(HavareikiDepot.create(trains,fleet,KLV9Design),fleet,KLV9Design),fleet,KLV9Design),fleet,{panel:$("havareikiPanel"),root:$("havareikiRoot"),place:$("havareikiPlace"),follow:$("havareikiFollow"),rows:$("havareikiRows"),status:$("havareikiStatus")});$("havareikiOpen").onclick=()=>{$("havareikiPanel").open=true;$("havareikiPanel").scrollIntoView({block:"start"});tick(false)}}catch(error){console.error("ハヴァレイキ:",error)}}if(typeof RadeikiDepot!=="undefined"&&typeof RadeikiView!=="undefined"){try{radeikiView=RadeikiView.mount(RadeikiApproaches.extend(RadeikiDepot.create(trains,fleet,KLV9Design),fleet,KLV9Design),fleet,{panel:$("radeikiPanel"),root:$("radeikiRoot"),place:$("radeikiPlace"),follow:$("radeikiFollow"),rows:$("radeikiRows"),status:$("radeikiStatus")});$("radeikiOpen").onclick=()=>{$("radeikiPanel").open=true;$("radeikiPanel").scrollIntoView({block:"start"});tick(false)}}catch(error){console.error("ラデイキ:",error)}}}const daleyTransfer=typeof Metro1Transfer!=="undefined"&&typeof KLVL16Design!=="undefined"?Metro1Transfer.create(metro1Engine,KLVL16Design,trains):null;if(daleyTransfer){daleyTransfer.depot=Metro1Transfer.createDepot(metro1Engine,KLVL16Design,trains);if(typeof Metro1Workshop!=="undefined"&&typeof KLV9Design!=="undefined")daleyTransfer.workshop=Metro1Workshop.create(metro1Engine,KLV9Design,KLVL16Design,trains)}metro1View=Metro1View.mount(metro1Engine,Object.fromEntries(["panel","day","open","place","follow","position","km","zoom","root","caption","location","blocks","rows","status","mainline","scenario","transferStatus","fleetRows"].map(k=>[k,$("metro1"+k[0].toUpperCase()+k.slice(1))])),d=>{metro1Day=d;clearSelection();infoKey="";tick(false)},()=>{if(mode!=="metro")return;$("line").value="地下鉄1号線";$("line").onchange();$("metro1Panel").scrollIntoView({block:"start"})},mainline,daleyTransfer,enabled=>{clearSelection();infoKey="";if(enabled){$("mode").value="manual";$("manual").disabled=false;$("manual").value="01:00";minute=60;paused=true;$("pause").textContent="再開"}tick(false)});}}catch(error){metro1Engine=null;metro1View=null;console.error("地下鉄1号線:",error)}
function lineOptions(){const available=lines.filter(l=>metro(l.name)===(mode==="metro"));$("line").replaceChildren(new Option("全路線","all"),...available.map(l=>new Option(l.name,l.name)));$("tableLine").replaceChildren(...available.map(l=>new Option(l.name,l.name)));renderTable();}
function activeLine(l){return $("line").value==="all"||$("line").value===l}
function visible(t){return metro(t.line)===(mode==="metro")&&t.lines.some(activeLine)}
function fit(){view={x:0,y:0,w:bounds.w,h:bounds.h};applyView()}
function applyView(){view.x=Math.min(bounds.w-view.w,Math.max(0,view.x));view.y=Math.min(bounds.h-view.h,Math.max(0,view.y));map.setAttribute("viewBox",[view.x,view.y,view.w,view.h].join(" "))}
function zoom(f,x=view.x+view.w/2,y=view.y+view.h/2){const w=Math.max(bounds.w/8,Math.min(bounds.w,view.w*f)),ratio=w/view.w;view.x=x-(x-view.x)*ratio;view.y=y-(y-view.y)*ratio;view.w=w;view.h*=ratio;applyView()}
function coord(clientX,clientY){const p=map.createSVGPoint();p.x=clientX;p.y=clientY;return p.matrixTransform(map.getScreenCTM().inverse())}
const pointers=new Map();
map.addEventListener("wheel",e=>{e.preventDefault();const p=coord(e.clientX,e.clientY);zoom(e.deltaY>0?1.18:.85,p.x,p.y)},{passive:false});
map.addEventListener("pointerdown",e=>{if(e.target.closest(".map-station,.map-train"))return;map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})});
map.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];if(other){const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y),p=coord((e.clientX+other.x)/2,(e.clientY+other.y)/2);if(a>2&&b>2)zoom(a/b,p.x,p.y)}else{const p=coord(old.x,old.y),q=coord(e.clientX,e.clientY);view.x+=p.x-q.x;view.y+=p.y-q.y;applyView()}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])map.addEventListener(ev,e=>pointers.delete(e.pointerId));
$("plus").onclick=()=>zoom(.75);$("minus").onclick=()=>zoom(1.33);$("fit").onclick=fit;
map.addEventListener("keydown",e=>{if(e.key==="+"||e.key==="="){zoom(.75);e.preventDefault()}else if(e.key==="-"){zoom(1.33);e.preventDefault()}else if(e.key.startsWith("Arrow")){const d=view.w*.12;view.x+=e.key==="ArrowRight"?d:e.key==="ArrowLeft"?-d:0;view.y+=e.key==="ArrowDown"?d:e.key==="ArrowUp"?-d:0;applyView();e.preventDefault()}});
function activate(node,fn){node.addEventListener("click",fn);node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}})}
function drawMap(){map.replaceChildren();stationNodes=new Map();trainNodes=new Map();bounds=mode==="metro"?{w:1200,h:570}:{w:1428,h:1005};
 if(mode==="rail"){map.append(svg("image",{href:"assets/maps/鉄道路線図.png",width:1428,height:1005}));}
 else{map.append(svg("rect",{width:1200,height:570,fill:"#faf9f5"}));for(const l of lines.filter(l=>metro(l.name)&&activeLine(l.name))){const p=l.stations.map(s=>ST[s[2]]);map.append(svg("text",{x:40,y:p[0][1]-72,"font-size":26,"font-weight":700},l.name+(l.name.includes("1")?"　イラー":"　アーケイ")));map.append(svg("polyline",{points:p.map(x=>x.join(",")).join(" "),fill:"none",stroke:l.color,"stroke-width":9,"stroke-linecap":"round"}));}}
 stationsGroup=svg("g");trainsGroup=svg("g");map.append(stationsGroup,trainsGroup);
 for(const l of lines.filter(l=>metro(l.name)===(mode==="metro")&&activeLine(l.name))){for(const [name,mark,code] of l.stations){if(stationNodes.has(code))continue;const [x,y]=ST[code],n=svg("g",{class:"map-station",transform:"translate("+x+" "+y+")",tabindex:"0",role:"button","aria-label":name});n.append(svg("circle",{r:mode==="metro"?9:mark==="hub"?6:4.8}),svg("title",{},name));if($("names").checked)n.append(svg("text",{x:mode==="metro"?0:8,y:mode==="metro"?32:-7,"font-size":mode==="metro"?16:12,"text-anchor":mode==="metro"?"middle":"start"},name));activate(n,()=>showStation(code,name));stationsGroup.append(n);stationNodes.set(code,n);}}
 $("legend").replaceChildren(...lines.filter(l=>metro(l.name)===(mode==="metro")&&activeLine(l.name)).map(l=>{const el=document.createElement("span");el.className="line-key";el.style.setProperty("--line",l.color);const bar=document.createElement("i");el.append(bar,document.createTextNode(l.name));return el}));fit();tick(false);
}
function selectedMetroEngine(){return metroDispatch[$("metro2Scenario")?.value]||metroEngine;}
function actualTrain(t){if(metroEngine&&t.line==="地下鉄2号線")return selectedMetroEngine().actualTrip(t);return operationEngine&&t.line==="ツァパ線"?operationEngine.actualTrip(operationDay,t):t;}
function position(t,m){if(metro1Engine&&t.line==="地下鉄1号線")return metro1Engine.position(metro1Day,m*60,t);if(metroEngine&&t.line==="地下鉄2号線")return selectedMetroEngine().position(metroDay,m*60,t);if(operationEngine&&t.line==="ツァパ線"){const p=operationEngine.mapPosition(operationDay,m*60,t);if(p?.at==="キラゴー"&&operationEngine.frame(operationDay,m*60).filter(s=>s.kind==="dwell"&&s.station==="71").length===2)p.x+=t.service==="tsapa-down"?-8:8;return p;}const e=t.events;if(m<e[0].dep||m>=e.at(-1).arr)return null;for(let i=0;i<e.length-1;i++){const a=e[i],b=e[i+1];if(m>=a.arr&&m<a.dep)return {x:a.xy[0],y:a.xy[1],at:a.name,next:e.slice(i+1).find(x=>x.stop)?.name};if(m>=a.dep&&m<b.arr){let f=(m-a.dep)/(b.arr-a.dep),u=a.xy,v=b.xy,mid=t.segments[i].mid;if(mid){if(f<.5){v=mid;f*=2}else{u=mid;f=(f-.5)*2}}return {x:u[0]+(v[0]-u[0])*f,y:u[1]+(v[1]-u[1])*f,from:a.name,to:b.name,next:e.slice(i+1).find(x=>x.stop)?.name}}}return null}
function clearSelection(){lcd.close();selectedStation=null;selectedTrain=null;following=false;$("followTools").hidden=true;$("announce").checked=false;$("announcement").hidden=true;$("details").innerHTML="<p>地図上の駅または列車を選択してください。</p>"}
function showStation(code,name){clearSelection();selectedStation={code,name};stationInfo()}
function stationInfo(){if(!selectedStation)return;const {code,name}=selectedStation;const departures=trains.filter(visible).filter(t=>t.type!=="freight").map(actualTrain).flatMap(t=>t.events.slice(0,-1).filter(e=>e.code===code&&e.stop&&e.dep>=minute).map(e=>({t,e}))).sort((a,b)=>a.e.dep-b.e.dep).slice(0,7);$("details").innerHTML="<strong>"+name+"</strong><p>次の発車</p>"+(departures.length?'<ul class="departures">'+departures.map(({t,e})=>"<li><time>"+fmt(e.dep)+"</time><span>"+title(t)+"<br>"+terminal(t)+" 行</span></li>").join("")+"</ul>":"<p>本日の運行は終了しました。</p>")+"<button id='stationRoute'>この駅から検索</button>";$("stationRoute").onclick=()=>{$("from").value=name;location.hash="route"}}
function showTrain(t){clearSelection();selectedTrain=t;$("followTools").hidden=false;$("follow").textContent="列車を追跡";trainInfo(position(t,minute));lcd.open(actualTrain(t),minute)}
function refreshUnitInfo(p){const el=$("railUnitDetails");if(!el||!selectedTrain)return;if(metro1Engine&&selectedTrain.line==="地下鉄1号線"){const role=metro1Engine.byTrip.get(selectedTrain.id),unit=metro1Engine.dayMaps[metro1Day].get(role);el.textContent=unit?"KLV-M2形100番台　"+unit+(p?"　"+p.speed.toFixed(1)+" km/h":"　運行時間外"):"";return;}if(metroEngine&&selectedTrain.line==="地下鉄2号線"){const role=metroEngine.byTrip.get(selectedTrain.id),unit=metroEngine.dayMaps[metroDay].get(role);el.textContent=unit?"KLV-M2形　"+unit+(p?"　"+p.speed.toFixed(1)+" km/h"+(p.delaySeconds?"　遅れ "+Math.ceil(p.delaySeconds/60)+"分":"")+(p.waitReason?"　"+p.waitReason:""):"　運行時間外"):"";return;}if(!operationEngine)return;const trip=operationEngine.days[operationDay].tripMap.get(selectedTrain.id);el.textContent=trip?"KLV-EV1形　"+trip.unit+(p?"　"+p.speed.toFixed(1)+" km/h"+(p.soc===null?"":"　SOC "+p.soc.toFixed(1)+"%")+(p.delaySeconds?"　遅れ "+Math.floor(p.delaySeconds/60)+"分":"")+(p.waitReason?"　"+p.waitReason:"") : "　運行時間外"):"";}
function trainInfo(p){if(!selectedTrain)return;const t=actualTrain(selectedTrain);const stops=t.events.filter(e=>e.stop);$("details").innerHTML="<strong>"+title(t)+"</strong><p>"+t.events[0].name+" 発 "+fmt(t.events[0].dep)+"<br>"+terminal(t)+" 行 "+fmt(t.events.at(-1).arr)+" 着</p><p>"+(p?(p.at?p.at+" 停車中":p.from+" → "+p.to+" 走行中"):"運行時間外")+"</p><details><summary>停車駅と時刻</summary><ul class='departures'>"+stops.map((e,i)=>"<li><time>"+fmt(i===stops.length-1?e.arr:e.dep)+"</time><span>"+e.name+"</span></li>").join("")+"</ul></details>";if(operationEngine&&t.line==="ツァパ線"||metroEngine&&t.line==="地下鉄2号線"||metro1Engine&&t.line==="地下鉄1号線"){const el=document.createElement("p");el.id="railUnitDetails";$("details").append(el);refreshUnitInfo(p);}const old=$("announcement");old.hidden=!($("announce").checked&&p);if(!old.hidden)old.textContent=p.at?"この列車は、"+types[t.type]+"、"+terminal(t)+"行きです。":"次は、"+p.next+"、"+p.next+"です。"}
$("lcdOpen").onclick=()=>{if(selectedTrain)lcd.open(actualTrain(selectedTrain),minute)};
$("follow").onclick=()=>{following=!following;$("follow").textContent=following?"追跡解除":"列車を追跡"};$("announce").onchange=()=>{if(selectedTrain)trainInfo(position(selectedTrain,minute))};
let infoKey="";
function tick(advance=true){const t=performance.now();if(advance&&!paused){if($("mode").value==="live"&&+$("speed").value===1)minute=now();else minute=(minute+(t-last)/60000*(+$("speed").value))%1440;}last=t;if(advance&&!paused&&operationLastMinute!==null&&operationLastMinute-minute>720){if(operationEngine)operationDay=(operationDay+1)%operationEngine.days.length;if(metroEngine)metroDay=(metroDay+1)%metroEngine.cycleDays;if(metro1Engine)metro1Day=(metro1Day+1)%metro1Engine.cycleDays;clearSelection();operationView?.reset();infoKey="";}operationLastMinute=minute;$("clock").textContent=fmt(minute);$("clockMode").textContent=$("mode").value==="live"&&+$("speed").value===1&&!paused?"現在時刻":paused?"停止中":"表示時刻";if(!trainsGroup)return;const live=new Set();let count=0;
 for(const tr of trains){if(!visible(tr))continue;const p=position(tr,minute);if(!p)continue;count++;live.add(tr.id);let n=trainNodes.get(tr.id);if(!n){n=svg("g",{class:"map-train",role:"button",tabindex:0,"aria-label":title(tr)+" "+terminal(tr)+"行"});n.append(svg("circle",{r:mode==="metro"?10:7,fill:tr.color}),svg("title",{},title(tr)+" "+terminal(tr)+"行"));activate(n,()=>showTrain(tr));trainNodes.set(tr.id,n);trainsGroup.append(n)}n.setAttribute("transform","translate("+p.x+" "+p.y+")");n.firstChild.setAttribute("stroke",selectedTrain?.id===tr.id?"#141b17":"#fff");if(following&&selectedTrain?.id===tr.id){view.x=p.x-view.w/2;view.y=p.y-view.h/2;applyView()}}
 for(const [id,n] of trainNodes)if(!live.has(id)){n.remove();trainNodes.delete(id)}$("count").textContent=count?"運行中 "+count+"本":minute<300?"営業開始前":"運行中の列車はありません";
 if(selectedTrain){lcd.update(actualTrain(selectedTrain),minute);const p=position(selectedTrain,minute),key=selectedTrain.id+"|"+(p?.at||p?.from||"")+"|"+(p?.to||"");if(key!==infoKey){infoKey=key;trainInfo(p)}refreshUnitInfo(p)}else if(selectedStation&&infoKey!==selectedStation.code+"|"+Math.floor(minute)){infoKey=selectedStation.code+"|"+Math.floor(minute);stationInfo()}
 if(operationView)operationView.render(operationDay,minute*60,mode==="rail"&&$("line").value==="ツァパ線",mode==="rail",paused?0:+$("speed").value);
 $("radeikiOpen").hidden=!radeikiView||mode!=="rail";$("radeikiPanel").hidden=!radeikiView||mode!=="rail";radeikiView?.sync(metro1Day,minute*60,mode==="rail");$("havareikiOpen").hidden=!havareikiView||mode!=="rail";$("havareikiPanel").hidden=!havareikiView||mode!=="rail";havareikiView?.sync(metro1Day,minute*60,mode==="rail");$("yashaanOpen").hidden=!yashaanView||mode!=="rail";$("yashaanPanel").hidden=!yashaanView||mode!=="rail";yashaanView?.sync(metro1Day,minute*60,mode==="rail");
 $("metro1Open").hidden=!metro1View||mode!=="metro";if(metro1View)metro1View.sync(metro1Day,minute*60,mode==="metro"&&$("line").value==="地下鉄1号線",paused?0:+$("speed").value);
 $("metro2Open").hidden=!metroView||mode!=="metro";if(metroView)metroView.sync(metroDay,minute*60,mode==="metro"&&$("line").value==="地下鉄2号線",paused?0:+$("speed").value);
}
$("mode").onchange=()=>{$("manual").disabled=$("mode").value!=="manual";minute=$("manual").disabled?now():readTime($("manual").value);tick(false)};$("manual").oninput=()=>{if($("manual").value){minute=readTime($("manual").value);tick(false)}};$("speed").onchange=()=>{last=performance.now();tick(false)};$("pause").onclick=()=>{paused=!paused;$("pause").textContent=paused?"再開":"一時停止";last=performance.now();tick(false)};
$("line").onchange=()=>{clearSelection();drawMap()};$("names").onchange=()=>{const saved={...view};drawMap();view=saved;applyView()};$("tableLine").onchange=renderTable;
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
function switchTab(){const key=location.hash.slice(1),articleMatch=/^geo\/(\d+)$/.exec(key),tab=articleMatch?"geo":["rail","metro","route","geo"].includes(key)?key:"rail";for(const a of document.querySelectorAll("[data-tab]")){if(a.dataset.tab===tab)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}$("operation").hidden=!["rail","metro"].includes(tab);if($("operation").hidden){operationView?.render(operationDay,minute*60,false,false,0);metroView?.sync(metroDay,minute*60,false,0);metro1View?.sync(metro1Day,minute*60,false,0);}$("route").hidden=tab!=="route";$("geo").hidden=tab!=="geo";if(tab==="geo"){if(articleMatch&&parishDatabase[articleMatch[1]]?.pageUrl){showParish(articleMatch[1]);openParishArticle(articleMatch[1],true)}else hideParishArticle()}if(tab==="rail"||tab==="metro"){mode=tab;operationView?.reset();$("mapTitle").textContent=tab==="metro"?"地下鉄運行図":"鉄道運行マップ";clearSelection();lineOptions();drawMap()}}
window.addEventListener("hashchange",switchTab);switchTab();setInterval(()=>{if(!$("operation").hidden)tick();else last=performance.now()},500);
