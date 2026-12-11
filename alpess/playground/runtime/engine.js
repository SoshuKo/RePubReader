"use strict";

async function fetchAlpessText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Runtime asset unavailable");
  return response.text();
}

async function loadAlpessRuntime(base, extraFiles = {}) {
  const runtime = new URL("./pyodide/", base);
  const version = self.location.search;
  importScripts(new URL("pyodide.js", runtime).href);
  const files = {
    "frontend.py": new URL("./frontend.py" + version, base),
    "interpreter.py": new URL("./interpreter.py" + version, base),
    ...extraFiles,
  };
  const [pyodide, sources] = await Promise.all([
    loadPyodide({indexURL: runtime.href}),
    Promise.all(Object.entries(files).map(async ([name, url]) => [name, await fetchAlpessText(url)])),
  ]);
  pyodide.FS.mkdir("/alpess");
  for (const [name, source] of sources) pyodide.FS.writeFile("/alpess/" + name, source);
  pyodide.runPython("import sys\nsys.path.insert(0, '/alpess')");
  return pyodide;
}
