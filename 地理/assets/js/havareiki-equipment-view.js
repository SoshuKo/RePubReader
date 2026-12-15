// Solid, projected domestic freight and maintenance vehicles plus depot details.
const HavareikiEquipmentView=(()=>{
 "use strict";
 const point=(at,a,b,c)=>at(a,b,c).map(n=>n.toFixed(4)).join(",");
 // Keep standalone tests and single-scene loads in sync with the browser stock renderer.
 const stockRenderer=()=>typeof RailStockRenderer!=="undefined"?RailStockRenderer:typeof module!=="undefined"&&module.exports?require("./local-rail-scene.js").stock:null;
 function paint(g,svg,at,v){
  const stock=stockRenderer();
  const d=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]].map(q=>point(at,...q)).join("|")+"|"+v.type;
  if(g._equipmentKey===d)return g;
  g._equipmentKey=d;g.setAttribute("data-stock-model",v.type);g.replaceChildren();
  const l=v.length/2,w=v.width/2,h=v.height;
  const p0=at(0,0,0),axis=(a,b,c)=>at(a,b,c).map((n,i)=>n-p0[i]),
        view=stock?.view(axis(1,0,0),axis(0,1,0),axis(0,0,1))||[-1,1,1];
  const poly=(coords,fill,stroke="#464c45",sw=.12,attrs={})=>g.append(svg("polygon",{points:coords.map(p=>point(at,...p)).join(" "),fill,"fill-opacity":1,stroke,"stroke-width":sw,...attrs}));
  const rail=(coords,color,sw=.14)=>g.append(svg("polyline",{points:coords.map(p=>point(at,...p)).join(" "),fill:"none",stroke:color,"stroke-width":sw,"stroke-linecap":"round"}));
  const visibleSides=()=>[-1,1].filter(s=>s*view[1]>1e-9);
  const face=(a,b,y0,y1,z0,z1,c,r,e=c)=>{
   const vertices=[[a,y0,z0],[b,y0,z0],[b,y1,z0],[a,y1,z0],[a,y0,z1],[b,y0,z1],[b,y1,z1],[a,y1,z1]];
   if(stock)g.append(svg("polygon",{points:stock.hull(vertices.map(q=>at(...q))).map(q=>q.map(n=>n.toFixed(4)).join(",")).join(" "),fill:c,"fill-opacity":1,"data-stock-shell":"opaque"}));
   if(view[1]<-1e-9)poly([vertices[0],vertices[1],vertices[5],vertices[4]],c,c,.026,{"data-solid-face":"side"});
   if(view[1]>1e-9)poly([vertices[2],vertices[3],vertices[7],vertices[6]],c,c,.026,{"data-solid-face":"side"});
   if(view[0]>1e-9)poly([vertices[1],vertices[2],vertices[6],vertices[5]],e,e,.026,{"data-solid-face":"end"});
   if(view[0]<-1e-9)poly([vertices[3],vertices[0],vertices[4],vertices[7]],e,e,.026,{"data-solid-face":"end"});
   poly(vertices.slice(4),r,r,.026,{"data-solid-face":"roof"});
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
   for(const [x,len,high,kind] of [...v.pieces].sort((a,b)=>(a[0]-b[0])*view[0])){
    face(x-len/2,x+len/2,-w*.91,w*.91,1.02,high,v.color,v.roof);
    if(kind==="cab")for(const y of visibleSides().map(s=>s*w*.917))poly([[x-len*.33,y,1.91],[x+len*.30,y,1.91],[x+len*.30,y,high-.14],[x-len*.33,y,high-.14]],"#415c66","#d6d8cb",.11);
    if(kind==="crane")rail([[x,0,high],[x+.9,0,high+1.4],[x+3.7,0,high+1.1]],"#4b5047",.28);
   }
   for(const [x,y] of v.tools||[])rail([[x,y,1.10],[x,y,.45]],"#605842",.24);
  }else if(v.type==="electric"||v.type==="shunter"){
   const a=v.type==="electric"?l*.90:l*.77;
   face(-a,a,-w,w,1.03,h,v.color,v.roof,"#53625a");
   for(const y of visibleSides().map(s=>s*(w+.015))){
    for(const x of [-a+1.2,a-2.8])poly([[x,y,h-.98],[x+1.45,y,h-.98],[x+1.45,y,h-.28],[x,y,h-.28]],"#405963","#9aa69c",.10);
    for(let x=-3;x<=3;x+=.28)rail([[x,y,1.65],[x,y,2.73]],"#35433c",.085);
    rail([[-a,y,1.37],[a,y,1.37]],"#d9d3ac",.18);
   }
   if(v.type==="electric")for(const x of [-3.4,3.4]){face(x-.8,x+.8,-.65,.65,h,h+.12,"#57675c","#7c8b83");rail([[x-.66,-.50,h+.12],[x+.54,0,h+.62],[x-.43,.48,h+1.01]],"#31463c",.16);rail([[x-.43,-.77,h+1.01],[x-.43,.77,h+1.01]],"#344a40",.16);}
  }else {
   const top=v.type==="flat"?1.84:h, a=l*.82;
   face(-a,a,-w,w,1.03,top,v.color,v.roof);
   for(const y of visibleSides().map(s=>s*(w+.013))){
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
 function drawPassenger(stations,g,lo,hi,{ground,box,line}){
  for(const s of stations){
   const x=s.x,r=s.length/2;if(x+r<lo||x-r>hi)continue;
   // Passenger furniture stays outside either vehicle envelope and the freight area.
   for(const y of [-4.10,6.22]){
    const west=x-r, east=x+r;
    ground(g,west,y,east,y+1.9,3.72,"#8a9a90","#62756c");
    for(let a=west+3;a<east;a+=12)line(g,[[a,y+.9,1.1],[a,y+.9,3.72]],"#56665d",.18);
    line(g,[[west,y,3.70],[east,y,3.70]],"#b6bcb1",.16);
    for(const q of [west+7,x+12,east-16]){ground(g,q,y+.51,q+3,y+1.06,1.53,"#826a55");for(const q1 of [q+.3,q+2.7])line(g,[[q1,y+.76,1.10],[q1,y+.76,1.53]],"#5b6056",.14);}
   }
   if(s.kind==="hub"){
    const xs=x-86;
    for(const y of [-7.5,9.1])box(g,xs-2,y,4.8,2.8,8.45,"#708177","#cccbbc");
    for(const y of [-7.3,11.65])line(g,[[xs,y,6.56],[xs,y===-7.3?11.65:-7.3,6.56]],"#54655d",.38);
    ground(g,xs-2.1,-7.25,xs+2.1,11.40,8.4,"#7e8c81","#53645b");
    for(let y=-6.5;y<11;y+=2){line(g,[[xs-2,y,6.50],[xs-2,y,8.35]],"#68766f",.12);line(g,[[xs+2,y,5.55],[xs+2,y,7.25]],"#68766f",.12);}
    // Stairs/accessible access are represented in the existing station-detail view.
   }
   if(s.special==="terminal")for(const q of [-34,0,34])box(g,x+q-13,19,25,6,5.2,"#819489","#c7cec4");
   if(s.special==="interchange")for(const q of [-49,0,49])box(g,x+q-11,20,22,7,5.8,"#82948a","#b9c5b8");
  }
 }
 return {paint,drawFacilities,drawPassenger};
})();
if(typeof module!=="undefined")module.exports=HavareikiEquipmentView;
