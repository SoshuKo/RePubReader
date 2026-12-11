"""Check the archive exercises against their source records."""

import json

from frontend import ArrayType, Diagnostic, STRING, UNIT
from interpreter import execute, verified_function


def execute_for_assessment(source):
    result = execute(source)
    result["passed"] = False
    result["feedback"] = ""
    return result


def assess_index(source, exercise, dictionary):
    result = execute_for_assessment(source)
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


def assess_chronology(source, records):
    result = execute_for_assessment(source)
    if result["error"] or result["exitCode"] != 0:
        return result

    year, month, day = records["persecution"]["date"]
    republic = records["republic"]["date"][0]
    defeat = records["defeat"]["date"][0]
    independence = records["independence"]["date"][0]
    dates = ((republic, independence), (defeat, independence))
    date_code = f"{year:04d}{month:02d}{day:02d}"
    lines = result["stdout"].splitlines()
    if not lines or lines[0] != date_code:
        result["feedback"] = "照合ログの1行目に、最初の事件の日付を8桁で出してください。"
        return result
    if lines[1:] != [str(later - earlier) for earlier, later in dates]:
        result["feedback"] = "2行目は共和国成立から、3行目は敗戦から。いずれも独立回復までの年の差です。"
        return result

    try:
        interpreter = verified_function(source, "year_gap", (64, 64), 64)
        cases = (*dates, (100, 100), (10, 11), (316, 429))
        result["passed"] = interpreter is not None and all(
            interpreter.call("year_gap", (earlier, later)) == later - earlier
            for earlier, later in cases
        )
        result["feedback"] = "year_gap は二つの引数を受け取り、年を変えてもその差を返す関数にしてください。"
    except (Diagnostic, RecursionError):
        result["feedback"] = "別の年を入れた検算を完了できませんでした。"
    return result


def run_chronology(source, records_json):
    return json.dumps(assess_chronology(source, json.loads(records_json)), ensure_ascii=False)


def numeral_values(groups, dictionaries):
    """Accept only unambiguous single-digit readings from the specified source languages."""
    decoded = {}
    for group in groups:
        entries = dictionaries.get(group["id"], ())
        digits = {word: set() for word in group["forms"]}
        for word, meaning, _ipa, _kana, _native, part_of_speech, *_ in entries:
            if word in digits and part_of_speech == "数詞" and len(meaning) == 1 and meaning in "0123456789":
                digits[word].add(int(meaning))
        for word, values in digits.items():
            if len(values) != 1:
                return None
            value = next(iter(values))
            if word in decoded and decoded[word] != value:
                return None
            decoded[word] = value
    return decoded


def assess_numerals(source, records, dictionaries, bulk=False):
    result = execute_for_assessment(source)
    if result["error"] or result["exitCode"] != 0:
        return result

    groups = records["groups"]
    values = numeral_values(groups, dictionaries)
    if values is None:
        result["feedback"] = "転写と辞書の語義を照合できません。資料を再読み込みしてください。"
        return result
    excerpt = tuple(word for group in groups for word in group["forms"][:records["excerptSize"]])
    expected = "".join(f"{values[word]}\n" for word in excerpt)
    try:
        decoder = verified_function(source, "decode", (STRING,), 64)
        words = values if bulk else excerpt
        if (result["stdout"] != expected or decoder is None
                or not all(decoder.call("decode", (word,)) == values.get(word, -1) for word in (*words, ""))):
            result["feedback"] = "語形を辞書と照合し、decode が数値を返すようにしてください。"
            return result
        if not bulk:
            result["passed"] = True
            return result

        transcriber = verified_function(source, "transcribe", (ArrayType(STRING),), UNIT)
        if transcriber is None:
            result["feedback"] = "transcribe は文字列の配列を一つ受け取る関数にしてください。"
            return result
        forms = [group["forms"] for group in groups]
        batch = []
        for position in range(records["batchSize"]):
            row, column = divmod(position, len(forms))
            terms = forms[(row + column) % len(forms)]
            batch.append(terms[(row * 3 + column + row // 7) % len(terms)])
        transcriber.call("transcribe", (tuple(batch),))
        result["stdout"] = "".join(transcriber.output)
        expected = [f"{values[word]}\n" for word in batch]
        alternate = ("?", *reversed(excerpt))
        transcriber.call("transcribe", (alternate,))
        result["passed"] = (
            transcriber.output == [*expected, *(f"{values.get(word, -1)}\n" for word in alternate)]
        )
        result["feedback"] = "transcribe が受け取った配列の順に、数値を1行ずつ出力してください。"
    except (Diagnostic, RecursionError):
        result["feedback"] = "転写の照合を完了できませんでした。"
    return result


def run_numerals(source, records_json, dictionary_json, bulk):
    result = assess_numerals(source, json.loads(records_json), json.loads(dictionary_json), bulk)
    return json.dumps(result, ensure_ascii=False)
