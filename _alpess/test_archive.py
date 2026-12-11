"""Exercise the first archive puzzle using the published dictionary and real Alpess code."""

import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "alpess/game/runtime"), str(ROOT / "alpess/playground/runtime")]
from archive import assess_chronology, assess_index, assess_numerals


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

    def test_chronology_checks_full_date_and_the_two_distinct_intervals(self):
        records = {
            "persecution": {"date": [1234, 8, 9]},
            "republic": {"date": [1235]},
            "defeat": {"date": [1238]},
            "independence": {"date": [1300]},
        }
        source = (
            "çimen year_gap(earlier: pølvate, later: pølvate) -> pølvate:\n"
            "    brefen later - earlier\n"
            "çimen asmel() -> vøçabe:\n"
            "    sace seizure = [1234, 8, 9]\n"
            "    zēloma(seizure[0] * 10000 + seizure[1] * 100 + seizure[2])\n"
            "    zēloma(year_gap(1235, 1300))\n"
            "    zēloma(year_gap(1238, 1300))\n"
        )
        correct = assess_chronology(source, records)
        self.assertTrue(correct["passed"])
        self.assertEqual(correct["stdout"], "12340809\n65\n62\n")
        wrong_date = assess_chronology(source.replace("1234, 8, 9", "1234, 9, 8"), records)
        self.assertIn("1行目", wrong_date["feedback"])
        wrong_interval = assess_chronology(source.replace("year_gap(1235,", "year_gap(1238,"), records)
        self.assertIn("2行目", wrong_interval["feedback"])
        hardcoded = source.replace("later - earlier", "0").replace("year_gap(1235, 1300)", "65").replace(
            "year_gap(1238, 1300)", "62"
        )
        self.assertFalse(assess_chronology(hardcoded, records)["passed"])

    def test_numerals_checks_excerpt_then_transcribes_full_and_changed_inputs(self):
        records = json.loads((ROOT / "alpess/game/archive/numerals/records.json").read_text())
        data = ROOT / "languages/dictionary/data"
        catalog = {item["id"]: item for item in json.loads((data / "catalog.json").read_text())}
        dictionaries = {
            group["id"]: [row for name in catalog[group["id"]]["files"]
                          for row in json.loads((data / name).read_text())]
            for group in records["groups"]
        }
        excerpt = [word for group in records["groups"] for word in group["forms"][:records["excerptSize"]]]
        words = {word for group in records["groups"] for word in group["forms"]}
        readings = {
            row[0]: int(row[1]) for rows in dictionaries.values() for row in rows
            if row[0] in words and row[5] == "数詞" and row[1].isdigit()
        }
        decoder = (
            "çimen decode(word: zēlipa) -> pølvate:\n"
            + "".join(f'    ma word == "{word}":\n        brefen {readings[word]}\n' for word in sorted(words))
            + "    brefen -1\n"
        )
        preview = (
            "çimen asmel() -> vøçabe:\n"
            f"    sace excerpt = {json.dumps(excerpt, ensure_ascii=False)}\n"
            "    suç word we excerpt:\n"
            "        zēloma(decode(word))\n"
        )
        transcript = (
            "çimen transcribe(words: zømina[zēlipa]) -> vøçabe:\n"
            "    suç word we words:\n"
            "        zēloma(decode(word))\n"
        )
        self.assertTrue(assess_numerals(decoder + preview, records, dictionaries)["passed"])
        self.assertFalse(assess_numerals(decoder + preview, records, dictionaries, bulk=True)["passed"])
        result = assess_numerals(decoder + transcript + preview, records, dictionaries, bulk=True)
        self.assertTrue(result["passed"])
        self.assertEqual(len(result["stdout"].splitlines()), records["batchSize"])
        fails_to_use_input = transcript.replace("we words:", f"we {json.dumps(excerpt, ensure_ascii=False)}:")
        self.assertFalse(assess_numerals(decoder + fails_to_use_input + preview, records, dictionaries, bulk=True)["passed"])
