import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest


ROOT = Path(__file__).resolve().parent
CLI = ROOT / "løveta"


@unittest.skipUnless(platform.system() == "Linux" and platform.machine() == "x86_64"
                     and shutil.which("cc"), "requires Linux x86-64 and cc")
class NativeTests(unittest.TestCase):
    def setUp(self):
        workspace = TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        self.directory = Path(workspace.name)
        self.source = self.directory / "source.alp"
        self.output = self.directory / "program"

    def loveta(self, *args):
        return subprocess.run([CLI, *args], capture_output=True, check=False)

    def build(self, code=None):
        if code is None:
            self.source.write_bytes((ROOT / "examples/asmel.alp").read_bytes())
        else:
            self.source.write_text(code, encoding="utf-8")
        return self.loveta("çimen", self.source, "--ça", self.output)

    def execute(self):
        return subprocess.run([self.output], capture_output=True, check=False, timeout=5)

    def test_reference_program_and_elf_object(self):
        result = self.build()
        self.assertEqual(result.returncode, 0, result.stderr)
        elf = self.output.read_bytes()
        self.assertEqual(elf[:6], b"\x7fELF\x02\x01")
        self.assertEqual(int.from_bytes(elf[18:20], "little"), 62)  # EM_X86_64
        result = self.execute()
        self.assertEqual((result.returncode, result.stdout, result.stderr),
                         (0, "spetámp\n42\n".encode(), b""))

        object_file = self.directory / "program.o"
        result = self.loveta("fērruva", self.source, "--ça", object_file)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(object_file.read_bytes()[16:18], b"\x01\x00")  # ET_REL
        self.assertEqual(self.loveta("fofulen", self.source).returncode, 0)

    def test_changed_inputs_nested_calls_and_unicode(self):
        result = self.build(
            'çimen asmel() -> pølvate32:\n'
            '    zēloma("ç ø ē ð é\\0\\u{1f415}")\n'
            '    zēloma(-2 + çé(1, 2, 3, 4, 5, 6) * 3)\n'
            '    brefen 7\n\n'
            # Use a decomposed é in the declaration and its composed form at the call.
            'çimen çe\u0301(a: pølvate, b: pølvate, c: pølvate, d: pølvate, e: pølvate, f: pølvate) -> pølvate:\n'
            '    brefen a - b + c * d - e + f\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout, program.stderr),
                         (7, "ç ø ē ð é\0🐕\n34\n".encode(), b""))

    def test_runtime_overflow_width(self):
        result = self.build(
            'çimen plus(a: pølvate32) -> pølvate32:\n'
            '    brefen 1 + a\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    zēloma(plus(-2147483648))\n'
            '    zēloma(plus(2147483647))\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout), (1, b"-2147483647\n"))
        self.assertIn("gēvila 4003".encode(), program.stderr)

    def test_branches_bindings_and_comparisons(self):
        result = self.build(
            'çimen below(a: pølvate32, b: pølvate32) -> gøsima:\n'
            '    brefen a < b\n\n'
            'çimen choose(a: pølvate32) -> pølvate32:\n'
            '    ma below(a, 0):\n'
            '        sace gain: pølvate32 = -a\n'
            '        brefen gain\n'
            '    nela ma a == 0:\n'
            '        sace gain: pølvate32 = 9\n'
            '        brefen gain\n'
            '    nela:\n'
            '        ma a >= 2:\n'
            '            brefen a * 2\n'
            '        brefen 1\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    jetanen tally = choose(-3)\n'
            '    tally += choose(0)\n'
            '    tally *= choose(2)\n'
            '    ma tally <= 50:\n'
            '        tally -= choose(1)\n'
            '    jetanen active: gøsima = nø (tally != 47)\n'
            '    active = active == jal\n'
            '    zēloma(active)\n'
            '    zēloma(tally)\n'
            '    zēloma(tally > 47)\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout, program.stderr),
                         (0, b"jal\n47\nnol\n", b""))

    def test_large_frame_and_unreachable_overflow(self):
        locals_code = "".join(f"    sace v{i} = {i}\n" for i in range(24))
        result = self.build(
            'çimen asmel() -> pølvate32:\n'
            + locals_code
            + '    ma v23 == 23:\n'
              '        zēloma(v23 + v1)\n'
              '    ma nol:\n'
              '        brefen 2147483647 + 1\n'
              '    nela ma jal:\n'
              '        brefen 6\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout, program.stderr), (6, b"24\n", b""))

    def test_binding_and_flow_diagnostics(self):
        for body, code in (
            ("    sace a = 1\n    a += 1\n    brefen 0\n", "0501"),
            ("    ma jal:\n        sace a = 1\n    zēloma(a)\n    brefen 0\n", "0301"),
            ("    sace a = a\n    brefen 0\n", "0301"),
            ("    jetanen a = 1\n    ma jal:\n        sace a = 0\n    brefen 0\n", "0302"),
            ("    ma 1:\n        brefen 0\n", "0401"),
            ("    ma nol:\n        brefen 0\n", "0405"),
            ("    ma 0 < 1 == jal:\n        brefen 0\n", "0203"),
            ("    ma jal:\n            brefen 0\n", "0102"),
        ):
            with self.subTest(code=code, body=body):
                result = self.build("çimen asmel() -> pølvate32:\n" + body)
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)
                self.assertFalse(self.output.exists())

        result = self.build(
            "çimen change(a: pølvate) -> pølvate:\n"
            "    a = 0\n"
            "    brefen a\n"
            "çimen asmel() -> pølvate32:\n"
            "    brefen 0\n"
        )
        self.assertEqual(result.returncode, 1)
        self.assertIn("gēvila 0501".encode(), result.stderr)

    def test_short_circuit_precedence_and_effects(self):
        result = self.build(
            'çimen trace(a: gøsima) -> gøsima:\n'
            '    zēloma("evaluated")\n'
            '    brefen a\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    sace no = nol\n'
            '    sace yes = jal\n'
            '    zēloma(no de trace(jal))\n'
            '    zēloma(yes vitt trace(nol))\n'
            '    zēloma(jal vitt nol de trace(nol))\n'
            '    zēloma(yes de trace(nol))\n'
            '    zēloma(no vitt trace(jal))\n'
            '    zēloma(nol de (9223372036854775807 + 1 == 0))\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout, program.stderr),
                         (0, b"nol\njal\njal\nevaluated\nnol\nevaluated\njal\nnol\n", b""))

    def test_range_and_nested_loop_control(self):
        result = self.build(
            'çimen echo(a: pølvate) -> pølvate:\n'
            '    zēloma(a)\n'
            '    brefen a\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    jetanen limit = 1\n'
            '    jetanen count = 0\n'
            '    suç i we pēmuca(echo(5), echo(limit), echo(-2)):\n'
            '        limit += 10\n'
            '        firint jal:\n'
            '            count += i\n'
            '            welten\n'
            '        naken\n'
            '        zēloma("skipped")\n'
            '    suç i we pēmuca(7, 0):\n'
            '        zēloma("empty")\n'
            '    zēloma(count)\n'
            '    suç i we pēmuca(9223372036854775806, 9223372036854775807, 3):\n'
            '        zēloma(i)\n'
            '    suç i we pēmuca(-9223372036854775807, -9223372036854775808, -3):\n'
            '        zēloma(i)\n'
            '    firint jal:\n'
            '        brefen 4\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout, program.stderr),
                         (4, b"5\n1\n-2\n8\n9223372036854775806\n-9223372036854775807\n", b""))

    def test_range_zero_step(self):
        result = self.build(
            'çimen asmel() -> pølvate32:\n'
            '    suç i we pēmuca(10, 0, 0):\n'
            '        zēloma(i)\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout), (1, b""))
        self.assertIn("gēvila 4002".encode(), program.stderr)

    def test_loop_and_short_circuit_diagnostics(self):
        for body, code in (
            ("    welten\n    brefen 0\n", "0203"),
            ("    naken\n    brefen 0\n", "0203"),
            ("    firint 1:\n        welten\n    brefen 0\n", "0401"),
            ("    firint jal:\n        welten\n", "0405"),
            ("    zēloma(nol de 1)\n    brefen 0\n", "0401"),
            ("    suç i we pēmuca(1, 2):\n        i = 0\n    brefen 0\n", "0501"),
            ("    suç i we pēmuca(1, 2):\n        zēloma(i)\n    zēloma(i)\n    brefen 0\n", "0301"),
        ):
            with self.subTest(body=body):
                result = self.build("çimen asmel() -> pølvate32:\n" + body)
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)
                self.assertFalse(self.output.exists())

    def test_string_values_preserve_utf8_and_nul(self):
        result = self.build(
            'çimen join(a: zēlipa, b: zēlipa) -> zēlipa:\n'
            '    brefen a + b\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    sace original = "\\0🐕"\n'
            '    jetanen text: zēlipa = join("é", original)\n'
            '    text += ""\n'
            '    zēloma(text)\n'
            '    zēloma(gensen(text))\n'
            '    zēloma(zēlipa.gép(text))\n'
            '    zēloma(døziva(""))\n'
            '    zēloma(text == "é\\0🐕")\n'
            '    zēloma(text != "e\\u{301}\\0🐕")\n'
            '    zēloma("é" < text)\n'
            '    zēloma("🐕" > "日本")\n'
            '    zēloma("\\0🐕" we text)\n'
            '    zēloma("🐕é" we text)\n'
            '    zēloma("" we "")\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        expected = "é\0🐕\n3\n7\n0\njal\njal\njal\njal\njal\nnol\njal\n".encode()
        self.assertEqual((program.returncode, program.stdout, program.stderr), (0, expected, b""))

    def test_string_operands_are_evaluated_in_order(self):
        result = self.build(
            'çimen echo(text: zēlipa) -> zēlipa:\n'
            '    zēloma(text)\n'
            '    brefen text\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    zēloma(echo("a") + echo("b"))\n'
            '    zēloma(echo("a") <= echo("b"))\n'
            '    zēloma(echo("b") we echo("abc"))\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        expected = b"a\nb\nab\na\nb\njal\nb\nabc\njal\n"
        self.assertEqual((program.returncode, program.stdout, program.stderr), (0, expected, b""))

    def test_array_values_and_iteration_snapshot(self):
        result = self.build(
            'çimen first(a: zømina[zēlipa]) -> zēlipa:\n'
            '    brefen a[0]\n\n'
            'çimen numbers() -> zømina[pølvate32]:\n'
            '    brefen [1,\n'
            '        2, 3,]\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    jetanen a = numbers()\n'
            '    sace original = a\n'
            '    jetanen total: pølvate32 = 0\n'
            '    suç value we a:\n'
            '        a[1] = 9\n'
            '        cafen(a, 4)\n'
            '        ma value == 2:\n'
            '            naken\n'
            '        total += value\n'
            '    zēloma(total)\n'
            '    zēloma(original[1])\n'
            '    zēloma(a[1])\n'
            '    zēloma(gensen(a))\n'
            '    jetanen empty: zømina[gøsima] = []\n'
            '    cafen(empty, jal)\n'
            '    zēloma(empty[0])\n'
            '    zēloma(first(["日本語", "Alpess"]))\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        expected = "4\n2\n9\n6\njal\n日本語\n".encode()
        self.assertEqual((program.returncode, program.stdout, program.stderr), (0, expected, b""))

    def test_array_operands_and_index_failure_order(self):
        result = self.build(
            'çimen echo(a: pølvate) -> pølvate:\n'
            '    zēloma(a)\n'
            '    brefen a\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    jetanen a = [echo(1), echo(2)]\n'
            '    a[echo(0)] = echo(7)\n'
            '    zēloma(a[0])\n'
            '    a[echo(-1)] = echo(99)\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout), (1, b"1\n2\n0\n7\n7\n-1\n"))
        self.assertIn("gēvila 4002".encode(), program.stderr)

    def test_array_type_diagnostics(self):
        for body, code in (
            ("    sace a = []\n", "0402"),
            ("    sace a = [1, jal]\n", "0401"),
            ("    sace a = [1]\n    a[0] = 4\n", "0501"),
            ("    sace a = [1]\n    cafen(a, 3)\n", "0501"),
            ("    jetanen a = [1]\n    cafen(a, jal)\n", "0401"),
            ("    sace a = [1]\n    zēloma(a[jal])\n", "0401"),
        ):
            with self.subTest(body=body):
                result = self.build("çimen asmel() -> pølvate32:\n" + body + "    brefen 0\n")
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)
                self.assertFalse(self.output.exists())

    def test_dictionary_values_duplicate_keys_and_iteration_snapshot(self):
        result = self.build(
            'çimen make() -> fēloma[zēlipa, pølvate32]:\n'
            '    brefen {"山": 1, "海\\0": 2, "" + "山": 3}\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    jetanen scores = make()\n'
            '    sace original = scores\n'
            '    suç key we scores:\n'
            '        zēloma(key)\n'
            '        zēloma(scores[key])\n'
            '        scores["川"] = 5\n'
            '        scores["山"] = 7\n'
            '    zēloma("川" we original)\n'
            '    zēloma("海" we scores)\n'
            '    zēloma("海\\0" we scores)\n'
            '    zēloma(original["山"])\n'
            '    zēloma(gensen(scores))\n'
            '    jetanen flags: fēloma[pølvate, gøsima] = {}\n'
            '    flags[-2] = jal\n'
            '    zēloma(flags[-2])\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        expected = "山\n3\n海\0\n2\nnol\nnol\njal\n3\n3\njal\n".encode()
        self.assertEqual((program.returncode, program.stdout, program.stderr), (0, expected, b""))

    def test_dictionary_evaluation_order_and_missing_key(self):
        result = self.build(
            'çimen echo(n: pølvate) -> pølvate:\n'
            '    zēloma(n)\n'
            '    brefen n\n\n'
            'çimen asmel() -> pølvate32:\n'
            '    jetanen d = {echo(1): echo(2), echo(1): echo(3)}\n'
            '    zēloma(d[1])\n'
            '    d[echo(4)] = echo(5)\n'
            '    zēloma(d[4])\n'
            '    zēloma(d[0])\n'
            '    brefen 0\n'
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        program = self.execute()
        self.assertEqual((program.returncode, program.stdout), (1, b"1\n2\n1\n3\n3\n4\n5\n5\n"))
        self.assertIn("gēvila 4002".encode(), program.stderr)

    def test_dictionary_type_diagnostics(self):
        for body, code in (
            ('    sace a = {}\n', "0402"),
            ('    sace a = {"a": 1, 2: 3}\n', "0401"),
            ('    sace a = {"a": 1, "b": jal}\n', "0401"),
            ('    sace a = {"a": 1}\n    a["a"] = 2\n', "0501"),
            ('    sace a = {"a": 1}\n    zēloma(jal we a)\n', "0401"),
            ('    sace a = {"a": 1}\n    zēloma(a[jal])\n', "0401"),
        ):
            with self.subTest(body=body):
                result = self.build("çimen asmel() -> pølvate32:\n" + body + "    brefen 0\n")
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)
                self.assertFalse(self.output.exists())

    def test_virtual_files_are_embedded_and_host_files_are_invisible(self):
        fixture = self.directory / "fixture.txt"
        fixture.write_bytes("資料\0é\r\n".encode())
        (self.directory / "unregistered.txt").write_text("outside fixture table", encoding="utf-8")
        self.source.write_text(
            'nēen mēsle\n\n'
            'çimen read(path: zēlipa) -> dēluca[zēlipa, viezoba] por [mēsle]:\n'
            '    brefen mēsle.viplueen(path)\n\n'
            'çimen show(path: zēlipa) -> pølvate32 por [mēsle]:\n'
            '    smaxen read(path):\n'
            '        ma dēluca.foxēten(error):\n'
            '            zēloma(error.gløke)\n'
            '            brefen 1\n'
            '        ma dēluca.dluçeben(text):\n'
            '            zēloma(text)\n'
            '            brefen 0\n\n'
            'çimen asmel() -> pølvate32 por [mēsle]:\n'
            '    show("lesson/資料.txt")\n'
            '    show("unregistered.txt")\n'
            '    show("../unregistered.txt")\n'
            '    show("/unregistered.txt")\n'
            '    show("lesson//資料.txt")\n'
            '    show("lesson/資料.txt\\0")\n'
            '    show("lesson/./資料.txt")\n'
            '    brefen 0\n', encoding="utf-8"
        )
        result = self.loveta("çimen", self.source, "--por", "mēsle",
                             "--fixture", f"lesson/資料.txt={fixture}", "--ça", self.output)
        self.assertEqual(result.returncode, 0, result.stderr)
        fixture.rename(self.directory / "moved.txt")
        program = subprocess.run([self.output], cwd=self.directory, capture_output=True, timeout=5)
        expected = "資料\0é\r\n\n4011\n4008\n4008\n4008\n4008\n4008\n".encode()
        self.assertEqual((program.returncode, program.stdout, program.stderr), (0, expected, b""))

    def test_file_permissions_and_result_exhaustiveness(self):
        for source, options, code in (
            ("nēen mēsle\nçimen asmel() -> pølvate32 por [mēsle]:\n    brefen 0\n", (), "0506"),
            ('nēen mēsle\nçimen read() -> dēluca[zēlipa, viezoba]:\n'
             '    brefen mēsle.viplueen("file")\nçimen asmel() -> pølvate32:\n    brefen 0\n',
             ("--por", "mēsle"), "0506"),
            ('nēen mēsle\nçimen a() -> dēluca[zēlipa, viezoba] por [mēsle]:\n'
             '    brefen mēsle.viplueen("file")\nçimen b() -> dēluca[zēlipa, viezoba]:\n'
             '    brefen a()\nçimen asmel() -> pølvate32:\n    brefen 0\n',
             ("--por", "mēsle"), "0506"),
            ('çimen asmel() -> pølvate32:\n    mēsle.viplueen("file")\n    brefen 0\n',
             ("--por", "mēsle"), "0301"),
            ('nēen mēsle\nçimen asmel() -> pølvate32:\n    smaxen mēsle.viplueen("file"):\n'
             '        ma dēluca.dluçeben(_):\n            brefen 0\n', ("--por", "mēsle"), "0406"),
        ):
            with self.subTest(code=code, source=source):
                self.source.write_text(source, encoding="utf-8")
                result = self.loveta("fofulen", self.source, *options)
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)

    def test_virtual_writes_are_local_to_each_execution(self):
        welcome = self.directory / "welcome.txt"
        welcome.write_text("original", encoding="utf-8")
        self.source.write_text(
            'nēen mēsle\n\n'
            'çimen display(value: dēluca[zēlipa, viezoba]) -> vøçabe:\n'
            '    smaxen value:\n'
            '        ma dēluca.dluçeben(text):\n'
            '            zēloma(text)\n'
            '        ma dēluca.foxēten(error):\n'
            '            zēloma(error.gløke)\n\n'
            'çimen save(path: zēlipa, data: zēlipa) -> dēluca[vøçabe, viezoba] por [mēsle]:\n'
            '    brefen mēsle.swuzebien(path, data)\n\n'
            'çimen asmel() -> vøçabe por [mēsle]:\n'
            '    display(mēsle.viplueen("scratch.txt"))\n'
            '    sace old = mēsle.viplueen("welcome.txt")\n'
            '    smaxen save("welcome.txt", "更新\\0"):\n'
            '        ma dēluca.dluçeben(()):\n'
            '            display(old)\n'
            '            display(mēsle.viplueen("welcome.txt"))\n'
            '        ma dēluca.foxēten(error):\n'
            '            zēloma(error.gløke)\n'
            '    smaxen save("scratch.txt", ""):\n'
            '        ma dēluca.dluçeben(done):\n'
            '            zēloma(done)\n'
            '            display(mēsle.viplueen("scratch.txt"))\n'
            '        ma dēluca.foxēten(error):\n'
            '            zēloma(error.gløke)\n'
            '    smaxen save("../welcome.txt", "outside"):\n'
            '        ma dēluca.dluçeben(_):\n'
            '            zēloma("unexpected")\n'
            '        ma dēluca.foxēten(error):\n'
            '            zēloma(error.gløke)\n', encoding="utf-8"
        )
        result = self.loveta("çimen", self.source, "--por", "mēsle",
                             "--fixture", f"welcome.txt={welcome}", "--ça", self.output)
        self.assertEqual(result.returncode, 0, result.stderr)
        expected = "4011\noriginal\n更新\0\n()\n\n4008\n".encode()
        for _ in range(2):
            program = subprocess.run([self.output], cwd=self.directory, capture_output=True, timeout=5)
            self.assertEqual((program.returncode, program.stdout, program.stderr), (0, expected, b""))
        self.assertEqual(welcome.read_text(encoding="utf-8"), "original")
        self.assertFalse((self.directory / "scratch.txt").exists())

    def test_write_permissions_and_types(self):
        for instructions, options, code in (
            ('    mēsle.swuzebien("file", "text")\n', (), "0506"),
            ('    mēsle.swuzebien("file", 42)\n', ("--por", "mēsle"), "0401"),
            ('    mēsle.swuzebien("file")\n', ("--por", "mēsle"), "0404"),
            ('    sace value: dēluca[zēlipa, viezoba] = mēsle.swuzebien("file", "")\n',
             ("--por", "mēsle"), "0401"),
            ('    smaxen mēsle.viplueen("file"):\n'
             '        ma dēluca.dluçeben(()):\n            brefen 0\n'
             '        ma dēluca.foxēten(_):\n            brefen 1\n',
             ("--por", "mēsle"), "0401"),
        ):
            with self.subTest(code=code, instructions=instructions):
                self.source.write_text(
                    "nēen mēsle\nçimen asmel() -> vøçabe:\n" + instructions, encoding="utf-8"
                )
                result = self.loveta("fofulen", self.source, *options)
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)

    def test_json_diagnostics_use_original_utf8_positions(self):
        source = '\ufeffçimen asmel() -> pølvate32:\r\n    brefen "é"\r\n'.encode()
        self.source.write_bytes(source)
        result = self.loveta("gēvila", self.source, "--format", "json")
        self.assertEqual((result.returncode, result.stdout), (1, b""))
        diagnostic = json.loads(result.stderr)
        self.assertEqual(diagnostic["code"], "0401")
        self.assertEqual(diagnostic["expected_type"], "pølvate32")
        self.assertEqual(diagnostic["actual_type"], "zēlipa")
        position = diagnostic["range"]
        self.assertEqual((position["line"], position["column"], position["end_column"]), (2, 12, 15))
        self.assertEqual(source[position["byte_offset"]:position["end_byte_offset"]], '"é"'.encode())

    def test_string_type_diagnostics(self):
        for body, code in (
            ('    sace a: zēlipa = 1\n', "0401"),
            ('    zēloma("a" - "b")\n', "0401"),
            ('    zēloma(1 + "a")\n', "0401"),
            ('    zēloma(1 we "a")\n', "0401"),
            ('    zēloma(zēlipa.gép(jal))\n', "0401"),
            ('    zēloma(gensen())\n', "0404"),
        ):
            with self.subTest(body=body):
                result = self.build("çimen asmel() -> pølvate32:\n" + body + "    brefen 0\n")
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)
                self.assertFalse(self.output.exists())

    def test_failure_keeps_prior_output_and_reports_type(self):
        self.assertEqual(self.build().returncode, 0)
        original = self.output.read_bytes()
        result = self.build('çimen asmel() -> pølvate32:\n    brefen "no"\n')
        self.assertEqual(result.returncode, 1)
        self.assertIn("source.alp:2:12: gēvila 0401".encode(), result.stderr)
        self.assertEqual(self.output.read_bytes(), original)
        self.assertTrue(os.access(self.output, os.X_OK))

    def test_invalid_source_diagnostics(self):
        for body, code in (
            ("    brefen 2147483647 + 1\n", "0601"),
            ("    brefen missing(3)\n", "0301"),
            ("\tbrefen 0\n", "0102"),
            ("    zēloma(\"\\u{D800}\")\n    brefen 0\n", "0103"),
        ):
            with self.subTest(code=code):
                result = self.build("çimen asmel() -> pølvate32:\n" + body)
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"gēvila {code}".encode(), result.stderr)
                self.assertFalse(self.output.exists())

        self.source.write_bytes(b"\xff")
        result = self.loveta("gēvila", self.source)
        self.assertEqual(result.returncode, 1)
        self.assertIn("source.alp:1:1: gēvila 0101".encode(), result.stderr)
