// Solid, projected domestic freight and maintenance vehicles plus depot details.
const HavareikiEquipmentView=(()=>{
 "use strict";
 const point=(at,a,b,c)=>at(a,b,c).map(n=>n.toFixed(4)).join(",");
 function paint(g,svg,at,v){
  const d=point(at,0,0,0)+"|"+point(at,1,1,1)+"|"+v.type;
  if(g._equipmentKey===d)return g;
  g._equipmentKey=d;g.setAttribute("data-stock-model",v.type);g.replaceChildren();
  const l=v.length/2,w=v.width/2,h=v.height;
  const poly=(coords,fill,stroke="#464c45",sw=.12)=>g.append(svg("polygon",{points:coords.map(p=>point(at,...p)).join(" "),fill,stroke,"stroke-width":sw}));
  const rail=(coords,color,sw=.14)=>g.append(svg("polyline",{points:coords.map(p=>point(at,...p)).join(" "),fill:"none",stroke:color,"stroke-width":sw,"stroke-linecap":"round"}));
  const face=(a,b,y0,y1,z0,z1,c,r,e=c)=>{
   poly([[a,y0,z0],[b,y0,z0],[b,y0,z1],[a,y0,z1]],c);
   poly([[b,y0,z0],[b,y1,z0],[b,y1,z1],[b,y0,z1]],e);
   poly([[a,y1,z0],[a,y0,z0],[a,y0,z1],[a,y1,z1]],e);
   poly([[a,y1,z0],[b,y1,z0],[b,y1,z1],[a,y1,z1]],c);
   poly([[a,y0,z1],[b,y0,z1],[b,y1,z1],[a,y1,z1]],r);
  };
  for(const side of [-1,1]){
   for(const x of [-l+2.5,-l+4.6,l-4.6,l-2.5]){
    const ring=Array.from({length:12},(_,i)=>{const t=i*Math.PI/6;return [x+Math.sin(t)*.43,side*.77,.43+Math.cos(t)*.43]});
    poly(ring,"#424947","#353c37",.08);
   }
  }
  face(-l,l,-w*.86,w*.86,.57,1.02,"#515850",v.deck||"#777b70");
  for(const x of [-l,l])face(x-.24,x+.24,-.16,.16,.55,.78,"#333c35","#70756c");
  if(v.pieces){
   for(const [x,len,high,kind] of v.pieces){
    face(x-len/2,x+len/2,-w*.91,w*.91,1.02,high,v.color,v.roof);
    if(kind==="cab")for(const y of [-w*.917,w*.917])poly([[x-len*.33,y,1.91],[x+len*.30,y,1.91],[x+len*.30,y,high-.14],[x-len*.33,y,high-.14]],"#415c66","#d6d8cb",.11);
    if(kind==="crane")rail([[x,0,high],[x+.9,0,high+1.4],[x+3.7,0,high+1.1]],"#4b5047",.28);
   }
   for(const [x,y] of v.tools||[])rail([[x,y,1.10],[x,y,.45]],"#605842",.24);
  }else if(v.type==="electric"||v.type==="shunter"){
   const a=v.type==="electric"?l*.90:l*.77;
   face(-a,a,-w,w,1.03,h,v.color,v.roof,"#53625a");
   for(const y of [-w-.015,w+.015]){
    for(const x of [-a+1.2,a-2.8])poly([[x,y,h-.98],[x+1.45,y,h-.98],[x+1.45,y,h-.28],[x,y,h-.28]],"#405963","#9aa69c",.10);
    for(let x=-3;x<=3;x+=.28)rail([[x,y,1.65],[x,y,2.73]],"#35433c",.085);
    rail([[-a,y,1.37],[a,y,1.37]],"#d9d3ac",.18);
   }
   if(v.type==="electric")for(const x of [-3.4,3.4]){face(x-.8,x+.8,-.65,.65,h,h+.12,"#57675c","#7c8b83");rail([[x-.66,-.50,h+.12],[x+.54,0,h+.62],[x-.43,.48,h+1.01]],"#31463c",.16);rail([[x-.43,-.77,h+1.01],[x-.43,.77,h+1.01]],"#344a40",.16);}
  }else {
   const top=v.type==="flat"?1.84:h, a=l*.82;
   face(-a,a,-w,w,1.03,top,v.color,v.roof);
   for(const y of [-w-.013,w+.013]){
    for(let x=-a+.4;x<a;x+=v.type==="container"?.32:1.15)rail([[x,y,1.09],[x,y,top-.13]],"#444a43",.085);
    if(v.type==="covered")poly([[-1.65,y,1.19],[1.65,y,1.19],[1.65,y,top-.17],[-1.65,y,top-.17]],"#62664c","#afb098",.11);
   }
   if(v.type==="flat")for(const y of [-.55,.55])rail([[-a,y,top+.07],[a,y,top+.07]],"#979e92",.16);
   if(v.type==="hopper")for(const x of [-2.1,2.1])face(x-1.38,x+1.38,-w*.75,w*.75,top,top+.11,"#5e5e52","#494942");
  }
  return g;
 }
 function drawFacilities(facilities,g,lo,hi,{ground,box,line}){
  for(const f of facilities){
   if(f.x<lo-285||f.x>hi+285)continue;
   if(f.maintenance){
    for(const a of f.assets||[]){const x=a.xM,y=a.y;
     ground(g,x-4,y-4,x+a.length+4,y+a.width+4,-.10,"#a9ab99");
     box(g,x,y,a.length,a.width,a.height,a.kind==="inspection-shed"?"#77867e":"#8f9683","#d1cbb5");
     if(a.kind==="rail-rack")for(let i=0;i<5;i++)line(g,[[x,y+i*.8,.27],[x+a.length,y+i*.8,.27]],"#4d5b58",.16);
    }continue;
   }
   const b=f.y+(f.side<0?-23:12),a=f.x-(f.lengthM||285)/2;
   ground(g,a-12,b-9,a+f.lengthM,b+19,-.12,"#aeb0a0");
   box(g,a+22,b,43,9,f.locomotiveDepot?6.1:4.2,f.locomotiveDepot?"#7c8a83":"#737d71","#d8d4c1");
   if(f.id==="TP-F"||f.id==="MD-F"){
    for(let k=0;k<10;k++)box(g,a+78+(k%5)*15,b+Math.floor(k/5)*4,10.5,2.7,k%3===0?4.9:2.45,["#9a6c50","#8a8c6d","#aebb9e"][k%3],"#b7a88e");
    for(const q of [a+110,a+159]){line(g,[[q,b,0],[q,b,8],[q,b+7,8],[q,b+7,0]],"#56635a",.43);line(g,[[q-3,b+3.5,8],[q+3,b+3.5,8]],"#d6a84c",.42);}
   }else for(let k=0;k<6;k++)box(g,a+76+k*11,b+1,7.5,3.5,1.55,"#858b80","#b3b09a");
   if(f.locomotiveDepot)for(let n=1;n<4;n++)line(g,[[a+23,b+n*1.95,.25],[a+23,b+n*1.95,3.85]],"#777c6b",.18);
  }
 }
 return {paint,drawFacilities};
})();
if(typeof module!=="undefined")module.exports=HavareikiEquipmentView;
