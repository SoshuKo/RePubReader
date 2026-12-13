import {compile} from "./compiler.mjs";
const $=id=>document.getElementById(id),f=$("frtx"),s=$("frss"),preview=$("preview"),status=$("status");
let last=null,epoch=0;
function getProp(rule,prop){
 const rows=s.value.split("\n"),head=rows.indexOf(rule+":");
 if(head<0||rows.lastIndexOf(rule+":")!==head)return null;
 const matches=[];for(let i=head+1;i<rows.length;i++){
  if(rows[i].trim()&&!/^ +/.test(rows[i]))break;
  if(rows[i].startsWith("    "+prop+": "))matches.push(i);
 }
 return matches.length===1?{rows,i:matches[0],value:rows[matches[0]].slice(prop.length+6)}:null;
}
function updateControls(){
 const c=getProp("swibun_smaxen(ema(title))","warph_foxel"),r=getProp("swibun ticket","søpuelt_shakou");
 const rgb=c?.value.match(/^warph\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
 $("title-color").disabled=!rgb||rgb.slice(1).some(x=>+x>255);
 if(!$("title-color").disabled)$("title-color").value="#"+rgb.slice(1).map(x=>(+x).toString(16).padStart(2,"0")).join("");
 const n=r?.value.match(/^(\d{1,2}) tēlum_souj$/);
 $("round").disabled=!n||+n[1]>48;
 if(!$("round").disabled){$("round").value=n[1];$("round-value").textContent=n[1]}else $("round-value").textContent="—";
}
function adjust(rule,prop,value){
 const p=getProp(rule,prop);if(!p)return;
 p.rows[p.i]="    "+prop+": "+value;s.value=p.rows.join("\n");epoch++;run();
}
$("title-color").addEventListener("input",e=>{const h=e.target.value;if(!/^#[a-f0-9]{6}$/i.test(h))return;adjust("swibun_smaxen(ema(title))","warph_foxel","warph("+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(", ")+")")});
$("round").addEventListener("input",e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=0&&n<=48)adjust("swibun ticket","søpuelt_shakou",n+" tēlum_souj")});
function message(t,error=false){status.textContent=t;status.classList.toggle("error",error)}
function run(){updateControls();try{const out=compile(f.value,s.value);last=out.html;preview.srcdoc=out.html;$("save-html").disabled=false;message("変換完了 / "+out.count+" 要素・"+out.rules+" 外観規則")}catch(e){message(e.message+"　直前の正常な表示を保持します。",true)}}
$("run").addEventListener("click",run);
for(const el of [f,s]){el.addEventListener("input",()=>{epoch++;updateControls();message("編集中 — 「変換・表示」で反映します。")});el.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();run()}})}
$("load").addEventListener("click",async()=>{const id=++epoch,n=$("sample").value;if(!["ticket","document"].includes(n))return;try{const data=await Promise.all(["plonie.frtx","swibun.frss"].map(async x=>{const r=await fetch("examples/"+n+"/"+x);if(!r.ok)throw Error("見本を読み込めません。");return r.text()}));if(id!==epoch)return;[f.value,s.value]=data;run()}catch(e){if(id===epoch)message(e.message,true)}});
$("viewport").addEventListener("change",e=>{if(["100%","375px","540px"].includes(e.target.value))preview.style.width=e.target.value});
function save(name,content,mime="text/plain"){const url=URL.createObjectURL(new Blob([content],{type:mime+";charset=utf-8"})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$("save-frtx").addEventListener("click",()=>save("plonie.frtx",f.value));$("save-frss").addEventListener("click",()=>save("swibun.frss",s.value));$("save-html").addEventListener("click",()=>{if(last!==null)save("index.html",last,"text/html")});
for(const [name,el] of [["frtx",f],["frss",s]])$("open-"+name).addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;const id=++epoch;try{if(file.size>65536||!file.name.endsWith("."+name))throw Error("拡張子またはサイズを確認してください。");const value=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());if(id!==epoch)return;el.value=value;updateControls();message("読み込み完了 — 変換してください。")}catch(e){if(id===epoch)message(e.message,true)}});
let dictionary,searchEpoch=0;
$("search").addEventListener("submit",async e=>{e.preventDefault();const id=++searchEpoch,q=$("query").value.trim().normalize("NFC").toLowerCase();if(!q)return;try{dictionary??=Promise.all(["gaflaen","swibunmesle"].map(async n=>{const r=await fetch("documents/"+n+"-lexicon.txt");if(!r.ok)throw Error("辞典を読み込めません。");return r.text()})).then(a=>a.flatMap(t=>t.split("\n").filter(l=>/^[GS]\d{4}｜/.test(l))));const data=await dictionary;if(id!==searchEpoch)return;const hits=data.filter(l=>l.normalize("NFC").toLowerCase().includes(q));$("results").replaceChildren();for(const line of hits.slice(0,40)){const [code,name,jp,role,...definition]=line.split("｜");const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=code+" "+name+" — "+jp;dd.textContent=role+" / "+definition.join("｜");$("results").append(dt,dd)}$("search-status").textContent=hits.length+"件"+(hits.length>40?"（先頭40件）":"")}catch(e){dictionary=null;if(id===searchEpoch)$("search-status").textContent=e.message}});
run();
