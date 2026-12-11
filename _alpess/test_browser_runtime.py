"""Check interpreter parity without downloading browser dependencies."""

from pathlib import Path
import platform
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parent
RUNTIME = ROOT.parent / "alpess/playground/runtime"
sys.path.insert(0, str(RUNTIME))
from interpreter import execute


class BrowserRuntimeTests(unittest.TestCase):
    @unittest.skipUnless(platform.system() == "Linux" and platform.machine() == "x86_64"
                         and shutil.which("cc"), "requires Linux x86-64 and cc")
    def test_all_samples_match_native_output_and_exit_status(self):
        examples = ROOT / "examples"
        fixture = examples / "welcome.txt"
        with TemporaryDirectory() as temp:
            for source in sorted(examples.glob("*.alp")):
                with self.subTest(sample=source.name):
                    allow_files = source.name == "files.alp"
                    options = ["--por", "mēsle", "--fixture", f"lesson/welcome.txt={fixture}"] if allow_files else []
                    program = Path(temp) / "program"
                    subprocess.run([ROOT / "løveta", "çimen", source, "--ça", program, *options],
                                   check=True, capture_output=True)
                    native = subprocess.run([program], capture_output=True, timeout=5)
                    browser = execute(source.read_text(encoding="utf-8"), allow_files,
                                      fixture.read_text(encoding="utf-8"))
                    self.assertEqual(
                        browser, {"stdout": native.stdout.decode(), "exitCode": native.returncode, "error": None}
                    )

    def test_execution_limit_and_diagnostic_positions(self):
        runaway = execute("çimen asmel() -> vøçabe:\n    firint jal:\n        naken\n")
        self.assertEqual((runaway["error"]["code"], runaway["error"]["phase"]), ("0802", "runtime"))
        invalid = execute('çimen asmel() -> pølvate32:\n    brefen "ē"\n')
        error = invalid["error"]
        self.assertEqual((error["code"], error["phase"], error["line"], error["column"]),
                         ("0401", "compile", 2, 12))

    def test_output_limit_preserves_prior_output(self):
        result = execute('çimen asmel() -> vøçabe:\n'
                         '    zēloma("ready")\n'
                         '    suç i we pēmuca(0, 2000):\n'
                         '        zēloma("0123456789012345678901234567890123456789")\n')
        self.assertIn("標準出力", result["error"]["message"])
        self.assertTrue(result["stdout"].startswith("ready\n"))
        self.assertLessEqual(len(result["stdout"].encode()), 64 * 1024)
