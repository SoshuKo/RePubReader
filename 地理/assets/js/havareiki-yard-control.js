// Track-specific occupancy and reservation observation for the existing yards.
// Static cargo/maintenance tracks stay locked. No new operating moves.
const HavareikiYardControl=(()=>{
 const pointDistance=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy,u=n?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/n)):0;return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy)};
 const bounds=ps=>[Math.min(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[0]))];
 const touches=(p,points,tolerance=1.5)=>points.some((b,i)=>i&&pointDistance(p,points[i-1],b)<tolerance);
 function create(tracks){
  const roads=tracks.filter(t=>t.points.length>=2&&t.kind!=="branch"&&(t.freight||t.maintenance||t.kind==="storage"||t.kind==="throat"||t.kind==="yard_throat"||/^(HTP-|MD-)/.test(t.id)&&!/^MD-main-/.test(t.id))).map(t=>({id:t.id,points:t.points,range:bounds(t.points),locked:!!(t.freight||t.maintenance)}));
  const byId=new Map(roads.map(r=>[r.id,r]));
  // A reserved move is matched to physical track segments, not the name of the yard.
  // Conservative proximity matching, including common turnout approaches. It is not a new route-setting interlocking.
  function routeMatches(r,move){if(move.points.length<2)return false;const b=bounds(move.points);if(b[1]<r.range[0]||b[0]>r.range[1])return false;
   for(let i=1;i<r.points.length;i++){const a=r.points[i-1],c=r.points[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<.1)continue;const n=Math.max(1,Math.ceil(len/12));for(let j=0;j<n;j++){const u=(j+.5)/n,p=[a[0]+(c[0]-a[0])*u,a[1]+(c[1]-a[1])*u];if(touches(p,move.points,.7))return true}}
   return false;
  }
  const routeCache=new Map();
  function snapshot(states,moves,ids){
   const selected=ids?ids.map(id=>byId.get(id)).filter(Boolean):roads,result=[];
   for(const r of selected){const units=[];for(const s of states){if(!s.cars?.some(c=>c.p[0]>=r.range[0]-1&&c.p[0]<=r.range[1]+1&&touches(c.p,r.points)))continue;units.push(s.unit)}
    const reservations=moves.filter(m=>{const key=r.id+"|"+m.id;if(!routeCache.has(key))routeCache.set(key,routeMatches(r,m));return routeCache.get(key)});
    const owners=[...new Set(reservations.map(m=>m.unit).filter(Boolean))],conflict=units.length>1||owners.length>1||reservations.length>0&&units.some(u=>owners.length>0&&!owners.includes(u));
    result.push({id:r.id,locked:r.locked,units:[...new Set(units)],owners,reservations:reservations.map(m=>m.id),state:conflict?"conflict":r.locked?"locked":units.length?"occupied":reservations.length?"reserved":"free"});
   }return result;
  }
  return {snapshot,roads};
 }
 return {create};
})();if(typeof module!=="undefined")module.exports=HavareikiYardControl;
