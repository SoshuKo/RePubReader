"use strict";

const game = new URL("./", self.location.href);
const base = new URL("../../playground/runtime/", game);
const version = self.location.search;
importScripts(new URL("engine.js" + version, base).href);
let initialization;

async function loadArdiaDictionary() {
  const directory = new URL("../../../languages/dictionary/data/", game);
  const catalog = JSON.parse(await fetchAlpessText(new URL("catalog.json" + version, directory)));
  const ardia = catalog.find(language => language.id === "aldia");
  if (!ardia) throw new Error("Ardia dictionary unavailable");
  const parts = await Promise.all(ardia.files.map(async name => {
    return JSON.parse(await fetchAlpessText(new URL(name + version, directory)));
  }));
  const entries = parts.flat();
  if (entries.length !== ardia.count) throw new Error("Ardia dictionary incomplete");
  return JSON.stringify(entries);
}

async function initialize(lesson) {
  if (lesson === "index-words") {
    const [pyodide, exercise, dictionary] = await Promise.all([
      loadAlpessRuntime(base, {"archive.py": new URL("archive.py" + version, game)}),
      fetchAlpessText(new URL("../archive/exercise.json?v=a5601dfb64c7", game)),
      loadArdiaDictionary(),
    ]);
    pyodide.runPython("from archive import run_archive");
    const run = pyodide.globals.get("run_archive");
    return data => run(data.source, exercise, dictionary);
  }
  if (lesson === "chronology") {
    const [pyodide, records] = await Promise.all([
      loadAlpessRuntime(base, {"archive.py": new URL("archive.py" + version, game)}),
      fetchAlpessText(new URL("../archive/chronology/records.json?v=89bc8eb2c2c5", game)),
    ]);
    pyodide.runPython("from archive import run_chronology");
    const run = pyodide.globals.get("run_chronology");
    return data => run(data.source, records);
  }
  const pyodide = await loadAlpessRuntime(base, {
    "training.py": new URL("training.py" + version, game),
    "moko_mock.py": new URL("moko_mock.py" + version, game),
  });
  pyodide.runPython("from training import run_training");
  const run = pyodide.globals.get("run_training");
  return data => run(data.lesson, data.source, data.allowFiles === true,
    data.allowMoko === true, data.searchConsent === true);
}

self.addEventListener("message", async ({data}) => {
  if (data.type !== "run") return;
  let run;
  try {
    initialization ??= initialize(data.lesson);
    run = await initialization;
    self.postMessage({type: "running"});
    self.postMessage({type: "result", result: JSON.parse(run(data))});
  } catch {
    self.postMessage({type: "failure", initializing: !run});
  }
});
