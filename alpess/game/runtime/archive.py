"""Check the archive exercise against the public Ardia dictionary entries."""

import json

from frontend import Diagnostic, STRING
from interpreter import execute, verified_function


def assess_index(source, exercise, dictionary):
    result = execute(source)
    result["passed"] = False
    result["feedback"] = ""
    if result["error"] or result["exitCode"] != 0:
        return result

    codes = exercise["codes"]
    default = exercise["unclassified"]
    sample = exercise["sample"]
    meanings = {word: set() for word in sample}
    for word, meaning, *_ in dictionary:
        if word in meanings:
            meanings[word].add(meaning)
    if any(len(options) != 1 for options in meanings.values()):
        result["feedback"] = "索引と辞書の資料が揃っていません。ページを再読み込みしてください。"
        return result
    expected = {word: codes.get(next(iter(options)), default) for word, options in meanings.items()}
    try:
        interpreter = verified_function(source, "classify", (STRING,), 64)
        if interpreter is None:
            result["feedback"] = "classify は文字列を一つ受け取り、pølvate を返す関数にしてください。"
        else:
            cases = [("", default), *expected.items()]
            correct = all(interpreter.call("classify", (word,)) == number for word, number in cases)
            result["passed"] = correct and result["stdout"] == "".join(f"{expected[word]}\n" for word in sample)
            result["feedback"] = "辞書の語義と分類表を照合し、表にない語義は 0 にしてください。"
    except (Diagnostic, RecursionError):
        result["feedback"] = "入力を変えた確認用の索引で、実行を完了できませんでした。"
    return result


def run_archive(source, exercise_json, dictionary_json):
    result = assess_index(source, json.loads(exercise_json), json.loads(dictionary_json))
    return json.dumps(result, ensure_ascii=False)
