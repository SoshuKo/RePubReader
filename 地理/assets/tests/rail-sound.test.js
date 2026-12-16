"use strict";
// Railway SE helpers: speed, acceleration and camera-distance mapping must
// stay aligned with the approved audition balance (deep motor hum, dominant
// rail/wheel sound, arrival chime without language).
const S=require("../js/rail-sound.js");
const ok=(v,m)=>{if(!v)throw Error(m)};
const near=(a,b,tol,m)=>ok(Math.abs(a-b)<=tol,`${m}: ${a} vs ${b}`);

// Motor fundamental: low hum, never shrill.
near(S.motorFreq(0),32,0.5,"motor at rest");
near(S.motorFreq(85),104,4,"motor at 85 km/h");
near(S.motorFreq(100),117,4,"motor at 100 km/h");
ok(S.motorFreq(40)<S.motorFreq(80)&&S.motorFreq(80)<S.motorFreq(120),"motor rises with speed");
ok(S.motorFreq(160)<170,"motor stays low at top speed");

// Rail joints every 25 m.
near(S.jointInterval(90),1,0.01,"joint interval at 90 km/h");
near(S.jointInterval(36),2.5,0.01,"joint interval at 36 km/h");
ok(S.jointInterval(0)===Infinity,"no joints at rest");

// Camera distance: centre is loudest, edges fade, zooming in is closer.
ok(S.distanceGain(0,2.5)>S.distanceGain(0.5,2.5),"centre louder than offset");
ok(S.distanceGain(0.5,2.5)>S.distanceGain(1.5,2.5),"far trains fade");
ok(S.distanceGain(0,8)>S.distanceGain(0,1),"zoom in is closer");
ok(S.distanceGain(3,1)<0.05,"off-scene trains are effectively silent");
ok(S.panFromScreen(480)===0&&S.panFromScreen(960)>0.8&&S.panFromScreen(0)<-0.8,"pan follows screen side");
ok(S.lowpassFor(1)>S.lowpassFor(0.2)&&S.lowpassFor(0)>=800,"distance closes high frequencies");

// Acceleration: power strong, coast weaker, regeneration weakest.
ok(S.motorEffort(0.6,60)>S.motorEffort(0,60),"power stronger than coast");
ok(S.motorEffort(0,60)>S.motorEffort(-0.6,60),"coast stronger than regeneration");
ok(S.motorEffort(0.6,0)===0,"no motor sound at rest");

// Arrival chime is the approved four notes, without language.
ok(JSON.stringify(S.CHIME)===JSON.stringify([659.25,783.99,880,783.99]),"chime notes E5 G5 A5 G5");

console.log({motor85:Math.round(S.motorFreq(85)),motor100:Math.round(S.motorFreq(100)),
 gainCentre:+S.distanceGain(0,2.5).toFixed(3),gainEdge:+S.distanceGain(1,2.5).toFixed(3),
 checks:15});
