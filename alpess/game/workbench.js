export const sourceLimit = 32768;

export function mountWorkbench({workerUrl, request, onActive, onPass, passMessage}) {
  const code = document.getElementById("code");
  const runButton = document.getElementById("run");
  const stopButton = document.getElementById("stop");
  const status = document.getElementById("run-status");
  const output = document.getElementById("stdout");
  const diagnostic = document.getElementById("diagnostic");
  const diagnosticLocation = document.getElementById("diagnostic-location");
  const diagnosticCode = document.getElementById("diagnostic-code");
  const diagnosticText = document.getElementById("diagnostic-text");
  let worker;
  let active = false;
  let timer;

  function clearResult() {
    output.hidden = true;
    output.textContent = "";
    diagnostic.hidden = true;
  }

  function resetResult() {
    clearResult();
    status.textContent = "実行すると、出力と確認結果をここに表示します。";
  }

  function setActive(value) {
    active = value;
    code.readOnly = value;
    runButton.disabled = value;
    stopButton.disabled = !value;
    onActive(value);
  }

  function stop(message) {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    setActive(false);
    status.textContent = message;
  }

  function showResult(result) {
    clearTimeout(timer);
    output.textContent = result.stdout;
    output.hidden = !result.stdout;
    if (result.error) {
      const error = result.error;
      diagnosticLocation.textContent = error.line ? error.line + "行 " + error.column + "列　" : "";
      diagnosticCode.textContent = error.code ? "gēvila " + error.code : "";
      diagnosticCode.hidden = !error.code;
      diagnosticText.textContent = error.message;
      diagnostic.hidden = false;
      status.textContent = "コードを確認してください。";
    } else if (result.passed) {
      onPass();
      status.textContent = passMessage;
    } else {
      status.textContent = result.feedback || "終了値が 0 になるように確認してください。";
    }
    setActive(false);
  }

  function run() {
    if (active) return;
    clearResult();
    if (code.value.length > sourceLimit) {
      status.textContent = "ソースは32,768文字まで入力できます。";
      return;
    }
    status.textContent = worker ? "実行を準備しています…" : "実行環境を読み込んでいます…";
    setActive(true);
    try { worker ??= new Worker(workerUrl); } catch {
      stop("このブラウザでは実行環境を起動できません。");
      return;
    }
    const current = worker;
    current.onmessage = ({data}) => {
      if (worker !== current) return;
      if (data.type === "running") {
        status.textContent = "実行中…";
        clearTimeout(timer);
        timer = setTimeout(() => stop("実行時間の上限に達しました。"), 5000);
      } else if (data.type === "result") {
        showResult(data.result);
      } else if (data.type === "failure") {
        stop("実行環境で問題が発生しました。もう一度実行できます。");
      }
    };
    current.onerror = () => {
      if (worker === current) stop("実行環境を起動できませんでした。");
    };
    timer = setTimeout(() => stop("実行環境の読み込みが時間内に完了しませんでした。"), 45000);
    current.postMessage({type: "run", source: code.value, ...request()});
  }

  code.addEventListener("keydown", event => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.isComposing) {
      event.preventDefault();
      run();
    }
  });
  runButton.addEventListener("click", run);
  stopButton.addEventListener("click", () => stop("実行を停止しました。"));
  return resetResult;
}
