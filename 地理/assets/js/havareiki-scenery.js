const HavareikiScenery=(()=>{
 const palettes={desert:["#d2b58a","#b99a70"],steppe:["#c0b48a","#a4986c"],mountain:["#9d9c88","#777e70"],basin:["#a4b496","#78916f"],valley:["#a4b496","#80956c"],farmland:["#bdc49b","#a1ad79"],woodland:["#9ba98e","#73896a"],upland:["#aca78e","#8c8972"],station:["#b7b7a4","#a4aa93"],bridge:["#7095a1","#668b9a"],coast:["#9db8a4","#7d9c8a"]};
 function zone(k,original){if(original==="bridge"||original==="station")return original;if(k>=199.9&&k<275.3)return "steppe";if(k>=412&&k<451)return "desert";if(k>=396&&k<412||k>=451&&k<471)return "steppe";if(k>=471&&k<541.1)return "basin";if(k>=541.1&&k<610)return "farmland";if(k>=610&&k<=687.2||k>=275.3&&k<396)return "mountain";return original}
 function extend(model){const old=model.landscape,base=model.spec.chainageKm;return {...model,landscape(x,y=0){const original=old(x,y);if(y< -90&&x>=model.spec.branch.turnouts[0].x)return original;return zone(base+x/1000,original)},scenery:{zone,palettes}}}
 const noise=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453123;return v-Math.floor(v)};
 // deterministic feature geometry; no scene text, no random changes with time or panning.
 function features(x,y,zone){const r=noise(x,y),a=2+r*3;
 if(zone==="desert")return [{kind:"ripple",p:[[x-a,y-3,.04],[x,y-2.7,.04],[x+a,y-3,.04]],color:"#b89669"},{kind:"dune",p:[[x-a,y-2,0],[x+a,y-2,0],[x+a*.5,y+1,.6+r*1.8],[x-a*.4,y+1,.6+r*1.8]],color:"#c4a477"},{kind:"dune",p:[[x-a*.4,y+1,.6+r*1.8],[x+a*.5,y+1,.6+r*1.8],[x+a,y+4,0],[x-a,y+4,0]],color:"#ddc294"}];
 if(zone==="mountain"&&Math.abs(y)>55){const h=12+r*11;return [{kind:"ridge",p:[[x-8,y-5,0],[x+8,y-5,0],[x+3,y,h],[x-4,y,h*.78]],color:"#929585"},{kind:"ridge",p:[[x+8,y-5,0],[x+8,y+5,0],[x+3,y,h]],color:"#b1afa0"},{kind:"strata",p:[[x-5,y-3,2],[x+4,y-2,4],[x+6,y-1,2]],color:"#777c70"}]};if(zone==="mountain")return [{kind:"rock",p:[[x-a,y-2,0],[x+a,y-2,0],[x+1,y+1,3+r*6],[x-a*.45,y+3,1.3]],color:"#878b7c"},{kind:"rock",p:[[x+a,y-2,0],[x+a,y+3,0],[x+1,y+1,3+r*6]],color:"#b3b0a1"}];
 if(zone==="steppe")return [{kind:"scrub",p:[[x-1.4,y,0],[x-.7,y+.4,.55],[x,y,0],[x+.6,y+.3,.8],[x+1.5,y,0]],color:"#847f58"}];
 if(zone==="farmland")return Array.from({length:4},(_,i)=>({kind:"furrow",p:[[x-5,y+i*1.3,.01],[x+5,y+i*1.3,.01]],color:i%2?"#8a9966":"#b8b48a"}));
 if(zone==="basin"||zone==="woodland"||zone==="valley")return [{kind:"scrub",p:[[x-1.5,y,0],[x-.8,y,.8],[x,y,0],[x+.8,y,1.15],[x+1.5,y,0]],color:"#647f60"}];
 if(zone==="coast"){const sea=y>18;return sea?[{kind:"wave",p:[[x-6,y,.05],[x-2,y+.8,.05],[x+2,y,.05],[x+6,y+.8,.05]],color:"#7fa8b8"},{kind:"wave",p:[[x-5,y+4,.05],[x,y+4.8,.05],[x+5,y+4,.05]],color:"#93bcc9"}]:[{kind:"scrub",p:[[x-1.5,y,0],[x-.8,y,.7],[x,y,0],[x+.8,y,1.0],[x+1.5,y,0]],color:"#6d8a68"}]}
 if(zone==="bridge")return [{kind:"wave",p:[[x-6,y,.02],[x-2,y+.7,.02],[x+2,y,.02],[x+6,y+.7,.02]],color:"#6f9dab"}];
 if(zone==="upland")return [{kind:"rock",p:[[x-a,y-2,0],[x+a,y-2,0],[x+1,y+1,2+r*4],[x-a*.45,y+3,1]],color:"#8f8c7c"},{kind:"scrub",p:[[x-1.2,y+3,0],[x-.6,y+3,.7],[x,y+3,0],[x+.7,y+3,.9],[x+1.3,y+3,0]],color:"#7a8464"}];
 if(zone==="station")return [{kind:"scrub",p:[[x-1.2,y,0],[x-.6,y,.6],[x,y,0],[x+.7,y,.8],[x+1.3,y,0]],color:"#6d8263"}];
 return [];
 }
 return {extend,zone,palettes,features};
})();if(typeof module!=="undefined")module.exports=HavareikiScenery;
