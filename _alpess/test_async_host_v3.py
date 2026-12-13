from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Event,Thread
from unittest.mock import patch
import sys,time,unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground"),str(ROOT/"_alpess")]
from network3 import Network,Route
from modules3 import execute_project
from session3 import Session
from frontend import Diagnostic
from host_example3 import SOURCE,CONTRACT,ADAPTERS,origin

def drain(app,ticket):
    deadline=time.monotonic()+5
    while time.monotonic()<deadline:
        r=app.poll(ticket)
        if r["status"] not in ("pending","cancelling"):
            return r
        time.sleep(.005)
    raise AssertionError("operation did not finish")

class SessionAsyncTests(unittest.TestCase):
    def setUp(self):
        self.app=Session(SOURCE,CONTRACT,ADAPTERS)
        self.addCleanup(self.app.dispose)
    def begin(self):
        return self.app.begin(origin(self.app.snapshot()),1,"poplen")
    def test_commit(self):
        r=self.begin()
        self.assertEqual(r["state"]["gensen"]["népta"],"0")
        self.assertTrue(r["pending"])
        r=drain(self.app,r["ticket"])
        self.assertEqual(r["status"],"committed")
        self.assertEqual(r["state"]["gensen"]["népta"],"1")
        self.assertEqual(r["revision"],1)
        self.assertFalse(r["pending"])
    def test_no_parallel_edits(self):
        r=self.begin()
        with self.assertRaises(Diagnostic):
            self.app.edit(origin(self.app.snapshot()),2,{"ema":"変更"})
        with self.assertRaises(Diagnostic):
            self.app.begin(origin(self.app.snapshot()),2,"poplen")
        drain(self.app,r["ticket"])
    def test_cancel_even_after_worker_completes(self):
        r=self.begin()
        self.app.cancel(r["ticket"])
        result=drain(self.app,r["ticket"])
        self.assertEqual(result["status"],"cancelled")
        self.assertEqual(result["state"]["gensen"]["népta"],"0")
        self.assertEqual(result["revision"],0)
    def test_restart_discards(self):
        r=self.begin()
        self.app.restart()
        result=drain(self.app,r["ticket"])
        self.assertEqual(result["status"],"cancelled")
        self.assertEqual(result["generation"],2)
        self.assertEqual(result["state"]["gensen"]["népta"],"0")
    def test_invalid_ticket(self):
        r=self.begin()
        with self.assertRaises(Diagnostic):
            self.app.poll("wrong")
        drain(self.app,r["ticket"])
        with self.assertRaises(Diagnostic):
            self.app.poll(r["ticket"])
    def test_failed_operation(self):
        app=Session(SOURCE,CONTRACT.replace("= 0","= 9223372036854775807"),ADAPTERS)
        self.addCleanup(app.dispose)
        r=app.begin(origin(app.snapshot()),1,"poplen")
        with self.assertRaises(Diagnostic):
            drain(app,r["ticket"])
        self.assertFalse(app.snapshot()["pending"])
        self.assertEqual(app.snapshot()["revision"],0)

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        self.server.started.set()
        # The other Alpess task signals that it ran while HTTP was waiting.
        ok=self.server.release.wait(2)
        body=b"OK" if ok else b"blocked"
        self.send_response(200)
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_POST(self):
        self.rfile.read(int(self.headers["Content-Length"]))
        self.do_GET()

class IOTests(unittest.TestCase):
    def setUp(self):
        self.server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
        self.server.started=Event()
        self.server.release=Event()
        thread=Thread(target=self.server.serve_forever,daemon=True)
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.addCleanup(self.server.release.set)
        self.net=Network({"zēden":Route("GET","http://127.0.0.1:"+str(self.server.server_port)+"/"),
                          "poplen":Route("POST","http://127.0.0.1:"+str(self.server.server_port)+"/")},
                         allow_loopback_http=True,timeout=5)
    def test_other_task_runs_during_http(self):
        source='''møpila asmel
nēen gløstuess
çefuna çimen poplen() -> zēlipa por [gløstuess]:
    smaxen gløstuess.gleklouxen("zēden"):
        ma dēluca.dluçeben(vel):
            brefen vel
        ma dēluca.foxēten(toma):
            brefen toma.vel
çefuna çimen swøt() -> pølvate:
    zēloma(42)
    brefen 1
çefuna çimen asmel() -> pølvate32 por [gløstuess]:
    sace souj = poplen()
    sace ganet = swøt()
    sace ema = nopen ganet
    zēloma(nopen souj)
    brefen 0
'''
        from async3 import AsyncInterpreter
        original=AsyncInterpreter.statement_async
        def signal(runtime,stmt,frame,depth):
            yield from original(runtime,stmt,frame,depth)
            if "42\n" in runtime.output:
                if not self.server.release.is_set():
                    self.assertTrue(self.server.started.wait(2))
                    self.server.release.set()
        with patch.object(AsyncInterpreter,"statement_async",signal):
            r=execute_project({"asmel.alp":source},"asmel.alp",network=self.net)
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["stdout"],"42\nOK\n")
        self.assertTrue(self.server.started.is_set())
    def test_cancel_inflight_post(self):
        source='''møpila zēden
nēen gløstuess
wēluba çefuna çimen poplen() -> zēlipa por [gløstuess]:
    smaxen gløstuess.zēden("poplen","投稿"):
        ma dēluca.dluçeben(vel):
            brefen vel
        ma dēluca.foxēten(toma):
            brefen toma.vel
'''
        contract='''møpila call
wēluba népta sace ema: zēlipa = ""
wēluba çimen zēden() -> vøçabe por [gløstuess] = zēden.poplen
'''
        app=Session(source,contract,{"zēden":{"function":"poplen","arguments":[],"output":"ema"}},network=self.net)
        self.addCleanup(app.dispose)
        r=app.begin(origin(app.snapshot()),1,"zēden")
        self.assertTrue(self.server.started.wait(2))
        app.cancel(r["ticket"])
        self.assertEqual(app.snapshot()["state"]["ema"]["népta"],"")
        self.server.release.set()
        result=drain(app,r["ticket"])
        self.assertEqual(result["status"],"cancelled")
        self.assertEqual(result["revision"],0)
        self.assertTrue(self.net.unknown_write)
        self.assertFalse(self.net.request("POST","poplen","再送").success)
