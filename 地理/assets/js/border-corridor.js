// Continuous border corridor and Deltai branch geometry; existing timetable and local trajectories are authoritative.
function createEastAlignment(stations,branch){
 // Sampled from the green railway pixels of the canonical 1428 x 1005 map.
 // Map coordinates use the image's native pixels; the engineering axis uses the
 // existing kilometre distances, not an assumed uniform map scale.
 const traces=[
 [[948,682],[952,681.6],[956,682],[960,683.2],[964,687],[968,691],[971,695],[975,699]],
 [[975,699],[975.4,707],[976,711],[976,715],[976,719],[975.4,723],[975.6,727],[977,729]],
 [[977,729],[973.2,733],[970,737],[966,741],[962,745],[958,749],[955.4,753],[958,757],[962,761],[966,765],[970,769]],
 [[970,769],[968.8,773],[969.6,777],[970.4,781],[971,785],[971,789],[971,793],[970.4,797],[969.4,801],[967.6,805],[964.8,809],[961,812.4],[957,813],[953,813],[949,812.6],[945,813.2],[941,817],[939.8,820.5],[941,822]],
 [[941,822],[945,822.8],[949,826],[953,830],[956,833]]];
 const east=[[975,699],[978,699],[982,696.4],[986,696.6],[990,695.8],[994,694.2],[998,691],[1002,687],[1006,683],[1010,679],[1014,676.2],[1018,676],[1022,676],[1026,676],[1030,676.4],[1034,677.2],[1038,678.4],[1042,679.4],[1046,680.8],[1050,682.4],[1054,683.6],[1058,684.6],[1062,685.8],[1066,688],[1068,690]];
 const south=[[956,833],[956,837],[959.6,841],[961,845],[960.6,849],[958.8,853],[956,857],[952,861],[948,865],[944,869],[940,873],[936,877],[932.4,881],[930.2,885],[928.4,889],[926.8,893],[925.6,897]];
 const base=stations[0].x,marks=stations.map(s=>s.x-base),span=marks.at(-1),dx=marks[1],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function poly(ps){const cum=[0];for(let i=1;i<ps.length;i++)cum.push(cum.at(-1)+dist(ps[i],ps[i-1]));return {ps,cum,len:cum.at(-1)}}
 const paths=traces.map(poly),ep=poly(east),sp=poly(south),mainPixels=paths.reduce((n,p)=>n+p.len,0),southLength=Math.round(span*sp.len/mainPixels/100)*100;
 function point(p,f){const d=clamp(f,0,1)*p.len;let l=0,h=p.ps.length-1;while(h-l>1){const m=(l+h)>>1;if(p.cum[m]<=d)l=m;else h=m}const a=p.ps[l],b=p.ps[h],u=(d-p.cum[l])/(p.cum[h]-p.cum[l]);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
 function mainMap(x){if(x<=0){const a=traces[0][0],b=traces[0][1],f=x/(marks[1]-marks[0])*paths[0].len/dist(a,b);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}if(x>=span)return point(sp,(x-span)/southLength);let i=1;while(marks[i]<x)i++;return point(paths[i-1],(x-marks[i-1])/(marks[i]-marks[i-1]))}
 const branchStart=dx+3000,branchEnd=branch.endX,branchMap=x=>point(ep,(x-dx)/(branchEnd-dx));
 const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,f)=>a+wrap(b-a)*f,smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 function bearing(fn,x,w){return angle(fn(x-w),fn(x+w))}
 const stationBearings=marks.map((x,i)=>bearing(mainMap,x,i===1?2500:1800));
 function mainHeading(x){let a=bearing(mainMap,x,2200);for(let i=0;i<marks.length;i++){const d=Math.abs(x-marks[i]),flat=i===1?3500:1800,transition=i===1?2800:2200;if(d<flat+transition)a=mix(stationBearings[i],a,smooth((d-flat)/transition))}return a}
 const step=10,origin=-2500,end=span+southLength+100;
 function integrate(start,finish,initial,heading){const pts=[initial],n=Math.ceil((finish-start)/step);for(let i=0;i<n;i++){const x=start+i*step,d=Math.min(step,finish-x),a=heading(x+d/2),p=pts.at(-1);pts.push([p[0]+d*Math.cos(a),p[1]+d*Math.sin(a)])}return {start,finish,pts,heading}}
 const main=integrate(origin,end,[0,0],mainHeading);
 function at(table,x){x=clamp(x,table.start,table.finish);const i=Math.min(table.pts.length-2,Math.floor((x-table.start)/step)),a=table.pts[i],b=table.pts[i+1],f=(x-table.start-i*step)/Math.min(step,table.finish-table.start-i*step),theta=table.heading(x);return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],theta}}
 function offset(q,y){return [q.p[0]-Math.sin(q.theta)*y,q.p[1]+Math.cos(q.theta)*y]}
 const branchOrigin=offset(at(main,branchStart),-177.9),initialHeading=mainHeading(branchStart),eastHeading=x=>mix(initialHeading,bearing(branchMap,x,2000),smooth((x-branchStart)/3500)),eastTable=integrate(branchStart,branchEnd+100,branchOrigin,eastHeading);
 function world(x,y=0){return x>=branchStart&&x<=branchEnd+100&&y< -90?offset(at(eastTable,x),y+177.9):offset(at(main,x),y)}
 // Overview follows the source pixels exactly; the local metric scene follows
 // the same bearings with the authoritative per-section distances.
 function mapPoint(x,y=0){const b=x>=branchStart&&x<=branchEnd+100&&y< -90;const p=b?branchMap(x):mainMap(x),theta=b?bearing(branchMap,x,300):bearing(mainMap,x,300),off=(b?y+177.9:y-2.1)*mainPixels/span;return [p[0]-Math.sin(theta)*off,p[1]+Math.cos(theta)*off]}
 function nearestMap(p){let best={d:Infinity,x:0,y:2.1,branch:false};function scan(q,start,end,branch){for(let i=1;i<q.ps.length;i++){const a=q.ps[i-1],b=q.ps[i],dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1),d=Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);if(d<best.d)best={d,x:start+(end-start)*(q.cum[i-1]+u*(q.cum[i]-q.cum[i-1]))/q.len,y:branch?-177.9:2.1,branch}}}for(let i=0;i<paths.length;i++)scan(paths[i],marks[i],marks[i+1],false);scan(sp,span,span+southLength,false);scan(ep,dx,branchEnd,true);if(best.branch)best.x=Math.max(branchStart,best.x);return best}
 const mapScale=span/mainPixels,all=traces.flat().concat(east,south),bounds={minX:Math.min(...all.map(p=>p[0])),maxX:Math.max(...all.map(p=>p[0])),minY:Math.min(...all.map(p=>p[1])),maxY:Math.max(...all.map(p=>p[1]))};
 return {traces,east,south,marks,mainPixels,southLength,world,mapPoint,mainMap,branchMap,nearestMap,mainHeading,eastHeading,stationMap:Object.fromEntries(stations.map((s,i)=>[s.code,traces[Math.min(i,traces.length-1)][i===traces.length?traces.at(-1).length-1:0]])),mapScale,bounds};
}
function createBorderCorridor(network,trips,fleet,vehicle,locals,ret){
 const line=network.lines.find(l=>l.name==="ハヴァレイキ線"),i0=line.stations.findIndex(s=>s[2]==="30"),stations=line.stations.slice(i0).map(([name,,code],i)=>({name,code,x:Math.round(line.segments.slice(0,i0+i).reduce((s,a)=>s+a[0],0)*1000)})),S=new Map(stations.map(s=>[s.code,s])),base=stations[0].x,span=stations.at(-1).x-base,N=vehicle.cars_per_unit,L=vehicle.length_m,jobs=new Map(fleet.jobs.map(j=>[j.id,j])),tracks=[],platforms=[],roads=[],nodes={},models={...locals},sections=[];
 const spec={station:"border",chainageKm:base/1000,lengthM:span,gaugeMm:vehicle.gauge_mm,voltage:vehicle.voltage_v,throughTracks:2,explicitPlatforms:true,platformLength:340,clearance:30,branch:{name:"デルタイ・テンカン国方面",station:"D0",localEndM:3000,trackSpacing:4.2,voltage:vehicle.voltage_v,traffic:false,mapPoints:[[963,706],[978,699],[994,697],[1008,678],[1025,678],[1046,684],[1068,690]]}};
 const rel=code=>S.get(code).x-base,lane=dir=>dir>0?0:4.2,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function path(ps){const cum=[0];for(let i=1;i<ps.length;i++)cum.push(cum.at(-1)+dist(ps[i-1],ps[i]));return {points:ps,cum}}
 function sample(p,d){d=Math.max(0,Math.min(p.cum.at(-1),d));let lo=0,hi=p.points.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(p.cum[mid]<d)lo=mid;else hi=mid}const a=p.points[lo],b=p.points[hi],len=p.cum[hi]-p.cum[lo],f=(d-p.cum[lo])/len;return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],u:[(b[0]-a[0])/len,(b[1]-a[1])/len]}}
 function throughModel(st){
  const tracks=[0,4.2].map((y,i)=>({id:st.code+"-P"+(i+1),kind:"main",points:[[-1250,y],[1250,y]]})),platforms=tracks.map((r,i)=>({id:r.id,y:r.points[0][1],edgeSide:i?1:-1})),runs=[],stops=[];
  function add(trip,kind,handoff,dir,returnLeg){const out=kind==="out",sign=out?dir:-dir,y=lane(dir),p=path([[-sign*50,y],[sign*1250,y]]),D=1200,a=.6,limit=70/3.6,T=Math.ceil(D/limit+limit/(2*a)),v=2*D/(T+Math.sqrt(T*T-2*D/a));let start=out?handoff:handoff-T,end=out?handoff+T:handoff;
   if(returnLeg){const i=ret.events.findIndex(e=>e.code===st.code),s=ret.segments[out?i:i-1],point=out?s.distance+D:s.distance+s.length-D;let lo=s.start,hi=s.end;for(let j=0;j<60;j++){const mid=(lo+hi)/2;if(ret.frame(mid).position<point)lo=mid;else hi=mid}if(out)end=(lo+hi)/2;else start=(lo+hi)/2}
   runs.push({trip,kind,handoff,west:sign<0,platform:platforms[dir>0?0:1].id,p,D,a,v,T:end-start,start,end,returnLeg})
  }
  for(const trip of trips){const i=trip.events.findIndex(e=>e.code===st.code),j=jobs.get(trip.id);if(i<=0||i>=trip.events.length-1||!j)continue;const ev=trip.events[i],dir=rel(trip.events[i-1].code)<rel(st.code)?1:-1,start=ev.arr*60+j.delay,end=ev.dep*60+j.delay;stops.push({trip:trip.id,start,end,dir});add(trip.id,"in",start,dir,false);add(trip.id,"out",end,dir,false)}
  const re=ret.events.find(e=>e.code===st.code);stops.push({trip:"HV-R01",start:re.arr,end:re.dep,dir:-1});add("HV-R01","in",re.arr,-1,true);add("HV-R01","out",re.dep,-1,true);
  function motionApproach(r,t){if(r.returnLeg){const q=ret.frame(t),i=ret.events.findIndex(e=>e.code===st.code),at=ret.segments[i].distance;return {d:50+Math.abs(q.position-at),speed:q.speed}}const u=Math.max(0,Math.min(r.T,r.kind==="out"?t-r.start:r.end-t)),ta=r.v/r.a;return {d:50+(u<ta?r.a*u*u/2:r.v*(u-ta/2)),speed:Math.min(r.v,r.a*u)*3.6}}
  function frame(t,day){const out=[];function put(trip,x,y,speed,status){const unit=fleet.unitFor(day,trip);out.push({unit,p:[x,y],speed,status,tripId:trip,track:platforms[y===0?0:1].id,cars:Array.from({length:N},(_,i)=>({id:unit+"-"+(i+1),p:[x+(i-(N-1)/2)*L,y],u:[1,0]}))})}for(const s of stops)if(t>=s.start&&t<s.end)put(s.trip,0,lane(s.dir),0,s.trip==="HV-R01"?"回送途中停車":"途中停車");for(const r of runs)if(t>=r.start&&t<r.end){const q=motionApproach(r,t),p=sample(r.p,q.d).p;put(r.trip,p[0],p[1],q.speed,r.trip==="HV-R01"?"国境回送":r.kind==="out"?"営業発車":"営業接近")}return out}
  return {spec:{throughTracks:2,platformLength:340,explicitPlatforms:true},tracks,platforms,roads:[],nodes:{},runs,stops,sample,motionApproach,frame}
 }
 for(const st of stations)if(!models[st.code])models[st.code]=throughModel(st);
 const limits=[];
 for(const st of stations){const m=models[st.code],x=rel(st.code),shift=p=>[p[0]+x,p[1]];for(const r of m.tracks)tracks.push({...r,points:r.points.map(shift)});for(const p of m.platforms)platforms.push({...p,x,edgeSide:p.edgeSide||1});if(m.spec.throughTracks===2&&!m.spec.explicitPlatforms){platforms.push({id:st.code+"-through-P1",x,y:0,edgeSide:-1},{id:st.code+"-through-P2",x,y:4.2,edgeSide:1})}for(const r of m.roads){roads.push(r);nodes[r.id]=shift(m.nodes[r.id])}const pts=m.tracks.filter(r=>r.kind==="main").flatMap(r=>r.points);limits.push({lo:x+Math.min(...pts.map(p=>p[0])),hi:x+Math.max(...pts.map(p=>p[0]))})}
 for(let i=1;i<stations.length;i++)for(const y of [0,4.2])tracks.push({id:"BC-"+stations[i-1].code+"-"+stations[i].code+"-"+y,kind:"main",points:[[limits[i-1].hi,y],[limits[i].lo,y]]});
 const dx=rel("D0");
 function branchTrack(id,start,y0,y1){const end=1950,count=Math.ceil((end-start)/2),ps=Array.from({length:count+1},(_,i)=>{const u=i/count;return [dx+start+(end-start)*u,y0+(y1-y0)*u*u*(3-2*u)]});ps.push([dx+3000,y1]);tracks.push({id,kind:"branch",points:ps});return ps}
 branchTrack("DF-DT-down",950,0,-180);const up=branchTrack("DF-DT-up",1050,4.2,-175.8);spec.branch.turnouts=[{x:dx+950,y:0},{x:dx+1050,y:4.2}];const ci=up.findIndex((p,i)=>i&&p[1]<=0&&up[i-1][1]>0),a=up[ci-1],b=up[ci];spec.branch.crossing=[a[0]+(b[0]-a[0])*a[1]/(a[1]-b[1]),0];nodes["DT-East"]=[dx+2700,-177.9];spec.branch.signals=[{x:dx+1200,y:-31.225},{x:dx+1890,y:-170.45}];spec.branch.routeLock="closed-no-service";const cuts=[{id:"DF-P1-E",xs:[dx+950,spec.branch.crossing[0]]},{id:"DF-P2-E",xs:[dx+1050]}];for(const cut of cuts){const i=tracks.findIndex(t=>t.id===cut.id),t=tracks[i];if(i<0)throw Error("Missing junction track");const y=t.points[0][1],xs=[t.points[0][0],...cut.xs,t.points.at(-1)[0]];tracks.splice(i,1,...xs.slice(1).map((x,j)=>({id:t.id+"-"+(j+1),kind:t.kind,points:[[xs[j],y],[x,y]]})))};
 // A developed railway model: surveyed geographic coordinates are not implied.
 // Calibrate the source-map branch trace by the complete known 172.9 km mainline.
 const bspec=spec.branch,distances=ps=>ps.slice(1).reduce((d,p,i)=>d+dist(ps[i],p),0);
 const midCodes=["30",null,"31","32","33"],mapMain=stations.flatMap((st,i)=>i===stations.length-1?[network.ST[st.code]]:[network.ST[st.code],...(midCodes[i]?[network.BT[midCodes[i]]]:[])]);
 const mapMainLength=distances(mapMain),mapBranchLength=distances(bspec.mapPoints);
 const lengthM=97300; // previously confirmed design length; revised pixel trace does not change chainage
 const branchTracks=tracks.filter(t=>t.kind==="branch"),excess=branchTracks.map(t=>distances(t.points)-(t.points.at(-1)[0]-t.points[0][0])).reduce((s,v)=>s+v,0)/2;
 const endX=dx+lengthM-excess;for(const t of branchTracks)t.points.push([endX,t.points.at(-1)[1]]);
 Object.assign(bspec,{lengthM,sourceMap:{mainPixels:mapMainLength,branchPixels:mapBranchLength,kmPerPixel:span/1000/mapMainLength},endX,branchExcessM:excess,domesticBoundary:[endX,-177.9],chainageReference:"D0 station; mean of directional track distances",localEndM:3000,foreignConnection:false,boundarySignal:{x:endX-150,y:-172.7}});
 bspec.observation=[{id:"DT-East",label:"デルタイ方面分岐",p:nodes["DT-East"]},...[10000,25000,50000,75000,lengthM].map(km=>({id:km===lengthM?"DT-Border":"DT-"+km,label:km===lengthM?"デルタイ方面・国内国境":(km/1000)+"km地点",p:[dx+km-excess,-177.9]}))];
 for(const o of bspec.observation)nodes[o.id]=o.p;
 // New canonical vertical design, based on regional relief on the source map, not surveyed levels.
 const mainKnots=[[0,720],[1800,720],[12500,790],[24800,780],[28800,780],[46000,990],[70400,920],[74600,920],[93800,1040],[112800,1080],[116800,1080],[136000,1250],[156300,1160],[160300,1160],[166500,1175],[170900,1120],[172900,1120]];
 const branchKnots=[[0,780],[3500,780],[14000,910],[26000,1060],[42000,1020],[57000,1210],[71000,1200],[85000,1380],[lengthM,1380]];
 function gradeAt(knots,x){if(x<=knots[0][0])return {h:knots[0][1],grade:0};if(x>=knots.at(-1)[0])return {h:knots.at(-1)[1],grade:0};let i=1;while(knots[i][0]<x)i++;const a=knots[i-1],b=knots[i],w=b[0]-a[0],u=(x-a[0])/w;return {h:a[1]+(b[1]-a[1])*u*u*(3-2*u),grade:(b[1]-a[1])*6*u*(1-u)/w}}
 const branchPaths=branchTracks.map(t=>path(t.points));function branchKm(x){if(x>=dx+1950)return x-dx+excess;return branchPaths.reduce((sum,p)=>{if(x<=p.points[0][0])return sum+x-dx;let i=1;while(p.points[i][0]<x)i++;const a=p.points[i-1],b=p.points[i],u=(x-a[0])/(b[0]-a[0]);return sum+p.points[0][0]-dx+p.cum[i-1]+u*(p.cum[i]-p.cum[i-1])},0)/2}
 function branchX(k){if(k>=branchKm(dx+1950))return dx+k-excess;let l=dx,h=dx+1950;for(let i=0;i<40;i++){const m=(l+h)/2;if(branchKm(m)<k)l=m;else h=m}return (l+h)/2}
 function elevation(x,y=0){if(x>span&&spec.south&&y>=-90)return gradeAt(spec.south.knots,x-span).h;const a=gradeAt(mainKnots,x).h;if(x<dx+3000||y>=-45)return a;const f=Math.max(0,Math.min(1,(-y-45)/100)),g=Math.max(0,Math.min(1,(x-dx-3000)/2000)),w=f*f*(3-2*f)*g*g*(3-2*g);return a+(gradeAt(branchKnots,branchKm(x)).h-a)*w}
 function landscape(x,y=0){const branch=x>=dx+3000&&y< -90,km=branch?branchKm(x):x;const band=branch?(km<26000?"valley":km<71000?"woodland":"upland"):km<26800?"valley":km<90000?"farmland":km<158300?"woodland":"upland";const station=stations.some(s=>Math.abs(x-rel(s.code))<450&&y> -45);return station?"station":band}
 spec.vertical={mainKnots,branchKnots,maxGradePermille:20,datumM:720,source:"地形図.PNG・ハヴァレイキ駅の盆地標高帯・ビライタン農業地帯、新規確定の鉄道縦断設計"};
 const alignment=createEastAlignment(stations,bspec);bspec.mapPoints=alignment.east;bspec.sourceMap={mainPixels:alignment.mainPixels,branchPixels:distances(alignment.east),kmPerPixel:span/1000/alignment.mainPixels,designLengthM:lengthM};const southLength=alignment.southLength,southEnd=span+southLength;spec.south={name:"ヤシャーン以南・国内国境",lengthM:southLength,endX:southEnd,mapPoints:alignment.south,routeLock:"closed-no-service",traffic:false,foreignConnection:false,knots:[[0,1120],[2000,1120],[southLength*.35,1280],[southLength*.7,1350],[southLength,1200]]};
 // The map depicts a domestic continuation beyond Yashaan. Keep the station
 // terminal tracks and depot routes, branch the two locked continuations from
 // their eastern platform ends without creating an international service.
 for(const [i,y] of [12,18].entries()){const target=i*4.2,start=span+170,end=span+1200,ps=Array.from({length:516},(_,j)=>{const u=j/515;return [start+(end-start)*u,y+(target-y)*u*u*(3-2*u)]});ps.push([southEnd,target]);tracks.push({id:"YS-JH-"+(i+1),kind:"frontier",points:ps})}
 spec.south.signals=[{x:span+170,y:8.9},{x:span+170,y:21.1},{x:southEnd-150,y:7.3}];spec.south.observation=[{id:"JH-East",label:"ヤシャーン以南・連絡線",p:[span+1100,2.1]},{id:"JH-Border",label:"ヤシャーン以南・国内国境",p:[southEnd,2.1]}];for(const o of spec.south.observation)nodes[o.id]=o.p;
 const events=trips.filter(t=>jobs.has(t.id)).flatMap(t=>t.events.slice(1).flatMap((b,i)=>S.has(b.code)&&S.has(t.events[i].code)?[{trip:t.id,from:t.events[i].code,to:b.code}]:[]));
 for(let i=1;i<ret.events.length;i++)events.push({trip:"HV-R01",from:ret.events[i-1].code,to:ret.events[i].code});
 function boundary(st,trip,kind){const m=models[st],r=m.runs.find(q=>q.trip===trip&&q.kind===kind);if(!r)throw Error("Missing approach "+st+" "+trip+" "+kind);const time=kind==="out"?r.end:r.start,q=m.sample(r.p,r.p.cum.at(-1)-50),t=kind==="out"?time-1e-7:time+1e-7,v=m.motionApproach(r,t).speed/3.6;return {time,x:rel(st)+q.p[0],y:q.p[1],v,path:r.p,pathD:r.p.cum.at(-1)-50,origin:rel(st)}}
 function profile(D,T,v0,v1){const a=vehicle.accel_m_s2,b=vehicle.brake_m_s2,cap=vehicle.max_speed_kmh/3.6;function phases(v){const A=v>=v0?a:-b,B=v1>=v?a:-b,t1=(v-v0)/A,t3=(v1-v)/B,t2=T-t1-t3;return {t1,t2,t3,A,B,d:(v0+v)*t1/2+v*t2+(v+v1)*t3/2}}
  let lo=0,hi=Math.min(cap,(T+v0/a+v1/b)/(1/a+1/b));if(phases(lo).t2<0||phases(hi).t2< -1e-8||phases(lo).d>D+1e-5||phases(hi).d<D-1e-5)throw Error("Section profile infeasible "+JSON.stringify({D,T,v0,v1,lo,hi}));for(let i=0;i<60;i++){const v=(lo+hi)/2;if(phases(v).d<D)lo=v;else hi=v}const v=(lo+hi)/2,{t1,t3,A,B}=phases(v);return {max:Math.max(v,v0,v1),at(t){if(t<t1)return {d:v0*t+A*t*t/2,v:v0+A*t};if(t<T-t3)return {d:(v0+v)*t1/2+v*(t-t1),v};const left=T-t;return {d:D-v1*left+B*left*left/2,v:v1-B*left}}}
 }
 for(const ev of events){const a=boundary(ev.from,ev.trip,"out"),b=boundary(ev.to,ev.trip,"in"),dir=Math.sign(b.x-a.x),D=Math.abs(b.x-a.x),T=b.time-a.time;if(Math.abs(a.y-b.y)>1e-7||T<=0)throw Error("Section join "+JSON.stringify({ev,a,b}));const retLeg=ev.trip==="HV-R01";let curve;
  if(retLeg){const q0=ret.frame(a.time+1e-7).position,q1=ret.frame(b.time-1e-7).position;curve={max:vehicle.max_speed_kmh/3.6,at(t){const q=ret.frame(a.time+t);return {d:D*(q.position-q0)/(q1-q0),v:q.speed/3.6}}}}
  else curve=profile(D,T,a.v,b.v);
  sections.push({...ev,a,b,dir,D,T,start:a.time,end:b.time,curve,retLeg})
 }
 function sectionCar(r,x,i){const cx=x+(i-(N-1)/2)*L,from=r.dir*(cx-r.a.x),to=r.dir*(r.b.x-cx);let edge,d;if(from<49.9){edge=r.a;d=edge.pathD+from}else if(to<49.9){edge=r.b;d=edge.pathD+to}if(edge){const q=sample(edge.path,d),u=q.u[0]<0?q.u.map(v=>-v):q.u;return {p:[q.p[0]+edge.origin,q.p[1]],u}}return {p:[cx,r.a.y],u:[1,0]}}
 function frame(t,day=0){const out=[];for(const st of stations){const x=rel(st.code);for(const s of models[st.code].frame(t,day))out.push({...s,p:[s.p[0]+x,s.p[1]],cars:s.cars.map(c=>({...c,p:[c.p[0]+x,c.p[1]]})),track:st.name+" "+s.track})}for(const r of sections)if(t>=r.start&&t<r.end){const q=r.curve.at(t-r.start),x=r.a.x+r.dir*q.d,y=r.a.y,unit=fleet.unitFor(day,r.trip);out.push({unit,p:[x,y],speed:q.v*3.6,tripId:r.trip,status:r.retLeg?"国境回送":"営業走行",track:S.get(r.from).name+" → "+S.get(r.to).name,cars:Array.from({length:N},(_,i)=>({id:unit+"-"+(i+1),...sectionCar(r,x,i)}))})}return out}
 let cacheKey="",cache=[];function mapPosition(day,t,trip){const e=trip.events,m=t/60;if(m<e[0].dep||m>=e.at(-1).arr)return null;const i=e.findIndex((a,i)=>i<e.length-1&&m>=a.dep&&m<e[i+1].arr);if(i<0||!S.has(e[i].code)||!S.has(e[i+1].code))return null;const a=e[i],b=e[i+1],key=day+":"+t;if(key!==cacheKey){cacheKey=key;cache=frame(t,day)}const unit=fleet.unitFor(day,trip.id),s=cache.find(q=>q.unit===unit);if(!s)return null;const x0=rel(a.code),x1=rel(b.code);const p=alignment.mainMap(Math.max(Math.min(x0,x1),Math.min(Math.max(x0,x1),s.p[0])));return {x:p[0],y:p[1],from:a.name,to:b.name,next:e.slice(i+1).find(x=>x.stop)?.name,unit,speed:s.speed}}
 function mapReturn(t,day=0){const q=ret.mapFrame(t,day);if(!q)return null;const p=alignment.mainMap(span-q.position);return {...q,x:p[0],y:p[1]}}
 return {spec,stations,tracks,platforms,roads,nodes,models,sections,frame,mapPosition,mapReturn,alignment,elevation,landscape,gradeAt,branchKm,branchX}
}
const BorderCorridor={create:createBorderCorridor};if(typeof module!=="undefined")module.exports=BorderCorridor;
