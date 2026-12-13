"use strict";

const copyStatus = document.getElementById("copy-status");

for (const button of document.querySelectorAll("[data-copy]")) {
  const source = document.getElementById(button.dataset.copy);
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(source.textContent);
      copyStatus.textContent = "コードをコピーしました。";
      button.textContent = "コピー済み";
      setTimeout(() => { button.textContent = "コピー"; }, 1800);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = "コードを選択しました。端末のコピー操作でコピーできます。";
    }
  });
}

const search = document.getElementById("term-search");
const queryInput = document.getElementById("term-query");
const status = document.getElementById("term-status");
const results = document.getElementById("term-results");
const resultLimit = 30;
let dictionary;
let searchNumber = 0;

function normalize(value) {
  return value.normalize("NFKC").toLowerCase();
}

function loadDictionary() {
  if (!dictionary) {
    dictionary = Promise.all(["../documents/technical-lexicon.txt","../documents/technical-lexicon-3.0.txt"].map(url=>fetch(url).then(response=>{if(!response.ok)throw new Error("Technical lexicon unavailable");return response.text();}))).then(texts=>texts.join("\n")).then(source=>new Response(source))
      .then((response) => {
        if (!response.ok) throw new Error("Technical lexicon unavailable");
        return response.text();
      })
      .then((source) => {
        const entries = [];
        for (const line of source.split(/\r?\n/)) {
          const entry = /^(T\d{4})｜([^｜]+)｜([^｜]+)｜(.+)$/.exec(line);
          if (!entry) continue;
          const [, id, qualifiedName, meaning, definition] = entry;
          const name = qualifiedName.split(" / ").at(-1);
          entries.push({
            id, name, meaning, definition,
            keywords: normalize([id, qualifiedName, meaning].join(" ")),
          });
        }
        if (!entries.length) throw new Error("No dictionary entries");
        return entries;
      })
      .catch((error) => {
        dictionary = undefined;
        throw error;
      });
  }
  return dictionary;
}

function showResults(matches) {
  const rows = document.createDocumentFragment();
  for (const entry of matches.slice(0, resultLimit)) {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const definition = document.createElement("dd");
    term.textContent = entry.meaning;
    definition.textContent = entry.definition;
    const name = document.createElement("code");
    name.textContent = entry.name;
    term.append(document.createElement("br"), name);
    definition.append(document.createElement("br"), entry.id);
    row.append(term, definition);
    rows.append(row);
  }
  results.replaceChildren(rows);
  results.hidden = matches.length === 0;
  if (!matches.length) {
    status.textContent = "該当する用語がありません。別の語句で検索してください。";
  } else if (matches.length > resultLimit) {
    status.textContent = matches.length + "件中、先頭の" + resultLimit + "件を表示しています。";
  } else {
    status.textContent = matches.length + "件";
  }
}

search.hidden = false;
search.addEventListener("submit", async (event) => {
  event.preventDefault();
  const currentSearch = ++searchNumber;
  const query = normalize(queryInput.value.trim());
  status.hidden = false;
  results.hidden = true;
  if (!query) {
    status.textContent = "検索語を入力してください。";
    return;
  }
  status.textContent = "技術辞典を読み込んでいます。";
  try {
    const entries = await loadDictionary();
    if (currentSearch !== searchNumber) return;
    const words = query.split(/\s+/);
    showResults(entries.filter((entry) => words.every((word) => entry.keywords.includes(word))));
  } catch {
    if (currentSearch !== searchNumber) return;
    status.textContent = "検索用のデータを読み込めませんでした。全文のリンクから技術辞典を参照できます。";
  }
});
