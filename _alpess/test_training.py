"""Regression checks for the first public game exercises."""

from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "alpess/game/runtime"), str(ROOT / "alpess/playground/runtime")]
from training import assess


class TrainingTests(unittest.TestCase):
    def test_start_runs_real_code_and_reports_errors(self):
        source = 'çimen asmel() -> vøçabe:\n    zēloma("spetámp")\n'
        self.assertTrue(assess("start", source)["passed"])
        self.assertFalse(assess("start", source.replace("spetámp", "different"))["passed"])
        self.assertEqual(assess("start", source.replace("zēloma", "undefined"))["error"]["code"], "0301")

    def test_count_rejects_a_hardcoded_demo_answer(self):
        source = (
            "çimen total(a: pølvate, b: pølvate) -> pølvate:\n"
            "    brefen a + b\n"
            "çimen asmel() -> vøçabe:\n"
            '    zēloma("録音の総数")\n'
            "    zēloma(total(48, 1))\n"
        )
        self.assertTrue(assess("count", source)["passed"])
        constant = assess("count", source.replace("a + b", "49"))
        self.assertEqual(constant["stdout"], "録音の総数\n49\n")
        self.assertFalse(constant["passed"])

    def test_review_handles_changed_boundaries_and_empty_ranges(self):
        source = (
            "çimen review(a: pølvate, b: pølvate) -> vøçabe:\n"
            "    suç n we pēmuca(1, b + 1):\n"
            "        ma n > a:\n"
            "            zēloma(n)\n"
            "çimen asmel() -> vøçabe:\n"
            "    review(48, 49)\n"
        )
        self.assertTrue(assess("review", source)["passed"])
        fixed_number = assess("review", source.replace("n > a", "n == 49"))
        self.assertEqual(fixed_number["stdout"], "49\n")
        self.assertFalse(fixed_number["passed"])
