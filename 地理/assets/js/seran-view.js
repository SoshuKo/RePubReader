// Seran line view: the shared Tsapa/Havareiki local renderer, with Seran
// stations, the Kinono desert signal box, the two terminal stabling
// sites and the coast/KIRT/KMRT/Havareiki connection boundaries as places.
const SeranView=(()=>{
 function mount(model,fleet,els){
  const view=LocalRailScene.mount(model,fleet,els,{
   name:"セラン中央〜アーケイ中央",
   lineLabel:"セラン線",
   clampKm:true,
   km:0,
   maxMeters:model.spec.lengthM,
   stations:model.stations,
   observations:model.observations,
   followUnits:model.allUnits,
   scenery:true,
   facilityStatus:"セラン中央車両基地・アーケイ中央留置線・キノノ砂漠信号場・接続境界"
  });
  return view;
 }
 return {mount};
})();
if(typeof module!=="undefined")module.exports=SeranView;
