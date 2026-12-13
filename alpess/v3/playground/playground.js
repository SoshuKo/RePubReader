"use strict";

const byId = (id) => document.getElementById(id);
const source = byId("source");
const sample = byId("sample");
const filename = byId("filename");
const runButton = byId("run");
const stopButton = byId("stop");
const status = byId("run-status");
const stdout = byId("stdout");
const exitCode = byId("exit-code");
const exitValue = byId("exit-value");
const diagnostic = byId("diagnostic");
const diagnosticCode = byId("diagnostic-code");
const diagnosticText = byId("diagnostic-text");
const diagnosticLocation = byId("diagnostic-location");
const fileInput = byId("file-input");
const fileStatus = byId("file-status");
const maxSourceBytes = 128 * 1024;
let worker;
let running = false;
let timer;
let sourceRevision = 0;
let fileRequest = 0;
let errorLocation;
let hostState=null,hostRevision=0,hostConfig=null,hostEpoch=0,hostAction="host";
const hostMode=byId("host-mode"),hostPanel=byId("v3-host");
hostPanel.hidden=false;
function clearHost(){hostState=null;hostRevision=0;hostConfig=null;hostEpoch++;byId("host-state").textContent="未初期化";byId("host-status").textContent="契約または接続を変更したため状態を初期化します。";}
for(const id of ["host-contract","host-operation","host-function","host-arguments","host-output"])byId(id).addEventListener("input",clearHost);
function hostRequest(action){
  if(!hostMode.checked)return {mode:"normal"};
  const config={contract:byId("host-contract").value,operation:byId("host-operation").value.trim(),function:byId("host-function").value.trim(),arguments:byId("host-arguments").value.split(",").map(x=>x.trim()).filter(Boolean),output:byId("host-output").value.trim()};
  const key=JSON.stringify(config);
  if(hostConfig!==key){hostState=null;hostRevision=0;}
  let edits={};
  if(action==="edit")edits=byId("host-edits").value;
  return {...config,mode:action,edits,state:action==="reset"?null:hostState,revision:hostRevision,key};
}
byId("host-reset").addEventListener("click",()=>{if(running)return;hostMode.checked=true;hostAction="reset";run();});
byId("host-edit").addEventListener("click",()=>{if(running)return;hostMode.checked=true;hostAction="edit";run();});

for (const id of ["play-toolbar", "editor-footer", "file-options"]) byId(id).hidden = false;

function setRunning(active) {
  running = active;
  runButton.disabled = active;
  stopButton.disabled = !active;
  byId("host-reset").disabled=active;
  byId("host-edit").disabled=active;
}

function clearResult() {
  stdout.hidden = true;
  stdout.textContent = "";
  exitCode.hidden = true;
  diagnostic.hidden = true;
  diagnosticLocation.hidden = true;
  errorLocation = null;
}

function stopRun(message) {
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
  setRunning(false);
  status.textContent = message;
}

function showResult(result, revision) {
  clearTimeout(timer);
  setRunning(false);
  stdout.textContent = result.stdout;
  stdout.hidden = !result.stdout;
  if (result.error) {
    const {code, message, phase, line, column} = result.error;
    diagnosticCode.hidden = !code;
    diagnosticCode.textContent = code ? "gēvila " + code : "";
    diagnosticText.textContent = message;
    status.textContent = phase === "compile" ? "コードの検査でエラーが発生しました。" : "実行中にエラーが発生しました。";
    diagnostic.hidden = false;
    if (line && column && !result.error.contract && revision === sourceRevision) {
      errorLocation = {line, column};
      diagnosticLocation.textContent = line + " 行 " + column + " 列へ移動";
      diagnosticLocation.hidden = false;
    }
    return;
  }
  status.textContent = result.stdout ? "実行が完了しました。" : "実行が完了しました。標準出力は空です。";
  exitValue.textContent = result.exitCode;
  exitCode.hidden = false;
}

function run() {
  if (running) return;
  const action=hostAction;hostAction="host";
  let request;
  try{request=hostRequest(action);}catch{status.textContent="入力変更のJSON形式を確認してください。";return;}
  const epoch=hostEpoch;
  clearResult();
  if (new TextEncoder().encode(source.value).length > maxSourceBytes) {
    status.textContent = "ソースは128 KiBまで入力できます。";
    return;
  }
  status.textContent = worker ? "実行を準備しています…" : "実行環境を読み込んでいます…";
  setRunning(true);
  try {
    worker ??= new Worker("./worker.js?v=300-3");
  } catch {
    stopRun("このブラウザでは実行環境を起動できません。");
    return;
  }
  const activeWorker = worker;
  const revision = sourceRevision;
  activeWorker.onmessage = ({data}) => {
    if (worker !== activeWorker) return;
    if (data.type === "running") {
      status.textContent = "実行中…";
      clearTimeout(timer);
      timer = setTimeout(() => stopRun("実行時間の上限に達しました。"), 5000);
    } else if (data.type === "result") {
      showResult(data.result, revision);
      if(request.mode!=="normal"&&hostEpoch===epoch&&sourceRevision===revision){
        if(data.result.host&&!data.result.error){hostState=data.result.host.state;hostRevision=data.result.host.revision;hostConfig=request.key;byId("host-state").textContent=JSON.stringify({gensen:hostRevision,népta:hostState},null,2);byId("host-status").textContent="確定状態を更新しました。";}
        else if(data.result.error){byId("host-status").textContent="操作失敗：確定状態を維持しました。";}
      } else if(request.mode!=="normal"&&sourceRevision!==revision){byId("host-status").textContent="ソースが編集されたため、実行結果を確定状態へ反映しませんでした。";}
    } else if (data.type === "failure") {
      stopRun(data.initializing ? "実行環境を読み込めませんでした。再実行できます。" : "実行環境でエラーが発生しました。");
    }
  };
  activeWorker.onerror = () => {
    if (worker === activeWorker) stopRun("実行環境を起動できませんでした。");
  };
  timer = setTimeout(() => stopRun("実行環境の読み込みが時間内に完了しませんでした。"), 45000);
  activeWorker.postMessage({type: "run", source: source.value, allowFiles: byId("allow-files").checked, request});
}

source.addEventListener("input", () => {
  sourceRevision += 1;
  diagnosticLocation.hidden = true;
  errorLocation = null;
});
source.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.isComposing) {
    event.preventDefault();
    run();
  }
});
runButton.addEventListener("click", run);
stopButton.addEventListener("click", () => stopRun("実行を停止しました。"));

diagnosticLocation.addEventListener("click", () => {
  if (!errorLocation) return;
  const {line, column} = errorLocation;
  const lines = source.value.split("\n");
  const lineStart = lines.slice(0, line - 1).reduce((length, text) => length + text.length + 1, 0);
  const before = Array.from(lines[line - 1] || "").slice(0, column - 1).join("");
  const offset = lineStart + before.length;
  source.focus();
  source.setSelectionRange(offset, offset);
});

async function replaceSource(name, load) {
  const request = ++fileRequest;
  const revision = sourceRevision;
  fileStatus.textContent = "ソースを読み込んでいます…";
  try {
    const text = await load();
    if (request !== fileRequest) return;
    if (revision !== sourceRevision) {
      fileStatus.textContent = "編集中の内容を保持しました。";
      return;
    }
    source.value = text;
    sourceRevision += 1;
    diagnosticLocation.hidden = true;
    errorLocation = null;
    filename.textContent = name;
    hostMode.checked=name==="zēden.alp";if(hostMode.checked)hostPanel.open=true;
    fileStatus.textContent = name + " を読み込みました。";
    source.focus();
  } catch {
    if (request === fileRequest) fileStatus.textContent = "読み込めませんでした。128 KiB 以内の UTF-8 ファイルを選んでください。";
  }
}

byId("load-sample").addEventListener("click", () => {
  const name = sample.value;
  replaceSource(name, async () => {
    const response = await fetch(name==="zēden.alp"?"../examples/poplen/z%C4%93den.alp":"../../examples/" + encodeURIComponent(name));
    if (!response.ok) throw new Error("Sample unavailable");
    return response.text();
  });
});
byId("open-file").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (file) {
    replaceSource(file.name, async () => {
      if (file.size > maxSourceBytes) throw new Error("File too large");
      return new TextDecoder("utf-8", {fatal: true, ignoreBOM: true}).decode(await file.arrayBuffer());
    });
  }
  fileInput.value = "";
});
byId("save-file").addEventListener("click", () => {
  const name = filename.textContent.replace(/(?:\.alp|\.txt)$/i, "") + ".alp";
  const url = URL.createObjectURL(new Blob([source.value], {type: "text/plain;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  fileStatus.textContent = name + " をダウンロードします。";
});
