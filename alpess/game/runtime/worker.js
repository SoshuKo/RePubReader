"use strict";

const game = new URL("./", self.location.href);
const base = new URL("../../playground/runtime/", game);
const version = self.location.search;
importScripts(new URL("engine.js" + version, base).href);
let initialization;

async function initialize() {
  const files = {
    "training.py": new URL("training.py" + version, game),
    "moko_mock.py": new URL("moko_mock.py" + version, game),
  };
  const pyodide = await loadAlpessRuntime(base, files);
  pyodide.runPython("from training import run_training");
  return pyodide.globals.get("run_training");
}

self.addEventListener("message", async ({data}) => {
  if (data.type !== "run") return;
  let run;
  try {
    initialization ??= initialize();
    run = await initialization;
    self.postMessage({type: "running"});
    const result = run(data.lesson, data.source, data.allowFiles === true,
      data.allowMoko === true, data.searchConsent === true);
    self.postMessage({type: "result", result: JSON.parse(result)});
  } catch {
    self.postMessage({type: "failure", initializing: !run});
  }
});
