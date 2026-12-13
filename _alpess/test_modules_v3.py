"""Executable multi-file and host-link tests for Alpess 3.0."""
from pathlib import Path
import sys
import unittest
import subprocess
ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from modules3 import execute_project
from host3 import execute3
APP = "møpila asmel\nnēen sēlipa sem zēden\nçimen asmel() -> pølvate32:\n    zēloma(zēden.poplen(21))\n    brefen 0\n"
LIB = "møpila sēlipa\nçimen ganet(souj: pølvate) -> pølvate:\n    brefen souj * 2\nwēluba çimen poplen(souj: pølvate) -> pølvate:\n    brefen ganet(souj)\n"

class ProjectTests(unittest.TestCase):
    def execute(self, app=APP, lib=LIB, **extra):
        return execute_project({"asmel.alp":app,"sēlipa.alp":lib,**extra},"asmel.alp")
    def bad(self, result, code):
        self.assertIsNotNone(result["error"], result)
        self.assertEqual(result["error"]["code"],code,result)

    def test_namespace(self):
        r=self.execute()
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["stdout"],"42\n")

    def test_member_import(self):
        r=self.execute(APP.replace("nēen sēlipa sem zēden","nēen poplen aw sēlipa sem vomen").replace("zēden.poplen(","vomen("))
        self.assertEqual(r["stdout"],"42\n",r)

    def test_private(self):
        self.bad(self.execute(APP.replace("zēden.poplen(","zēden.ganet(")),"0303")

    def test_private_member(self):
        self.bad(self.execute(APP.replace("nēen sēlipa sem zēden","nēen ganet aw sēlipa sem zēden")),"0303")

    def test_missing(self):
        self.bad(execute_project({"asmel.alp":APP},"asmel.alp"),"0301")

    def test_cycle(self):
        self.bad(self.execute(lib=LIB.replace("møpila sēlipa","møpila sēlipa\nnēen asmel sem kan")),"0304")

    def test_bad_name(self):
        self.bad(self.execute(lib=LIB.replace("møpila sēlipa","møpila ganet")),"0301")

    def test_wrong_type(self):
        r=self.execute(APP.replace("poplen(21)",'poplen("21")'))
        self.bad(r,"0401")
        self.assertEqual(r["error"]["file"],"asmel.alp")

    def test_local_same_name(self):
        r=self.execute(APP.replace("çimen asmel()", "çimen ganet(souj: pølvate) -> pølvate:\n    brefen 7\nçimen asmel()").replace("zēden.poplen(21)","zēden.poplen(ganet(0))"))
        self.assertEqual(r["stdout"],"14\n",r)

    def test_nested_module(self):
        r=execute_project({"asmel.alp":APP.replace("nēen sēlipa","nēen kan.sēlipa"),
                           "kan/sēlipa.alp":LIB},"asmel.alp")
        self.assertEqual(r["stdout"],"42\n",r)

    def test_traversal(self):
        self.bad(execute_project({"asmel.alp":APP,"../sēlipa.alp":LIB},"asmel.alp"),"0401")

    def test_rights(self):
        self.bad(self.execute(lib=LIB.replace("-> pølvate:\n    brefen ganet(souj)","-> pølvate por [mēsle]:\n    brefen ganet(souj)")),"0506")

    def test_browser_request(self):
        r=execute3(APP,req={"mode":"normal","entry":"asmel.alp","modules":{"sēlipa.alp":LIB}})
        self.assertEqual(r["stdout"],"42\n",r)

    def test_host_import(self):
        source="møpila zēden\nnēen sēlipa\nwēluba çimen poplen(ganet: pølvate) -> pølvate:\n    brefen sēlipa.poplen(ganet)\n"
        contract="møpila call\nwēluba népta sace gensen: pølvate = 21\nwēluba çimen zēden() -> vøçabe = zēden.call\n"
        req=dict(mode="host",entry="zēden.alp",modules={"sēlipa.alp":LIB},contract=contract,
                 operation="zēden",function="poplen",arguments=["gensen"],output="gensen")
        r=execute3(source,req=req)
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["host"]["state"]["gensen"]["népta"],"42")

    def test_cli(self):
        folder=ROOT/"alpess/v3/examples/project"
        r=subprocess.run([sys.executable,str(ROOT/"_alpess/løveta3.py"),str(folder/"asmel.alp"),
                          "--root",str(folder)],capture_output=True,text=True,timeout=10)
        self.assertEqual((r.returncode,r.stdout),(0,"42\n"),r.stderr)
