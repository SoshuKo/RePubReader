import {readProgress, writeProgress} from "../../progress.js?v=ef5d36bafa41";
import {chronologySaveKey, element, loadDocument, numeralsSaveKey, openWorkbench} from "../document.js?v=phase4-grammar-1";

const excerptSaveKey = "alpess-archive-numerals-excerpt-v1";

function linkToWord(groupId, word) {
  const url = new URL("../../../../languages/dictionary/", location.href);
  url.searchParams.set("lang", groupId);
  url.searchParams.set("q", word);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  link.className = "source-spelling";
  link.textContent = word;
  return link;
}

function populateRecords(groups, excerptSize) {
  for (const {id, name, forms} of groups) {
    for (const word of forms.slice(0, excerptSize)) {
      const row = element("numeral-excerpt").insertRow();
      row.insertCell().textContent = name;
      row.insertCell().append(linkToWord(id, word));
      const missing = document.createElement("span");
      missing.className = "missing-field";
      missing.textContent = "欠損";
      row.insertCell().append(missing);
    }

    const source = document.createElement("details");
    source.className = "record-source";
    const title = document.createElement("summary");
    title.textContent = name + "の語形";
    const terms = document.createElement("div");
    terms.className = "numeral-list";
    terms.append(...forms.map(word => linkToWord(id, word)));
    source.append(title, terms);
    element("numeral-sources").append(source);
  }
}

function openRecord({groups, excerptSize, batchSize}) {
  populateRecords(groups, excerptSize);
  const excerpt = groups.flatMap(group => group.forms.slice(0, excerptSize));
  const list = JSON.stringify(excerpt).replaceAll(",", ", ").replace(/[^\x20-\x7E]/gu,
    character => "\\u{" + character.codePointAt(0).toString(16) + "}");
  const source = [
    "çimen decode(word: zēlipa) -> pølvate:",
    "    brefen -1",
    "",
    "çimen transcribe(words: zømina[zēlipa]) -> vøçabe:",
    "    ()",
    "",
    "çimen asmel() -> vøçabe:",
    "    sace excerpt = " + list,
    "    suç word we excerpt:",
    "        zēloma(decode(word))",
    "",
  ].join("\n");

  const batch = element("batch");
  const bulk = element("bulk-option");
  element("excerpt-option").textContent = "抜粋 " + excerpt.length + "件";
  bulk.textContent = "全記録 " + batchSize + "件";
  bulk.disabled = !readProgress(excerptSaveKey) && !readProgress(numeralsSaveKey)?.complete;
  if (!bulk.disabled) batch.value = "bulk";
  openWorkbench({
    saveKey: numeralsSaveKey,
    workerUrl: "../../runtime/worker.js?v=phase4-grammar-1",
    lesson: "numerals",
    source,
    input: () => ({bulk: batch.value === "bulk"}),
    setInputDisabled: disabled => { batch.disabled = disabled; },
    onVerified() {
      if (batch.value === "bulk") return;
      writeProgress(excerptSaveKey, true);
      bulk.disabled = false;
      batch.value = "bulk";
      return "抜粋を照合しました。全記録を処理してください。";
    },
    passMessage: "全記録の照合を完了しました。",
  });
}

loadDocument("./records.json?v=ada2a75061ae", {after: chronologySaveKey, onOpen: openRecord});
