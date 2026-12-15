"use strict";
const fs=require("node:fs"),path=require("node:path"),read=p=>fs.readFileSync(path.join(__dirname,"../js",p),"utf8"),n=require("../js/rail-network.js"),t=require("../js/rail-timetable.js"),k=require("../railway/klv-9-design.js"),d=require("../railway/metro1-design.js"),e=require("../js/metro1-operation.js"),m=require("../js/metro1-mainline.js"),F=require("../js/havareiki-fleet.js"),H=require("../js/havareiki-depot.js"),G=require("../js/havareiki-geometry.js"),A=require("../js/havareiki-approaches.js"),D=require("../js/darfley-depot.js"),Y=require("../js/yashaan-depot.js"),B=require("../js/border-corridor.js"),tr=t.build(n.lines,n.ST,n.BT),engine=e.create(d,tr),mainline=m.createCorridor(engine,k,tr),fleet=F.create(tr,mainline),plan=H.create(tr,fleet,k),ret=plan.returnRun,locals={"30":A.extend(G.create(plan,fleet,k),fleet,k),"D0":D.create(tr,fleet,k,ret),"34":Y.create(fleet,k,ret)},east=B.create(n,tr,fleet,k,locals,ret),R=require("../js/radeiki-depot.js"),RA=require("../js/radeiki-approaches.js"),W=require("../js/mountain-corridor.js"),M=require("../js/mountain-control.js"),rd=RA.extend(R.create(tr,fleet,k),fleet,k),mountain=W.extend(east,rd,n,tr,fleet,k);
mainline.depotService=require("../js/maridia-depot-service.js").create(engine,mainline,fleet,k);
mountain.control=M.extend(require("../js/east-control.js").create(east,k),mountain,k);
mainline.triportService=require("../js/triport-depot-service.js").create(engine,mainline,fleet,k);
const central=require("../js/central-corridor.js").extend(mountain,rd,n,tr,fleet,k,F.attach(mainline,fleet),engine);
central.control=require("../js/central-control.js").extend(mountain.control,central,k);
const old=require("../js/urban-corridor.js").extend(central,n,tr,fleet,F.attach(mainline,fleet),engine);
const freight=require("../js/havareiki-freight.js"),loco=require("../railway/klv-l16-design.js"),model=freight.extend(old,loco);

const S=require("../js/havareiki-scenery.js"),C=require("../js/havareiki-control.js"),BV=require("../js/havareiki-block-view.js"),RV=require("../js/havareiki-route-view.js");
const before=require("../js/havareiki-maintenance.js").extend(model,loco),after=S.extend(C.extend(before,F.attach(mainline,fleet),engine,k)),ok=(v,m)=>{if(!v)throw Error(m)};
ok(after.frame===before.frame&&after.tracks===before.tracks&&after.platforms===before.platforms&&after.elevation===before.elevation,"Preserve operation and physical geometry");
const c=after.control;
ok(c.urban.blocks.length===162&&c.urban.blocks.filter(b=>b.platform).length===6,"Urban protection");
ok(c.urban.blocks.reduce((n,b)=>n+b.reservations.length,0)===9118,"Existing urban reservations");
ok(before.control.blocks.every(b=>c.blocks.includes(b)),"Preserve old blocks");
let checks=0,occupied=0,conflicts=0;
for(let sec=0;sec<86400;sec+=60){
 const snap=c.snapshot(0,sec);
 for(const r of snap.rows){checks++;if(r.state==="conflict")conflicts++;if(r.units.length||r.locked){occupied++;ok(c.liveAspect(r.id,sec,snap.states,0).aspect==="red","Protected block "+r.id)}}
}
for(const [km,z] of [[210,"steppe"],[300,"mountain"],[420,"desert"],[500,"basin"],[570,"farmland"],[620,"mountain"]]){
 ok(S.zone(km,"woodland")===z,"Climate band "+km);
 const a=S.features(km*1000,65,z);ok(a.length>0&&JSON.stringify(a)===JSON.stringify(S.features(km*1000,65,z)),"Deterministic features");
}
class El{constructor(){this.children=[];this.attrs={}}setAttribute(k,v){ok(!/NaN|Infinity|undefined/.test(String(v)),"Finite SVG "+k);this.attrs[k]=v}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}}
const doc={createElementNS:()=>new El()},host=new El(),summary=new El(),host2=new El(),summary2=new El(),bv=BV.mount(doc,after,host,summary),rv=RV.mount(doc,after,host2,summary2);
for(const km of [0,5,38,76,232.2,434.3,514.3,687.2]){bv.render(0,43200,km,true);rv.render(0,43200,km*1000,true)}
ok(host.children[0].children.length===689,"Overview markers");
console.log({blocks:c.blocks.length,checks,occupied,conflicts,routes:c.routes.length});
