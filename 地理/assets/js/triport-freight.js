// Terminal freight infrastructure. Existing metro and passenger operation are read-only.
function createTriportFreight(engine,designs){
 const source=engine.tracks.find(t=>t.id==="HTP-down"),anchor=[-140,-47.3,8],z=8,tracks=[],signals=[],switches=[],places=[],stock=[],buildings=[],equipment=[];
 const distance=(p,a,b)=>{const u=b.map((v,i)=>v-a[i]),n=u.reduce((s,v)=>s+v*v,0),f=n?Math.max(0,Math.min(1,u.reduce((s,v,i)=>s+v*(p[i]-a[i]),0)/n)):0;return Math.hypot(...p.map((v,i)=>v-a[i]-f*u[i]))};
 if(!source?.points.some((b,i)=>i&&distance(anchor,source.points[i-1],b)<1e-7))throw Error("Invalid freight access");
 function bend(a,b){const n=Math.ceil(Math.abs(b[0]-a[0])/5);return Array.from({length:n+1},(_,i)=>{const u=i/n,s=u*u*(3-2*u);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*s,z]})}
 const p=(x,y)=>[x,y,z],add=(key,points,kind="storage")=>{const id="TF-"+key;tracks.push({id,points,kind,wire:false,freight:true});return id};
 const access=add("A",bend(anchor,p(-700,-225)),"yard_throat");
 add("R1",[p(-700,-225),p(-1500,-225)],"yard_throat");
 add("R2",[...bend(p(-720,-225),p(-920,-245)),p(-1600,-245)]);
 const f1=add("F1",[...bend(p(-940,-245),p(-1120,-265)),p(-1780,-265)]),f2=add("F2",[...bend(p(-1140,-265),p(-1320,-285)),p(-1880,-285)]),l1=add("L1",[...bend(p(-1340,-285),p(-1500,-305)),p(-1740,-305)]);
 add("H",[p(-1500,-225),p(-1730,-225)]);
 for(const [x,y] of [[-140,-47.3],[-720,-225],[-940,-245],[-1140,-265],[-1340,-285]])switches.push({p:p(x,y),locked:true});
 for(const [i,[x,y]] of [[-180,-54],[-710,-222],[-925,-242],[-1125,-262],[-1325,-282],[-1505,-302],[-1510,-222]].entries())signals.push({id:"TF-S"+(i+1),p:p(x,y),aspect:"red",locked:true});
 const place=(id,label,x,y)=>places.push({id:"TF-"+id,label,p:p(x,y)});
 place("terminal","タネイ・トライポート貨物ターミナル",-1460,-275);place("port","タネイ国際海港・コンテナ岸壁",-1550,-350);place("depot","トライポート貨物機関区",-1620,-305);
 place("R1","トライポート貨物着発1番線",-1170,-225);place("R2","トライポート貨物着発2番線",-1300,-245);place("F1","トライポート荷役1番線",-1480,-265);place("F2","トライポート荷役2番線",-1550,-285);place("H","トライポート貨物引上線",-1615,-225);
 const rect=(kind,x,y,w,d,h)=>({kind,x,y,w,d,h});
 buildings.push(rect("warehouse",-1660,-328,110,14,7),rect("warehouse",-1460,-328,95,14,7),rect("customs",-1220,-342,60,12,5),rect("office",-1690,-204,65,10,4));
 // Office is on the terminal side of the existing yard, within the new land parcel.
 buildings.at(-1).y=-219;
 for(const [x,y] of [[-1510,-265],[-1400,-265],[-1600,-285],[-1480,-285]])equipment.push(rect("gantry",x,y-4,18,8,8.5));
 for(const x of [-1810,-1650,-1490,-1330])equipment.push(rect("quayCrane",x,-356,20,6,23));
 for(let row=0;row<2;row++)for(let i=0;i<12;i++)equipment.push(rect("container",-1840+i*17,-345+row*3,12.192,2.438,2.896));
 equipment.push(rect("shed",-1700,-309,90,8,6.4),rect("charger",-1618,-300,2,1.5,1.7));
 function parked(unit,types,start,y,track){let x=start;const cars=types.map(([id,key])=>{const design=designs[key],q=p(x+design.length/2,y);x+=design.length;return {id,design,type:design.id,p:q,u:[1,0,0]}});stock.push({unit,p:p((cars[0].p[0]+cars.at(-1).p[0])/2,y),cars,speed:0,kind:"storage",freightStock:true,transferStatus:cars.length>1?"貨物編成・留置（ダイヤ未設定）":"機関車・留置（運用未設定）",track,tripId:null})}
 for(const [i,y,start,track] of [[0,-265,-1480,f1],[1,-285,-1550,f2]]){const id="L16-"+String(9+i).padStart(2,"0");parked(id,[[id,"L16"],...Array.from({length:4},(_,j)=>["FC-"+String(13+i*4+j).padStart(3,"0"),"FC20"])],start,y,track)}
 parked("L16-11",[["L16-11","L16"]],-1630,-305,l1);
 return {tracks,signals,switches,places,stock,buildings,equipment,access,anchor,land:{x0:-1920,x1:-680,y0:-358,y1:-205,z:7.87},minX:-1920,minY:-375,locked:true,routeState:()=>({permitted:false,locked:true,reason:"貨物運行未設定"}),lengths:{R1:800,R2:680,F1:660,F2:560,L1:240,H:230}};
}
const TriportFreight={create:createTriportFreight};if(typeof module!=="undefined")module.exports=TriportFreight;
