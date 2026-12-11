"use strict";

const scriptKey = "alpess-code-script";
const scriptButtons = document.querySelectorAll("[data-script-switch]");
let script = "ardia";
try {
  if (localStorage.getItem(scriptKey) === "latin") script = "latin";
} catch {
  // The display still works when browser storage is unavailable.
}

function applyScript() {
  document.documentElement.dataset.codeScript = script;
  for (const button of scriptButtons) {
    button.hidden = false;
    button.textContent = script === "ardia" ? "ラテン文字に切替" : "アルディア文字に切替";
  }
}

for (const button of scriptButtons) {
  button.addEventListener("click", () => {
    script = script === "ardia" ? "latin" : "ardia";
    try { localStorage.setItem(scriptKey, script); } catch { /* Apply for this page. */ }
    applyScript();
  });
}
applyScript();
