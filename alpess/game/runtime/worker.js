"use strict";

const game = new URL("./", self.location.href);
const base = new URL("../../playground/runtime/", game);
const version = self.location.search;
importScripts(new URL("engine.js" + version, base).href);
let initialization;

async function loadDictionaries(ids) {
  const directory = new URL("../../../languages/dictionary/data/", game);
  const catalog = JSON.parse(await fetchAlpessText(new URL("catalog.json" + version, directory)));
  const dictionaries = await Promise.all(ids.map(async id => {
    const language = catalog.find(item => item.id === id);
    if (!language) throw new Error("Dictionary unavailable");
    const parts = await Promise.all(language.files.map(async name => {
      return JSON.parse(await fetchAlpessText(new URL(name + version, directory)));
    }));
    const entries = parts.flat();
    if (entries.length !== language.count) throw new Error("Dictionary incomplete");
    return [id, entries];
  }));
  return Object.fromEntries(dictionaries);
}

async function initialize(lesson) {
  if (lesson === "index-words") {
    const [pyodide, exercise, dictionary] = await Promise.all([
      loadAlpessRuntime(base, {"archive.py": new URL("archive.py" + version, game)}),
      fetchAlpessText(new URL("../archive/exercise.json?v=a5601dfb64c7", game)),
      loadDictionaries(["aldia"]),
    ]);
    pyodide.runPython("from archive import run_archive");
    const run = pyodide.globals.get("run_archive");
    const entries = JSON.stringify(dictionary.aldia);
    return data => run(data.source, exercise, entries);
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
  if (lesson === "numerals") {
    const records = fetchAlpessText(new URL("../archive/numerals/records.json?v=ada2a75061ae", game));
    const [pyodide, exercise, dictionary] = await Promise.all([
      loadAlpessRuntime(base, {"archive.py": new URL("archive.py" + version, game)}),
      records,
      records.then(raw => loadDictionaries(JSON.parse(raw).groups.map(group => group.id))),
    ]);
    pyodide.runPython("from archive import run_numerals");
    const run = pyodide.globals.get("run_numerals");
    const entries = JSON.stringify(dictionary);
    return data => run(data.source, exercise, entries, data.bulk === true);
  }
  if (lesson === "reka") {
    const [pyodide, records] = await Promise.all([
      loadAlpessRuntime(base, {"reka.py": new URL("reka.py" + version, game)}),
      fetchAlpessText(new URL("../archive/reka/records.json?v=phase4-reka-1", game)),
    ]);
    pyodide.runPython("from reka import run_reka");
    const run = pyodide.globals.get("run_reka");
    return data => run(data.source, records);
  }
  if (lesson === "grammar") {
    const [pyodide, records, prior] = await Promise.all([
      loadAlpessRuntime(base, {"grammar.py": new URL("grammar.py" + version, game)}),
      fetchAlpessText(new URL("../archive/grammar/records.json?v=phase4-grammar-1", game)),
      fetchAlpessText(new URL("../archive/reka/records.json?v=phase4-reka-1", game)),
    ]);
    pyodide.runPython("from grammar import run_grammar");
    const run = pyodide.globals.get("run_grammar");
    return data => run(data.source, records, prior);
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
