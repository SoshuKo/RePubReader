const StationScene={select(code,mode,a){if(mode==="metro"){if(a.metro1&&/^M1-[0-6]$/.test(code))return {key:"metro1",place:code};if(a.metro2&&/^M2-[0-4]$/.test(code))return {key:"metro2",place:code};return null}if(a.border&&(a.urban&&["20","05"].includes(code)||["30","D0","31","32","33","34"].includes(code)||a.mountain&&["29","2A","2B","2C","2D","2E","2F"].includes(code)||a.central&&["22","23","24","25","26","27","28"].includes(code)))return {key:"border",place:code};if(a.rail&&["0A","70","71","72","73","74"].includes(code))return {key:"rail",place:code};const local={"29":"radeiki","30":"havareiki","34":"yashaan","D0":"darfley"}[code];if(local&&a[local])return {key:local,place:"station"};const main={"20":"M1-0","05":"yila","22":"maridia"}[code];return main&&a.metro1?{key:"metro1",place:main}:null}};
/* Cross-view navigation only: both views retain their existing models and the shared clock. */
StationScene.linkedDetails=[["M1-0","20","トライポート駅・地下鉄接続"],["HTP","20","トライポート幹線留置所"],["bridge","20","タネイ連絡鉄道橋・地下鉄並走"],["yila","05","イラー中央駅・都市圏詳細"],["maridia","22","マリディア駅・都市圏詳細"],["maridiaDepot","22","イラー・マリディア総合車庫"],["transfer","22","車輌搬入出線・都市圏詳細"]].map(([place,station,label])=>({place,station,label,value:"detail:"+place}));
StationScene.bindLinkedDetails=function(border,metro,handlers){
 const doc=border.ownerDocument,entries=StationScene.linkedDetails.filter(e=>handlers.hasPlace(e.place));
 if(!entries.length)return null;
 const group=doc.createElement("optgroup");group.label="都市圏・地下鉄連携の詳細情景";
 for(const e of entries){const opt=doc.createElement("option");opt.value=e.value;opt.textContent=e.label;group.append(opt)}
 border.append(group);
 const back=doc.createElement("option");back.value="detail:return";back.textContent="幹線全線へ戻る（移動元の駅）";back.hidden=true;back.disabled=true;metro.append(back);
 let active=null,mode="",detail="";
 function sync(nextMode,nextDetail){mode=nextMode;detail=nextDetail;if(mode!=="rail"||detail!=="metro1")active=null;back.hidden=back.disabled=!active}
 border.addEventListener("change",event=>{
  const entry=entries.find(e=>e.value===border.value);
  if(!entry||mode!=="rail"||detail!=="border")return;
  event.stopImmediatePropagation();
  active=entry;border.value="free";handlers.open(entry);
 },true);
 metro.addEventListener("change",event=>{
  if(metro.value!==back.value||!active||mode!=="rail"||detail!=="metro1")return;
  event.stopImmediatePropagation();const entry=active;active=null;metro.value="";back.hidden=back.disabled=true;handlers.back(entry);
 },true);
 return {sync};
};
if(typeof module!=="undefined")module.exports=StationScene;