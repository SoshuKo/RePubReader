from pathlib import Path
import sys
import unittest
import subprocess
import json
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"_alpess"),str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from host_example3 import SOURCE,CONTRACT,ADAPTERS,origin
from session3 import Session,SESSION_STEPS
from frontend import Diagnostic

class SessionTests(unittest.TestCase):
    def setUp(self):
        self.app=Session(SOURCE,CONTRACT,ADAPTERS)
    def tearDown(self):
        self.app.dispose()
    def snap(self):
        return self.app.snapshot()
    def op(self,serial,name="poplen"):
        return self.app.operate(origin(self.snap()),serial,name)
    def edit(self,serial,patch):
        return self.app.edit(origin(self.snap()),serial,patch)
    def test_multi_operations(self):
        self.op(1); self.op(2)
        r=self.op(3,"swøt")
        self.assertEqual(r["state"]["gensen"]["népta"],"1")
        self.assertEqual(r["revision"],3)
    def test_atomic_edit(self):
        with self.assertRaises(Diagnostic):
            self.edit(1,{"ema":"変更","gensen":"2"})
        self.assertEqual(self.snap()["state"]["ema"]["népta"],"例")
        self.assertEqual(self.snap()["revision"],0)
    def test_noop(self):
        self.assertEqual(self.edit(1,{"ema":"例"})["revision"],0)
    def test_change_coalescing(self):
        self.assertTrue(self.app.changes()["full"])
        self.op(1);self.edit(2,{"ema":"変更"});self.op(3)
        r=self.app.changes()
        self.assertEqual(set(r["changed"]),{"ema","gensen"})
        self.assertEqual(r["revision"],3)
        self.assertEqual(self.app.changes()["changed"],())
    def test_stale_and_replay(self):
        stamp=origin(self.snap());self.op(1)
        with self.assertRaises(Diagnostic):
            self.app.operate(stamp,2,"poplen")
        with self.assertRaises(Diagnostic):
            self.op(1)
    def test_cross_instance(self):
        other=Session(SOURCE,CONTRACT,ADAPTERS)
        try:
            with self.assertRaises(Diagnostic):
                self.app.operate(origin(other.snapshot()),1,"poplen")
        finally:
            other.dispose()
    def test_restart(self):
        self.op(1)
        stamp=origin(self.snap())
        r=self.app.restart()
        self.assertEqual(r["state"]["gensen"]["népta"],"1")
        self.assertEqual(r["remaining"],SESSION_STEPS-100000)
        with self.assertRaises(Diagnostic):
            self.app.operate(stamp,2,"poplen")
        self.assertTrue(self.app.changes()["full"])
        self.op(1)
    def test_snapshot_copy(self):
        s=self.snap();s["state"]["gensen"]["népta"]="999"
        self.assertEqual(self.snap()["state"]["gensen"]["népta"],"0")
    def test_overflow(self):
        app=Session(SOURCE,CONTRACT.replace("= 0","= 9223372036854775807"),ADAPTERS)
        try:
            with self.assertRaises(Diagnostic):
                app.operate(origin(app.snapshot()),1,"poplen")
            self.assertEqual(app.snapshot()["revision"],0)
            self.assertEqual(app.snapshot()["remaining"],SESSION_STEPS-100000)
        finally:
            app.dispose()
    def test_budget(self):
        for i in range(1,101):
            self.op(i)
        with self.assertRaises(Diagnostic):
            self.op(101)
        self.assertEqual(self.snap()["revision"],100)
        self.assertEqual(self.snap()["remaining"],0)
    def test_dispose(self):
        self.app.dispose()
        with self.assertRaises(Diagnostic):
            self.app.snapshot()
    def test_adapter_check(self):
        with self.assertRaises(Diagnostic):
            Session(SOURCE,CONTRACT,{**ADAPTERS,"swøt":{"function":"swøt","arguments":["ema"],"output":"gensen"}})
    def test_cli_host_example(self):
        r=subprocess.run([sys.executable,str(ROOT/"_alpess/host_example3.py")],capture_output=True,text=True,timeout=10)
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(json.loads(r.stdout)["state"]["gensen"]["népta"],"1")
