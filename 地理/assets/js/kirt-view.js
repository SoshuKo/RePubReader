// KIRT view: the shared Tsapa/Havareiki local renderer, with KIRT stations,
// Bilaytsa depot and the locked KMRT connection boundary as places.
const KirtView=(()=>{
 function mount(model,fleet,els){
  const view=LocalRailScene.mount(model,fleet,els,{
   name:"イラー中央〜セラン中央",
   lineLabel:"KIRT旅客短絡線",
   clampKm:true,
   km:0,
   maxMeters:model.spec.lengthM,
   stations:model.stations,
   observations:model.observations,
   followUnits:model.allUnits,
   scenery:true,
   facilityStatus:"ビライツァ車両基地・KMRT接続境界（鎖錠）"
  });
  return view;
 }
 return {mount};
})();
if(typeof module!=="undefined")module.exports=KirtView;
