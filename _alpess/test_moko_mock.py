from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "alpess/game/runtime"))
from moko_mock import Consent, MokoMock, Resource, SessionHandle


class MokoMockTests(unittest.TestCase):
    def setUp(self):
        self.catalog = (
            Resource("welcome", "Alpess の入門資料", flidép="ALP-LS-210"),
            Resource("lesson", "Alpess の試験資料", "colden"),
            Resource("private", "Alpess の非表示資料", "zēsen"),
            Resource("denied", "Alpess の未許可資料", suden=False),
        )

    def test_session_lifecycle_and_default_denial(self):
        self.assertEqual(MokoMock().ciezen().error.gløke, 7002)
        host = MokoMock(self.catalog, enabled=True)
        handle = host.ciezen().value
        self.assertEqual(host.çumega(handle).value, Consent())
        self.assertEqual(host.sēnit(handle, "Alpess").error.gløke, 7002)
        self.assertEqual(host.sampo(handle, "welcome").error.gløke, 7002)
        self.assertIsNone(host.tacrēnen(handle).error)
        self.assertIsNone(host.tacrēnen(handle).error)
        self.assertEqual(host.çumega(handle).error.gløke, 7001)
        self.assertEqual(host.sēnit(SessionHandle(), "Alpess").error.gløke, 7001)

    def test_search_is_deterministic_and_honors_classification(self):
        host = MokoMock(self.catalog, enabled=True, consent=Consent(sēnit=True),
                        allowed_ids=("lesson", "private"))
        handle = host.ciezen().value
        expected = ("welcome", "lesson")
        for query in ("Alpess", "alpess"):
            self.assertEqual(tuple(item.ema for item in host.sēnit(handle, query).value), expected)
        self.assertEqual(host.sampo(handle, "lesson").value.dradluiebe, "colden")
        for key in ("private", "denied", "absent", "https://example.org/welcome"):
            self.assertEqual(host.sampo(handle, key).error.gløke, 7011)
        self.assertEqual(host.sēnit(handle, "該当なし").value, ())

    def test_host_revocation_is_scoped_to_the_session(self):
        host = MokoMock(self.catalog, enabled=True, consent=Consent(sēnit=True))
        first, second = host.ciezen().value, host.ciezen().value
        self.assertIsNotNone(host.sampo(first, "welcome").value)
        self.assertIsNone(host.set_search_consent(first, False).error)
        self.assertEqual(host.sampo(first, "welcome").error.gløke, 7002)
        self.assertEqual(host.sēnit(first, "Alpess").error.gløke, 7002)
        self.assertEqual(host.sampo(second, "welcome").value.ema, "welcome")
        self.assertEqual(host.sampo(second, "lesson").error.gløke, 7011)

    def test_empty_catalog_differs_from_unavailable_catalog(self):
        host = MokoMock(enabled=True, consent=Consent(sēnit=True))
        handle = host.ciezen().value
        self.assertEqual(host.sēnit(handle, "Alpess").error.gløke, 7011)
        self.assertEqual(host.sēnit(handle, " ").error.gløke, 7000)
        empty = MokoMock((), enabled=True, consent=Consent(sēnit=True))
        self.assertEqual(empty.sēnit(empty.ciezen().value, "Alpess").value, ())
