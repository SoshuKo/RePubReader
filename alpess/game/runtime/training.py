"""Verify the first three tutorial exercises with the Alpess runtime."""

import json

from frontend import Diagnostic, UNIT, check
from interpreter import Interpreter, execute


TOTAL_CASES = ((48, 1), (3, 2), (0, 9), (7, 0))
REVIEW_CASES = ((48, 49), (7, 10), (4, 4), (9, 6), (0, 2))


def verified_function(source, name, parameter_types, return_type):
    functions = check(source)
    function = functions.get(name)
    if (function is None or function.width != return_type
            or tuple(parameter.width for parameter in function.parameters) != parameter_types):
        return None
    interpreter = Interpreter({})
    interpreter.functions = functions
    return interpreter


def assess(lesson, source):
    shown = execute(source)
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
    except (Diagnostic, RecursionError):
        shown["feedback"] = "入力を変えた確認用の教材で、実行を完了できませんでした。"
    return shown


def check_review(interpreter, last_regular, last_received):
    before = len(interpreter.output)
    interpreter.call("review", (last_regular, last_received))
    return interpreter.output[before:] == [f"{number}\n" for number in range(last_regular + 1, last_received + 1)]


def run_training(lesson, source):
    return json.dumps(assess(lesson, source), ensure_ascii=False)
