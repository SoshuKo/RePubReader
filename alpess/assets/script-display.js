"use strict";

const scriptKey = "alpess-code-script";
const scripts = new Set(["latin", "ardia-standard", "ardia-segment"]);
const controls = document.querySelectorAll("[data-script-select]");
let script = "ardia-segment";
try {
  const stored = localStorage.getItem(scriptKey);
  if (scripts.has(stored)) script = stored;
} catch {
  // The display still works when browser storage is unavailable.
}

function applyScript() {
  document.documentElement.dataset.codeScript = script;
  for (const control of controls) {
    control.value = script;
    control.hidden = false;
  }
}

for (const control of controls) {
  control.addEventListener("change", () => {
    if (!scripts.has(control.value)) return;
    script = control.value;
    try { localStorage.setItem(scriptKey, script); } catch { /* Apply for this page. */ }
    applyScript();
  });
}
window.addEventListener("storage", event => {
  if (event.key !== scriptKey && event.key !== null) return;
  if (event.key === null || event.newValue === null) script = "ardia-segment";
  else if (scripts.has(event.newValue)) script = event.newValue;
  else return;
  applyScript();
});
applyScript();
