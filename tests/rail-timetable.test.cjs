const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {lines,ST,BT}=require('../地理/assets/js/rail-network.js');
const {build,journey}=require('../地理/assets/js/rail-timetable.js');
const trains=build(lines,ST,BT);
test('daily service is ordered and entirely within operating hours',()=>{
 assert.ok(trains.length>0&&trains.length<900);
 for(const t of trains){
  assert.ok(t.events[0].dep>=300&&t.events.at(-1).arr<=1440,t.id);
  t.events.forEach((e,i)=>{
   assert.ok(e.xy.every(Number.isFinite)&&Number.isFinite(e.arr)&&e.dep>=e.arr,t.id);
   if(i)assert.ok(e.arr>=t.events[i-1].dep-1e-7,t.id);
  });
 }
});
test('only metro lines 1 and 2 are present',()=>{
 assert.deepEqual(lines.filter(l=>l.name.startsWith('地下鉄')).map(l=>l.name),['地下鉄1号線','地下鉄2号線']);
});
test('Tsapa opposing trains meet at Kirago',()=>{
 const down=trains.find(t=>t.id==='tsapa-down-360'),up=trains.find(t=>t.id==='tsapa-up-372');
 const at=(t,code)=>t.events.find(e=>e.code===code);
 assert.deepEqual([at(down,'71').arr,at(down,'71').dep],[398,408]);
 assert.deepEqual([at(up,'71').arr,at(up,'71').dep],[399,408]);
});
test('route search uses actual services and waits overnight',()=>{
 for(const [a,b,m] of [['ナラター','ゴネイキ',600],['イラー中央','マリディア',120],['ダレイ','イマ',700],['ギュラベイ','ヤシャーン',1380]]){
  const legs=journey(trains,a,b,m);assert.ok(legs?.length,a+' '+b);
  let ready=m;
  for(const l of legs){
   assert.ok(l.tr.events[l.i].stop&&l.tr.events[l.j].stop);
   assert.ok(l.dep>=ready&&l.arr===l.tr.events[l.j].arr+l.day*1440);
   assert.notEqual(l.tr.type,'freight');ready=l.arr+5;
  }
 }
 assert.ok(journey(trains,'イラー中央','マリディア',120)[0].dep>=300);
 assert.ok(journey(trains,'イラー中央','マリディア',1439)[0].day>0);
});
test('public page has four sections and scripts are syntactically valid',()=>{
 const root='地理/',html=fs.readFileSync(root+'realtimemap.html','utf8');
 for(const tab of ['rail','metro','route','geo'])assert.ok(html.includes('data-tab="'+tab+'"'));
 for(const file of ['rail-network.js','rail-timetable.js','parishes.js','transport.js'])new vm.Script(fs.readFileSync(root+'assets/js/'+file,'utf8'));
 for(const page of ['geo.html','trainmap.html'])assert.ok(!fs.existsSync(root+page));
});

test('parish articles are available within the geography archive',()=>{
 const root='地理/',html=fs.readFileSync(root+'realtimemap.html','utf8');
 const source=fs.readFileSync(root+'assets/js/transport.js','utf8');
 const parishes=fs.readFileSync(root+'assets/js/parishes.js','utf8');
 assert.ok(html.includes('id="parishArticle"')&&html.includes('id="parishArticleContent"'));
 assert.ok(source.includes('doc.querySelector("main")')&&source.includes('articleMatch')&&source.includes('AbortController'));
 for(const [,file] of parishes.matchAll(/pageUrl:\s*"([^"]+)"/g)){
  const path=root+(file.includes('/')?file:'pages/stations/'+file);
  assert.match(fs.readFileSync(path,'utf8'),/<main(?:\s[^>]*)?>[\s\S]+?<\/main>/i,path);
 }
});
