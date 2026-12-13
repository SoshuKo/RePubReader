from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from modules3 import execute_project
from host3 import execute3

SAMPLE=(ROOT/"alpess/v3/examples/async/asmel.alp").read_text()
def run(source):
    return execute_project({"asmel.alp":source},"asmel.alp")

class AsyncTests(unittest.TestCase):
    def test_await(self):
        r=run(SAMPLE)
        self.assertEqual(r["stdout"],"42\n",r)
        self.assertIsNone(r["error"],r)
    def test_repeated_await(self):
        r=run(SAMPLE.replace("    zēloma(ganet)","    zēloma(ganet)\n    zēloma(nopen souj)"))
        self.assertEqual(r["stdout"],"42\n42\n",r)
    def test_fifo(self):
        source='''møpila asmel
çefuna çimen poplen(ganet: pølvate) -> pølvate:
    zēloma(ganet)
    brefen ganet
çefuna çimen asmel() -> pølvate32:
    sace souj = poplen(1)
    sace ganet = poplen(2)
    zēloma(3)
    zēloma(nopen ganet)
    zēloma(nopen souj)
    brefen 0
'''
        r=run(source)
        self.assertEqual(r["stdout"],"3\n1\n2\n2\n1\n",r)
    def test_cancel_before_run(self):
        source='''møpila asmel
nēen carfe
çefuna çimen poplen() -> pølvate:
    zēloma(42)
    brefen 42
çefuna çimen asmel() -> pølvate32:
    sace souj = poplen()
    carfe.welten(souj)
    sace ganet = nopen souj
    brefen 0
'''
        r=run(source)
        self.assertEqual(r["error"]["code"],"4009",r)
        self.assertEqual(r["stdout"],"")
    def test_cleanup_waiting_cancel(self):
        source='''møpila asmel
nēen carfe
çefuna çimen swøt() -> pølvate:
    brefen 1
çefuna çimen poplen() -> pølvate:
    vusnen:
        sace souj = swøt()
        brefen nopen souj
    cekt:
        zēloma("cekt")
çefuna çimen asmel() -> pølvate32:
    sace souj = poplen()
    sace ganet = swøt()
    sace ema = nopen ganet
    carfe.welten(souj)
    sace vel = nopen souj
    brefen 0
'''
        r=run(source)
        self.assertEqual(r["error"]["code"],"4009",r)
        self.assertEqual(r["stdout"],"cekt\n",r)
    def test_sync_await_rejected(self):
        r=run(SAMPLE.replace("çefuna çimen asmel","çimen asmel"))
        self.assertEqual(r["error"]["code"],"0203",r)
    def test_task_type(self):
        r=run(SAMPLE.replace("støfena[pølvate]","støfena[zēlipa]"))
        self.assertEqual(r["error"]["code"],"0401",r)
    def test_await_wrong_type(self):
        r=run(SAMPLE.replace("nopen souj","nopen 5"))
        self.assertEqual(r["error"]["code"],"0401",r)
    def test_exit_cancels_pending(self):
        r=run(SAMPLE.replace("    sace ganet = nopen souj\n    zēloma(ganet)\n",""))
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["stdout"],"")
    def test_cross_module(self):
        lib="møpila sēlipa\nwēluba çefuna çimen poplen(ganet: pølvate) -> pølvate:\n    brefen ganet * 2\n"
        app="møpila asmel\nnēen sēlipa\nçefuna çimen asmel() -> pølvate32:\n    zēloma(nopen sēlipa.poplen(21))\n    brefen 0\n"
        r=execute_project({"asmel.alp":app,"sēlipa.alp":lib},"asmel.alp")
        self.assertEqual(r["stdout"],"42\n",r)
    def test_host_async(self):
        source="møpila zēden\nwēluba çefuna çimen poplen(ganet: pølvate) -> pølvate:\n    brefen ganet + 1\n"
        contract="møpila call\nwēluba népta sace gensen: pølvate = 41\nwēluba çimen zēden() -> vøçabe = zēden.poplen\n"
        r=execute3(source,req=dict(mode="host",contract=contract,operation="zēden",function="poplen",
                                  arguments=["gensen"],output="gensen"))
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["host"]["state"]["gensen"]["népta"],"42")
    def test_unobserved_error(self):
        source='''møpila asmel
çefuna çimen poplen(ganet: pølvate) -> pølvate:
    brefen ganet + 1
çefuna çimen swøt() -> pølvate:
    brefen 1
çefuna çimen asmel() -> pølvate32:
    sace souj = poplen(9223372036854775807)
    sace ganet = swøt()
    sace ema = nopen ganet
    brefen 0
'''
        r=run(source)
        self.assertEqual(r["error"]["code"],"4003",r)
        self.assertIn("未待機",r["error"]["message"])
