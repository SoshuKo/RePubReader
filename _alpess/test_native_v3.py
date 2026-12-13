from pathlib import Path
import sys
import platform
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest

ROOT=Path(__file__).resolve().parents[1]
CLI=ROOT/"_alpess/løveta3.py"
@unittest.skipUnless(platform.system()=="Linux" and platform.machine()=="x86_64" and shutil.which("cc"),"requires Linux x86-64 and cc")
class NativeV3Tests(unittest.TestCase):
    def setUp(self):
        temp=TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root=Path(temp.name)
        self.source=self.root/"asmel.alp"
        self.output=self.root/"program"

    def cli(self,*args):
        return subprocess.run([sys.executable,str(CLI),str(self.source),"--root",str(self.root),*map(str,args)],
                              capture_output=True,text=True,timeout=40)
    def build(self,source):
        self.source.write_text(source,encoding="utf-8")
        r=self.cli("--native",self.output)
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(self.output.read_bytes()[:6],b"\x7fELF\x02\x01")
        self.assertEqual(int.from_bytes(self.output.read_bytes()[18:20],"little"),62)
        return subprocess.run([self.output],capture_output=True,text=True,timeout=5)
    def test_multi_module(self):
        folder=ROOT/"alpess/v3/examples/project"
        shutil.copy(folder/"sēlipa.alp",self.root)
        r=self.build((folder/"asmel.alp").read_text())
        self.assertEqual((r.returncode,r.stdout),(0,"42\n"),r.stderr)
    def test_record(self):
        r=self.build((ROOT/"alpess/v3/examples/native/asmel.alp").read_text())
        self.assertEqual((r.returncode,r.stdout),(0,"42\n投稿\n"),r.stderr)
    def test_named_order(self):
        r=self.build('''møpila asmel
rēvuma Souj:
    sace ema: pølvate
    sace vel: pølvate
çimen poplen(ganet: pølvate) -> pølvate:
    zēloma(ganet)
    brefen ganet
çimen asmel() -> pølvate32:
    sace ganet = Souj(vel = poplen(2), ema = poplen(1))
    zēloma(ganet.ema)
    zēloma(ganet.vel)
    brefen 0
''')
        self.assertEqual(r.stdout,"2\n1\n1\n2\n",r.stderr)
    def test_record_array(self):
        r=self.build('''møpila asmel
rēvuma Souj:
    sace ema: pølvate
çimen asmel() -> pølvate32:
    jetanen souj: zømina[Souj] = [Souj(1)]
    cafen(souj,Souj(2))
    suç ganet we souj:
        zēloma(ganet.ema)
    brefen 0
''')
        self.assertEqual(r.stdout,"1\n2\n",r.stderr)
    def test_object(self):
        self.source.write_text("møpila asmel\nçimen asmel() -> pølvate32:\n    brefen 0\n")
        r=self.cli("--object",self.output)
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(self.output.read_bytes()[16:18],b"\x01\x00")
    def test_unsupported_atomic(self):
        self.output.write_bytes(b"previous")
        for folder in ("async","exceptions"):
            self.source.write_text((ROOT/"alpess/v3/examples"/folder/"asmel.alp").read_text())
            r=self.cli("--native",self.output)
            self.assertNotEqual(r.returncode,0,r.stderr)
            self.assertEqual(self.output.read_bytes(),b"previous")
    def test_protect_source(self):
        src="møpila asmel\nçimen asmel() -> pølvate32:\n    brefen 0\n"
        self.source.write_text(src)
        r=self.cli("--native",self.source)
        self.assertNotEqual(r.returncode,0)
        self.assertEqual(self.source.read_text(),src)
