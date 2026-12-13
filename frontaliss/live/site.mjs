import {buildTemplate,materialize} from "./template.mjs";
import {Renderer} from "./render.mjs";
const $=id=>document.getElementById(id),files=["plonie.frtx","swibun.frss","call.alp","zēden.alp","adapters.json"];
const editors=files.map((_,i)=>$("source-"+i)),status=$("live-status"),surface=$("live-output");
let connection=null,active=null,busy=false,sequence=0,dirty=false,starting=null;
if(new URLSearchParams(location.search).get("embed")==="1")document.documentElement.classList.add("embedded");
const shadow=surface.attachShadow({mode:"open"}),css=document.createElement("style"),mount=document.createElement("div");
css.textContent=":host{display:block}*{box-sizing:border-box}main{min-height:230px;overflow-wrap:anywhere}h1,h2,h3,p{margin:0 0 .6em}form{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:12px 0}label{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:8px 0}input,button{font:inherit;color:inherit;max-width:100%}input:not([type=checkbox]){min-width:0;width:100%;border:1px solid #53705b;padding:8px;background:white}button{border:1px solid #18342b;background:#b9eac7;padding:7px 12px;cursor:pointer}button:active{transform:translateY(1px)}button:disabled{opacity:.5}ul,ol{padding-inline-start:24px}li{margin:4px 0}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid;padding:8px}[hidden]{display:none!important}:focus-visible{outline:2px solid #007a4c;outline-offset:2px}";
shadow.append(css,mount);
function message(s,error=false){status.textContent=s;status.classList.toggle("error",error)}
const renderer=new Renderer(mount,dispatch,s=>message(s,true));
function lock(on){busy=on;surface.inert=on||!active;$("live-run").disabled=on;$("live-reset").disabled=on;$("live-example").disabled=on;$("live-stop").disabled=!on&&!active}
function openWorker(){
 const worker=new Worker("./worker.js?v=frontaliss01");let pending=null,closed=false;
 const close=()=>{if(closed)return;closed=true;worker.terminate();if(pending){clearTimeout(pending.timer);pending.reject(Error("実行を停止しました。"));pending=null}};
 worker.onmessage=({data})=>{
  if(!pending||data.id!==pending.id)return;
  const p=pending;pending=null;clearTimeout(p.timer);
  if(data.failure){p.reject(Error("Alpess実行器を起動または実行できませんでした。"));close()}
  else p.resolve(data.reply)
 };
 worker.onerror=()=>close();
 return {close,request(request,timeout){
  if(closed||pending)return Promise.reject(Error("実行器が使用できません。"));
  return new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(close,timeout);pending={id,resolve,reject,timer};worker.postMessage({id,request})})
 }}
}
function diagnosis(r){return [r.file,r.line&&r.line+"行",r.code,r.message].filter(Boolean).join(" / ")}
function publish(template,snapshot,clear=false){
 const model=materialize(template,snapshot);
 if(clear)renderer.clear();
 renderer.render(model);
 $("live-state").textContent=JSON.stringify(snapshot.state,null,2);
 $("live-revision").textContent="更新 "+snapshot.revision;
}
async function start(){
 if(busy)return;
 lock(true);message("Alpess 3.0の実行器を読み込んでいます。");
 let candidate;
 try{
  const [frtx,frss,contract,source,config]=editors.map(e=>e.value);
  const adapters=JSON.parse(config);
  candidate=openWorker();starting=candidate;
  const r=await candidate.request({action:"init",source,contract,adapters},60000);
  if(!r.ok)throw Error(diagnosis(r));
  const template=buildTemplate(frtx,frss,r.manifest);
  materialize(template,r.snapshot);publish(template,r.snapshot,true);
  connection?.close();connection=candidate;
  active={template,snapshot:r.snapshot};dirty=false;
  message("実行中 — 画面からAlpessの公開状態・操作を使用できます。");
 }catch(e){candidate?.close();message(e.message+"　直前の正常な画面を保持します。",true)}
 finally{starting=null;lock(false)}
}
function origin(s){return {identity:s.identity,generation:s.generation,revision:s.revision}}
async function dispatch({edits,name}){
 if(busy||!active||!connection)return;
 const session=active,link=connection;lock(true);let updated=false;
 try{
  const execute=async(action,fields)=>{
   const snapshot=session.snapshot;
   const r=await link.request({action,origin:origin(snapshot),serial:snapshot.serial+1,...fields},12000);
   if(r.snapshot){
    session.snapshot=r.snapshot;
    try{publish(session.template,r.snapshot)}catch(e){active=null;link.close();connection=null;throw Error("状態は確定しましたが、表示できません: "+e.message)}
   }
   if(!r.ok)throw Error(diagnosis(r));
  };
  if(edits&&Object.keys(edits).length){await execute("edit",{edits});updated=true}
  if(name)await execute("operate",{name});
  message("操作完了"+(dirty?" — 編集中のソースは再起動で反映します。":""));
 }catch(e){message(e.message+(updated?"　確定した入力は保持します。":""),true);
  if(/実行を停止|実行器を起動|実行器が使用/.test(e.message)){link.close();connection=null;active=null}
 }finally{lock(false)}
}
$("live-run").addEventListener("click",start);$("live-reset").addEventListener("click",start);
$("live-stop").addEventListener("click",()=>{if(starting)starting.close();else if(connection){connection.close();connection=null;active=null;surface.inert=true}message("実行を停止しました。再起動できます。");if(!busy)lock(false)});
for(const e of editors)e.addEventListener("input",()=>{dirty=true;if(!busy)message("編集中 — 実行を押すと新しいプロジェクトを起動します。")});
for(const [i,name] of files.entries()){
 $("tab-"+i).addEventListener("click",()=>select(i));
 $("save-"+i).addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([editors[i].value],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 $("open-"+i).addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{if(file.size>131072)throw Error("ファイルの上限は128 KiBです。");editors[i].value=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());dirty=true;message("読み込みました。実行で反映します。")}catch(err){message(err.message,true)}})
}
function select(i){for(let j=0;j<files.length;j++){$("tab-"+j).setAttribute("aria-selected",String(i===j));$("panel-"+j).hidden=i!==j}}
async function loadExample(){if(busy)return;lock(true);try{const values=await Promise.all(files.map(async n=>{const r=await fetch("examples/"+encodeURIComponent(n));if(!r.ok)throw Error("見本を取得できません。");return r.text()}));values.forEach((v,i)=>editors[i].value=v);dirty=true;message("見本を読み込みました。実行を押してください。")}catch(e){message(e.message,true)}finally{lock(false)}}
$("live-example").addEventListener("click",loadExample);
window.addEventListener("pagehide",()=>{starting?.close();connection?.close();active=null});
lock(false);loadExample();
