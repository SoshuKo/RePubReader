import {readProgress, readTutorialProgress, tutorialLength, writeProgress} from "../progress.js?v=ef5d36bafa41";
import {mountWorkbench, sourceLimit} from "../workbench.js?v=42f3e767a7b7";

const saveKey = "alpess-archive-v1";
const element = id => document.getElementById(id);
const loading = element("loading");

function dictionaryWord(word) {
  const url = new URL("../../../languages/dictionary/", location.href);
  url.searchParams.set("lang", "aldia");
  url.searchParams.set("q", word);
  const link = document.createElement("a");
  link.className = "alpess-script";
  link.lang = "und";
  link.textContent = word;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function openRecord({sample, codes, unclassified}) {
  for (const word of sample) {
    const item = document.createElement("li");
    item.append(dictionaryWord(word));
    element("headwords").append(item);
  }
  for (const [meaning, number] of [...Object.entries(codes), ["分類表にない語義", unclassified]]) {
    const row = element("codes").insertRow();
    row.insertCell().textContent = meaning;
    const cell = row.insertCell();
    cell.className = "alpess-script";
    cell.textContent = number;
  }

  const source = [
    "çimen classify(word: zēlipa) -> pølvate:",
    "    brefen 0",
    "",
    "çimen asmel() -> vøçabe:",
    `    sace words = ${JSON.stringify(sample).replaceAll(",", ", ")}`,
    "    suç word we words:",
    "        zēloma(classify(word))",
    "",
  ].join("\n");
  const saved = readProgress(saveKey);
  const state = {complete: saved?.complete === true, draft: null};
  if (typeof saved?.draft === "string" && saved.draft.length <= sourceLimit) state.draft = saved.draft;
  const code = element("code");
  const reset = element("reset");
  const completion = element("archive-completed");
  completion.hidden = !state.complete;
  code.value = state.draft ?? source;

  const resetResult = mountWorkbench({
    workerUrl: "../runtime/worker.js?v=ccd18f9267bf",
    request: () => ({lesson: "index-words"}),
    onActive: active => { reset.disabled = active; },
    onPass() {
      state.complete = true;
      completion.hidden = false;
      writeProgress(saveKey, state);
    },
    passMessage: "索引の照合を完了しました。",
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
  loading.hidden = true;
  element("record").hidden = false;
}

if (readTutorialProgress()?.completed !== tutorialLength) {
  element("locked").hidden = false;
} else {
  loading.hidden = false;
  loading.textContent = "索引を読み込んでいます…";
  fetch("./exercise.json?v=a5601dfb64c7").then(response => {
    if (!response.ok) throw new Error("Index unavailable");
    return response.json();
  }).then(openRecord).catch(() => {
    loading.textContent = "索引を読み込めませんでした。ページを再読み込みしてください。";
  });
}
