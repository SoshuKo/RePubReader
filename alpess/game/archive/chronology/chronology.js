import {chronologySaveKey, element, indexSaveKey, loadDocument, openWorkbench} from "../document.js?v=phase4-grammar-1";

const starter = [
  "çimen year_gap(earlier: pølvate, later: pølvate) -> pølvate:",
  "    brefen 0",
  "",
  "çimen asmel() -> vøçabe:",
  "    sace seizure = [0, 0, 0]",
  "    sace republic = 0",
  "    sace defeat = 0",
  "    sace independence = 0",
  "    zēloma(seizure[0] * 10000 + seizure[1] * 100 + seizure[2])",
  "    zēloma(year_gap(republic, independence))",
  "    zēloma(year_gap(defeat, independence))",
  "",
].join("\n");

function populateTimeline(list, records) {
  const suffixes = ["年", "月", "日"];
  for (const {date, description} of records) {
    const heading = document.createElement("dt");
    const details = document.createElement("dd");
    heading.textContent = date.map((part, index) => part + suffixes[index]).join("");
    details.textContent = description;
    list.append(heading, details);
  }
}

loadDocument("./records.json?v=89bc8eb2c2c5", {
  after: indexSaveKey,
  onOpen(records) {
    populateTimeline(element("city-record"), [records.persecution]);
    populateTimeline(element("national-record"), [records.republic, records.defeat, records.independence]);
    openWorkbench({
      saveKey: chronologySaveKey,
      workerUrl: "../../runtime/worker.js?v=phase4-grammar-1",
      lesson: "chronology",
      source: starter,
      passMessage: "年表の照合を完了しました。",
    });
  },
});
