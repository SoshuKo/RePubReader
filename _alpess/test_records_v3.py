"""Alpess record values and public row arrays."""
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from host3 import execute3
from modules3 import execute_project

SOURCE=(ROOT/"alpess/v3/examples/rows/zēden.alp").read_text()
CONTRACT=(ROOT/"alpess/v3/examples/rows/call.alp").read_text()
REQ=dict(mode="host",contract=CONTRACT,operation="zēden",function="poplen",
         arguments=["zēden_jubē"],output="zēden_jubē")
KEY="zēden_jubē"

class RecordTests(unittest.TestCase):
    def test_create_rows(self):
        r=execute3(SOURCE,req=REQ)
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["host"]["state"][KEY]["népta"],[{"ema":"1","vel":"投稿","smaxen_jal":True}])
        r=execute3(SOURCE,req={**REQ,**r["host"]})
        self.assertIsNone(r["error"],r)
        self.assertEqual([v["ema"] for v in r["host"]["state"][KEY]["népta"]],["1","2"])
        self.assertEqual(r["host"]["revision"],2)

    def test_private_field(self):
        self.assertIsNotNone(execute3(SOURCE.replace("wēluba sace vel:","sace vel:"),req=REQ)["error"])

    def test_private_type(self):
        self.assertIsNotNone(execute3(SOURCE.replace("wēluba rēvuma","rēvuma"),req=REQ)["error"])

    def test_readonly(self):
        self.assertIsNotNone(execute3(SOURCE,req={**REQ,"contract":CONTRACT.replace("népta sace","népta jetanen")})["error"])

    def test_bad_constructor(self):
        self.assertIsNotNone(execute3(SOURCE.replace('vel = "投稿"','vel = 1'),req=REQ)["error"])

    def test_duplicate_field(self):
        self.assertIsNotNone(execute3(SOURCE.replace("smaxen_jal = jal","ema = 1"),req=REQ)["error"])

    def test_wire_precision(self):
        r=execute3(SOURCE.replace("gensen(souj) + 1","9007199254740993"),req=REQ)
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["host"]["state"][KEY]["népta"][0]["ema"],"9007199254740993")

    def test_row_limit(self):
        r=execute3(SOURCE,req=REQ)
        self.assertIsNone(r["error"],r)
        state=r["host"]["state"]
        state[KEY]["népta"]*=512
        r=execute3(SOURCE,req={**REQ,"state":state,"revision":1})
        self.assertIsNotNone(r["error"])
        self.assertNotIn("host",r)

    def test_local_fields_and_named_order(self):
        source='''møpila asmel
rēvuma Souj:
    sace ema: pølvate
    sace vel: zēlipa
çimen asmel() -> pølvate32:
    sace ganet = Souj(vel = "例", ema = 42)
    zēloma(ganet.ema)
    zēloma(ganet.vel)
    brefen 0
'''
        r=execute_project({"asmel.alp":source},"asmel.alp")
        self.assertEqual(r["stdout"],"42\n例\n",r)

    def test_positional(self):
        r=execute3(SOURCE.replace('ema = gensen(souj) + 1, vel = "投稿", smaxen_jal = jal','gensen(souj) + 1, "投稿", jal'),req=REQ)
        self.assertIsNone(r["error"],r)

    def test_reordered_named(self):
        r=execute3(SOURCE.replace('ema = gensen(souj) + 1, vel = "投稿", smaxen_jal = jal','vel = "投稿", smaxen_jal = jal, ema = gensen(souj) + 1'),req=REQ)
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["host"]["state"][KEY]["népta"][0]["ema"],"1")

    def test_wrong_wire(self):
        r=execute3(SOURCE,req=REQ)
        self.assertIsNone(r["error"],r)
        state=r["host"]["state"]
        state[KEY]["népta"][0]["ema"]=1
        self.assertIsNotNone(execute3(SOURCE,req={**REQ,"state":state,"revision":1})["error"])
