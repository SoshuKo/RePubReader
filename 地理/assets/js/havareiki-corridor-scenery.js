// Havareiki fictional railway scenery. This is a rendering interpretation,
// not a survey or a new gazetteer. The established eastern diorama remains authoritative.
(function (root) {
  "use strict";
  const rows = [
    ["20","05","station","港湾・市街","marine"],
    ["05","22","station","湾岸から都市近郊へ","industry"],
    ["22","23","station","都市近郊・街道","suburb"],
    ["23","24","farmland","田園と集落","fields"],
    ["24","25","farmland","耕地と林縁","mixed"],
    ["25","26","valley","低地と水路","water"],
    ["26","27","farmland","中央平野・市街への接近","suburb"],
    ["27","28","valley","川沿いの低地","water"],
    ["28","29","woodland","林と谷地","forest"],
    ["29","2A","woodland","山裾の林","forest"],
    ["2A","2B","upland","丘陵の切通し","cut"],
    ["2B","2C","woodland","斜面林と小谷","forest"],
    ["2C","2D","upland","丘陵と露岩","cut"],
    ["2D","2E","valley","山間の谷底","water"],
    ["2E","2F","woodland","山裾の林と草地","forest"],
    ["2F","30","valley","ハヴァレイキ盆地への進入","basin"],
    ["30","D0","valley","盆地・谷地","east"],
    ["D0","31","farmland","耕作地","east"],
    ["31","32","farmland","ビライタン周辺の農地","east"],
    ["32","33","woodland","国境方面の林地","east"],
    ["33","34","upland","ヤシャーン方面の高地","east"]
  ];
  const palette = {
    marine:["#7b989b","#658b91","#526d70"], industrial:["#a9a9a1","#767b73","#545f5c"],
    grass:["#a3ae8d","#798966","#63795d"], field:["#b4af81","#a6a873","#89875e"],
    soil:["#b4a98f","#998c73","#7e7569"], water:["#83a1a4","#668b8f","#547578"],
    timber:["#88795e","#75684f","#526b52"]
  };
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function rng(segment,cell,lane) {
    let n=Math.imul(segment+51,0x45d9f3b)^Math.imul(cell+131,0x9e3779b1)^lane;
    return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};
  }
  function create(stations,{eastLandscape=null}={}) {
    if(!Array.isArray(stations)||stations.length!==rows.length+1)throw new Error("Havareiki scenery: expected all 22 ordered stations");
    const positions=stations.map(s=>s.x);
    // 1428 × 1005, top-left origin. Registered against the RePubS main alignment at
    // 100 m sample intervals; classification uses the nearest source pixel.
    // Ranges are [first sample, last sample + 100 m), not surveyed engineering limits.
    // Input file: カラベイ_砂漠マスク.png (2=ロソ, 1=キノノ; there were no class-1 hits).
    // 右左岸・河幅・橋の寸法はマスクから決めず、水景として概略表示。
    const desertBand=Object.freeze({name:"ロソ砂漠",classId:2,lo:406200,hi:485500,sampleStepM:100,source:"カラベイ_砂漠マスク.png"});
    const riverContacts=Object.freeze([Object.freeze([138500,139400]),Object.freeze([145200,145500]),Object.freeze([231400,237300]),Object.freeze([254900,255100]),Object.freeze([256000,256100]),Object.freeze([257100,257900]),Object.freeze([258200,261700]),Object.freeze([263500,263700]),Object.freeze([534200,534700]),Object.freeze([535200,536000]),Object.freeze([536200,537300]),Object.freeze([558400,565900]),Object.freeze([599000,601200]),Object.freeze([617500,618600]),Object.freeze([620800,621900]),Object.freeze([659300,660500]),Object.freeze([661700,662900]),Object.freeze([676600,679200])]);
    function desertAt(x){return x>=desertBand.lo&&x<desertBand.hi?"desert":null;}
    function riverAt(x){return riverContacts.some(([lo,hi])=>x>=lo&&x<hi);}
    const sections=rows.map(([from,to,base,description,theme],i)=>{
      if(stations[i].code!==from||stations[i+1].code!==to||
         !Number.isFinite(positions[i])||!Number.isFinite(positions[i+1])||positions[i]>=positions[i+1])
        throw new Error("Havareiki scenery: station codes or metre coordinates are invalid at "+from+"–"+to);
      return Object.freeze({from,to,lo:positions[i],hi:positions[i+1],base,description,theme,kind:theme==="east"?"existing":"schematic"});
    });
    function indexAt(x) {
      if(!Number.isFinite(x))throw new TypeError("Havareiki scenery: non-finite position");
      let a=0,b=sections.length-1;
      while(a<b){const i=(a+b)>>1;if(x<sections[i].hi)b=i;else a=i+1;}
      return a;
    }
    function profileAt(x){return sections[indexAt(x)];}
    function landscape(x,y=0) {
      const i=indexAt(x),p=sections[i];
      if(p.theme==="east"&&eastLandscape)return eastLandscape(x,y);
      const arid=desertAt(x);if(arid)return arid;
      if(Math.min(Math.abs(x-p.lo),Math.abs(x-p.hi))<270&&Math.abs(y)<130)return "station";
      return p.base;
    }
    // Bound each query to the visible scene; cache-friendly stable cells are independent of zoom or panning.
    function features(lo,hi,{lowY=-48,highY=94,stationClearance=230}={}) {
      if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo>hi||hi-lo>9000)return [];
      const out=[],step=56;
      for(let i=indexAt(lo);i<=indexAt(hi);i++){
        const p=sections[i];if(p.theme==="east")continue;
        const start=Math.max(p.lo+stationClearance,lo-48),end=Math.min(p.hi-stationClearance,hi+48);
        for(let c=Math.floor(start/step);c<=Math.ceil(end/step);c++){
          for(let side of [-1,1]){
            const r=rng(i,c,side+8), x=c*step+Math.round(r()*16), y=side<0?lowY+2+r()*7:Math.min(highY-10,43+r()*38);
            if(x<start||x>end||Math.abs(y)<27||y<lowY+2||y>highY-6)continue;
            const theme=desertAt(x)||p.theme;
            const list={
              desert:["dune","dune","ripples","dune","gravel","dune"],
              marine:["quay","shed","water","quay","tank"],
              industry:["tank","shed","shed","trees","quay"],
              suburb:["houses","houses","trees","fields","shed"],
              fields:["fields","fields","fields","trees","houses"],
              mixed:["fields","trees","fields","trees","houses"],
              water:["trees","trees","fields","meadow","meadow"],
              forest:["trees","trees","trees","cutting","meadow"],
              cut:["cutting","cutting","trees","meadow","rocks"],
              basin:["meadow","trees","houses","trees","fields"]
            }[theme];
            // Registered river shapes and bridges are rendered by the corridor model.
            const kind=list[Math.floor(r()*list.length)],w=14+r()*18,d=3+r()*4;
            const climate=desertAt(x);
            out.push({id:p.from+":"+c+":"+side,x,y,w,d,kind,variant:r(),climate});
          }
        }
      }
      return out;
    }
    function draw(layer,project,lo,hi,options) {
      const doc=layer.ownerDocument, ns="http://www.w3.org/2000/svg";
      const graphics=doc.createDocumentFragment();
      const fmt=([x,y])=>x.toFixed(2)+","+y.toFixed(2);
      function append(tag,attrs){const el=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));graphics.appendChild(el);return el;}
      function poly(xyz,fill,stroke="none") {append("polygon",{points:xyz.map(p=>fmt(project(...p))).join(" "),fill,stroke,"stroke-width":.16});}
      function trace(xyz,stroke,w=.25) {append("polyline",{points:xyz.map(p=>fmt(project(...p))).join(" "),fill:"none",stroke,"stroke-width":w,"stroke-linecap":"round"});}
      function box(x,y,w,d,h,[roof,side,edge]) {
        const a0=[x,y,0], b0=[x+w,y,0], c0=[x+w,y+d,0], e0=[x,y+d,0];
        const a=[x,y,h], b=[x+w,y,h], c=[x+w,y+d,h], e=[x,y+d,h];
        poly([e0,c0,c,e],side,edge);poly([b0,c0,c,b],edge);
        poly([a,b,c,e],roof,edge);
      }
      function tree(x,y,scale) {
        const h=2.9*scale,[a,b]=project(x,y,h);trace([[x,y,0],[x,y,h]],"#73624d",.23);
        append("ellipse",{cx:a,cy:b,rx:1.65*scale,ry:1.32*scale,fill:"#647f60",stroke:"#51694c","stroke-width":.13});
        append("ellipse",{cx:a-.43*scale,cy:b-.4*scale,rx:.95*scale,ry:.71*scale,fill:"#879b72"});
      }
      function tank(x,y,h,r){
        const top=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return [x+Math.cos(a)*r,y+Math.sin(a)*r,h]});
        const front=top.slice(0,6);poly([...front.map(q=>[q[0],q[1],0]),...front.slice().reverse()],palette.industrial[1],palette.industrial[2]);poly(top,"#b9bab1",palette.industrial[2]);
        trace([[x-r,y,h],[x+r,y,h]],"#91958c",.19);
      }
      function slab(x,y,w,d,p,h=0){poly([[x,y,h],[x+w,y,h],[x+w,y+d,h],[x,y+d,h]],p[0],p[1]);}
      for(const f of features(lo,hi,options)){
        const {x,y,w,d,kind,variant}=f;
        if(kind==="dune"||kind==="ripples"){
          const a=w*.54,h=kind==="dune"?1.35+variant*2.15:.18;
          // Low, asymmetrical crests and lee faces leave the rail loading gauge clear.
          const ridge=[[x-a*.62,y+d*.34,h*.18],[x-a*.26,y+d*.56,h*.7],[x+a*.06,y+d*.64,h],[x+a*.39,y+d*.43,h*.68],[x+a*.65,y+d*.25,h*.1]];
          const l=[[x-a,y,.03],[x-a*.45,y-d*.51,.045],[x-a*.02,y-d*.63,.05],[x+a*.49,y-d*.51,.045],[x+a,y-d*.14,.03]];
          const lee=[[x-a*.69,y+d*.56,.04],[x-a*.27,y+d*1.05,.05],[x+a*.12,y+d*1.14,.05],[x+a*.56,y+d*.73,.05],[x+a*.89,y+d*.31,.04]];
          poly([...l,...ridge.slice().reverse()],kind==="dune"?"#e3c897":"#dfc49a");
          poly([...ridge,...lee.slice().reverse()],kind==="dune"?"#c4a574":"#d0b286");
          trace(ridge,"#ead4aa",.24);
          for(let j=1;j<=3;j++)trace(ridge.map(([xx,yy,zz])=>[xx-j*.62,yy-j*.75,Math.max(.05,zz-j*.3)]),"#c5a478",.16);
          continue;
        }
        if(kind==="gravel"||kind==="scrub"){
          for(let j=0;j<7;j++){const xx=x+(j-3)*2.4,yy=y+(j%3)*1.25;
            if(kind==="scrub"&&j%3===0)trace([[xx,yy,0],[xx-.45,yy,.48],[xx+.36,yy+.34,.68]],"#8f8266",.24);
            else poly([[xx-.42,yy,.04],[xx+.36,yy-.28,.08],[xx+.47,yy+.27,.06]],j%2?"#a78d69":"#b99d74");
          }continue;
        }
        if(kind==="fields"){slab(x-w/2,y,w,d,palette.field);for(let j=1;j<5;j++)trace([[x-w/2+1,y+d*j/5,.04],[x+w/2-1,y+d*j/5,.04]],j%2?"#89875e":"#a6a873",.23);continue;}
        if(kind==="trees"){for(let j=0;j<5;j++)tree(x+(j-2)*3.7,y+(j%2)*2.3,.76+((j%3)+variant)*.18);continue;}
        if(kind==="houses"){for(let j=0;j<3;j++){const x0=x+(j-1)*7.8,y0=y+(j%2)*1.3,h=1.9+(j%2)*.3;box(x0,y0,4.6,3.7,h,["#ac9780","#afaa90","#706758"]);poly([[x0,y0,h],[x0+4.6,y0,h],[x0+4.6,y0+1.85,h+.9],[x0,y0+1.85,h+.9]],"#8c7562","#6b5e50");poly([[x0,y0+1.85,h+.9],[x0+4.6,y0+1.85,h+.9],[x0+4.6,y0+3.7,h],[x0,y0+3.7,h]],"#796557","#6b5e50");}continue;}
        if(kind==="tank"){slab(x-8,y-1,16,6,palette.industrial);tank(x-4,y+1.8,2.7,1.9);tank(x+3,y+1.8,3.3,2.35);continue;}
        if(kind==="shed"){box(x-w/2,y,w*.73,d,3.2,["#9caaa8","#8d9691","#626d69"]);for(let j=1;j<4;j++)trace([[x-w/2+w*.73*j/4,y+d,.35],[x-w/2+w*.73*j/4,y+d,2.65]],"#66716e",.19);continue;}
        if(kind==="quay"||kind==="water"||kind==="stream"){
          const q=kind==="stream"?palette.water:palette.marine;
          if(kind==="stream")poly([[x-7,y,0],[x+3,y,0],[x+9,y+d,0],[x+3,y+d+2,0],[x-1,y+3,0],[x-9,y+2,0]],q[0],q[1]);
          else slab(x-w/2,y,w,d,q);
          if(kind==="quay"){trace([[x-w/2,y+d,.45],[x+w/2,y+d,.45]],"#b3b1a5",.65);for(let j=0;j<4;j++){const z=x-w/2+2+j*(w-4)/4;trace([[z,y+d,0],[z,y+d,1]],"#505c58",.4);}}
          else for(let j=1;j<=3;j++)trace([[x-w*.27+j,y+d*j/4,.05],[x+w*.18+j,y+d*j/4,.05]],"#a0b4b1",.18);
          continue;
        }
        if(kind==="cutting"||kind==="rocks") {
          const k=kind==="rocks"?.45:1;
          poly([[x-w*.55,y,0],[x+w*.5,y,0],[x+w*.36,y+3,2.2*k],[x-w*.28,y+3,2.5*k]],palette.soil[1],palette.soil[2]);
          poly([[x-w*.28,y+3,2.5*k],[x+w*.36,y+3,2.2*k],[x+w*.21,y+d,2.9*k],[x-w*.15,y+d,3.6*k]],palette.soil[0],palette.soil[1]);
          for(let j=1;j<4;j++)trace([[x-w/2+2,y+j*.54,j*.48*k],[x+w/2-j*1.9,y+j*.54,j*.43*k]],palette.soil[2],.16);
          continue;
        }
        for(let j=0;j<7;j++){const xx=x+(j-3)*2.5,yy=y+((j%3)*1.5);trace([[xx,yy,0],[xx-.42,yy,.51],[xx+.34,yy+.38,.78]],"#78896a",.16);}
      }
      layer.appendChild(graphics);
    }
    return Object.freeze({sections:Object.freeze(sections),profileAt,landscape,desertBand,desertAt,riverContacts,riverAt,features,draw});
  }
  const api=Object.freeze({create});
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.HavareikiScenery=api;
})(globalThis);
