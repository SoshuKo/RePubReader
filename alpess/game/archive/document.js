import {readProgress, readTutorialProgress, tutorialLength, writeProgress} from "../progress.js?v=ef5d36bafa41";
import {mountWorkbench, sourceLimit} from "../workbench.js?v=c0885981605b";

export const indexSaveKey = "alpess-archive-v1";
export const chronologySaveKey = "alpess-archive-chronology-v1";
export const numeralsSaveKey = "alpess-archive-numerals-v1";
export const rekaSaveKey = "alpess-archive-reka-v1";
export const grammarSaveKey = "alpess-archive-grammar-v1";
export const element = id => document.getElementById(id);
const documents = [
  {id: "IDX-01", path: "./", title: "未登録の索引", saveKey: indexSaveKey},
  {id: "CHR-02", path: "./chronology/", title: "セナリーナの夜", saveKey: chronologySaveKey},
  {id: "NUM-03", path: "./numerals/", title: "数詞の転写記録", saveKey: numeralsSaveKey},
  {id: "REK-04", path: "./reka/", title: "レカが消さなかったもの", saveKey: rekaSaveKey},
  {id: "GRM-05", path: "./grammar/", title: "通信記録の格支配", saveKey: grammarSaveKey},
];
const timestamp = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

function renderDirectory() {
  const directory = element("document-directory");
  const current = document.querySelector(".record-id").textContent;
  const entries = [];
  let available = true;
  for (const {id, path, title, saveKey} of documents) {
    const complete = readProgress(saveKey)?.complete === true;
    const item = document.createElement("li");
    const row = document.createElement(available ? "a" : "span");
    row.className = "directory-row";
    if (available) {
      row.href = new URL(path, import.meta.url);
      if (id === current) row.setAttribute("aria-current", "page");
    }
    const number = document.createElement("span");
    number.className = "directory-id alpess-script";
    number.textContent = id;
    const label = document.createElement("span");
    label.className = "directory-title";
    label.textContent = available ? title : "閲覧制限";
    const status = document.createElement("span");
    status.className = "directory-state";
    status.textContent = available ? (complete ? "照合済" : "閲覧可") : "未開封";
    row.append(number, label, status);
    item.append(row);
    entries.push(item);
    available = available && complete;
  }
  directory.replaceChildren(...entries);
}

function logEvent(message) {
  const log = element("terminal-log");
  if (!log) return;
  const now = new Date();
  const entry = document.createElement("li");
  const time = document.createElement("time");
  time.dateTime = now.toISOString();
  time.textContent = timestamp.format(now);
  entry.append(time, document.createTextNode(message));
  log.append(entry);
  if (log.childElementCount > 7) log.firstElementChild.remove();
}

function createTerminal() {
  const sidebar = document.createElement("aside");
  sidebar.className = "terminal-sidebar";
  sidebar.innerHTML = `
    <details class="directory-panel">
      <summary>保管文書</summary>
      <nav aria-label="保管文書"><ul id="document-directory"></ul></nav>
    </details>
    <section class="transmission" aria-labelledby="transmission-title">
      <h2 id="transmission-title">端末ログ <span>UTC</span></h2>
      <ol id="terminal-log"></ol>
    </section>`;
  sidebar.querySelector("details").open = !matchMedia("(max-width: 800px)").matches;
  element("main").prepend(sidebar);
  element("main").classList.add("with-directory");
  renderDirectory();
  const metadata = document.createElement("dl");
  metadata.className = "record-metadata";
  metadata.innerHTML = `
    <div class="classification"><dt>機密区分</dt><dd>閲覧制限</dd></div>
    <div><dt>発信元</dt><dd><span class="redaction" role="img" aria-label="伏字"></span></dd></div>`;
  document.querySelector(".record-header").append(metadata);
  logEvent("文書を受領");
}

export async function loadDocument(dataUrl, {after, onOpen}) {
  const authorized = readTutorialProgress()?.completed === tutorialLength
    && (!after || readProgress(after)?.complete === true);
  if (!authorized) {
    element("locked").hidden = false;
    return;
  }
  const loading = element("loading");
  loading.hidden = false;
  loading.textContent = "文書を読み込んでいます…";
  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error("Document unavailable");
    onOpen(await response.json());
    createTerminal();
    loading.hidden = true;
    element("record").hidden = false;
  } catch {
    loading.textContent = "文書を読み込めませんでした。ページを再読み込みしてください。";
  }
}

export function openWorkbench({saveKey, workerUrl, lesson, source, passMessage,
                               input = () => ({}), onVerified = () => undefined, setInputDisabled = () => {}}) {
  const saved = readProgress(saveKey);
  const state = {complete: saved?.complete === true, draft: null};
  if (typeof saved?.draft === "string" && saved.draft.length <= sourceLimit) state.draft = saved.draft;
  const code = element("code");
  const reset = element("reset");
  const completion = element("archive-completed");
  const next = element("next-record");

  function showCompletion() {
    completion.hidden = !state.complete;
    if (next) next.hidden = !state.complete;
  }

  showCompletion();
  code.value = state.draft ?? source;
  const resetResult = mountWorkbench({
    workerUrl,
    request: () => ({lesson, ...input()}),
    onActive(active) {
      reset.disabled = active;
      setInputDisabled(active);
      if (active) logEvent("照合を開始");
    },
    onPass() {
      const partial = onVerified();
      if (partial) {
        logEvent("抜粋を照合済み");
        return partial;
      }
      state.complete = true;
      showCompletion();
      writeProgress(saveKey, state);
      renderDirectory();
      logEvent("照合結果を記録");
    },
    passMessage,
  });
  code.addEventListener("input", () => {
    if (code.value.length <= sourceLimit) {
      state.draft = code.value;
      writeProgress(saveKey, state);
    }
  });
  reset.addEventListener("click", () => {
    if (code.value !== source && !window.confirm("コードを初期状態に戻しますか？")) return;
    state.draft = null;
    writeProgress(saveKey, state);
    code.value = source;
    resetResult();
    code.focus();
  });
  resetResult();
}
