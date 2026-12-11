"use strict";

const element = id => document.getElementById(id);
const recordingSource = {
  href: "../../novels/aduin/ep01.html",
  text: "『アデューン！』EP01「ワンを48回」",
};
const lessons = [
  {
    id: "start",
    title: "最初の実行",
    instruction: "「実行して確認」を押してください。出力に Alpess の挨拶が1行表示されたら、次の課題に進めます。",
    hint: "zēloma は括弧の中の値を標準出力に1行表示します。コードはそのまま実行できます。",
    source: 'çimen asmel() -> pølvate32:\n    zēloma("spetámp")\n    brefen 0\n',
  },
  {
    id: "count",
    title: "記録を数える",
    instruction: "規定の録音と、規定外として持ち込まれた録音の合計を求めます。total の戻り値を直し、引数 ganet と swøt を足してください。",
    material: "モコ用に求められた鳴き声は48種。審査には、規定の48件に加えて、用途の決まっていない老犬の声が1件持ち込まれました。",
    hint: "brefen の後に足し算の式を書きます。下にある二つの数値は教材の入力で、total には引数として渡されます。",
    source: [
      "çimen total(ganet: pølvate, swøt: pølvate) -> pølvate:",
      "    brefen 0",
      "",
      "çimen asmel() -> pølvate32:",
      "    sace ganet = 48",
      "    jetanen swøt = 0",
      "    swøt = 1",
      '    zēloma("録音の総数")',
      "    zēloma(total(ganet, swøt))",
      "    brefen 0",
      "",
    ].join("\n"),
  },
  {
    id: "review",
    title: "保留に回す番号",
    instruction: "この練習では、録音番号を1から順に照合します。規定の最後の番号 ganet を超えた録音だけを保留に回し、該当番号を1行ずつ出力してください。ma nol の nol を比較式に置き換えます。",
    material: "レスクーンは規定外の録音をモコの機能として採用しませんでした。録音を残した理由は、試作機モココココが記録していました。この課題の連番と判定規則は実習用です。",
    hint: "suç は範囲を順にたどります。pēmuca(1, swøt + 1) は1から最後に受け取った番号までです。規定の最後を超える条件は「現在の番号 > ganet」です。",
    source: [
      "çimen review(ganet: pølvate, swøt: pølvate) -> vøçabe:",
      "    suç number we pēmuca(1, swøt + 1):",
      "        ma nol:",
      "            zēloma(number)",
      "",
      "çimen asmel() -> vøçabe:",
      "    review(48, 49)",
      "",
    ].join("\n"),
  },
  {
    id: "catalogue",
    title: "記録の目録を引く",
    instruction: "関数 locate の ma nol を直してください。並び順の配列 order をたどり、辞書 notes にある記録のうち、説明文に word が含まれる番号を1行ずつ表示します。目録に説明がない番号は飛ばします。",
    material: "録音の審査で、試作機モココココは採用されなかった録音を残した理由も記録しました。後の選考記録では、点数とは別に「外れ値・保留」の欄を設けています。この課題の番号と説明文は、その記録の分け方を参考にした実習用データです。",
    references: [
      recordingSource,
      {href: "../../novels/aduin/ep06.html", text: "『アデューン！』EP06「空けてあった場所」"},
    ],
    hint: "notes[number] は番号に対応する説明文です。内側の ma では、探す語を左、説明文を右に置いて we でつなぎます。外側の ma は辞書にその番号があるか先に確かめています。",
    source: [
      "çimen locate(order: zømina[pølvate], notes: fēloma[pølvate, zēlipa], word: zēlipa) -> vøçabe:",
      "    suç number we order:",
      "        ma number we notes:",
      "            ma nol:",
      "                zēloma(number)",
      "",
      "çimen asmel() -> vøçabe:",
      "    sace order = [31, 23, 49, 8, 17]",
      "    sace notes = {",
      '        49: "外れ値・保留",',
      '        8: "再録に差し替え",',
      '        31: "外れ値・保留（要確認）",',
      '        23: "規定内"',
      "    }",
      '    locate(order, notes, "外れ値・保留")',
      "",
    ].join("\n"),
  },
  {
    id: "archive",
    title: "回答の記録を保管する",
    allowFiles: true,
    instruction: "仮想ファイル操作を許可して実行し、診断を調べてください。「資料を読む」で元のパスを確かめ、archive が読み込んだ本文を作業用ファイルに書き込みます。最後にそのファイルを読み戻し、本文と一致することを確かめます。",
    material: "レスクーンは録音の研究利用を打診し、権利者の不同意を受け入れ、その理由も記録すると返答しました。実習で使うのは、申請への回答だけを記した文書です。元の文書は records/decision.txt、作業用の写しは scratch/decision.txt です。",
    references: [
      {href: "../../novels/aduin/ep03.html", text: "『アデューン！』EP03「自主制作」"},
    ],
    hint: "0506 は実行の権限不足です。4011 が表示されたら読み込むパスを資料と照合してください。読み込み成功時は、dēluca の成功パターンで受け取った text が本文です。mēsle.swuzebien の第2引数に渡します。",
    source: [
      "nēen mēsle",
      "",
      "çimen archive(original: zēlipa, copy: zēlipa) -> vøçabe por [mēsle]:",
      "    smaxen mēsle.viplueen(original):",
      "        ma dēluca.dluçeben(text):",
      '            smaxen mēsle.swuzebien(copy, ""):',
      "                ma dēluca.dluçeben(()):",
      "                    ()",
      "                ma dēluca.foxēten(error):",
      "                    zēloma(error.gløke)",
      "        ma dēluca.foxēten(error):",
      "            zēloma(error.gløke)",
      "",
      "çimen asmel() -> vøçabe por [mēsle]:",
      '    sace original = "records/draft.txt"',
      '    sace copy = "scratch/decision.txt"',
      "    archive(original, copy)",
      "    smaxen mēsle.viplueen(copy):",
      "        ma dēluca.dluçeben(text):",
      "            zēloma(text)",
      "        ma dēluca.foxēten(error):",
      "            zēloma(error.gløke)",
      "",
    ].join("\n"),
  },
  {
    id: "moko",
    title: "モコで資料を探す",
    allowMoko: true,
    instruction: "まず「MOKO API の実行を許可」だけを選び、同意がない場合の出力を確かめます。その後、検索・閲覧に同意し、search の moko.sēnit に空の文字列の代わりに引数 word を渡してください。「録音」に該当する資料IDが1行ずつ表示されます。",
    material: "モコは実習用の目録から、規定の48件（record-48）、規定外の1件（record-49）、研究利用への回答（decision-01）を探せます。録音を残した理由を記録したのは、試作機モココココです。目録には作品中の出来事の要約を登録しています。",
    references: [
      recordingSource,
      {href: "../../novels/aduin/ep03.html", text: "『アデューン！』EP03「自主制作」"},
    ],
    hint: "moko.ciezen でセッションを開き、moko.sēnit(ben, word) で検索します。結果の配列が空なら何も出力されません。0506 は実行権限不足、7002 は検索・閲覧への同意がない場合です。最後に moko.tacrēnen でセッションを閉じます。",
    source: [
      "nēen moko",
      "",
      "çimen search(ben: moko.pémta, word: zēlipa) -> vøçabe por [moko]:",
      '    smaxen moko.sēnit(ben, ""):',
      "        ma dēluca.dluçeben(records):",
      "            suç record we records:",
      "                zēloma(record.ema)",
      "        ma dēluca.foxēten(error):",
      "            zēloma(error.gløke)",
      "",
      "çimen asmel() -> vøçabe por [moko]:",
      "    smaxen moko.ciezen():",
      "        ma dēluca.dluçeben(ben):",
      '            search(ben, "録音")',
      "            moko.tacrēnen(ben)",
      "        ma dēluca.foxēten(error):",
      "            zēloma(error.gløke)",
      "",
    ].join("\n"),
  },
];

const saveKey = "alpess-training-v1";
const code = element("code");
const runButton = element("run");
const stopButton = element("stop");
const nextButton = element("next");
const allowFiles = element("allow-files");
const allowMoko = element("allow-moko");
const searchConsent = element("search-consent");
const status = element("run-status");
const output = element("stdout");
const diagnostic = element("diagnostic");
const state = {index: 0, completed: 0, drafts: {}};
let worker;
let active = false;
let timer;

try {
  const stored = JSON.parse(localStorage.getItem(saveKey));
  if (stored && Number.isInteger(stored.completed) && stored.completed >= 0 && stored.completed <= lessons.length) {
    state.completed = stored.completed;
    if (Number.isInteger(stored.index) && stored.index >= 0 && stored.index < lessons.length) {
      state.index = Math.min(stored.index, state.completed);
    }
    for (const lesson of lessons) {
      const draft = stored.drafts?.[lesson.id];
      if (typeof draft === "string" && draft.length <= 32768) state.drafts[lesson.id] = draft;
    }
  }
} catch {
  // Continue with a fresh lesson if saved data is unavailable.
}

function save() {
  try { localStorage.setItem(saveKey, JSON.stringify(state)); } catch { /* Continue in this tab. */ }
}

function renderProgress() {
  const list = element("lesson-list");
  const items = lessons.map((lesson, index) => {
    const item = document.createElement("li");
    const link = document.createElement("button");
    link.type = "button";
    link.disabled = index > state.completed || active;
    link.textContent = lesson.title;
    if (index === state.index) link.setAttribute("aria-current", "step");
    if (index < state.completed) link.setAttribute("aria-label", lesson.title + "（完了）");
    link.addEventListener("click", () => openLesson(index, true));
    item.append(link);
    return item;
  });
  list.replaceChildren(...items);
  element("progress").textContent = "公開中の課題 " + state.completed + " / " + lessons.length + " 完了";
  nextButton.hidden = state.index >= state.completed || state.index === lessons.length - 1 || active;
  element("finish").hidden = state.completed !== lessons.length;
}

function clearResult() {
  output.hidden = true;
  output.textContent = "";
  diagnostic.hidden = true;
}

function openLesson(index, moveFocus) {
  state.index = index;
  const lesson = lessons[index];
  element("lesson-title").textContent = lesson.title;
  element("instruction").textContent = lesson.instruction;
  element("material").hidden = !lesson.material;
  element("material").open = false;
  element("material-text").textContent = lesson.material || "";
  const references = (lesson.references || [recordingSource]).map(source => {
    const link = document.createElement("a");
    link.href = source.href;
    link.textContent = source.text;
    return link;
  });
  element("material-source").replaceChildren("出典", ...references);
  element("hint").open = false;
  element("hint-text").textContent = lesson.hint;
  element("file-permission").hidden = !lesson.allowFiles;
  allowFiles.checked = false;
  element("moko-permission").hidden = !lesson.allowMoko;
  allowMoko.checked = false;
  searchConsent.checked = false;
  code.value = state.drafts[lesson.id] ?? lesson.source;
  clearResult();
  status.textContent = "実行すると、出力と課題の確認結果をここに表示します。";
  renderProgress();
  save();
  if (moveFocus) element("lesson-title").focus();
}

function setActive(value) {
  active = value;
  code.readOnly = value;
  runButton.disabled = value;
  stopButton.disabled = !value;
  allowFiles.disabled = value;
  allowMoko.disabled = value;
  searchConsent.disabled = value;
  element("reset").disabled = value;
  renderProgress();
}

function stop(message) {
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
  setActive(false);
  status.textContent = message;
}

function showResult(result) {
  clearTimeout(timer);
  output.textContent = result.stdout;
  output.hidden = !result.stdout;
  if (result.error) {
    const error = result.error;
    const location = error.line ? error.line + "行 " + error.column + "列　" : "";
    element("diagnostic-location").textContent = location;
    element("diagnostic-code").textContent = error.code ? "gēvila " + error.code : "";
    element("diagnostic-code").hidden = !error.code;
    element("diagnostic-text").textContent = error.message;
    diagnostic.hidden = false;
    status.textContent = "コードを確認してください。";
  } else if (result.passed) {
    state.completed = Math.max(state.completed, state.index + 1);
    save();
    status.textContent = "課題に合格しました。";
  } else {
    status.textContent = result.feedback || "終了値が 0 になるように確認してください。";
  }
  setActive(false);
}

function run() {
  if (active) return;
  clearResult();
  if (code.value.length > 32768) {
    status.textContent = "ソースは32,768文字まで入力できます。";
    return;
  }
  status.textContent = worker ? "実行を準備しています…" : "実行環境を読み込んでいます…";
  setActive(true);
  try { worker ??= new Worker("./runtime/worker.js?v=028f2d2dd0a1"); } catch {
    stop("このブラウザでは実行環境を起動できません。");
    return;
  }
  const current = worker;
  current.onmessage = ({data}) => {
    if (worker !== current) return;
    if (data.type === "running") {
      status.textContent = "実行中…";
      clearTimeout(timer);
      timer = setTimeout(() => stop("実行時間の上限に達しました。"), 5000);
    } else if (data.type === "result") {
      showResult(data.result);
    } else if (data.type === "failure") {
      stop("実行環境で問題が発生しました。もう一度実行できます。");
    }
  };
  current.onerror = () => {
    if (worker === current) stop("実行環境を起動できませんでした。");
  };
  timer = setTimeout(() => stop("実行環境の読み込みが時間内に完了しませんでした。"), 45000);
  const lesson = lessons[state.index];
  current.postMessage({type: "run", lesson: lesson.id, source: code.value,
    allowFiles: Boolean(lesson.allowFiles && allowFiles.checked),
    allowMoko: Boolean(lesson.allowMoko && allowMoko.checked),
    searchConsent: Boolean(lesson.allowMoko && searchConsent.checked)});
}

code.addEventListener("input", () => {
  if (code.value.length <= 32768) {
    state.drafts[lessons[state.index].id] = code.value;
    save();
  }
});
code.addEventListener("keydown", event => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.isComposing) {
    event.preventDefault();
    run();
  }
});
runButton.addEventListener("click", run);
stopButton.addEventListener("click", () => stop("実行を停止しました。"));
nextButton.addEventListener("click", () => openLesson(state.index + 1, true));
element("reset").addEventListener("click", () => {
  if (code.value !== lessons[state.index].source && !window.confirm("この課題のコードを初期状態に戻しますか？")) return;
  delete state.drafts[lessons[state.index].id];
  openLesson(state.index, false);
  code.focus();
});

openLesson(state.index, false);
element("training").hidden = false;
