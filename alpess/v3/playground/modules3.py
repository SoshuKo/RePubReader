"""Resolve, check and execute Alpess modules using the shared checked AST."""
import unicodedata
from dataclasses import dataclass
from frontend import (Parser, Checker, Diagnostic, IDENTIFIER, RESERVED, PRELUDE,
                      OPERATIONS, LENGTH_FUNCTIONS, FILE_EFFECT, UNIT)
from interpreter import Interpreter, MAX_SOURCE_BYTES
from host3 import require
from records3 import RecordParser, RecordChecker, RecordInterpreter
from async3 import AsyncParser, AsyncChecker, runtime_for, run_checked, Cleanup, Throw, suppressed_wire

from network3 import NET, Network

MAX_MODULES = 32

def path_name(path):
    require(type(path) is str and path.endswith(".alp") and len(path) <= 256,
            "モジュールのパスは .alp で指定してください。")
    parts = path[:-4].split("/")
    require(all(IDENTIFIER.fullmatch(p) and p not in RESERVED
                and unicodedata.normalize("NFC", p) == p for p in parts),
            "モジュールのパスに無効な識別子があります。")
    return ".".join(parts)

@dataclass
class Import:
    module: str
    member: str | None
    alias: str
    token: object

class Module(AsyncParser):
    def __init__(self, source, name):
        super().__init__(source)
        self.name = name
        self.functions = {}
        self.public = set()
        self.links = {}
        self.standard = set()
        self.modules.add(NET)
        self.extended_control=False

    def dotted(self):
        ast = self.take("name")
        parts = [ast.value]
        while self.accept("."):
            parts.append(self.take("name").value)
        return ".".join(parts), ast

    def import_module(self):
        first, ast = self.dotted()
        member = None
        if self.accept("aw"):
            require("." not in first, "公開メンバー名を指定してください。", ast)
            member, first = first, self.dotted()[0]
        if self.accept("sem"):
            alias = self.take("name").value
        else:
            alias = member or first.split(".")[-1]
        self.take("newline")
        if first in (FILE_EFFECT, "carfe", NET):
            require(member is None and alias == first,
                    "標準モジュールは名前空間として導入してください。", ast)
            require(first not in self.standard and first not in self.links,
                    "インポートが重複しています。", ast, "0302")
            self.standard.add(first)
            return
        require(first != "moko", "この実行環境は MOKO を提供しません。", ast)
        require(alias not in self.links and alias not in self.functions
                and alias not in PRELUDE and alias not in self.standard and alias not in self.records,
                "インポート名が重複しています。", ast, "0302")
        require(alias not in (FILE_EFFECT,"carfe",NET), "標準モジュール名と重複しています。", ast, "0302")
        self.links[alias] = Import(first, member, alias, ast)

    def statement(self):
        stmt=super().statement()
        if isinstance(stmt,(Cleanup,Throw)):
            self.extended_control=True
        return stmt

    def parse(self):
        if self.accept("møpila"):
            ast = self.take("name")
            require(ast.value == self.name.split(".")[-1],
                    "モジュール名とファイル名が一致しません。", ast, "0301")
            self.take("newline")
        while self.token.kind != "eof":
            if self.accept("nēen"):
                self.import_module()
                continue
            public = bool(self.accept("wēluba"))
            if self.accept("rēvuma"):
                self.record(self.name,public)
                continue
            asynchronous=bool(self.accept("çefuna"))
            fn = self.function()
            fn.asynchronous=asynchronous
            fn.extended_control=self.extended_control
            self.extended_control=False
            name = fn.token.value
            require(name not in PRELUDE and name not in self.functions
                    and name not in self.links and name not in self.standard and name not in self.records,
                    "関数名が重複しています。", fn.token, "0302")
            self.functions[name] = fn
            if public:
                self.public.add(name)
        self.eof = self.token
        return self

def qualified(module, name):
    return module + ":" + name

class ModuleChecker(AsyncChecker):
    def __init__(self, modules, module, function, grants, rewrites):
        self.module = module
        self.modules = modules
        self.rewrites = rewrites
        super().__init__(module.functions, function, module.standard, grants)

    def declare(self, binding):
        require(binding.token.value not in self.module.links
                and binding.token.value not in self.module.standard
                and binding.token.value not in self.module.records,
                "インポート名を隠蔽できません。", binding.token, "0302")
        super().declare(binding)

    def callee(self, expression):
        name = expression.value
        require(name not in self.bindings, "この値は呼び出せません。", expression.token)
        if "." in name:
            prefix, member = name.split(".", 1)
            link = self.module.links.get(prefix)
            require(link is not None and link.member is None,
                    "未定義の名前空間です: " + prefix, expression.token, "0301")
            target = self.modules[link.module]
        elif name in self.module.links:
            link = self.module.links[name]
            require(link.member is not None, "名前空間を関数として呼び出せません。", expression.token)
            target, member = self.modules[link.module], link.member
        else:
            target, member = self.module, name
        fn = target.functions.get(member)
        require(fn is not None, "未定義の関数です: " + name, expression.token, "0301")
        if target is not self.module:
            require(member in target.public and member != "asmel",
                    "非公開の関数です: " + name, expression.token, "0303")
        # Only the actual program entry has ambient grants.
        missing = fn.effects - self.effects
        if target is self.module and member == "asmel":
            missing = self.function_effects(fn) - self.effects
        require(not missing, "呼出しに必要な権限がありません: " + name,
                expression.token, "0506")
        self.rewrites[id(expression)] = (expression, qualified(target.name, member))
        return fn

def compile_project(sources, entry, grants=frozenset(), *, require_entry=True):
    require(type(sources) is dict and 0 < len(sources) <= MAX_MODULES,
            "モジュールは32ファイルまでです。", gløke="0802")
    require(type(entry) is str and entry in sources, "入口ファイルがありません。")
    total = 0
    modules = {}
    for path, source in sources.items():
        name = path_name(path)
        require(name not in modules, "モジュール名が重複しています。", gløke="0302")
        require(type(source) is str, "ソースは文字列で指定してください。")
        total += len(source.encode("utf-8"))
        require(total <= MAX_SOURCE_BYTES, "全ソースの合計は128 KiBまでです。", gløke="0802")
        try:
            modules[name] = Module(source, name).parse()
        except Diagnostic as exc:
            exc.file = path
            raise
    root = path_name(entry)
    visiting, visited = set(), set()
    def visit(name):
        visiting.add(name)
        for link in modules[name].links.values():
            try:
                require(link.module in modules, "モジュールが見つかりません: " + link.module,
                        link.token, "0301")
                require(link.module not in visiting, "循環インポートです: " + link.module,
                        link.token, "0304")
                target = modules[link.module]
                if link.member is not None:
                    require(link.member in target.functions, "公開メンバーが見つかりません。",
                            link.token, "0301")
                    require(link.member in target.public and link.member != "asmel",
                            "非公開メンバーです。", link.token, "0303")
            except Diagnostic as exc:
                exc.file = name.replace(".", "/") + ".alp"
                raise
            if link.module not in visited:
                visit(link.module)
        visiting.remove(name)
        visited.add(name)
    for name in modules:
        if name not in visited:
            visit(name)
    root_module = modules[root]
    if require_entry:
        fn = root_module.functions.get("asmel")
        require(fn is not None, "入口 asmel が必要です。", root_module.eof)
        require(not fn.parameters and fn.width in (32, UNIT),
                "asmel の署名が不正です。", fn.token)
        require(fn.effects <= grants, "入口の権限が付与されていません。", fn.token, "0506")
    rewrites = {}
    for name, module in modules.items():
        for fn in module.functions.values():
            try:
                require(name == root or fn.token.value != "asmel",
                        "入口以外のモジュールには asmel を定義できません。", fn.token)
                checker = ModuleChecker(modules, module, fn,
                         grants if name == root else frozenset(), rewrites)
                require(not checker.block(fn.statements) or fn.width == UNIT,
                        "すべての実行経路に戻り値が必要です。", fn.token, "0405")
            except Diagnostic as exc:
                exc.file = name.replace(".", "/") + ".alp"
                raise
    for expression, name in rewrites.values():
        expression.value = name
    functions = {qualified(name, fn): value for name, module in modules.items()
                 for fn, value in module.functions.items()}
    return modules, functions, root

def execute_project(sources, entry, allow_files=False, fixture_text="", *, network=None):
    interpreter = RecordInterpreter({"lesson/welcome.txt":fixture_text})
    phase = "compile"
    try:
        require(network is None or type(network) is Network,"通信ホストの指定が不正です。")
        grants=({FILE_EFFECT} if allow_files else set())|({NET} if network is not None else set())
        _, functions, root = compile_project(sources, entry, frozenset(grants))
        interpreter=runtime_for(functions,{"lesson/welcome.txt":fixture_text},network)
        phase = "runtime"
        value=run_checked(interpreter,qualified(root,"asmel"),())
        return {"stdout":"".join(interpreter.output), "exitCode":(value or 0)&255, "error":None}
    except Diagnostic as exc:
        ast = exc.token
        error = {"code":exc.code,"message":str(exc),"phase":phase,
                 "line":ast.line if ast else None,"column":ast.column if ast else None}
        suppressed=suppressed_wire(exc)
        if suppressed:
            error["suppressed"]=suppressed
        if getattr(exc,"file",None):
            error["file"] = exc.file
        # The shared runtime's tokens carry line/column but not file identity.
        # Never claim a runtime location belongs to the entry editor.
        if phase == "runtime":
            error["file"] = None
            error["line"] = error["column"] = None
    except (RecursionError, UnicodeError, ValueError, TypeError, KeyError):
        error = {"code":"0802","message":"入力形式または資源上限を確認してください。","phase":phase}
    return {"stdout":"".join(interpreter.output),"exitCode":None,"error":error}
