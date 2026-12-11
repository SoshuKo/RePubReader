"""Check active tense/aspect and direct-object government in Hāreizu."""
import json
from frontend import Diagnostic, STRING
from interpreter import execute, verified_function


def forms(stem, noun, dative, genitive):
    return [
        (stem + "e", dative),
        ("l'" + stem + "aðt", "er " + noun),
        ("eð" + stem + "t", dative),
        (stem, "er " + noun),
        ("ll'" + stem + "aðt", "er " + genitive),
        ("eð" + stem + "till", dative),
    ]


def classify(stem, verb, obj, noun, dative, genitive):
    return next((i for i, pair in enumerate(forms(stem, noun, dative, genitive), 1)
                 if pair == (verb, obj)), 0)


def expected(records, prior):
    fragments = {row[0]: row[1] for name in ("retained", "excluded") for row in prior[name]}
    order = [fragments[number] for number in prior["order"]]
    rows = {row[0]: row[1:] for row in records["rows"]}
    if len(rows) != len(records["rows"]) or set(order) != set(rows) or len(order) != len(rows):
        raise ValueError("Inconsistent fragment register")
    return "".join(f"{number}\n{classify(records['stem'], *rows[number], records['noun'], records['dative'], records['genitive'])}\n" for number in order)


def assess_grammar(source, records, prior):
    result = execute(source)
    result.update(passed=False, feedback="")
    if result["error"] or result["exitCode"] != 0:
        return result
    if result["stdout"] != expected(records, prior):
        result["feedback"] = "原目録で復元した断片番号の順と、各通信の活用・目的語を照合してください。"
        return result
    try:
        interpreter = verified_function(source, "classify", (STRING,) * 6, 64)
        if interpreter is None:
            result["feedback"] = "classify の引数と戻り値の型は初期コードと同じにしてください。"
            return result
        for stem, noun, dat, gen in (("lich", "lach", "lachir", "lachen"),
                                     ("lich", "klueta", "kluetatir", "kluetan"),
                                     ("bann", "enfeg", "enfegir", "enfegen")):
            objects = (noun, dat, gen, "er " + noun, "er " + gen, "er " + dat, "", "unknown")
            for verb in [v for v, _ in forms(stem, noun, dat, gen)] + ["unknown"]:
                for obj in objects:
                    args = (stem, verb, obj, noun, dat, gen)
                    if interpreter.call("classify", args) != classify(*args):
                        result["feedback"] = "別の語幹・名詞でも動詞の活用と目的語の格を両方照合してください。"
                        return result
        result["passed"] = True
    except (Diagnostic, RecursionError):
        result["feedback"] = "別の語形で照合を完了できませんでした。"
    return result


def run_grammar(source, records_json, prior_json):
    return json.dumps(assess_grammar(source, json.loads(records_json), json.loads(prior_json)), ensure_ascii=False)
