"use strict";

const runtime = new URL("./pyodide/", self.location.href);
let initialization;

async function fetchText(path) {
  const response = await fetch(new URL(path, self.location.href));
  if (!response.ok) throw new Error("Runtime asset unavailable");
  return response.text();
}

async function initialize() {
  importScripts(new URL("pyodide.js", runtime).href);
  const [pyodide, frontend, interpreter, fixture] = await Promise.all([
    loadPyodide({indexURL: runtime.href}),
    fetchText("./frontend.py"),
    fetchText("./interpreter.py"),
    fetchText("../../examples/welcome.txt"),
  ]);
  pyodide.FS.mkdir("/alpess");
  pyodide.FS.writeFile("/alpess/frontend.py", frontend);
  pyodide.FS.writeFile("/alpess/interpreter.py", interpreter);
  pyodide.runPython("import sys\nsys.path.insert(0, '/alpess')\nfrom interpreter import run_json");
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
