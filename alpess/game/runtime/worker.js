"use strict";

const game = new URL("./", self.location.href);
const base = new URL("../../playground/runtime/", game);
importScripts(new URL("engine.js", base).href);
let initialization;

async function initialize() {
  const training = new URL("training.py", game);
  training.search = new URL(self.location.href).search;
  const pyodide = await loadAlpessRuntime(base, {"training.py": training});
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
    self.postMessage({type: "result", result: JSON.parse(run(data.lesson, data.source))});
  } catch {
    self.postMessage({type: "failure", initializing: !run});
  }
});
