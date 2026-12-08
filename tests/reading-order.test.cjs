const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const routing = require('../assets/reader/routing.js');
const root = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root,'assets/reader/catalog.js'),'utf8').replace('window.READER_CATALOG = ','').trim().replace(/;$/, ''));
const book = id => catalog.find(b => b.id === id);
const episode = id => book(id.split('/')[0]).episodes.find(e => e.id === id);
const next = (id, progress={}, route='main') => routing.episodes(book(id.split('/')[0]),episode(id),catalog,progress,route).next?.id;
const completed = id => Object.fromEntries(book(id).episodes.map(e => [e.id,{done:true}]));

test('main route and full route preserve the editorial order', () => {
  assert.deepEqual(routing.routes.main,['karabatan','haropinon','haropinon-2','sknyune','sknyune-2','sknyune-3','senshuraku']);
  assert.deepEqual(routing.routes.all,['karabatan','haropinon','haropinon-2','robin-footer','alrata','sknyune','tadaima-shoukaichu','villains','sknyune-2','aduin','sknyune-3','maid-of-sun','concealer','sheriff','ura-haropinon','sakura-tsukiyo','automata','senshuraku']);
  assert.equal(catalog.length,18);
  assert.ok(catalog.every(b => !b.hidden));
});
test('first Karabatan read follows EP1 EP2 EP0 EP3 and retains EP4.5', () => {
  const b=book('karabatan');
  assert.equal(routing.start(b,catalog,{}).id,'karabatan/ep1');
  assert.deepEqual(routing.ordered(b).map(e=>e.title),['EP1','EP2','EP0','EP3','EP4','EP4.5','EP5','EP6','EP7']);
  assert.equal(next('karabatan/ep1'),'karabatan/ep2');
  assert.equal(next('karabatan/ep2'),'karabatan/ep0');
  assert.equal(next('karabatan/ep0'),'karabatan/ep3');
  assert.equal(next('karabatan/ep4'),'karabatan/ep4.5');
});
test('EP0 is skipped only when explicitly read; route never sends EP0 back to EP1', () => {
  for(const route of ['main','all']) {
    assert.equal(next('karabatan/ep2',{'karabatan/ep0':{done:true}},route),'karabatan/ep3');
    assert.equal(next('karabatan/ep0',{'karabatan/ep0':{done:true}},route),'karabatan/ep3');
    assert.equal(next('karabatan/ep2',{'karabatan/ep0':{ratio:1}},route),'karabatan/ep0');
  }
});
test('Haropinon prologue requires completion of all Karabatan episodes', () => {
  const b=book('haropinon');
  assert.equal(routing.start(b,catalog,{}).id,'haropinon/ep1');
  const p=completed('karabatan');
  assert.equal(routing.start(b,catalog,p).id,'haropinon/ep0');
  delete p['karabatan/ep4.5'];
  assert.equal(routing.start(b,catalog,p).id,'haropinon/ep1');
  assert.equal(routing.start(b,catalog,{...completed('karabatan'),'haropinon/ep0':{done:true}}).id,'haropinon/ep1');
});
test('finishing Karabatan can lead to the Haropinon prologue',()=>{
  assert.equal(next('karabatan/ep7',completed('karabatan')),'haropinon/ep0');
  assert.equal(next('karabatan/ep7',{}),'haropinon/ep1');
});
test('sequel numbers are preserved and full route inserts Villains',()=>{
  assert.equal(next('haropinon/ep12'),'haropinon-2/ep13');
  assert.equal(next('sknyune/ep11'),'sknyune-2/ep12');
  assert.equal(next('sknyune/ep11',{},'all'),'tadaima-shoukaichu/ep01');
  assert.equal(next('tadaima-shoukaichu/ep06',{},'all'),'tadaima-shoukaichu/appendix');
  assert.equal(next('tadaima-shoukaichu/appendix',{},'all'),'villains/ep1');
  assert.equal(next('villains/ep5',{},'all'),'sknyune-2/ep12');
  assert.equal(next('sknyune-2/ep17'),'sknyune-3/ep18');
  assert.equal(next('sknyune-2/ep17',{},'all'),'aduin/ep01');
  assert.equal(next('aduin/ep07',{},'all'),'sknyune-3/ep18');
  assert.equal(next('sknyune-3/ep23'),'senshuraku/ep1');
  assert.equal(next('automata/episode-06',{},'all'),'senshuraku/ep1');
  assert.equal(next('senshuraku/ep10',{},'all'),undefined);
  assert.equal(next('sknyune-3/ep23',{},'all'),'maid-of-sun/ep1');
  assert.equal(next('haropinon-2/ep18'),'sknyune/ep1');
  assert.deepEqual(book('alrata').labels,['外伝','前作読了推奨']);
  assert.equal(next('haropinon-2/ep18',{},'all'),'robin-footer/ep1');
  assert.equal(next('robin-footer/ep8',{},'all'),'alrata/part-1-chapter-1');
  assert.equal(next('alrata/part-1-chapter-7'),'alrata/part-2-chapter-1');
});
test('Sheriff volumes and Ura follow the specified order',()=>{
  assert.deepEqual([...new Set(book('sheriff').episodes.map(e=>e.group))],['三次元保安官','三次元保安官 Dreams for the Future','三次元保安官 Awakening']);
  assert.equal(next('sheriff/episode-06',{},'all'),'sheriff/episode-07');
  assert.equal(next('sheriff/episode-10',{},'all'),'sheriff/episode-11');
  assert.equal(next('sheriff/episode-12',{},'all'),'ura-haropinon/ep1');
  assert.equal(next('ura-haropinon/ep6',{},'all'),'sakura-tsukiyo/ep01');
  assert.equal(next('sakura-tsukiyo/ep06',{},'all'),'automata/episode-01');
});
test('hidden editions are isolated from both public routes and link 01 to 02',()=>{
  const privateCatalog=JSON.parse(fs.readFileSync(path.join(root,'novels/a741e9d3c60f/catalog.js'),'utf8').replace('window.READER_CATALOG.push(...','').trim().replace(/\);$/,''));
  const full=[...catalog,...privateCatalog];
  const a=privateCatalog[0],b=privateCatalog[1];
  for(const route of ['main','all']){
    assert.equal(routing.works(a,full,route).next.id,b.id);
    assert.equal(routing.works(a,full,route).prev,null);
    assert.equal(routing.works(b,full,route).next,null);
    assert.equal(routing.episodes(a,a.episodes[0],full,{},route).next.id,b.episodes[0].id);
    assert.ok(!routing.routes[route].includes(a.id));
  }
});
