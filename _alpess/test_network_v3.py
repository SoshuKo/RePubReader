from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from network3 import Network,Route
from modules3 import execute_project
from session3 import Session
from frontend import Diagnostic

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,status,body,headers=()):
        self.send_response(status)
        self.send_header("Content-Length",str(len(body)))
        for k,v in headers: self.send_header(k,v)
        self.end_headers()
        try: self.wfile.write(body)
        except (BrokenPipeError,ConnectionResetError): pass
    def do_GET(self):
        self.server.calls+=1
        if self.path=="/redirect":
            self.reply(302,b"",[("Location","/ok")])
        elif self.path=="/big":
            self.reply(200,b"x"*65537)
        elif self.path=="/bad":
            self.reply(200,b"\xff")
        else:
            self.reply(200,"例".encode())
    def do_POST(self):
        self.server.calls+=1
        body=self.rfile.read(int(self.headers["Content-Length"]))
        self.server.posts.append(body)
        self.reply(500 if self.path=="/fail" else 200,b"OK")

SOURCE=(ROOT/"alpess/v3/examples/network/asmel.alp").read_text()
class NetworkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
        cls.server.calls=0
        cls.server.posts=[]
        cls.thread=Thread(target=cls.server.serve_forever,daemon=True)
        cls.thread.start()
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(2)
    def network(self):
        base="http://127.0.0.1:"+str(self.server.server_port)
        return Network({"zēden":Route("GET",base+"/ok"),
                        "kan":Route("GET",base+"/redirect"),
                        "ganet":Route("GET",base+"/big"),
                        "souj":Route("GET",base+"/bad"),
                        "poplen":Route("POST",base+"/ok"),
                        "swøt":Route("POST",base+"/fail")},allow_loopback_http=True)
    def run_source(self,source=SOURCE,net=None):
        return execute_project({"asmel.alp":source},"asmel.alp",network=net)
    def test_get_language(self):
        r=self.run_source(net=self.network())
        self.assertIsNone(r["error"],r)
        self.assertEqual(r["stdout"],"例\n")
    def test_post_language(self):
        r=self.run_source(SOURCE.replace('gløstuess.gleklouxen("zēden")','gløstuess.zēden("poplen","投稿")'),self.network())
        self.assertEqual(r["stdout"],"OK\n",r)
        self.assertEqual(self.server.posts[-1],"投稿".encode())
    def test_no_grant(self):
        before=self.server.calls
        r=self.run_source()
        self.assertEqual(r["error"]["code"],"0506",r)
        self.assertEqual(self.server.calls,before)
    def test_no_declaration(self):
        r=self.run_source(SOURCE.replace(" por [gløstuess]",""),self.network())
        self.assertEqual(r["error"]["code"],"0506",r)
    def test_no_import(self):
        r=self.run_source(SOURCE.replace("nēen gløstuess\n",""),self.network())
        self.assertEqual(r["error"]["code"],"0301",r)
    def test_unknown_route(self):
        before=self.server.calls
        r=self.run_source(SOURCE.replace('"zēden"','"http://127.0.0.1/"'),self.network())
        self.assertEqual(r["exitCode"],1,r)
        self.assertEqual(self.server.calls,before)
    def test_wrong_method(self):
        self.assertFalse(self.network().request("POST","zēden","x").success)
    def test_redirect(self):
        before=self.server.calls
        self.assertFalse(self.network().request("GET","kan").success)
        self.assertEqual(self.server.calls,before+1)
    def test_response_bounds(self):
        net=self.network()
        self.assertFalse(net.request("GET","ganet").success)
        self.assertFalse(net.request("GET","souj").success)
        self.assertFalse(net.request("POST","poplen","x"*65537).success)
    def test_unknown_write(self):
        net=self.network()
        before=self.server.calls
        self.assertFalse(net.request("POST","swøt","x").success)
        self.assertTrue(net.unknown_write)
        self.assertFalse(net.request("POST","poplen","x").success)
        self.assertEqual(self.server.calls,before+1)
        self.assertTrue(net.request("GET","zēden").success)
    def test_revoke(self):
        net=self.network()
        net.revoke()
        self.assertEqual(net.request("GET","zēden").payload.gløke,4008)
    def test_config(self):
        for url in ("http://example.com","https://x:y@example.com","https://example.com/#x"):
            with self.subTest(url=url),self.assertRaises(ValueError):
                Network({"zēden":Route("GET",url)})
    def test_session(self):
        src='''møpila zēden
nēen gløstuess
wēluba çimen poplen() -> zēlipa por [gløstuess]:
    smaxen gløstuess.gleklouxen("zēden"):
        ma dēluca.dluçeben(vel):
            brefen vel
        ma dēluca.foxēten(toma):
            brefen toma.vel
'''
        contract='''møpila call
wēluba népta sace ema: zēlipa = ""
wēluba çimen zēden() -> vøçabe por [gløstuess] = zēden.poplen
'''
        adapters={"zēden":{"function":"poplen","arguments":[],"output":"ema"}}
        with self.assertRaises(Diagnostic):
            Session(src,contract,adapters)
        net=self.network()
        app=Session(src,contract,adapters,network=net)
        snap=app.snapshot()
        stamp={k:snap[k] for k in ("identity","generation","revision")}
        r=app.operate(stamp,1,"zēden")
        self.assertEqual(r["state"]["ema"]["népta"],"例")
        app.revoke_network()
        self.assertFalse(net.request("GET","zēden").success)
        app.dispose()
