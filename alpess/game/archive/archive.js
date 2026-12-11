import {element, indexSaveKey, loadDocument, openWorkbench} from "./document.js?v=phase4-grammar-1";

function dictionaryWord(word) {
  const url = new URL("../../../languages/dictionary/", location.href);
  url.searchParams.set("lang", "aldia");
  url.searchParams.set("q", word);
  const link = document.createElement("a");
  link.className = "alpess-script";
  link.lang = "und";
  link.textContent = word;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function openRecord({sample, codes, unclassified}) {
  for (const word of sample) {
    const item = document.createElement("li");
    item.append(dictionaryWord(word));
    element("headwords").append(item);
  }
  for (const [meaning, number] of [...Object.entries(codes), ["分類表にない語義", unclassified]]) {
    const row = element("codes").insertRow();
    row.insertCell().textContent = meaning;
    const cell = row.insertCell();
    cell.className = "alpess-script";
    cell.textContent = number;
  }

  const source = [
    "çimen classify(word: zēlipa) -> pølvate:",
    "    brefen 0",
    "",
    "çimen asmel() -> vøçabe:",
    `    sace words = ${JSON.stringify(sample).replaceAll(",", ", ")}`,
    "    suç word we words:",
    "        zēloma(classify(word))",
    "",
  ].join("\n");
  openWorkbench({
    saveKey: indexSaveKey,
    workerUrl: "../runtime/worker.js?v=phase4-grammar-1",
    lesson: "index-words",
    source,
    passMessage: "索引の照合を完了しました。",
  });
}

loadDocument("./exercise.json?v=a5601dfb64c7", {onOpen: openRecord});
