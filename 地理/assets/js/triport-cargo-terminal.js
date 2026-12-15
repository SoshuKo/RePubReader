// Triport artificial-island terminal, fictional RePubS scenery.
// Track and building footprints here are new domestic terminal design, not a survey.
const TriportCargoTerminal=(()=>{
 "use strict";
 const ns="http://www.w3.org/2000/svg";
 const bounds={lo:-325,hi:745,lowY:-392,highY:-26};
 const observed=[
  {id:"TP-F-rail",label:"トライポート貨物ターミナル・鉄道積替え",p:[385,-100]},
  {id:"TP-F-stack",label:"トライポート貨物ターミナル・コンテナ蔵置場",p:[370,-174]},
  {id:"TP-F-quay",label:"トライポート貨物ターミナル・岸壁",p:[388,-266]},
  {id:"TP-F-gate",label:"トライポート貨物ターミナル・搬出入ゲート",p:[-154,-144]}
 ];
 const roads=[
  {id:"north-perimeter",x0:-286,x1:677,y0:-65,y1:-52,axis:"x",type:"perimeter"},
  {id:"waterfront-transfer",x0:-254,x1:667,y0:-227,y1:-213,axis:"x",type:"transfer"},
  {id:"gate-corridor",x0:-207,x1:-171,y0:-211,y1:-72,axis:"y",type:"gate"},
  {id:"inspection-access",x0:-142,x1:154,y0:-198,y1:-184,axis:"x",type:"inspection"},
  {id:"west-yard-loop",x0:182,x1:196,y0:-213,y1:-138,axis:"y",type:"transfer"},
  {id:"east-yard-loop",x0:635,x1:650,y0:-214,y1:-123,axis:"y",type:"transfer"}
 ];
 const buildings=[
  {id:"gate-office",x:-235,y:-158,l:23,w:16,h:5.4,type:"office",roof:"#778581",side:"#d6d1bd",doors:3},
  {id:"cargo-inspection",x:-140,y:-172,l:117,w:30,h:9.2,type:"warehouse",roof:"#86938a",side:"#c4c3ad",doors:9},
  {id:"bonded-shed",x:16,y:-174,l:131,w:38,h:10,type:"warehouse",roof:"#778c8e",side:"#c9c4ad",doors:10},
  {id:"reefer-power",x:-135,y:-207,l:29,w:7,h:3.9,type:"utilities",roof:"#87948a",side:"#cbc6b2",doors:4},
  {id:"yard-workshop",x:583,y:-204,l:36,w:17,h:7,type:"warehouse",roof:"#777b68",side:"#c1b9a0",doors:3},
  {id:"line-control",x:662,y:-132,l:15,w:15,h:9.4,type:"office",roof:"#82877b",side:"#c9c5b5",doors:2},
  {id:"fire-pump-house",x:662,y:-184,l:18,w:11,h:5.2,type:"utilities",roof:"#9f8269",side:"#c9bbaa",doors:2}
 ];
 const palette=["#9a5b4a","#799098","#8b875b","#697e65","#b09365","#7b7471","#586d76","#aa846f","#a0a292"];
 const stackBlocks=Array.from({length:12},(_,i)=>({
   id:"TP-CS-"+String(i+1).padStart(2,"0"),
   x:221+(i%6)*67,
   y:-204+Math.floor(i/6)*39,
   rows:3,
   bays:4,
   refrigerated:i===0||i===1
 }));
 const boxes=[];
 stackBlocks.forEach((a,i)=>{
  for(let s=0;s<a.bays;s++)for(let lane=0;lane<a.rows;lane++){
   const seed=(i*17+s*7+lane*11)%23;if(seed===0||seed===19)continue;
   const forty=(seed%3)!==0,n=1+(seed%7===0?2:seed%3!==0?1:0),x=a.x+s*13.4,y=a.y+lane*4.5;
   for(let level=0;level<n;level++)boxes.push({block:a.id,x,y,z:level*2.65,l:forty?12.2:6.06,w:2.44,h:2.59,fill:a.refrigerated&&lane===0?"#c2c4b9":palette[(seed+3*level)%palette.length],reef:a.refrigerated&&lane===0});
  }
 });
 const gantries=[
  {id:"TP-RMG1",type:"rail",x:245,y:-133,w:59,d:20,h:22},
  {id:"TP-RMG2",type:"rail",x:468,y:-133,w:59,d:20,h:22},
  {id:"TP-RTG1",type:"yard",x:317,y:-206,w:39,d:17,h:13},
  {id:"TP-RTG2",type:"yard",x:528,y:-168,w:39,d:17,h:13},
  {id:"TP-QC1",type:"quay",x:126,y:-267,w:47,d:23,h:44},
  {id:"TP-QC2",type:"quay",x:332,y:-267,w:47,d:23,h:44},
  {id:"TP-QC3",type:"quay",x:470,y:-267,w:47,d:23,h:44}
 ];
 const berths=[
  {id:"TP-B1",x:-24,y:-280,l:255,craneIds:["TP-QC1"]},
  {id:"TP-B2",x:242,y:-280,l:325,craneIds:["TP-QC2","TP-QC3"]}
 ];
 const ship={id:"TP-B2-vessel",x:261,y:-302,l:264,w:28,h:8.2};
 const vehicles=[
  {kind:"gate",x:-194,y:-118,down:true,fill:"#827266",trailer:true},
  {kind:"gate",x:-185,y:-158,down:false,fill:"#7c8d84",trailer:true},
  {kind:"inspection",x:-102,y:-191,fill:"#8b6b55",trailer:true},
  {kind:"inspection",x:9,y:-192,fill:"#a08a68",trailer:true},
  {kind:"inspection",x:105,y:-192,fill:"#657f87",trailer:true},
  {kind:"yard",x:287,y:-216,fill:"#737f6c",trailer:true},
  {kind:"yard",x:515,y:-218,fill:"#6f7881",trailer:true},
  {kind:"wharf",x:168,y:-250,fill:"#a58e64",trailer:true},
  {kind:"wharf",x:385,y:-253,fill:"#7c8372",trailer:true},
  {kind:"yard",x:608,y:-211,fill:"#ebbc62",trailer:false}
 ];
 const fences=[[-262,-70,654,-70],[-262,-70,-262,-224],[655,-70,655,-228],[-254,-231,-43,-231],[575,-231,666,-231]];
 const groundAreas=[
  {id:"harbor-water",x0:-325,x1:745,y0:-392,y1:-283,z:-2.65,fill:"#758e91"},
  {id:"reclaimed-ground",x0:-294,x1:680,y0:-283,y1:-49,z:-.14,fill:"#b7b7a6"},
  {id:"intermodal-apron",x0:182,x1:634,y0:-141,y1:-69,z:-.10,fill:"#a6a99d"},
  {id:"stack-apron",x0:210,x1:624,y0:-210,y1:-144,z:-.10,fill:"#b5ad96"},
  {id:"gate-plaza",x0:-256,x1:-159,y0:-179,y1:-100,z:-.10,fill:"#b4aea0"},
  {id:"bonded-apron",x0:-150,x1:160,y0:-205,y1:-131,z:-.10,fill:"#b5b1a0"},
  {id:"quay-deck",x0:-76,x1:616,y0:-283,y1:-234,z:-.08,fill:"#b4b5aa"},
  {id:"quay-edge",x0:-76,x1:616,y0:-284,y1:-280,z:.08,fill:"#afb2a4"}
 ];
 function create(yard){
  if(yard?.station!=="20"||yard.tracks?.length!==3)throw Error("トライポート貨物駅の既存配線が必要です");
  const tracks=yard.tracks.map((t,i)=>{
   const a=t.points.at(-2),b=t.points.at(-1),u=.27+i*.20;
   if(!a||!b||a[1]!==b[1])throw Error("積替線の分岐には平坦な既存直線が必要です");
   const x=a[0]+(b[0]-a[0])*u, y=a[1],endX=220+i*15,endY=-83-i*19;
   const points=Array.from({length:33},(_,j)=>{
    const q=j/32;return [x+(endX-x)*q,y+(endY-y)*q*q*(3-2*q)];
   });
   points.push([637-i*13,endY]);
   return {id:"TP-CT"+(i+1),parentTrack:t.id,kind:"storage",role:["コンテナ着発線","積替荷役線","検査・組成線"][i],points,throat:points[0],loadZone:[250,590],wire:"荷役区間外のみ"};
  });
  return {id:"TP-cargo-terminal",station:"20",name:"タネイ・トライポート貨物ターミナル",tracks,bounds,observed,roads,buildings,stackBlocks,boxes,gantries,berths,ship,vehicles,fences,groundAreas,draw};
 }
 function draw(group,P,xlo,xhi,{layer="ground",lowY=-Infinity,highY=Infinity,detail=true}={}){
  if(xhi<bounds.lo||xlo>bounds.hi||highY<bounds.lowY||lowY>bounds.highY)return 0;
  const doc=group.ownerDocument||globalThis.document;
  const root=doc.createElementNS(ns,"g");root.setAttribute("data-triport-terminal",layer);group.append(root);
  const fmt=([x,y])=>x.toFixed(3)+" "+y.toFixed(3),pr=(p)=>p.map(a=>fmt(P(...a))).join(" ");
  const sc=(x,y,xx,yy)=>xx>=xlo&&x<=xhi&&yy>=lowY&&y<=highY;
  let count=0;
  const add=(tag,attrs)=>{const node=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));root.append(node);count++;return node};
  function pol(ps,color,stroke="none",sw=.18){return add("polygon",{points:pr(ps),fill:color,stroke,"stroke-width":sw,"stroke-linejoin":"round"})}
  function line(ps,stroke,sw=.15){return add("polyline",{points:pr(ps),fill:"none",stroke,"stroke-width":sw,"stroke-linecap":"round","stroke-linejoin":"round"})}
  function rect(x,y,xx,yy,z,fill,stroke,sw){return pol([[x,y,z],[xx,y,z],[xx,yy,z],[x,yy,z]],fill,stroke,sw)}
  function clippedArea(a){if(sc(a.x0,a.y0,a.x1,a.y1))rect(Math.max(a.x0,xlo),Math.max(a.y0,lowY),Math.min(a.x1,xhi),Math.min(a.y1,highY),a.z,a.fill)}
  function shade(c,n){const a=c.slice(1).match(/../g).map(v=>Math.max(0,Math.min(255,parseInt(v,16)+n)));return "#"+a.map(v=>v.toString(16).padStart(2,"0")).join("")}
  function box(x,y,l,w,z,h,c,roof=shade(c,12)){
   if(!sc(x,y,x+l,y+w))return;
   const X=x+l,Y=y+w,H=z+h;
   pol([[x,y,z],[x,Y,z],[x,Y,H],[x,y,H]],shade(c,-23),"#77786d",.1);
   pol([[x,Y,z],[X,Y,z],[X,Y,H],[x,Y,H]],c,"#77786d",.13);
   rect(x,y,X,Y,H,roof,"#77786d",.13);
  }
  if(layer==="ground"||layer==="all"){
   groundAreas.forEach(clippedArea);
   for(const a of roads){
    clippedArea({...a,z:-.05,fill:a.type==="gate"?"#8d928b":"#92978e"});
    if(!detail||!sc(a.x0,a.y0,a.x1,a.y1))continue;
    if(a.axis==="x"){const y=(a.y0+a.y1)/2;for(let x=a.x0+6;x<a.x1-6;x+=15)if(x+6>=xlo&&x<=xhi)line([[x,y,-.03],[x+6,y,-.03]],"#ddd8c0",.28);}
    else {
     for(let lane=a.x0+8;lane<a.x1-4;lane+=8)for(let y=a.y0+7;y<a.y1-7;y+=14)line([[lane,y,-.03],[lane,y+6,-.03]],"#ded8bc",.25);
     for(const yy of [-162,-140,-115])for(let x=a.x0+3;x<a.x1-3;x+=4)rect(x,yy,x+2,yy+3,-.02,"#dedac7");
    }
   }
   for(const b of stackBlocks)if(sc(b.x-2,b.y-2,b.x+54,b.y+14)){
    rect(b.x-2,b.y-2,b.x+54,b.y+14,-.05,b.refrigerated?"#b3b9ab":"#aca890","#ddd1aa",.55);
    if(detail)for(let s=0;s<=b.bays;s++){const x=b.x-1+s*13.4;line([[x,b.y-1,-.02],[x,b.y+13,-.02]],"#d3cba6",.20);}
   }
   for(const y of [-271,-263,-139,-124]){
    const a=y<-200?-65:185,b=y<-200?600:628;
    if(sc(a,y,b,y))line([[Math.max(xlo,a),y,-.01],[Math.min(xhi,b),y,-.01]],"#817f70",.22);
   }
   if(sc(-76,-284,616,-284)){
    const l=Math.max(-76,xlo),r=Math.min(616,xhi);
    pol([[l,-284,-2.65],[r,-284,-2.65],[r,-284,.02],[l,-284,.02]],"#8e938a","#777e75");
    for(let x=Math.ceil(l/18)*18;x<r;x+=18){
     line([[x,-284,-2.4],[x,-284,.02]],"#747e78",.24);
     if(detail)box(x-3,-284,6,.9,-2.45,1.2,"#5f6d68");
    }
   }
   if(detail)for(let i=0;i<48;i++){
    const x=-304+((i*71)%1017),y=-300-((i*31)%91);
    if(sc(x,y,x+14,y))line([[x,y,-2.55],[x+6,y+.45,-2.55],[x+14,y,-2.55]],i%3?"#8aa0a0":"#9caaaa",.15);
   }
  }
  if(layer==="furniture"||layer==="all"){
   const riverX=ship.x,riverY=ship.y;
   if(sc(riverX-11,riverY-ship.w,riverX+ship.l+11,riverY)){
    const X=riverX+ship.l,Y=riverY-ship.w,z=-2.61,H=5.25;
    const hull=[[riverX-9,riverY-ship.w/2],[riverX+11,riverY],[X-19,riverY],[X+11,riverY-ship.w/2+1],[X-12,Y+3],[riverX+9,Y]];
    pol(hull.map(([x,y])=>[x,y,z]),"#565f5b");
    for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length];pol([[...a,z],[...b,z],[...b,H],[...a,H]],i%2?"#4c6265":"#597174","#495659")}
    pol(hull.map(([x,y])=>[x,y,H]),"#8d9390");
    box(riverX+9,riverY-ship.w+6,27,17,H,9.5,"#d1cdbb","#dad4c1");
    box(riverX+15,riverY-ship.w+8,14,13,H+9.5,3.1,"#ccd1c4");
    box(riverX+18,riverY-ship.w+10,7,6,H+12.6,5.1,"#8d775f","#696655");
    for(let i=0;i<16;i++)for(let j=0;j<4;j++){
     if(!detail&&(i%2||j%2))continue;
     if((i*7+j*13)%19===0)continue;
     const x=riverX+41+i*12.75,y=riverY-ship.w+4+j*5.0;
     for(let level=0;level<(1+(i*7+j*3)%2);level++)box(x,y,12.2,2.44,H+level*2.65,2.59,palette[(i*3+j+level)%palette.length]);
    }
    for(const [x,to] of [[riverX+9,riverX-5],[X-9,X+5]]){
     line([[x,riverY,H-.7],[to,-279,.37]],"#cfbf95",.32);
     line([[x+4,riverY,H-.7],[to+4,-279,.37]],"#c1b795",.22);
    }
   }
   for(const b of berths)for(let x=b.x+10;x<b.x+b.l-4;x+=21){
    if(sc(x,-278,x+2,-276)){box(x,-278,1.4,1,.02,.75,"#4d5854");if(detail)line([[x-.4,-276.7,.06],[x+1.85,-276.7,.06]],"#d4b982",.64);}
   }
   for(const a of buildings){
    box(a.x,a.y,a.l,a.w,0,a.h,a.side,a.roof);
    if(!detail||!sc(a.x,a.y,a.x+a.l,a.y+a.w))continue;
    const Y=a.y+a.w+.014;
    for(let i=0;i<a.doors;i++){
     const x=a.x+(i+.24)*a.l/a.doors,w=a.l/a.doors*(a.type==="office"?.46:.62),H=a.type==="warehouse"?4.3:2.3;
     pol([[x,Y,.3],[x+w,Y,.3],[x+w,Y,H],[x,Y,H]],a.type==="office"?"#678184":"#89968c","#747e74",.12);
     if(a.type==="warehouse")for(let z=1;z<H;z+=.61)line([[x,Y,z],[x+w,Y,z]],"#687970",.10);
    }
    if(a.type==="warehouse")for(let x=a.x+5;x<a.x+a.l-3;x+=9)line([[x,a.y+.3,a.h+.02],[x,a.y+a.w-.3,a.h+.02]],shade(a.roof,-15),.15);
   }
   for(const o of boxes){
    if(!detail&&(o.z>0||o.l<8))continue;
    if(!sc(o.x,o.y,o.x+o.l,o.y+o.w))continue;
    box(o.x,o.y,o.l,o.w,o.z,o.h,o.fill);
    if(detail){
     const yy=o.y+o.w+.014;
     for(let t=1;t<o.l;t+=1.7)line([[o.x+t,yy,o.z+.2],[o.x+t,yy,o.z+o.h-.18]],shade(o.fill,-18),.10);
     line([[o.x+.13,yy,o.z+.3],[o.x+o.l-.18,yy,o.z+.3]],shade(o.fill,10),.16);
     if(o.reef){rect(o.x+.22,o.y+.3,o.x+1.4,o.y+2.1,o.z+o.h+.02,"#6e8180");}
    }
   }
   for(const a of gantries){
    const {x,y,w,d,h}=a, quay=a.type==="quay",rail=a.type==="rail",base=quay?"#9d7950":rail?"#beaa71":"#9b8960",frame=shade(base,-24);
    if(!sc(x-w/2,y-(quay?55:4),x+w/2,y+d+9))continue;
    const X=x+w/2-3,L=x-w/2+3,Y=y+d;
    for(const xx of [L,X])for(const yy of [y,Y]){
     box(xx-1.7,yy-1.4,3.4,2.8,.1,1.6,"#536059");
     box(xx-.72,yy-.68,1.44,1.36,1.2,h-1.15,base);
    }
    for(const xx of [L,X]){
     line([[xx,y,h-3],[xx,Y,h-3]],frame,.66);
     line([[xx,y,2],[xx,Y,h-3]],base,.58);
     line([[xx,Y,2],[xx,y,h-3]],base,.58);
    }
    for(const yy of [y,Y]){
     box(L-1,yy-1,w-4,2,h-1.9,1.8,base,shade(base,17));
     if(detail)for(let x=L;x<X-1;x+=7)line([[x,yy,h-1.8],[Math.min(x+6,X),yy,h-3.2]],frame,.3);
    }
    const tx=x+(quay?3:8),ty=quay?y-20:y+d*.52;
    if(quay){
     for(const xx of [tx-2.3,tx+2.3]){
      line([[xx,Y,h-5],[xx,y,h-4],[xx,y-28,h-3],[xx,y-50,h-1]],base,1.4);
      line([[xx,y-50,h-1],[xx,y-19,h-2],[xx,y+1,h+9],[xx,Y,h-3]],frame,.68);
      line([[xx,y+1,h+9],[xx,y-42,h-1]],base,.51);
     }
     box(tx-3,y,6,4,h-4,2.8,"#81877a");
    }else box(tx-2.2,ty-1.9,4.4,3.8,h-3.2,2.1,"#676e61","#8a8f79");
    for(const dx of [-1.35,1.35])line([[tx+dx,ty,h-2],[tx+dx,ty,quay?13:7.5]],"#585c53",.17);
    box(tx-2.5,ty-.65,5,1.3,quay?12.7:7.2,.42,"#8a784d");
   }
   for(const v of vehicles){
    const {x,y,fill}=v,w=2.55,l=v.trailer?13.7:5.5;
    if(v.kind==="gate"){
     const dy=v.down?1:-1;
     box(x-w/2,y+(dy<0?-4:0),w,4,.0,3.1,fill);
     if(v.trailer)box(x-w/2,y+(dy<0?0:-l),w,l,.65,2.65,"#979784");
     for(const yy of [y-2*dy,y-11*dy])for(const dx of [-1.34,1.12])box(x+dx,yy,0.22,1,.0,.7,"#494d48");
    }else {
     box(x,y,w+2,w,.0,3.15,fill);
     if(v.trailer)box(x+4.75,y,l,w,.65,2.65,v.kind==="wharf"?"#9a6a54":"#89907c");
     for(const xx of [x+1,x+4,x+l*.8+3])if(xx<x+l+4)for(const dy of [-.17,w])box(xx,y+dy,1,.22,.0,.7,"#494d48");
    }
   }
   for(const [a,b,c,d] of fences)if(sc(Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d))){
    line([[a,b,1.8],[c,d,1.8]],"#6f7c6f",.18);line([[a,b,.35],[c,d,.35]],"#7a8978",.14);
    if(detail){const len=Math.hypot(c-a,d-b),n=Math.floor(len/7);for(let j=0;j<=n;j++){
     const f=n?j/n:0,x=a+(c-a)*f,y=b+(d-b)*f;
     if(sc(x,y,x,y))line([[x,y,0],[x,y,2.2]],"#687369",.20);
    }}
   }
   for(const [x,y] of [[-246,-180],[-162,-103],[-87,-209],[33,-208],[168,-149],[265,-208],[408,-207],[583,-209],[653,-144],[587,-267],[277,-265],[88,-266]]){
    if(!sc(x,y,x,y))continue;
    line([[x,y,0],[x,y,11.5]],"#576c61",.26);
    line([[x,y,11.45],[x+2.5,y,11.35]],"#63776b",.24);
    box(x+2.0,y-.32,1.35,.65,11.15,.27,"#d6c897");
   }
  }
  return count;
 }
 return {create,bounds,observed};
})();
if(typeof module!=="undefined")module.exports=TriportCargoTerminal;
