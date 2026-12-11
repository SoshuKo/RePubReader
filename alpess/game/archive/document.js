import {readProgress, readTutorialProgress, tutorialLength, writeProgress} from "../progress.js?v=ef5d36bafa41";
import {mountWorkbench, sourceLimit} from "../workbench.js?v=42f3e767a7b7";

export const indexSaveKey = "alpess-archive-v1";
export const element = id => document.getElementById(id);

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
    loading.hidden = true;
    element("record").hidden = false;
  } catch {
    loading.textContent = "文書を読み込めませんでした。ページを再読み込みしてください。";
  }
}

export function openWorkbench({saveKey, workerUrl, lesson, source, passMessage}) {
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
    request: () => ({lesson}),
    onActive: active => { reset.disabled = active; },
    onPass() {
      state.complete = true;
      showCompletion();
      writeProgress(saveKey, state);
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
