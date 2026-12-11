"""Regression checks for REK-04 using the shared Alpess runtime."""
import copy
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "alpess/game/runtime"), str(ROOT / "alpess/playground/runtime")]
from reka import assess_reka, unpack

HEADER = (
    "çimen restore(order: zømina[pølvate], retained: fēloma[pølvate, pølvate], "
    "excluded: fēloma[pølvate, pølvate]) -> vøçabe:\n"
)
# Exercise the language and grader with generated input, not a fixed answer string.
PROGRAM = HEADER + (
    "    suç number we order:\n"
    "        jetanen fragment = -1\n"
    "        ma number we retained:\n"
    "            fragment = retained[number]\n"
    "        ma number we excluded:\n"
    "            fragment = excluded[number]\n"
    "        zēloma(fragment)\n"
)


def driver(records):
    order, retained, excluded = unpack(records)
    def literal(values):
        return "{" + ", ".join(f"{k}: {v}" for k, v in values.items()) + "}"
    return (
        "çimen asmel() -> vøçabe:\n"
        f"    sace order = {list(order)}\n"
        f"    sace retained = {literal(retained)}\n"
        f"    sace excluded = {literal(excluded)}\n"
        "    restore(order, retained, excluded)\n"
    )


class RekaTests(unittest.TestCase):
    def setUp(self):
        self.records = json.loads((ROOT / "alpess/game/archive/reka/records.json").read_text(encoding="utf-8"))
        self.synthetic = {
            "order": [15, 7, 2, 91],
            "retained": [[7, 22, "a"], [91, 13, "b"]],
            "excluded": [[2, 22, "c"], [15, 48, "d"]],
        }

    def test_published_register_is_complete_and_disjoint(self):
        order, retained, excluded = unpack(self.records)
        self.assertEqual(len(order), 8)
        self.assertEqual(set(order), set(retained) | set(excluded))
        self.assertFalse(set(retained) & set(excluded))
        self.assertEqual(len({row[2] for key in ("retained", "excluded") for row in self.records[key]}), 8)

    def test_real_alpess_with_synthetic_and_published_register(self):
        for records in (self.synthetic, self.records):
            with self.subTest(records=records["order"]):
                result = assess_reka(PROGRAM + driver(records), records)
                self.assertTrue(result["passed"], result)

    def test_ignoring_excluded_records_fails(self):
        wrong = PROGRAM.replace("            fragment = excluded[number]", "            ()")
        result = assess_reka(wrong + driver(self.synthetic), self.synthetic)
        self.assertIsNone(result["error"])
        self.assertFalse(result["passed"])

    def test_hardcoded_stdout_does_not_pass(self):
        stub = HEADER + "    ()\n"
        hardcoded = "çimen asmel() -> vøçabe:\n" + "".join(
            f"    zēloma({value})\n" for value in (48, 22, 22, 13)
        )
        result = assess_reka(stub + hardcoded, self.synthetic)
        self.assertEqual(result["stdout"], "48\n22\n22\n13\n")
        self.assertFalse(result["passed"])

    def test_malformed_register_is_rejected(self):
        for field, value in (("order", [15, 7, 2, 2]), ("excluded", [[7, 4, "x"], [15, 48, "d"]])):
            invalid = copy.deepcopy(self.synthetic)
            invalid[field] = value
            with self.assertRaises(ValueError):
                unpack(invalid)


if __name__ == "__main__":
    unittest.main()
