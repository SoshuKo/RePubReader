const RailTimetable = {build: function build(lines,ST,BT){
 const points=new Map(), edges=new Map(), specs=[];
 for(const l of lines){for(const [name,mark,code] of l.stations)points.set(code,{name,mark,code,xy:ST[code]});l.stations.slice(1).forEach((p,i)=>{const a=l.stations[i][2],b=p[2],s=l.segments[i];edges.set(a+"|"+b,{distance:s[0],mid:BT[s[1]]||null,line:l.name});edges.set(b+"|"+a,edges.get(a+"|"+b));});}
 const path=(line,a,b)=>{const codes=lines.find(l=>l.name===line).stations.map(s=>s[2]),i=codes.indexOf(a),j=codes.indexOf(b);if(i<0||j<0)throw Error("経路が不正です");return i<j?codes.slice(i,j+1):codes.slice(j,i+1).reverse();};
 const cycle=(first,step,last=1410)=>Array.from({length:Math.floor((last-first)/step)+1},(_,i)=>first+i*step);
 const rush=t=>(t>=360&&t<540)||(t>=1020&&t<1200);
 const c="湾岸線",h="ハヴァレイキ線",s="セラン線",k="KIRT貨物短絡線",m="KMRTゴネイキ線",t="ツァパ線",b="デュラベイBRT";
 const add=(id,line,codes,type,starts,opts={})=>specs.push({id,line,codes,type,starts,...opts});
 const both=(id,line,a,z,type,starts,opts={})=>{const p=path(line,a,z);add(id+"-down",line,p,type,starts,opts);add(id+"-up",line,[...p].reverse(),type,starts.map(x=>x+(opts.shift||0)),opts);};
 both("coast-north",c,"05","00","local",cycle(305,60),{shift:15});
 both("coast-central",c,"05","0E","local",cycle(310,60),{shift:20});
 both("coast-south",c,"0E","11","local",cycle(320,60),{shift:20});
 both("coast-central-rush",c,"05","0E","local",cycle(340,60).filter(rush),{shift:20});
 both("coast-rapid",c,"0E","00","rapid",cycle(335,120),{shift:20});
 const shortcut=path(k,"05","0E"),duram=[...path(c,"00","05"),...shortcut.slice(1),...path(c,"0E","11").slice(1)];
 add("duram-down",c,duram,"limited",cycle(360,180,1080),{name:"ドゥラム",stops:["00","01","04","05","0E","11"],anchors:{"00":[0,0],"01":[35,37],"04":[64,66],"05":[79,82],"0E":[218,221],"11":[286,286]}});
 add("duram-up",c,[...duram].reverse(),"limited",cycle(390,180,1110),{name:"ドゥラム",stops:["00","01","04","05","0E","11"],anchors:{"11":[0,0],"0E":[65,68],"05":[204,207],"04":[220,222],"01":[249,251],"00":[286,286]}});
 both("seran",s,"0E","27","local",cycle(360,180),{duration:209,shift:30});
 both("kirt",k,"05","0E","local",cycle(340,120),{duration:155,shift:20});
 both("freight",k,"05","0E","freight",[660],{duration:190,stops:["05","0E"],shift:30,name:"貨物"});
 both("magase",h,"20","30","limited",cycle(360,180),{name:"マガセ",stops:["20","05","24","27","29","30"],shift:30});
 both("hav-semi",h,"20","29","semi",cycle(380,120),{shift:20});
 both("hav-rapid",h,"20","D0","rapid",cycle(400,180),{shift:20});
 both("hav-local",h,"20","29","local",cycle(310,60),{shift:20});
 both("hav-maridia",h,"20","22","local",cycle(330,60),{shift:10});
 both("hav-rush",h,"20","22","local",cycle(350,60).filter(rush),{shift:10});
 both("mountain",h,"29","30","local",cycle(330,120),{shift:30});
 both("border",h,"30","34","local",cycle(360,180),{shift:30});
 add("intl-frikau-out",c,path(c,"05","00"),"intl",[480],{name:"フリカウ",stops:["05","00"],duration:100});
 add("intl-frikau-in",c,path(c,"00","05"),"intl",[1070],{name:"フリカウ",stops:["00","05"],duration:100});
 const intl=[...shortcut,...path(c,"0E","11").slice(1)];
 add("intl-dulabay-out",c,intl,"intl",[540,960],{name:"デュラベイ",stops:["05","0E","11"],anchors:{"05":[0,0],"0E":[135,138],"11":[203,203]}});
 add("intl-dulabay-in",c,[...intl].reverse(),"intl",[600,1020],{name:"デュラベイ",stops:["05","0E","11"],anchors:{"11":[0,0],"0E":[65,68],"05":[203,203]}});
 const airport=["20",...shortcut,...path(c,"0E","11").slice(1)];
 add("alinar-down","Á-Lĭnar",airport,"airport",cycle(305,120),{name:"Á-Lĭnar",stops:["20","05","53","0E","0F","10","11"],anchors:{"20":[0,0],"05":[10,13],"53":[79,85],"0E":[150,153],"0F":[170,171],"10":[195,196],"11":[220,220]}});
 add("alinar-up","Á-Lĭnar",[...airport].reverse(),"airport",cycle(350,120),{name:"Á-Lĭnar",stops:["20","05","53","0E","0F","10","11"],anchors:{"11":[0,0],"10":[22,23],"0F":[47,48],"0E":[65,68],"53":[133,141],"05":[207,210],"20":[220,220]}});
 both("km-local",m,"53","64","local",cycle(330,180),{duration:235,shift:30});
 both("km-express",m,"53","64","rapid",cycle(390,180),{duration:201,stops:["53","62","63","64"],shift:30});
 add("tsapa-down",t,path(t,"0A","74"),"local",cycle(360,120),{anchors:{"0A":[0,0],"70":[22,23],"71":[38,48],"72":[58,60],"73":[66,67],"74":[75,75]}});
 add("tsapa-up",t,path(t,"74","0A"),"local",cycle(372,120),{anchors:{"74":[0,0],"73":[8,9],"72":[15,17],"71":[27,36],"70":[52,53],"0A":[76,76]}});
 add("brt-down",b,path(b,"10","85"),"brt",cycle(330,60),{anchors:{"10":[0,0],"80":[28,29],"81":[73,74],"82":[100,101],"83":[120,121],"63":[145,147],"84":[165,166],"85":[169,169]}});
 add("brt-up",b,path(b,"85","10"),"brt",cycle(350,60),{anchors:{"85":[0,0],"84":[3,4],"63":[22,24],"83":[48,49],"82":[68,69],"81":[95,96],"80":[140,141],"10":[169,169]}});
 both("brt-industrial",b,"63","85","brt",cycle(310,60).filter(rush),{duration:22,shift:15});
 for(const n of [1,2]){
  const line="地下鉄"+n+"号線",l=lines.find(x=>x.name===line),p=l.stations.map(x=>x[2]),starts=cycle(300,15,1380).concat(cycle(360,15,1199).filter(rush).map(x=>x+7)).sort((a,b)=>a-b);
  const anchors={};let offset=0;p.forEach((code,i)=>{if(i)offset+=n===1&&i===1?12:6;const dwell=i&&i<p.length-1?(n===1&&i===1?2:1):0;anchors[code]=[offset,offset+dwell];offset+=dwell;});
  const reverse={};p.forEach(code=>{const [a,d]=anchors[code];reverse[code]=[offset-d,offset-a]});
  add("metro"+n+"-down",line,p,"local",starts,{anchors});
  add("metro"+n+"-up",line,[...p].reverse(),"local",starts.map(x=>x+3),{anchors:reverse});
 }
 const result=[];
 for(const spec of specs){
  const pts=spec.codes.map(x=>points.get(x)),segments=spec.codes.slice(1).map((x,i)=>edges.get(spec.codes[i]+"|"+x));
  if(segments.some(x=>!x))throw Error("区間が不正です "+spec.id);
  const stop=(p,i)=>i===0||i===pts.length-1|| (spec.stops?spec.stops.includes(p.code):["local","brt"].includes(spec.type)||p.mark==="hub"||(spec.type==="rapid"&&p.mark==="rapid")||(spec.type==="semi"&&p.mark==="semi"));
  const events=pts.map((p,i)=>({...p,stop:stop(p,i),arr:0,dep:0}));
  let elapsed=0;
  for(let i=0;i<events.length;i++){
   const e=events[i];e.arr=elapsed;e.dep=elapsed+(i&&i<events.length-1&&e.stop?(e.mark==="hub"?3:e.mark==="rapid"?2:1):0);
   if(i<segments.length){const speed=spec.type==="freight"?100:spec.type==="limited"||spec.type==="intl"?105:spec.type==="rapid"?85:(lines.find(l=>l.name===segments[i].line)?.speed||68);elapsed=e.dep+segments[i].distance/speed*60;}
  }
  if(spec.duration){const dwell=events.reduce((a,e)=>a+e.dep-e.arr,0),factor=(spec.duration-dwell)/(events.at(-1).arr-dwell);let at=0,prev=0;events.forEach((e,i)=>{const run=i?e.arr-prev:0,wait=e.dep-e.arr;prev=e.dep;e.arr=at+run*factor;e.dep=e.arr+wait;at=e.dep;});}
  if(spec.anchors){const anchors=events.map((e,i)=>({i,time:spec.anchors[e.code]})).filter(x=>x.time);for(let k=0;k<anchors.length-1;k++){const a=anchors[k],b=anchors[k+1],ds=segments.slice(a.i,b.i).map(e=>e.distance),total=ds.reduce((x,y)=>x+y,0);let at=a.time[1];for(let i=a.i+1;i<b.i;i++){at+=(b.time[0]-a.time[1])*ds[i-a.i-1]/total;events[i].arr=events[i].dep=at;events[i].stop=false;}}for(const a of anchors){events[a.i].arr=a.time[0];events[a.i].dep=a.time[1];}}
  for(const start of spec.starts){
   if(start<300||start+events.at(-1).arr>1440)continue;
   result.push({id:spec.id+"-"+start,service:spec.id,line:spec.line,name:spec.name||"",type:spec.type,color:lines.find(l=>l.name===spec.line)?.color||"#217d9d",lines:[...new Set(segments.map(s=>s.line))],events:events.map(e=>({...e,arr:e.arr+start,dep:e.dep+start})),segments});
  }
 }
 return result.sort((a,b)=>a.events[0].dep-b.events[0].dep);
}, journey: function journey(trains,from,to,minute,ordinary=false,scheduled=(t)=>t){
 const canonical=n=>({"ナラター":"イラー中央","マラゼイ":"アーケイ中央"}[n]||n);
 from=canonical(from);to=canonical(to);
 if(from===to)return [];
 let best=new Map([[from,{arr:minute,legs:[]}]]),answer=null;
 for(let round=0;round<8;round++){
  const next=new Map(best);
  for(const original of trains){
   if(original.type==="freight"||ordinary&&!["local","brt","airport"].includes(original.type))continue;
   for(let day=0;day<=2;day++){
    const tr=scheduled(original,day);
    let boarding=null;const offset=day*1440;
    for(let i=0;i<tr.events.length;i++){
     const e=tr.events[i];if(!e.stop)continue;const key=canonical(e.name), prior=best.get(key);
     if(boarding){const arr=e.arr+offset, existing=next.get(key);if(!existing||arr<existing.arr){const leg={tr,i:boarding.i,j:i,day,dep:tr.events[boarding.i].dep+offset,arr};next.set(key,{arr,legs:[...boarding.prior.legs,leg]});}}
     if(!boarding&&prior&&prior.arr+(prior.legs.length?5:0)<=e.dep+offset)boarding={i,prior};
    }
   }
  }
  if(next.get(to)&&(!answer||next.get(to).arr<answer.arr))answer=next.get(to);
  if([...next].every(([k,v])=>best.get(k)?.arr===v.arr))break;
  best=next;
 }
 return answer?.legs||null;
}};
if(typeof module!=='undefined')module.exports=RailTimetable;
