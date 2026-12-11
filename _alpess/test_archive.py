"""Exercise the first archive puzzle using the published dictionary and real Alpess code."""

import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "alpess/game/runtime"), str(ROOT / "alpess/playground/runtime")]
from archive import assess_index


class ArchiveTests(unittest.TestCase):
    def test_index_uses_dictionary_classifications_and_calls_player_function(self):
        exercise = json.loads((ROOT / "alpess/game/archive/exercise.json").read_text())
        data = ROOT / "languages/dictionary/data"
        catalog = json.loads((data / "catalog.json").read_text())
        ardia = next(language for language in catalog if language["id"] == "aldia")
        dictionary = [row for name in ardia["files"] for row in json.loads((data / name).read_text())]
        sample = exercise["sample"]
        codes = exercise["codes"]
        meanings = {row[0]: row[1] for row in dictionary}
        numbers = {word: codes.get(meanings[word], 0) for word in sample}
        self.assertEqual(set(numbers.values()), {0, *codes.values()})
        self.assertGreater(len(sample), len(numbers))
        cases = "".join(f'    ma word == "{word}":\n        brefen {number}\n'
                        for word, number in numbers.items() if number)
        header = "çimen classify(word: zēlipa) -> pølvate:\n"
        stub = header + "    brefen 0\n"
        solution = header + cases + "    brefen 0\n"
        driver = (
            "çimen asmel() -> vøçabe:\n"
            f"    sace words = {json.dumps(sample, ensure_ascii=False)}\n"
            "    suç word we words:\n"
            "        zēloma(classify(word))\n"
        )
        correct = assess_index(solution + driver, exercise, dictionary)
        self.assertTrue(correct["passed"])
        self.assertFalse(assess_index(stub + driver, exercise, dictionary)["passed"])
        self.assertFalse(assess_index(solution + driver, exercise, [])["passed"])
        ambiguous = dictionary + [[sample[0], "別の語義"]]
        self.assertFalse(assess_index(solution + driver, exercise, ambiguous)["passed"])
        hardcoded = "çimen asmel() -> vøçabe:\n" + "".join(f"    zēloma({numbers[word]})\n" for word in sample)
        spoofed = assess_index(stub + hardcoded, exercise, dictionary)
        self.assertEqual(spoofed["stdout"], correct["stdout"])
        self.assertFalse(spoofed["passed"])
