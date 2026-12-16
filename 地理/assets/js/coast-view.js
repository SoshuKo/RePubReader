// Coast line view: the shared Tsapa/Havareiki local renderer, with coast
// stations, the four terminal depots and the Havareiki/KIRT/Tsapa/Seran/BRT
// connection boundaries as places.
const CoastView=(()=>{
 function mount(model,fleet,els){
  const view=LocalRailScene.mount(model,fleet,els,{
   name:"ギュラベイ〜デュラベイ",
   lineLabel:"湾岸線",
   clampKm:true,
   km:0,
   maxMeters:model.spec.lengthM,
   stations:model.stations,
   observations:model.observations,
   followUnits:model.allUnits,
   scenery:true,
   facilityStatus:"湾岸の車両基地・港湾設備・共有駅構内"
  });
  return view;
 }
 return {mount};
})();
if(typeof module!=="undefined")module.exports=CoastView;
