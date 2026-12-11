"use strict";
const RailLCD=(()=>{
 const data=typeof module!=="undefined"&&typeof RailLCDData==="undefined"?require("./rail-lcd-data.js"):RailLCDData;
 const vowel=/^[aeoïāēōīáéóíàèòì]$/u,carrier={ā:"1",ē:"1",ō:"1",ī:"1",á:"2",é:"2",ó:"2",í:"2",a:"3",e:"3",o:"3",ï:"3",à:"4",è:"4",ò:"4",ì:"4"};
 const ligatures=new Set(["ng","ch","hh","gg","sh","gh","ny"]);
 function karabalWord(word){
  const s=word.toLowerCase().normalize("NFC"),units=[];
  for(let i=0;i<s.length;){
   const two=s.slice(i,i+2),c=s[i];
   if(["hm","hn","hr","hl"].includes(two)){units.push(two[1]+"^^");i+=2;}
   else if(ligatures.has(two)){units.push(two);i+=2;}
   else {if(vowel.test(c)){if(i===0)units.push(carrier[c]);}else units.push(c==="i"?"y":c==="u"?"w":c);i++;}
  }
  return units.reverse().reduce((out,u)=>out+(out&&ligatures.has(out.slice(-1)+u[0])?"\u200c":"")+u,"");
 }
 function karabal(text){return (text.match(/[\p{L}\p{M}]+|\d+(?:[:.]\d+)*|[^\p{L}\p{M}\d]+/gu)||[]).reverse().map(s=>/^\p{L}/u.test(s)?karabalWord(s):s).join("");}
 function ardiaName(text){
  return text.toLowerCase().normalize("NFC").split(/([ -])/).map(w=>{
   if(!/^[\p{L}]/u.test(w))return w;
   let a=w.replace(/sh/g,"\uE000").replace(/hh/g,"h").replace(/gg/g,"g").replace(/gh/g,"g").replace(/h([mnlr])/g,"$1").replace(/q/g,"k").replace(/j/g,"dz").replace(/y/g,"j").normalize("NFD").replace(/\p{M}/gu,"").normalize("NFC");
   a=a.replace(/\uE000/g,"ç").replace(/^x/,"h").replace(/^i/,"je").replace(/^u/,"we");
   a=a.replace(/(?<=[a-z])r(?=[a-z])/g,"rr").replace(/([ao])r$/,"$1rr");
   return a.replace(/b$/,"be").replace(/d$/,"dø").replace(/f$/,"ph").replace(/s$/,"ss").replace(/v$/,"vø").replace(/z$/,"sz").replace(/c$/,"cz");
  }).join("");
 }
 // Keep the diacritic on ç, which is an independent Ardia consonant.
 function ardiaStation(k){return ardiaName(k);}
 const idx={ja:0,ar:1,k:2};
 const translate=(key,lang)=>data.lex[key][idx[lang]];
 function station(name,lang){
  const item=data.stations[name];if(!item)return name;
  if(lang==="ja")return item.ja;
  if(lang==="k")return item.k;
  const special={"イラー中央":"Jela çopfuph","アーケイ中央":"Hake çopfuph","セラン中央":"Selan çopfuph","イリケレイ第一":"Ganet Jilikerre","イリケレイ第二":"Swøt Jilikerre","ニヴィギナセイ第一":"Ganet Niviginase","ニヴィギナセイ第二":"Swøt Niviginase"};
  return special[name]||ardiaStation(item.k);
 }
 function line(name,lang){
  if(lang==="ar"&&name==="ハヴァレイキ線")return ardiaStation("Xāváléqï")+" sujo";
  if(lang==="ar"&&name==="KMRTゴネイキ線")return ardiaStation("Ggònéqï")+" sujo";
  if(lang==="ar"&&name==="デュラベイBRT")return ardiaStation("Duïlavé")+" mēpel casnit";
  return data.lineData[name]?.[idx[lang]]||name;
 }
 const brandNames={"マガセ":"magáse","フリカウ":"Hlïkau","デュラベイ":"Duïlavé","ドゥラム":"Durám","Á-Lĭnar":"Á-Lïnar"};
 function brand(t,lang){if(!t.name||t.name===t.line||t.name==="貨物")return "";if(lang==="ja")return t.name;const k=brandNames[t.name];return k?(lang==="k"?k:ardiaStation(k)):"";}
 const canonical=n=>({"ナラター":"イラー中央","マラゼイ":"アーケイ中央"}[n]||n);
 function model(t,minute,lines){
  const e=t.events,last=e.length-1;let state="running",current=-1,next=-1,segment=-1;
  if(minute<e[0].dep){state="before";next=0;}
  else if(minute>=e[last].arr){state="ended";current=last;next=last;}
  else {
   for(let i=0;i<last;i++){
    if(minute>=e[i].arr&&minute<e[i].dep){state="at";current=i;next=e.findIndex((v,j)=>j>i&&v.stop);break;}
    if(minute>=e[i].dep&&minute<e[i+1].arr){segment=i;next=e.findIndex((v,j)=>j>i&&v.stop);break;}
   }
  }
  if(next<0)next=last;
  const target=state==="at"?current:next,stationEvent=e[target],arrival=e[next].arr;
  if(state==="running"&&arrival-minute<=1)state="approach";
  const first=Math.max(0,Math.min(target-1,e.length-6)),end=Math.min(e.length,first+6);
  const transfers=t.type==="freight"?[]:lines.filter(l=>!t.lines.includes(l.name)&&l.stations.some(s=>canonical(s[0])===canonical(stationEvent.name)));
  const left=e.filter((x,i)=>x.stop&&i>=next&&state!=="ended").length;
  const total=e[last].arr-e[0].dep,progress=Math.max(0,Math.min(1,(minute-e[0].dep)/Math.max(1,total)));
  return {e,last,state,current,next,target,stationEvent,arrival,first,end,transfers,left,progress,segment,remaining:Math.max(0,Math.ceil((state==="before"?e[0].dep:arrival)-minute)),terminal:target===last};
 }
 const fmt=n=>{const m=Math.floor(n+1e-7);return String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(m%60).padStart(2,"0");};
 const duration=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 // Spell out numbers rather than displaying Arabic numerals with a different font.
 const digitWords={k:["gïnuï","ghír","jìu","gíje","hrïl","cïlíl","fïrï","bïrï","tï","dïrím"],ar:["till","gan","swo","lo","pé","peng","tar","diwitt","giwitt","niwitt"]};
 function cardinal(n,lang){
  const d=digitWords[lang];
  if(n<10)return d[n];
  const ten=Math.floor(n/10),one=n%10;
  if(n<100){
   if(lang==="k")return (ten===1?"bìu":d[ten]+"-bìu")+(one?" prī "+d[one]:"");
   return (ten===1?"sor":d[ten]+"-de-sor")+(one?d[one]:"");
  }
  if(n<1000){const h=Math.floor(n/100),r=n%100;return lang==="k"?(h===1?"tïnïu":d[h]+"-tïnïu")+(r?" prī "+cardinal(r,lang):""):(h===1?"quor":d[h]+"-de-quor")+(r?"-de-"+cardinal(r,lang):"");}
  return String(n).split("").map(c=>d[Number(c)]).join(" ");
 }
 function numberText(value,lang){
  const s=String(value);
  if(lang==="ja")return s;
  // Clock fields retain both digits, including the leading zero. Other counts use cardinal words.
  return s.replace(/\d+:\d+|\d+/g,part=>part.includes(":")?part.split(":").map(group=>[...group].map(c=>digitWords[lang][Number(c)]).join(" ")).join(" : "):cardinal(Number(part),lang));
 }
 function numberDisplay(value,lang){const s=numberText(value,lang);return lang==="k"?karabal(s):s;}
 function mount(dialog,lines){
  const screen=dialog.querySelector(".lcd-screen"),body=dialog.querySelector(".lcd-content"),selector=dialog.querySelector("#lcdLanguage");
  let t=null,minute=0,lang="ja",key="",returnFocus=null;
  const element=(tag,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;return x;};
  function words(value,cls=""){
   const x=element("span","lcd-words "+cls);x.lang=lang==="ja"?"ja":lang==="ar"?"art":"und";
   x.textContent=lang==="k"?karabal(value):lang==="ar"?value.toLowerCase():value;
   if(lang!=="ja"){x.classList.add("lcd-script");x.setAttribute("aria-label",value);x.title=value;}
   return x;
  }
  function label(k){return words(translate(k,lang));}
  function number(value){const x=element("b","lcd-num");x.textContent=numberDisplay(value,lang);if(lang!=="ja"){x.setAttribute("aria-label",numberText(value,lang));x.lang=lang==="ar"?"art":"und";}return x;}
  function item(k,value){const x=element("div","lcd-stat");x.append(label(k),number(value));return x;}
  function stationWord(e,cls=""){return words(station(e.name,lang),cls);}
  function render(force=false){
   if(!dialog.open||!t)return;
   const m=model(t,minute,lines),signature=[t.id,lang,m.state,m.target,m.next,Math.floor(minute),m.remaining].join("|");if(!force&&signature===key)return;key=signature;
   screen.dataset.language=lang;screen.style.setProperty("--lcd-line",t.color);screen.classList.toggle("lcd-at",m.state==="at"||m.state==="approach");
   const top=element("header","lcd-top"),service=element("div","lcd-service"),chip=element("b","lcd-kind");
   chip.append(label(t.type));service.append(chip,words(line(t.line,lang),"lcd-line-name"));
   const bn=brand(t,lang);if(bn)service.append(words(bn,"lcd-brand"));
   const clock=element("div","lcd-clock");clock.append(label("current"),number(fmt(minute)));top.append(service,clock);
   const dest=element("section","lcd-destination");dest.append(label("destination"),stationWord(m.e[m.last],"lcd-dest-name"));
   const main=element("section","lcd-main"),hero=element("div","lcd-hero"),status=element("div","lcd-state");
   status.append(label(m.state==="running"?"next":m.state==="ended"?"arrived":m.state));
   if(m.state==="at"||m.state==="approach"||m.state==="ended"){const led=element("i","lcd-led");led.setAttribute("aria-hidden","true");status.prepend(led);}
   hero.append(status,stationWord(m.stationEvent,"lcd-next-name"));
   if(m.state==="at"){const next=element("div","lcd-up-next");next.append(label("next"),stationWord(m.e[m.next]));hero.append(next);}
   if(m.terminal&&m.state!=="ended"){const term=element("div","lcd-terminal");term.append(label("terminal"));hero.append(term);}
   const metrics=element("div","lcd-metrics");
   if(m.state==="ended"){metrics.append(item("arr",fmt(m.e[m.last].arr)));}
   else if(m.state==="before"){metrics.append(item("dep",fmt(m.e[0].dep)));}
   else if(m.state==="at"){metrics.append(item("dep",fmt(m.stationEvent.dep)),item("arr",fmt(m.arrival)));}
   else{metrics.append(item("arr",fmt(m.arrival)),item("remaining",duration(m.remaining)));}
   metrics.append(item("stops",String(m.left)));main.append(hero,metrics);
   const route=element("section","lcd-route"),routeHead=element("div","lcd-route-head");routeHead.append(label("route"),number((m.first+1)+"–"+m.end+" / "+m.e.length));route.append(routeHead);
   const graph=element("div","lcd-graph");graph.style.setProperty("--stations",String(m.end-m.first));
   for(let i=m.first;i<m.end;i++){
    const e=m.e[i],node=element("div","lcd-node");node.classList.toggle("past",i<m.target||m.state==="ended"&&i!==m.last);node.classList.toggle("active",i===m.target);node.classList.toggle("pass",!e.stop);
    const dot=element("i","lcd-dot");dot.setAttribute("aria-hidden","true");node.append(dot,stationWord(e,"lcd-node-name"),number(fmt(i===0?e.dep:e.arr)));if(!e.stop)node.append(label("pass"));graph.append(node);
   }
   route.append(graph);
   const transfer=element("section","lcd-transfer");transfer.append(label("transfer"));const keys=element("div","lcd-transfer-list");
   if(t.type==="freight"){keys.append(label("cargo"));}
   else if(!m.transfers.length){keys.append(label("none"));}
   else for(const l of m.transfers){const chip=element("span","lcd-transfer-chip");chip.style.setProperty("--transfer-line",l.color);chip.append(words(line(l.name,lang)));keys.append(chip);}
   transfer.append(keys);
   const notice=element("footer","lcd-notice");notice.append(label(t.type==="freight"?"cargo":m.state==="ended"?"arrived":m.state==="at"||m.state==="approach"?"door":"baggage"));
   const progress=element("div","lcd-progress");progress.setAttribute("role","progressbar");progress.setAttribute("aria-label","運行進捗");progress.setAttribute("aria-valuemin","0");progress.setAttribute("aria-valuemax","100");progress.setAttribute("aria-valuenow",String(Math.round(m.progress*100)));const fill=element("i");fill.style.width=(m.progress*100)+"%";progress.append(fill);
   body.replaceChildren(top,dest,main,route,transfer,notice,progress);
  }
  selector.addEventListener("change",()=>{lang=selector.value;render(true);});
  dialog.querySelector("#lcdClose").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener("close",()=>{t=null;key="";if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});});
  return {open(train,m){t=train;minute=m;returnFocus=document.activeElement;if(!dialog.open)dialog.showModal();render(true);},update(train,m){if(dialog.open&&t?.id===train?.id){minute=m;render();}},close(){if(dialog.open)dialog.close();}};
 }
 return {mount,karabal,station,line,model,ardiaName,numberText,numberDisplay};
})();
if(typeof module!=="undefined")module.exports=RailLCD;
