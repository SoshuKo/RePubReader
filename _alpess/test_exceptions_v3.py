from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from modules3 import execute_project

def run(body):
    return execute_project({"asmel.alp":"møpila asmel\nçimen asmel() -> pølvate32:\n"+body},"asmel.alp")

class ExceptionTests(unittest.TestCase):
    def test_sample(self):
        src=(ROOT/"alpess/v3/examples/exceptions/asmel.alp").read_text()
        r=execute_project({"asmel.alp":src},"asmel.alp")
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["stdout"],"例外\ncekt\n")
    def test_code_and_message(self):
        r=run('    vusnen:\n        fafaen viezoba(45,"例")\n    vatten viezoba -> toma:\n        zēloma(toma.gløke)\n        zēloma(toma.vel)\n    brefen 0\n')
        self.assertEqual(r["stdout"],"45\n例\n",r)
    def test_bad_type(self):
        r=run('    fafaen 1\n')
        self.assertEqual(r["error"]["code"],"0401",r)
    def test_cleanup_return(self):
        r=run('    vusnen:\n        brefen 0\n    cekt:\n        zēloma("cekt")\n')
        self.assertEqual(r["stdout"],"cekt\n",r)
        self.assertEqual(r["exitCode"],0,r)
    def test_cleanup_return_denied(self):
        r=run('    vusnen:\n        zēloma("例")\n    cekt:\n        brefen 0\n')
        self.assertEqual(r["error"]["code"],"0203",r)
    def test_cleanup_outer_break_denied(self):
        r=run('    firint jal:\n        vusnen:\n            zēloma("例")\n        cekt:\n            welten\n    brefen 0\n')
        self.assertEqual(r["error"]["code"],"0203",r)
    def test_cleanup_inner_break(self):
        r=run('    vusnen:\n        zēloma("例")\n    cekt:\n        firint jal:\n            welten\n    brefen 0\n')
        self.assertEqual(r["exitCode"],0,r)
    def test_suppressed(self):
        r=run('    vusnen:\n        fafaen viezoba("ganet")\n    cekt:\n        fafaen viezoba("swøt")\n')
        self.assertEqual(r["error"]["message"],"ganet",r)
        self.assertEqual(r["error"]["suppressed"],[{"gløke":4000,"vel":"swøt","depth":1}])
    def test_suppressed_field(self):
        r=run('    vusnen:\n        vusnen:\n            fafaen viezoba("ganet")\n        cekt:\n            fafaen viezoba("swøt")\n    vatten viezoba -> toma:\n        zēloma(gensen(toma.souj))\n        suç souj we toma.souj:\n            zēloma(souj.vel)\n    brefen 0\n')
        self.assertEqual(r["stdout"],"1\nswøt\n",r)
    def test_handler_throws(self):
        r=run('    vusnen:\n        fafaen viezoba("ganet")\n    vatten viezoba -> toma:\n        fafaen viezoba("swøt")\n    cekt:\n        zēloma("cekt")\n')
        self.assertEqual(r["error"]["message"],"swøt",r)
        self.assertEqual(r["stdout"],"cekt\n",r)
    def test_runtime_error(self):
        r=run('    jetanen ganet: pølvate = 9223372036854775807\n    vusnen:\n        ganet += 1\n    vatten viezoba -> toma:\n        zēloma(toma.gløke)\n    brefen 0\n')
        self.assertEqual(r["stdout"],"4003\n",r)
    def test_duplicate_handler(self):
        r=run('    vusnen:\n        fafaen viezoba("例")\n    vatten viezoba -> toma:\n        zēloma(toma.vel)\n    vatten viezoba -> vel:\n        zēloma(vel.vel)\n    brefen 0\n')
        self.assertEqual(r["error"]["code"],"0407",r)
    def test_fatal_budget(self):
        r=run('    vusnen:\n        firint jal:\n            sace ganet = 1\n    vatten viezoba -> toma:\n        zēloma("caught")\n    brefen 0\n')
        self.assertEqual(r["error"]["code"],"0802",r)
        self.assertEqual(r["stdout"],"")

    def test_error_value_without_throw(self):
        r=run('    sace toma = viezoba("例")\n    zēloma(toma.gløke)\n    zēloma(toma.vel)\n    brefen 0\n')
        self.assertEqual(r["stdout"],"4000\n例\n",r)
