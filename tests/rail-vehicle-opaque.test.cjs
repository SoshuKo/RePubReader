const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const base="../地理/assets", assembly=require(base+"/js/local-rail-scene.js").stock;
const eq=require(base+"/js/havareiki-equipment-view.js"), design=require(base+"/railway/klv-9-design.js");
const node=(tag,attrs={})=>({tag,attrs:{...attrs},children:[],setAttribute(k,v){this.attrs[k]=String(v)},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}});
const at=(x,y,z)=>[x+.65*y,-.14*x+.63*y-z];
test("closed passenger silhouette backs opaque cab face and roof facets without changing pantograph state",()=>{
 const train=node("g"); assembly.paintKLV9(train,node,at,"mc",false,design);
 const skin=train.children.find(q=>q.attrs["data-stock-shell"]==="opaque");
 assert(skin);assert.equal(skin.attrs["fill-opacity"],"1");assert.equal(skin.attrs.fill,design.livery.body);
 assert(skin.attrs.points.split(/\s+/).length>=10);
 const front=train.children.find(q=>q.attrs["data-part"]==="cab-front");
 assert(front);assert.equal(front.children[0].attrs["fill-opacity"],"1");assert.notEqual(front.children[0].attrs.fill,"none");
 const roof=train.children.find(q=>q.attrs["data-part"]?.endsWith("-5"));
 assert(roof);assert.equal(roof.children[0].attrs["fill-opacity"],"1");
 assembly.paintKLV9(train,node,at,"m",true,design,false);
 assert.equal(train.attrs["data-pantograph"],"lowered");
 assert(train.children.some(q=>q.attrs["data-stock-shell"]==="opaque"));
});
test("freight cab and roof cover the closed body while far side texture is not drawn over it",()=>{
 for(const type of ["electric","shunter","container","covered","hopper","flat","inspection"]){
  const g=node("g"),v={type,length:15,width:2.85,height:3.5,color:"#536953",roof:"#a4aca3"};
  if(type==="inspection")v.pieces=[[-4,3,2.9,"cab"],[4,4,2.5,"crane"]];
  eq.paint(g,node,at,v);
  const fronts=g.children.filter(q=>q.attrs["data-solid-face"]==="end");
  const roofs=g.children.filter(q=>q.attrs["data-solid-face"]==="roof");
  assert(fronts.length>0&&roofs.length>0,type);
  assert(fronts.concat(roofs).every(q=>q.attrs.fill!=="none"&&q.attrs["fill-opacity"]===1),type);
  assert.equal(g.children.filter(q=>q.attrs["data-stock-shell"]==="opaque").length,roofs.length);
  assert.equal(g.children.filter(q=>q.attrs["data-solid-face"]==="side").length,roofs.length);
 }
});
test("the observation destination no longer includes Whole view; free movement stays",()=>{
 const s=fs.readFileSync(path.join(__dirname,base,"js/local-rail-scene.js"),"utf8");
 assert(!s.includes('option(els.place,"overview","全体")'));
 assert(s.includes('option(els.place,"free","自由移動")'));
});
