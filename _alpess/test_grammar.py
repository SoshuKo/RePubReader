"""Regression tests for GRM-05 and the REK-04 fragment chain."""
import json
from pathlib import Path
import sys
import unittest
from copy import deepcopy

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "alpess/game/runtime"), str(ROOT / "alpess/playground/runtime")]
from grammar import assess_grammar, classify, expected

ARCHIVE = ROOT / "alpess/game/archive"
HEADER = "çimen classify(stem: zēlipa, verb: zēlipa, object: zēlipa, noun: zēlipa, dative: zēlipa, genitive: zēlipa) -> pølvate:\n"
PROGRAM = HEADER + "    ma verb == (stem + \"e\"):\n        ma object == (dative):\n            brefen 1\n    ma verb == (\"l'\" + stem + \"aðt\"):\n        ma object == (\"er \" + noun):\n            brefen 2\n    ma verb == (\"eð\" + stem + \"t\"):\n        ma object == (dative):\n            brefen 3\n    ma verb == (stem):\n        ma object == (\"er \" + noun):\n            brefen 4\n    ma verb == (\"ll'\" + stem + \"aðt\"):\n        ma object == (\"er \" + genitive):\n            brefen 5\n    ma verb == (\"eð\" + stem + \"till\"):\n        ma object == (dative):\n            brefen 6\n    brefen 0\n"


def driver(records, order):
    def literal(field):
        return "{" + ", ".join(str(row[0]) + ": " + json.dumps(row[field], ensure_ascii=False)
                               for row in records["rows"]) + "}"
    args = ", ".join(json.dumps(records[key], ensure_ascii=False) for key in ("noun", "dative", "genitive"))
    return (
        "çimen asmel() -> vøçabe:\n"
        f"    sace order = {order}\n"
        f"    sace verbs = {literal(1)}\n"
        f"    sace objects = {literal(2)}\n"
        "    suç number we order:\n"
        "        zēloma(number)\n"
        f"        zēloma(classify({json.dumps(records['stem'])}, verbs[number], objects[number], {args}))\n"
    )


class GrammarTests(unittest.TestCase):
    def setUp(self):
        self.records = json.loads((ARCHIVE / "grammar/records.json").read_text(encoding="utf-8"))
        self.prior = json.loads((ARCHIVE / "reka/records.json").read_text(encoding="utf-8"))
        fragments = {row[0]: row[1] for name in ("retained", "excluded") for row in self.prior[name]}
        self.order = [fragments[number] for number in self.prior["order"]]

    def test_all_six_active_forms_and_invalid_pairs(self):
        examples = [("liche", "lachir"), ("l'lichaðt", "er lach"), ("eðlicht", "lachir"),
                    ("lich", "er lach"), ("ll'lichaðt", "er lachen"), ("eðlichtill", "lachir")]
        for code, (verb, obj) in enumerate(examples, 1):
            self.assertEqual(classify("lich", verb, obj, "lach", "lachir", "lachen"), code)
            self.assertEqual(classify("lich", verb, "lachet", "lach", "lachir", "lachen"), 0)
        self.assertEqual(classify("lich", "lichess", "lachet", "lach", "lachir", "lachen"), 0)

    def test_real_alpess_and_chain(self):
        result = assess_grammar(PROGRAM + driver(self.records, self.order), self.records, self.prior)
        self.assertTrue(result["passed"], result)
        lines = result["stdout"].splitlines()
        self.assertEqual(list(map(int, lines[::2])), self.order)
        self.assertEqual(set(map(int, lines[1::2])), set(range(7)))

    def test_wrong_order_and_hardcoded_output(self):
        wrong = assess_grammar(PROGRAM + driver(self.records, sorted(self.order)), self.records, self.prior)
        self.assertFalse(wrong["passed"])
        self.assertIsNone(wrong["error"])
        output = expected(self.records, self.prior)
        fake = HEADER + "    brefen 0\nçimen asmel() -> vøçabe:\n" + "".join(
            f"    zēloma({line})\n" for line in output.splitlines())
        result = assess_grammar(fake, self.records, self.prior)
        self.assertEqual(result["stdout"], output)
        self.assertFalse(result["passed"])

    def test_wrong_case_and_fixed_stem_rejected(self):
        wrong = PROGRAM.replace('ma object == (dative):', 'ma object == (genitive):')
        self.assertFalse(assess_grammar(wrong + driver(self.records, self.order), self.records, self.prior)["passed"])
        fixed = PROGRAM.replace("stem +", '"lich" +').replace("+ stem", '+ "lich"').replace("(stem):", '("lich"):')
        result = assess_grammar(fixed + driver(self.records, self.order), self.records, self.prior)
        self.assertEqual(result["stdout"], expected(self.records, self.prior))
        self.assertFalse(result["passed"])

    def test_fragment_mismatch_rejected(self):
        bad = deepcopy(self.records)
        bad["rows"][0][0] = 999
        with self.assertRaises(ValueError):
            expected(bad, self.prior)
