from pathlib import Path
import sys,time,unittest,subprocess,json
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"_alpess"),str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from application_example3 import SOURCE,CONTRACT,ADAPTERS,new,origin
from session3 import Session
from frontend import Diagnostic

class ApplicationTests(unittest.TestCase):
    def setUp(self):
        self.app=new()
        self.addCleanup(self.app.dispose)
    def edit(self,serial,value):
        return self.app.edit(origin(self.app.snapshot()),serial,{"ema":value})
    def op(self,serial):
        return self.app.operate(origin(self.app.snapshot()),serial,"zēden")
    def test_manifest(self):
        m=self.app.manifest()
        self.assertEqual(set(m["fields"]),{"gensen","zēden_jubē","ema"})
        self.assertEqual(set(m["fields"]["zēden_jubē"]["columns"]),{"ema","vel"})
        self.assertTrue(m["fields"]["ema"]["jetanen"])
        self.assertFalse(m["fields"]["gensen"]["jetanen"])
        self.assertEqual(m["operations"]["zēden"]["arguments"],[])
        self.assertEqual(set(m["operations"]["zēden"]["writes"]),set(m["fields"]))
        m["fields"].clear()
        m["operations"]["zēden"]["writes"].clear()
        self.assertEqual(len(self.app.manifest()["fields"]),3)
        self.assertEqual(len(self.app.manifest()["operations"]["zēden"]["writes"]),3)
    def test_atomic_updates(self):
        self.edit(1,"投稿")
        self.app.changes()
        r=self.op(2)
        self.assertEqual(r["revision"],2)
        self.assertEqual(set(r["changed"]),{"gensen","zēden_jubē","ema"})
        self.assertEqual(r["state"]["gensen"]["népta"],"1")
        self.assertEqual(r["state"]["zēden_jubē"]["népta"],[{"ema":"1","vel":"投稿"}])
        self.assertEqual(r["state"]["ema"]["népta"],"")
        self.assertEqual(self.app.changes()["revision"],2)
    def test_second_post(self):
        self.edit(1,"甲")
        self.op(2)
        self.edit(3,"乙")
        r=self.op(4)
        self.assertEqual(r["state"]["zēden_jubē"]["népta"],[{"ema":"1","vel":"甲"},{"ema":"2","vel":"乙"}])
    def test_overflow_atomic(self):
        app=Session(SOURCE,CONTRACT.replace("= 0","= 9223372036854775807"),ADAPTERS)
        self.addCleanup(app.dispose)
        r=app.edit(origin(app.snapshot()),1,{"ema":"保持"})
        with self.assertRaises(Diagnostic):
            app.operate(origin(r),2,"zēden")
        self.assertEqual(app.snapshot()["state"],r["state"])
        self.assertEqual(app.snapshot()["revision"],r["revision"])
    def test_wrong_mapping(self):
        for output in ({"gensen":"ema","souj":"zēden_jubē","ema":"gensen"},
                       {"gensen":"gensen","souj":"zēden_jubē"},
                       {"gensen":"gensen","souj":"zēden_jubē","ema":"unknown"}):
            with self.subTest(output=output),self.assertRaises(Diagnostic):
                Session(SOURCE,CONTRACT,{"zēden":{**ADAPTERS["zēden"],"output":output}})
    def test_private_return_field(self):
        source=SOURCE.replace("wēluba sace gensen:","sace gensen:")
        with self.assertRaises(Diagnostic):
            Session(source,CONTRACT,ADAPTERS)
    def test_readonly_rows(self):
        with self.assertRaises(Diagnostic):
            self.app.edit(origin(self.app.snapshot()),1,{"zēden_jubē":[]})
    def test_async_atomic(self):
        r=self.edit(1,"甲")
        p=self.app.begin(origin(r),2,"zēden")
        self.assertEqual(p["state"],r["state"])
        deadline=time.monotonic()+5
        while time.monotonic()<deadline:
            q=self.app.poll(p["ticket"])
            if q["status"]=="committed":
                self.assertEqual(set(q["changed"]),{"gensen","zēden_jubē","ema"})
                self.assertEqual(q["revision"],2)
                return
            time.sleep(.005)
        self.fail("operation did not finish")
    def test_application_script(self):
        r=subprocess.run([sys.executable,str(ROOT/"_alpess/application_example3.py")],
                         capture_output=True,text=True,timeout=10)
        self.assertEqual(r.returncode,0,r.stderr)
        manifest,state=map(json.loads,r.stdout.splitlines())
        self.assertEqual(state["state"]["gensen"]["népta"],"2")
        self.assertEqual(state["state"]["ema"]["népta"],"")
        self.assertEqual(len(state["state"]["zēden_jubē"]["népta"]),2)
