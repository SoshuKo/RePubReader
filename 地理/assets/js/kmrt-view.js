// KMRT view: the shared Tsapa/Havareiki local renderer, with Goneiki-line
// stations, the Goneiki depot, the shared Bilaytsa depot and the Seran/BRT
// connection boundaries as places.
const KmrtView=(()=>{
 function mount(model,fleet,els){
  const view=LocalRailScene.mount(model,fleet,els,{
   name:"ビライツァ〜ゴネイキ",
   lineLabel:"KMRTゴネイキ線",
   clampKm:true,
   km:0,
   maxMeters:model.spec.lengthM,
   stations:model.stations,
   observations:model.observations,
   followUnits:model.allUnits,
   scenery:true,
   facilityStatus:"ゴネイキ車両基地・ビライツァ車両基地（KIRT共用）・セラン線/BRT接続境界（鎖錠）"
  });
  return view;
 }
 return {mount};
})();
if(typeof module!=="undefined")module.exports=KmrtView;
