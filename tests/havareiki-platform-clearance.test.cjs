const assert=require("node:assert/strict"),test=require("node:test");
const {full,maint}=require("./support/havareiki-fixture.cjs");
const Terminal=require("../地理/assets/js/triport-cargo-terminal.js");
test("every domestic platform clears the full passenger, freight and maintenance alignment",()=>{
 const terminal=Terminal.create(full.freight.yards.find(y=>y.station==="20"));
 const tracks=full.tracks.concat(terminal.tracks);
 assert.equal(full.stations.length,22);
 assert.equal(full.platforms.length,61);
 for(const p of full.platforms){
  const half=(p.lengthM??full.spec.platformLength??340)/2,side=p.edgeSide||1;
  const edge=p.y+side*(p.edgeOffsetM??1.8),outer=edge+side*(p.widthM??2.4);
  const near=Math.min(edge,outer),far=Math.max(edge,outer);
  for(const track of tracks)for(let i=1;i<track.points.length;i++){
   const [a,b]=[track.points[i-1],track.points[i]];
   const lo=Math.max(Math.min(a[0],b[0]),p.x-half),hi=Math.min(Math.max(a[0],b[0]),p.x+half);
   if(lo>hi)continue;
   const y=x=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
   const [p0,p1]=a[0]===b[0]?[a[1],b[1]]:[y(lo),y(hi)];
   const gap=Math.max(near-Math.max(p0,p1),Math.min(p0,p1)-far,0);
   assert(gap>=1.65,p.id+" / "+track.id+" : "+gap);
  }
 }
});
test("the closure covers the actual turnout and connects continuously to the yard path",()=>{
 assert.equal(maint.bases.length,11);
 for(const j of maint.schedule){
  const turn=j.base.tracks.find(t=>t.id===j.base.id+"-J").worldPoints[0];
  assert(Math.abs(turn[0]-j.base.accessKm*1000)<1e-6);
  const sec=maint.segments.find(s=>s.fromKm<j.base.accessKm&&s.toKm>j.base.accessKm);
  assert(j.possessions.some(p=>p.from===sec.from&&p.to===sec.to));
  const a=maint.frame(j.start+5-.000001,j.day).vehicles.find(v=>v.id===j.vehicle.id);
  const b=maint.frame(j.start+5,j.day).vehicles.find(v=>v.id===j.vehicle.id);
  assert(Math.hypot(a.xM-b.xM,a.sideM-b.sideM)<.01);
 }
});
