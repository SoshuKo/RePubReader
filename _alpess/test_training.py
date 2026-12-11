"""Regression checks for the public game exercises."""

from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "alpess/game/runtime"), str(ROOT / "alpess/playground/runtime")]
from training import DECISION_TEXT, assess
from interpreter import execute
from moko_mock import Consent, MokoMock, Resource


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

    def test_catalogue_uses_requested_order_and_changed_search_term(self):
        source = (
            "çimen locate(order: zømina[pølvate], notes: fēloma[pølvate, zēlipa], word: zēlipa) -> vøçabe:\n"
            "    suç number we order:\n"
            "        ma number we notes:\n"
            "            ma word we notes[number]:\n"
            "                zēloma(number)\n"
            "çimen asmel() -> vøçabe:\n"
            '    locate([31, 23, 49, 8, 17], {49: "外れ値・保留", 8: "再録に差し替え",'
            ' 31: "外れ値・保留（要確認）", 23: "規定内"}, "外れ値・保留")\n'
        )
        self.assertTrue(assess("catalogue", source)["passed"])
        fixed_word = assess("catalogue", source.replace("word we", '"外れ値・保留" we'))
        self.assertEqual(fixed_word["stdout"], "31\n49\n")
        self.assertFalse(fixed_word["passed"])
        wrong_order = assess("catalogue", source.replace("we order:", "we notes:"))
        self.assertEqual(wrong_order["stdout"], "49\n31\n")
        self.assertFalse(wrong_order["passed"])

    def test_archive_requires_permission_and_copies_original_text(self):
        source = (
            "nēen mēsle\n"
            "çimen archive(original: zēlipa, copy: zēlipa) -> vøçabe por [mēsle]:\n"
            "    smaxen mēsle.viplueen(original):\n"
            "        ma dēluca.dluçeben(text):\n"
            "            smaxen mēsle.swuzebien(copy, text):\n"
            "                ma dēluca.dluçeben(()):\n"
            "                    ()\n"
            "                ma dēluca.foxēten(error):\n"
            "                    zēloma(error.gløke)\n"
            "        ma dēluca.foxēten(error):\n"
            "            zēloma(error.gløke)\n"
            "çimen asmel() -> vøçabe por [mēsle]:\n"
            '    archive("records/decision.txt", "scratch/decision.txt")\n'
            '    smaxen mēsle.viplueen("scratch/decision.txt"):\n'
            "        ma dēluca.dluçeben(text):\n"
            "            zēloma(text)\n"
            "        ma dēluca.foxēten(error):\n"
            "            zēloma(error.gløke)\n"
        )
        self.assertEqual(assess("archive", source)["error"]["code"], "0506")
        self.assertEqual(assess("start", source, True)["error"]["code"], "0506")
        self.assertTrue(assess("archive", source, True)["passed"])
        missing = assess("archive", source.replace("records/decision.txt", "records/draft.txt"), True)
        self.assertEqual(missing["stdout"], "4011\n4011\n")
        self.assertFalse(missing["passed"])
        constant = DECISION_TEXT.replace("\n", r"\n")
        spoofed = assess("archive", source.replace("copy, text", f'copy, "{constant}"'), True)
        self.assertEqual(spoofed["stdout"], DECISION_TEXT + "\n")
        self.assertFalse(spoofed["passed"])

    def test_moko_requires_a_grant_consent_and_a_live_search(self):
        source = (
            "nēen moko\n"
            "çimen search(ben: moko.pémta, word: zēlipa) -> vøçabe por [moko]:\n"
            "    smaxen moko.sēnit(ben, word):\n"
            "        ma dēluca.dluçeben(records):\n"
            "            suç record we records:\n"
            "                zēloma(record.ema)\n"
            "        ma dēluca.foxēten(error):\n"
            "            zēloma(error.gløke)\n"
            "çimen asmel() -> vøçabe por [moko]:\n"
            "    smaxen moko.ciezen():\n"
            "        ma dēluca.dluçeben(ben):\n"
            '            search(ben, "録音")\n'
            "            moko.tacrēnen(ben)\n"
            "        ma dēluca.foxēten(error):\n"
            "            zēloma(error.gløke)\n"
        )
        self.assertEqual(assess("moko", source, search_consent=True)["error"]["code"], "0506")
        denied = assess("moko", source, allow_moko=True)
        self.assertEqual(denied["stdout"], "7002\n")
        self.assertFalse(denied["passed"])
        self.assertIsNotNone(assess("start", source, allow_moko=True, search_consent=True)["error"])
        self.assertTrue(assess("moko", source, allow_moko=True, search_consent=True)["passed"])
        spoof = source.replace("ben, word", 'ben, "録音"')
        spoofed = assess("moko", spoof, allow_moko=True, search_consent=True)
        self.assertEqual(spoofed["stdout"], "record-48\nrecord-49\n")
        self.assertFalse(spoofed["passed"])

    def test_moko_page_reads_require_a_live_session_and_a_registered_page(self):
        source = (
            "nēen moko\n"
            "çimen read(ben: moko.pémta, page: zēlipa) -> vøçabe por [moko]:\n"
            "    sace result: dēluca[moko.ceslørt, viezoba] = moko.sampo(ben, page)\n"
            "    smaxen result:\n"
            "        ma dēluca.dluçeben(record):\n"
            "            zēloma(record.vel)\n"
            "        ma dēluca.foxēten(error):\n"
            "            zēloma(error.gløke)\n"
            "çimen asmel() -> vøçabe por [moko]:\n"
            "    smaxen moko.ciezen():\n"
            "        ma dēluca.dluçeben(ben):\n"
            '            read(ben, "record")\n'
            '            read(ben, "elsewhere")\n'
            "            moko.tacrēnen(ben)\n"
            '            read(ben, "record")\n'
            "        ma dēluca.foxēten(error):\n"
            "            zēloma(error.gløke)\n"
        )
        host = MokoMock((Resource("record", "資料の本文"),), enabled=True, consent=Consent(sēnit=True))
        result = execute(source, moko_host=host, allow_moko=True)
        self.assertEqual(result, {"stdout": "資料の本文\n7011\n7001\n", "exitCode": 0, "error": None})
        wrong_type = source.replace("moko.sampo(ben, page)", "moko.sampo(page, page)")
        self.assertEqual(execute(wrong_type, moko_host=host, allow_moko=True)["error"]["code"], "0401")
