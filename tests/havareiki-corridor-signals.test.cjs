'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const here = path.join(__dirname, '../地理/assets/js');
const read = file => require(path.join(process.env.HAVAREIKI_REFERENCE_JS || here, file));
const network = read('rail-network.js');
const timetable = read('rail-timetable.js');
const signals = require(path.join(here, 'havareiki-corridor-signals.js'));
const line = network.lines.find(l => l.name === 'ハヴァレイキ線');
const eastern = line.stations.slice(line.stations.findIndex(s => s[2] === '30')).map(s => s[2]);
const railTrips = timetable.build(network.lines, network.ST, network.BT);
function move(id, a, z, dep, arr, type = 'local', track) {
  return { id, type, line: line.name, events: [
    {code:a, arr:dep, dep, track}, {code:z, arr, dep:arr},
  ]};
}
function eastStub(aspect = 'green') {
  const blocks = [];
  for (let i=1;i<eastern.length;i++) {
    const a=eastern[i-1], z=eastern[i];
    blocks.push({id:a+'-'+z+'-D-001'}, {id:z+'-'+a+'-U-001'});
  }
  blocks.push({id:'DT-U-001',branch:true,locked:true}, {id:'JH-D-001',locked:true});
  return {
    control: {
      blocks,
      liveAspect(id, time, occupancy) {
        assert(Number.isFinite(time)); assert(Array.isArray(occupancy));
        return { aspect, reason:'既存東部連動' };
      },
      liveOccupancy() { return new Map([['30-D0-D-001', new Set(['HV-T1'])]]); },
    },
    corridor:{frame(){return [{unit:'HV-T1'}];}},
  };
}
function route(c, t, from, dir, options) {
  return c.frame(t, options).stations.find(st=>st.code===from).routes.find(r=>r.direction===dir);
}
test('covers every domestic station and adjacent segment; existing weekday timetable parses', () => {
  const c = signals.create(network,{trains: railTrips,east:eastStub()});
  assert.equal(c.stations.length,22);
  assert.equal(c.segments.length,21);
  assert.deepEqual(c.stations.filter(s=>s.passing).map(s=>s.code),['22','24','27','29','2C','2F']);
  assert.deepEqual(c.stations.map(x=>x.code),line.stations.map(x=>x[2]));
  assert.equal(new Set(c.blocks.map(x=>x.id)).size,c.blocks.length);
  assert(!c.blocks.some(x=>x.id.startsWith('DT-')||x.id.startsWith('JH-')));
  assert(c.blocks.every(x=>Number.isFinite(x.entryKm)));
  assert(c.segments.every(seg=>['down','up'].every(d=>c.blocks.some(b=>b.segmentId===seg.id&&b.direction===d))));
  assert.deepEqual(c.frame(420).issues,[]);
  assert(c.nearbySignals(0,2,420).every(b=>b.entryKm>=0&&b.entryKm<=2));
});
test('existing eastern blocks and live occupancy win; absent or unknown native control stays red', () => {
  const f=signals.create(network,{east:eastStub()}).frame(300);
  assert.equal(f.blocks.find(b=>b.id==='30-D0-D-001').reason,'閉塞占有');
  assert.equal(f.blocks.find(b=>b.id==='D0-30-U-001').aspect,'green');
  assert(signals.create(network).frame(300).blocks.filter(b=>b.east).every(b=>b.aspect==='red'));
  const invalid=signals.create(network,{east:eastStub(undefined)}).frame(NaN);
  assert(invalid.blocks.every(b=>b.aspect==='red'));
  const faulty=signals.create(network,{east:eastStub('blink')}).frame(300);
  assert(faulty.blocks.filter(b=>b.east).every(b=>b.aspect==='red'));
});
test('same-direction occupancy alerts while opposing main tracks stay independent', () => {
  const c=signals.create(network,{trains:[
    move('A','20','05',400,420),
    move('B','20','05',401,421,'freight'),
    move('C','05','20',400,420),
  ]});
  const f=c.frame(402);
  const conflict=f.conflicts.find(x=>x.type==='occupancy');
  assert.deepEqual(conflict.trainIds,['A','B']);
  assert.equal(f.activeTrains.length,3);
  assert(f.blocks.some(b=>b.trainIds.join()==='C'&&b.direction==='up'));
});
test('only the declared rush segment uses reduced headway; invalid passing route remains stop', () => {
  const c=signals.create(network,{trains:[
    move('R1','20','05',360,368),move('R2','20','05',363,371),
    move('N1','20','05',700,708),move('N2','20','05',704,712),
    move('P','22','23',500,525,'local','passing'),
    move('X','23','24',510,535,'local','passing'),
  ]});
  assert.notEqual(route(c,362.9,'20','down').aspect,'red');
  assert.equal(route(c,703.8,'20','down').reason,'発車間隔不足');
  assert.equal(route(c,499.8,'22','down').points,'passing');
  assert.equal(route(c,499.8,'22','down').aspect,'yellow');
  assert.equal(route(c,509.8,'23','down').reason,'連動状態不明');
});
test('midnight and day-indexed possessions close both lines and allow only their own marked work', () => {
  const p={id:'PW',jobId:'work-id',from:'05',to:'20',start:1430,end:30};
  const c=signals.create(network,{trains:[move('work-id','20','05',0,15,'maintenance')]});
  const f=c.frame(1440+4,{possessions:[p]});
  assert(f.blocks.filter(b=>b.segmentId==='20-05').every(b=>b.reason==='保線閉鎖'));
  assert(!f.conflicts.some(x=>x.type==='possession'));
  const k=c.frame(1444,{possessions:[{...p,jobId:'another-train'}]});
  assert(k.conflicts.some(x=>x.type==='possession'));
  assert(c.frame(1470,{possessions:[p]}).blocks.every(b=>!b.possessionIds.length));
  assert(c.frame(1500,{possessions:[{...p,to:'unknown'}]}).blocks.every(b=>b.aspect==='red'));
});

test('only on-main work vehicles contribute live block occupation', () => {
  const c=signals.create(network);
  const p={id:'PW',workTrainIds:['M27'],from:'20',to:'05',start:100,end:140};
  const on={tripId:'M27',unit:'MV27',xM:4900,direction:1,onMain:true};
  const off={tripId:'M28',unit:'MV28',xM:4900,direction:1,onMain:false};
  const f=c.frame(110,{possessions:[p],workStates:[off,on]});
  assert.equal(f.activeTrains.length,1);
  assert(f.blocks.some(b=>b.trainIds.includes('M27')&&b.direction==='down'));
  assert(!f.conflicts.some(x=>x.type==='possession'));
});
