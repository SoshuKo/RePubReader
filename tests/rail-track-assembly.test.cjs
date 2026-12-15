const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path");
const {trackAssembly:A}=require("../地理/assets/js/local-rail-scene.js");
test("shared physical rail primitives honor gauge and ballast shoulders on curved alignment segments",()=>{
 const s=A.section([5,8],[8,12]);
 assert.equal(s.length,5);
 const railL=s.point(1,1.4685/2),railR=s.point(1,-1.4685/2);
 assert(Math.abs(Math.hypot(railR[0]-railL[0],railR[1]-railL[1])-1.4685)<1e-9);
 assert(s.bed.every(p=>p[2]===-.16));
 assert(Math.abs(Math.hypot(s.bed[0][0]-s.bed[3][0],s.bed[0][1]-s.bed[3][1])-3.4)<1e-9);
 assert.deepEqual(A.section([5,8],[5,8]),null);
});
test("wires terminate on loading zone edges in either direction without a hidden mid-zone wire",()=>{
 for(const [from,to] of [[[0,0],[20,0]],[[20,0],[0,0]]]){
  const s=A.section(from,to);
  const ranges=s.wired([5,13]);
  const span=ranges.map(([lo,hi])=>[s.point(lo)[0],s.point(hi)[0]].sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(span,[[0,5],[13,20]]);
 }
 assert.deepEqual(A.section([8,0],[8,5]).wired([5,13]),[]);
 assert.deepEqual(A.section([2,0],[2,5]).wired([5,13]),[[0,5]]);
 assert.deepEqual(A.section([1,0],[8,0]).wired([5,13]),[[0,4]]);
});
test("Tsapa and western/eastern local scenes adopt the same track assembly",()=>{
 const root=path.join(__dirname,"../地理/assets/js");
 const ts=fs.readFileSync(path.join(root,"rail-diorama.js"),"utf8");
 const local=fs.readFileSync(path.join(root,"local-rail-scene.js"),"utf8");
 assert.match(ts,/assembly\?\.section\(a,b\)/);
 assert.match(local,/A\.section\(a,b\)/);
 assert.match(local,/data-rail-part/);
 assert.match(local,/data-platform-roof/);
});
