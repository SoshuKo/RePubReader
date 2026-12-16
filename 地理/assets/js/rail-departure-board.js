"use strict";
const RailDepartureBoard=(()=>{
 const LCD=typeof module!=="undefined"&&typeof RailLCD==="undefined"?require("./rail-lcd.js"):RailLCD;
 const lex={
  board:["発車案内","rigicøstē","cìchíbian cesïte"],
  all:["全方面","gilt sujo","biār sïuyo"],
  direction:["方面","tlueliegárt","riàn"],
  time:["発車時刻","rigien","cìchíbia"],
  service:["種別","vuejácz","vïuyeic"],
  nextStop:["次の停車駅","smouquent rustēle","néu rïusïtele"],
  status:["運行状況","látit","leitït"],
  delayed:["遅れ","látit","leitït"],
  ontime:["定刻","nø látit","kuo-leitït"],
  boarding:["停車中","basestēcz","chïràilïme"],
  soon:["まもなく発車","chossan rigien","néu cìchíbia"],
  noService:["本日の発車は終了しました","atess parglospoxt","woim rīn"],
  first:["翌日の始発（時刻表）","tranadø ganet","póishe xá"],
  scheduled:["所定時刻","sloutlø","cesïte"],
  last:["最終","vøexot","rīn"],
  today:["本日","atess","woim"],
  departures:["次の発車","smouquent rigien","néu cìchíbia"],
  waiting:["発車前","foxel rigien","cìchíbian wïn"]
 };
 const idx={ja:0,ar:1,k:2};
 const label=(k,lang)=>lex[k]?.[idx[lang]]??LCD.translate(k,lang);
 const time=(m,seconds=false)=>{const s=Math.floor(m*60+1e-6),d=((s%86400)+86400)%86400;return [Math.floor(d/3600),Math.floor(d%3600/60),...(seconds?[d%60]:[])].map(n=>String(n).padStart(2,"0")).join(":");};
 const delta=m=>{const n=Math.ceil(Math.abs(m));return (m<0?"−":"+")+String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");};
 function direction(t,i,lines){
  const a=t.events[i],b=t.events[i+1];
  const route=lines.find(l=>l.name===t.segments?.[i]?.line)||lines.find(l=>l.stations.some(s=>s[2]===a.code)&&l.stations.some(s=>s[2]===b.code));
  if(route){const p=route.stations.findIndex(s=>s[2]===a.code),q=route.stations.findIndex(s=>s[2]===b.code);if(p>=0&&q>=0&&p!==q){const dir=q>p?1:-1;return {key:route.name+"|"+dir,line:route.name,color:route.color,endpoint:route.stations[dir>0?route.stations.length-1:0][0]};}}
  return {key:t.line+"|"+b.code,line:t.line,color:t.color,endpoint:b.name};
 }
 function index(trains,lines){
  const out=new Map();
  for(const t of trains){if(t.type==="freight")continue;for(let i=0;i<t.events.length-1;i++){const e=t.events[i];if(!e.stop)continue;const dir=direction(t,i,lines),row={t,i,e,dir};if(!out.has(e.code))out.set(e.code,[]);out.get(e.code).push(row);}}
  return out;
 }
 function groupsFor(rows,minute,actual=x=>x){
  const groups=new Map();
  for(const row of rows||[]){
   const {t,i,e,dir}=row;
   if(!groups.has(dir.key))groups.set(dir.key,{...dir,rows:[],first:null});
   const g=groups.get(dir.key);
   if(!g.first||e.dep<g.first.e.dep)g.first=row;
   const tr=actual(t)||t;
   const a=tr.events[i]?.code===e.code?tr.events[i]:tr.events.find(x=>x.code===e.code);
   if(!a||!a.stop||a.dep<minute)continue;
   const atIndex=tr.events.indexOf(a),next=tr.events.slice(atIndex+1).find(x=>x.stop);
   if(!next)continue;
   const remaining=Math.max(0,a.dep-minute),delay=a.dep-e.dep;
   g.rows.push({train:tr,scheduled:e.dep,dep:a.dep,arr:a.arr,delay,remaining,next:next.name,destination:tr.events.at(-1).name,status:minute>=a.arr&&a.arr<a.dep?"boarding":remaining<=1?"soon":delay>=.99?"delayed":"ontime"});
  }
  for(const g of groups.values()){g.rows.sort((a,b)=>a.dep-b.dep||a.train.id.localeCompare(b.train.id));if(g.rows.length)g.rows.at(-1).last=true;}
  return [...groups.values()].sort((a,b)=>a.line.localeCompare(b.line,"ja")||a.endpoint.localeCompare(b.endpoint,"ja"));
 }
 function mount(dialog,trains,lines,actual){
  const indexed=index(trains,lines),screen=dialog.querySelector(".board-screen"),content=dialog.querySelector(".board-content"),langSelect=dialog.querySelector("#boardLanguage"),filter=dialog.querySelector("#boardDirection"),clock=dialog.querySelector("#boardClock"),stationTitle=dialog.querySelector("#boardStation"),caption=dialog.querySelector("#boardCaption");
  let selected=null,minute=0,lang="ja",lastKey="",focus=null,groups=[],refreshKey="";
  function el(tag,cls="",text=""){const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;}
  function words(s,cls=""){const n=el("span","lcd-words "+cls,lang==="k"?LCD.karabal(s):s);if(lang!=="ja"){n.classList.add("lcd-script");n.lang=lang==="ar"?"art":"und";n.title=s;n.setAttribute("aria-label",s);}return n;}
  function word(k,cls=""){return words(label(k,lang),cls);}
  function num(s,cls=""){const n=el("span","lcd-num "+cls,String(s));n.setAttribute("aria-label",String(s));return n;}
  function name(s,cls=""){return words(LCD.station(s,lang),cls);}
  function heading(g){return [words(LCD.line(g.line,lang)),name(g.endpoint)];}
  function fillFilter(){const current=filter.value;filter.replaceChildren(new Option("全方面","all"),...groups.map(g=>new Option(g.line+"・"+g.endpoint+"方面",g.key)));if([...filter.options].some(o=>o.value===current))filter.value=current;else filter.value="all";}
  function render(force=false){
   if(!dialog.open||!selected)return;
   clock.textContent=time(minute,true);
   const key=selected.code+"|"+Math.floor(minute*12);
   if(force||refreshKey!==key){groups=groupsFor(indexed.get(selected.code),minute,actual);refreshKey=key;}
   const sig=[selected.code,lang,filter.value,key,...groups.flatMap(g=>g.rows.slice(0,4).map(r=>r.train.id+":"+r.dep+":"+r.status))].join("|");
   if(!force&&sig===lastKey)return;
   lastKey=sig;screen.dataset.language=lang;
   stationTitle.replaceChildren(name(selected.name));
   caption.replaceChildren(word("board"));
   const sections=[];
   for(const g of groups.filter(g=>filter.value==="all"||filter.value===g.key)){
    const section=el("section","board-group");section.style.setProperty("--board-line",g.color||"#668ba0");
    const head=el("h3","board-group-heading");head.append(...heading(g),word("direction","board-direction-word"));section.append(head);
    if(!g.rows.length){const empty=el("div","board-empty");empty.append(word("noService"));if(g.first){const first=el("div","board-first");first.append(word("first"),num(time(g.first.e.dep)),name(g.first.t.events.at(-1).name));empty.append(first);}section.append(empty);sections.push(section);continue;}
    const table=el("table","board-table"),thead=el("thead"),hr=el("tr");
    for(const k of ["time","service","destination","nextStop","status"]){const th=el("th");th.scope="col";th.append(word(k));hr.append(th);}thead.append(hr);table.append(thead);
    const tb=el("tbody");
    for(const r of g.rows.slice(0,4)){
     const tr=el("tr");if(r===g.rows[0])tr.classList.add("board-next");const timeCell=el("td","board-time"),kind=el("td","board-service"),dest=el("td","board-dest"),next=el("td","board-nextstop"),state=el("td","board-state");
     timeCell.append(num(time(r.dep)));
     if(r.delay>=.99){const scheduled=el("small","board-scheduled");scheduled.append(word("scheduled"),num(time(r.scheduled)));timeCell.append(scheduled);}
     const badge=el("span","board-kind");badge.dataset.kind=r.train.type;badge.append(word(r.train.type));kind.append(badge);const brand=LCD.brand(r.train,lang);if(brand)kind.append(words(brand,"board-brand"));
     dest.append(name(r.destination));if(r.last){const last=el("small","board-last");last.append(word("last"));dest.append(last);}
     next.append(name(r.next));const mobileNext=el("small","board-mobile-next");mobileNext.append(word("nextStop"),name(r.next));dest.append(mobileNext);state.append(word(r.status));if(r.delay>=.99){state.classList.add("board-delay");if(r.status!=="delayed")state.append(word("delayed","board-delay-label"));state.append(num(delta(r.delay)));}else if(r.status==="boarding"||r.status==="soon")state.classList.add("board-soon");
     tr.append(timeCell,kind,dest,next,state);tb.append(tr);
    }
    table.append(tb);section.append(table);sections.push(section);
   }
   if(!sections.length){const empty=el("div","board-empty");empty.append(word("noService"));sections.push(empty);}
   content.replaceChildren(...sections);
  }
  langSelect.addEventListener("change",()=>{lang=langSelect.value;render(true);});
  filter.addEventListener("change",()=>render(true));
  dialog.querySelector("#boardClose").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener("close",()=>{selected=null;lastKey="";refreshKey="";if(focus?.isConnected)focus.focus({preventScroll:true});});
  return {open(station,m){selected=station;minute=m;focus=document.activeElement;refreshKey="";groups=groupsFor(indexed.get(station.code),minute,actual);fillFilter();filter.value="all";if(!dialog.open)dialog.showModal();render(true);},update(m){if(dialog.open){minute=m;render();}},close(){if(dialog.open)dialog.close();}};
 }
 return {mount,index,groupsFor,direction,time,delta,label};
})();
if(typeof module!=="undefined")module.exports=RailDepartureBoard;
