import {element, grammarSaveKey, loadDocument, openWorkbench, rekaSaveKey} from "../document.js?v=phase4-grammar-1";

function literal(value) {
  return JSON.stringify(value).replace(/[^\x20-\x7e]/gu, ch => "\\u{" + ch.codePointAt(0).toString(16) + "}");
}
function dictionary(rows, field) {
  return "{" + rows.map(row => row[0] + ": " + literal(row[field])).join(", ") + "}";
}
function openRecord(records) {
  for (const [id, verb, object] of records.rows) {
    const row = element("grammar-rows").insertRow();
    row.insertCell().textContent = String(id);
    const phrase = row.insertCell();
    phrase.className = "alpess-script";
    phrase.textContent = "As " + verb + " " + object + ".";
  }
  const source = [
    "çimen classify(stem: zēlipa, verb: zēlipa, object: zēlipa, noun: zēlipa, dative: zēlipa, genitive: zēlipa) -> pølvate:",
    "    brefen 0",
    "",
    "çimen asmel() -> vøçabe:",
    "    sace order = [" + records.rows.map(row => row[0]).join(", ") + "]",
    "    sace verbs = " + dictionary(records.rows, 1),
    "    sace objects = " + dictionary(records.rows, 2),
    "    suç number we order:",
    "        zēloma(number)",
    "        zēloma(classify(" + literal(records.stem) + ", verbs[number], objects[number], " + [records.noun, records.dative, records.genitive].map(literal).join(", ") + "))",
    "",
  ].join("\n");
  openWorkbench({
    saveKey: grammarSaveKey,
    workerUrl: "../../runtime/worker.js?v=phase4-grammar-1",
    lesson: "grammar",
    source,
    passMessage: "通信の文法照合を完了しました。",
  });
}
loadDocument("./records.json?v=phase4-grammar-1", {after: rekaSaveKey, onOpen: openRecord});
