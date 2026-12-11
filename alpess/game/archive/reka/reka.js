import {element, loadDocument, numeralsSaveKey, openWorkbench, rekaSaveKey} from "../document.js?v=phase4-grammar-1";

function populate(id, rows) {
  for (const [number, fragment, description] of rows) {
    const row = element(id).insertRow();
    row.insertCell().textContent = String(number);
    row.insertCell().textContent = description;
    row.insertCell().textContent = String(fragment);
  }
}

function dictionary(rows) {
  return "{" + rows.map(([number, fragment]) => number + ": " + fragment).join(", ") + "}";
}

function openRecord(records) {
  populate("retained", records.retained);
  populate("excluded", records.excluded);
  for (const number of records.order) {
    const item = document.createElement("li");
    item.textContent = String(number);
    element("order").append(item);
  }
  const source = [
    "çimen restore(order: zømina[pølvate], retained: fēloma[pølvate, pølvate], excluded: fēloma[pølvate, pølvate]) -> vøçabe:",
    "    ()",
    "",
    "çimen asmel() -> vøçabe:",
    "    sace order = [" + records.order.join(", ") + "]",
    "    sace retained = " + dictionary(records.retained),
    "    sace excluded = " + dictionary(records.excluded),
    "    restore(order, retained, excluded)",
    "",
  ].join("\n");
  openWorkbench({
    saveKey: rekaSaveKey,
    workerUrl: "../../runtime/worker.js?v=phase4-grammar-1",
    lesson: "reka",
    source,
    passMessage: "原目録を復元しました。断片番号を照合ログに記録しました。",
  });
}
loadDocument("./records.json?v=phase4-reka-1", {after: numeralsSaveKey, onOpen: openRecord});
