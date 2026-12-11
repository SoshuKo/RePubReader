"""Verify the public tutorial exercises with the Alpess runtime."""

import json

from frontend import ArrayType, Diagnostic, DictionaryType, FILE_EFFECT, MOKO_EFFECT, MOKO_SESSION, STRING, UNIT, check
from interpreter import Interpreter, execute
from moko_mock import Consent, MokoMock, Resource


TOTAL_CASES = ((48, 1), (3, 2), (0, 9), (7, 0))
REVIEW_CASES = ((48, 49), (7, 10), (4, 4), (9, 6), (0, 2))
CATALOGUE_CASES = (
    ((31, 23, 49, 8, 17), {49: "外れ値・保留", 8: "再録に差し替え", 31: "外れ値・保留（要確認）",
                           23: "規定内"}, "外れ値・保留"),
    ((10, 14, 2, 9), {9: "要再録", 7: "再録済み", 2: "規定内", 10: "再録済み"}, "再録"),
    ((5, 4), {4: "規定内", 5: "規定内"}, "保留"),
    ((), {6: "外れ値・保留"}, "保留"),
)
DECISION_PATH = "records/decision.txt"
DECISION_TEXT = "研究利用：不同意\n対応：申請への回答を記録"
ARCHIVE_CASES = (
    ("forms/answer.txt", "scratch/answer.txt", {"forms/answer.txt": "確認済み\n保管のみ"}, True),
    ("forms/empty.txt", "scratch/old.txt", {"forms/empty.txt": "", "scratch/old.txt": "旧記録"}, True),
    ("forms/missing.txt", "scratch/old.txt", {"scratch/old.txt": "旧記録"}, False),
    ("forms/answer.txt", "../outside.txt", {"forms/answer.txt": "原文"}, False),
)
MOKO_CATALOGUE = (
    Resource("record-48", "モコ用の規定の録音は48種。"),
    Resource("record-49", "規定外の録音が1件持ち込まれた。モココココは残した理由を記録した。"),
    Resource("decision-01", "レスクーンは音声の研究利用を打診し、権利者の不同意を受け入れた。"),
)
MOKO_CASES = (
    ("録音", True, ["record-48\n", "record-49\n"]),
    ("研究利用", True, ["decision-01\n"]),
    ("  RECORD-49  ", True, ["record-49\n"]),
    ("該当なし", True, []),
    ("", True, ["7000\n"]),
    ("録音", False, ["7002\n"]),
)
ALTERNATE_CATALOGUE = (Resource("sample-01", "実習用の録音。"),)


def verified_function(source, name, parameter_types, return_type, *, grants=frozenset()):
    functions = check(source, grants, moko=MOKO_EFFECT in grants)
    function = functions.get(name)
    if (function is None or function.width != return_type
            or tuple(parameter.width for parameter in function.parameters) != parameter_types):
        return None
    interpreter = Interpreter({})
    interpreter.functions = functions
    return interpreter


def assess(lesson, source, allow_files=False, allow_moko=False, search_consent=False):
    files = lesson == "archive"
    fixtures = {DECISION_PATH: DECISION_TEXT} if files else None
    moko_host = (
        MokoMock(MOKO_CATALOGUE, enabled=allow_moko, consent=Consent(sēnit=search_consent))
        if lesson == "moko" else None
    )
    shown = execute(source, allow_files=files and allow_files, fixtures=fixtures,
                    moko_host=moko_host, allow_moko=allow_moko)
    shown["passed"] = False
    shown["feedback"] = ""
    if shown["error"] or shown["exitCode"] != 0:
        return shown
    if lesson == "start":
        shown["passed"] = shown["stdout"].splitlines() == ["spetámp"]
        shown["feedback"] = "標準出力に spetámp を1行表示してください。"
        return shown

    try:
        if lesson == "count":
            interpreter = verified_function(source, "total", (64, 64), 64)
            shown["passed"] = (
                shown["stdout"].splitlines() == ["録音の総数", "49"] and interpreter is not None
                and all(interpreter.call("total", (regular, extra)) == regular + extra
                        for regular, extra in TOTAL_CASES)
            )
            shown["feedback"] = "二つの引数から合計を返してください。件数を変えた教材でも確認します。"
        elif lesson == "review":
            interpreter = verified_function(source, "review", (64, 64), UNIT)
            shown["passed"] = (
                shown["stdout"].splitlines() == ["49"] and interpreter is not None
                and all(check_review(interpreter, last_regular, last_received)
                        for last_regular, last_received in REVIEW_CASES)
            )
            shown["feedback"] = "規定より後に受け取った番号だけを、小さい順に1行ずつ出力してください。"
        elif lesson == "catalogue":
            interpreter = verified_function(
                source, "locate", (ArrayType(64), DictionaryType(64, STRING), STRING), UNIT
            )
            shown["passed"] = (
                shown["stdout"].splitlines() == ["31", "49"] and interpreter is not None
                and all(check_catalogue(interpreter, order, notes, word)
                        for order, notes, word in CATALOGUE_CASES)
            )
            shown["feedback"] = "配列の順に、指定した語を説明文に含む番号だけを出力してください。"
        elif lesson == "archive":
            grants = frozenset({FILE_EFFECT}) if allow_files else frozenset()
            interpreter = verified_function(source, "archive", (STRING, STRING), UNIT, grants=grants)
            shown["passed"] = (
                shown["stdout"] == DECISION_TEXT + "\n" and interpreter is not None
                and all(check_archive(interpreter, original, copy, initial, succeeds)
                        for original, copy, initial, succeeds in ARCHIVE_CASES)
            )
            shown["feedback"] = "資料にある元のパスを開き、読み込んだ本文を書き込んでから読み戻してください。"
        elif lesson == "moko":
            if not search_consent:
                shown["feedback"] = "資料の検索・閲覧への同意を有効にしてから実行してください。"
                return shown
            interpreter = verified_function(source, "search", (MOKO_SESSION, STRING), UNIT,
                                            grants=frozenset({MOKO_EFFECT}))
            shown["passed"] = (
                allow_moko and shown["stdout"] == "".join(MOKO_CASES[0][2]) and interpreter is not None
                and all(check_moko(interpreter, word, consent, expected)
                        for word, consent, expected in MOKO_CASES)
                and check_moko(interpreter, "録音", True, ["sample-01\n"], catalog=ALTERNATE_CATALOGUE)
            )
            shown["feedback"] = "検索語に引数 word を使い、成功時に資料ID、失敗時にエラー番号を表示してください。"
    except (Diagnostic, RecursionError):
        shown["feedback"] = "入力を変えた確認用の教材で、実行を完了できませんでした。"
    return shown


def check_review(interpreter, last_regular, last_received):
    before = len(interpreter.output)
    interpreter.call("review", (last_regular, last_received))
    return interpreter.output[before:] == [f"{number}\n" for number in range(last_regular + 1, last_received + 1)]


def check_catalogue(interpreter, order, notes, word):
    before = len(interpreter.output)
    interpreter.call("locate", (order, notes, word))
    return interpreter.output[before:] == [f"{number}\n" for number in order
                                          if number in notes and word in notes[number]]


def check_archive(interpreter, original, copy, initial, succeeds):
    interpreter.files = dict(initial)
    before = len(interpreter.output)
    interpreter.call("archive", (original, copy))
    if succeeds:
        expected = {**initial, copy: initial[original]}
        return interpreter.files == expected and not interpreter.output[before:]
    code = "4011" if original not in initial else "4008"
    return interpreter.files == initial and interpreter.output[before:] == [code + "\n"]


def check_moko(interpreter, word, consent, expected, *, catalog=MOKO_CATALOGUE):
    host = MokoMock(catalog, enabled=True, consent=Consent(sēnit=consent))
    interpreter.moko_host = host
    session = host.ciezen().value
    before = len(interpreter.output)
    interpreter.call("search", (session, word))
    return interpreter.output[before:] == expected


def run_training(lesson, source, allow_files=False, allow_moko=False, search_consent=False):
    return json.dumps(assess(lesson, source, allow_files, allow_moko, search_consent), ensure_ascii=False)
