"use strict";

importScripts("./engine.js" + self.location.search);

const base = new URL("./", self.location.href);
let initialization;

async function initialize() {
  const [pyodide, fixture] = await Promise.all([
    loadAlpessRuntime(base),
    fetchAlpessText(new URL("../../examples/welcome.txt", base)),
  ]);
  pyodide.runPython("from interpreter import run_json");
  return {run: pyodide.globals.get("run_json"), fixture};
}

self.addEventListener("message", async ({data}) => {
  if (data.type !== "run") return;
  let instance;
  try {
    initialization ??= initialize();
    instance = await initialization;
    self.postMessage({type: "running"});
    const result = JSON.parse(instance.run(data.source, data.allowFiles, instance.fixture));
    self.postMessage({type: "result", result});
  } catch {
    self.postMessage({type: "failure", initializing: !instance});
  }
});
