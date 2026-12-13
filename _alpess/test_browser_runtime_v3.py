"""Compatibility tests for Alpess 3.0's shared 2.1 runtime."""
from pathlib import Path
import sys
import unittest
ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/"alpess/playground/runtime"), str(ROOT/"alpess/v3/playground")]
from interpreter import execute
from host3 import execute3

class Version3Tests(unittest.TestCase):
    def test_all_existing_examples(self):
        fixture = (ROOT/"alpess/examples/welcome.txt").read_text()
        for p in (ROOT/"alpess/examples").glob("*.alp"):
            with self.subTest(p=p.name):
                source = p.read_text()
                grants = p.name == "files.alp"
                result = execute3(source, grants, fixture)
                self.assertEqual(result, execute(source, grants, fixture))
                self.assertIsNone(result["error"])

    def test_existing_diagnostics(self):
        for source in ['çimen asmel() -> pølvate32:\n    brefen "ē"\n',
                       'çimen asmel() -> vøçabe:\n    firint jal:\n        naken\n']:
            self.assertEqual(execute3(source), execute(source))

    def test_module_entry(self):
        source = "møpila zēden\n\nwēluba çimen asmel() -> pølvate32:\n    zēloma(42)\n    brefen 0\n"
        self.assertEqual(execute3(source)["stdout"], "42\n")

    def test_host_loop(self):
        source = (ROOT/"alpess/v3/examples/poplen/zēden.alp").read_text()
        contract = (ROOT/"alpess/v3/examples/call.alp").read_text()
        req = dict(mode="host", contract=contract, operation="zēden", function="poplen",
                   arguments=["gensen"], output="gensen")
        r = execute3(source, req=req)
        self.assertIsNone(r["error"], r)
        self.assertEqual(r["host"]["state"]["gensen"]["népta"], "500")
        req.update(r["host"])
        r = execute3(source, req=req)
        self.assertIsNone(r["error"], r)
        self.assertEqual(r["host"]["state"]["gensen"]["népta"], "600")
        self.assertEqual(r["host"]["revision"], 2)
        req.update(r["host"])
        self.assertIsNotNone(execute3(source.replace("wēluba çimen","çimen"), req=req)["error"])
        self.assertIsNotNone(execute3(source, req=dict(req, arguments=["ema"]))["error"])
        self.assertIsNotNone(execute3(source, req=dict(req, mode="edit", edits={"gensen":"1"}))["error"])
        r = execute3(source, req=dict(req, mode="edit", edits={"ema":"新しい名前"}))
        self.assertIsNone(r["error"], r)
        self.assertEqual(r["host"]["state"]["ema"]["népta"],"新しい名前")

    def test_host_multiple_arguments_and_return(self):
        source = '''møpila zēden
wēluba çimen poplen(ganet: pølvate, swøt: pølvate) -> pølvate:
    ma ganet > swøt:
        brefen ganet - swøt
    nela:
        brefen ganet + swøt
'''
        contract = '''møpila call
wēluba népta sace gensen: pølvate = 9007199254740993
wēluba népta jetanen souj: pølvate = 3
wēluba çimen zēden() -> vøçabe = zēden.call
'''
        req = dict(mode="host", contract=contract, operation="zēden", function="poplen",
                   arguments=["gensen","souj"], output="gensen")
        r = execute3(source, req=req)
        self.assertIsNone(r["error"], r)
        self.assertEqual(r["host"]["state"]["gensen"]["népta"], "9007199254740990")
        self.assertIsNotNone(execute3(source, req=dict(req, mode="edit",
                         edits='{"souj":"2","souj":"3"}'))["error"])

    def test_host_direct_unit(self):
        source = "møpila zēden\nwēluba çimen call() -> vøçabe:\n    zēloma(42)\n"
        contract = "møpila call\nwēluba çimen zēden() -> vøçabe = zēden.call\n"
        r = execute3(source, req=dict(mode="host", contract=contract, operation="zēden",
                    function="", arguments=[], output=""))
        self.assertIsNone(r["error"], r)
        self.assertEqual(r["stdout"], "42\n")

    def test_host_overflow(self):
        source = "møpila zēden\nwēluba çimen poplen(ganet: pølvate) -> pølvate:\n    brefen ganet + 1\n"
        contract = "møpila call\nwēluba népta sace gensen: pølvate = 9223372036854775807\nwēluba çimen zēden() -> vøçabe = zēden.call\n"
        r = execute3(source, req=dict(mode="host", contract=contract, operation="zēden",
                    function="poplen", arguments=["gensen"], output="gensen"))
        self.assertIsNotNone(r["error"])
        self.assertEqual(r["error"]["phase"], "runtime")
        self.assertNotIn("host",r)
