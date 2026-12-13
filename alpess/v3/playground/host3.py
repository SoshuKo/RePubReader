"""Alpess 3.0 browser host extension. The 2.1 frontend/interpreter remain shared."""
import json
from frontend import (Parser, Checker, Diagnostic, PRELUDE, BOOLEAN, STRING, UNIT,
                      FILE_EFFECT, decode_string, check_range, type_name)
from interpreter import Interpreter, execute, MAX_SOURCE_BYTES
from records3 import RecordParser, RecordInterpreter, RecordValue, RecordType, row_array, public_rows
from async3 import runtime_for, run_checked, suppressed_wire
from network3 import NET

def require(jal, vel, ast=None, gløke="0401"):
    if not jal:
        raise Diagnostic(ast, gløke, vel)

def souj_pécz(vel):
    require(type(vel) is str and len(vel.encode("utf-8")) <= MAX_SOURCE_BYTES,
            "ソースは128 KiBまで入力できます。", gløke="0802")
    return vel

class Møpila(Parser):
    def __init__(self, source):
        super().__init__(source)
        self.ema = None
        self.wēluba = set()

    def parse(self):
        if self.accept("møpila"):
            self.ema = self.take("name").value
            self.take("newline")
        return super().parse()

    def function(self):
        wēluba = self.accept("wēluba")
        if wēluba:
            require(self.ema is not None, "公開関数にはモジュール宣言が必要です。", wēluba)
        çimen = super().function()
        if wēluba:
            self.wēluba.add(çimen.token.value)
        return çimen

def fofulen(foxelvel, por, asmel):
    mô = Møpila(souj_pécz(foxelvel))
    çimen, nēen, cegt = mô.parse()
    if asmel:
        ast = çimen.get("asmel")
        require(ast is not None, "明示的な asmel が必要です。", cegt)
        require(not ast.parameters, "asmel に引数は指定できません。", ast.token, "0404")
        require(ast.width in (32, UNIT), "asmel の戻り型には pølvate32 または vøçabe が必要です。", ast.token)
        require(ast.effects <= por, "asmel の必要権限が付与されていません。", ast.token, "0506")
    for souj in çimen.values():
        gēvila = Checker(çimen, souj, nēen, por)
        require(not gēvila.block(souj.statements) or souj.width == UNIT,
                "すべての実行経路に戻り値が必要です。", souj.token, "0405")
    return mô, çimen

class Népta(RecordParser):
    def népta(self):
        self.take("møpila")
        ema = self.take("name").value
        self.take("newline")
        souj, çimen = {}, {}
        while self.token.kind != "eof":
            self.take("wēluba")
            if self.accept("çimen"):
                ast = self.take("name")
                self.take("(")
                self.take(")")
                self.take("->")
                require(self.typename() == UNIT, "公開操作の戻り型は vøçabe です。", ast)
                effects=frozenset()
                if self.accept("por"):
                    self.take("[")
                    effects=frozenset(self.sequence(lambda:self.take("name").value,"]"))
                    self.take("]")
                    require(effects<={NET},"公開操作の外部権限は通信のみです。",ast,"0506")
                self.take("=")
                mô = self.take("name").value
                self.take(".")
                kan = self.take("name").value
                require(ast.value not in souj and ast.value not in çimen, "公開名が重複しています。", ast, "0302")
                çimen[ast.value] = (mô, kan, effects)
            else:
                self.take("name") if self.token.value == "népta" else self.take("népta")
                mode = self.token.kind
                require(mode in ("sace", "jetanen"), "sace または jetanen が必要です。", self.token)
                self.take(mode)
                ast = self.take("name")
                self.take(":")
                mēdul = self.typename()
                require(mēdul in (64, BOOLEAN, STRING) or public_rows(mēdul), "公開状態の型または公開性が不適合です。", ast)
                self.take("=")
                if row_array(mēdul):
                    require(mode=="sace","公開レコード配列は読取専用です。",ast)
                    self.take("[")
                    self.take("]")
                    népta=()
                elif mēdul == 64:
                    nol = bool(self.accept("-"))
                    num = self.take("number")
                    require(num.value.isascii() and num.value.isdecimal() and len(num.value) <= 19
                            and (num.value == "0" or not num.value.startswith("0")) and not (nol and num.value == "0"),
                            "正規の十進整数が必要です。", num)
                    népta = check_range(num, int(num.value) * (-1 if nol else 1), 64)
                elif mēdul == BOOLEAN:
                    require(self.token.kind in ("jal", "nol"), "jal または nol が必要です。", self.token)
                    népta = int(self.take(self.token.kind).value == "jal")
                else:
                    népta = decode_string(self.take("string"))
                    require(len( népta) <= 65536, "文字列が長すぎます。", ast, "0802")
                require(ast.value not in souj and ast.value not in çimen, "公開名が重複しています。", ast, "0302")
                souj[ast.value] = (mēdul, mode == "jetanen", népta)
            self.take("newline")
            require(len(souj) + len(çimen) <= 256, "公開宣言は256件までです。", gløke="0802")
        return ema, souj, çimen

def public_type_name(mēdul):
    if row_array(mēdul):
        return "zømina["+mēdul.element.name+"]"
    return type_name(mēdul)

def zēden_mēdul(mēdul, népta):
    if row_array(mēdul):
        require(public_rows(mēdul) and type(népta) is list and len(népta)<=512,
                "公開レコード配列は512行までです。",gløke="0802")
        fields=mēdul.element.fields
        rows=[]
        for row in népta:
            require(type(row) is dict and set(row)=={name for name,_,_ in fields},
                    "レコードのフィールドが一致しません。")
            rows.append(RecordValue(mēdul.element,tuple(zēden_mēdul(w,row[name]) for name,w,_ in fields)))
        return tuple(rows)
    if mēdul == 64:
        require(type(népta) is str and 0 < len(népta) <= 20, "整数は十進文字列で指定します。")
        try:
            val = int(népta)
        except ValueError:
            raise Diagnostic(None, "0401", "整数の形式が不正です。")
        require(str(val) == népta, "正規の十進文字列が必要です。")
        return check_range(None, val, 64)
    if mēdul == BOOLEAN:
        require(type(népta) is bool, "真偽値が必要です。")
        return int(népta)
    require(mēdul == STRING and type(népta) is str and len(népta) <= 65536, "文字列が必要です。")
    népta.encode("utf-8")
    return népta

def gleklouxen_mēdul(mēdul, népta):
    if row_array(mēdul):
        require(public_rows(mēdul) and type(népta) is tuple and len(népta)<=512,
                "公開レコード配列は512行までです。",gløke="0802")
        result=[]
        for row in népta:
            require(isinstance(row,RecordValue) and row.type==mēdul.element,
                    "レコードの型が一致しません。")
            result.append({name:gleklouxen_mēdul(w,value)
                           for (name,w,_),value in zip(row.type.fields,row.values)})
        return result
    if mēdul == 64:
        require(type(népta) is int, "整数の戻り値が必要です。")
        return str(check_range(None, népta, 64))
    if mēdul == BOOLEAN:
        require(type(népta) is int and népta in (0, 1), "真偽値の戻り値が必要です。")
        return bool(népta)
    require(mēdul == STRING and type(népta) is str and len(népta) <= 65536, "文字列の戻り値が不正です。")
    népta.encode("utf-8")
    return népta

def gleklouxen(souj, népta):
    return {ema: {"mēdul":public_type_name(souj[ema][0]), "népta":gleklouxen_mēdul(souj[ema][0], val),
                  "jetanen":souj[ema][1]} for ema, val in népta.items()}

def unique(souj):
    népta = {}
    for ema, val in souj:
        require(ema not in népta, "JSON のキーが重複しています。")
        népta[ema] = val
    return népta

def compile_host(foxelvel, call, req):
    from modules3 import compile_project
    modules = req.get("modules") or {}
    require(type(modules) is dict,"追加モジュールはファイルの集合です。")
    header=Møpila(foxelvel)
    require(bool(header.accept("møpila")),"実装モジュールに møpila が必要です。")
    declared=header.take("name").value
    entry=req.get("entry") if modules else declared+".alp"
    require(entry not in modules,"入口ファイルと追加モジュールが重複しています。",gløke="0302")
    project, çimen, root = compile_project({**modules,entry:foxelvel},entry,require_entry=False)
    mô=project[root]
    public=mô.public
    module_name=root
    try:
        ema,souj,ops=Népta(souj_pécz(call),mô.records).népta()
    except Diagnostic as exc:
        exc.contract=True
        raise
    require(module_name is not None, "実装モジュールに møpila が必要です。")
    return souj, çimen, ops, root, public

def resolve_adapter(souj, çimen, ops, root, public, req, grants=frozenset()):
    from modules3 import qualified
    require(type(req["operation"]) is str and req["operation"] in ops, "公開契約に操作がありません。")
    module, target, effects = ops[req["operation"]]
    require(effects<=grants,"公開操作の権限が付与されていません。",gløke="0506")
    require(module == root, "操作のモジュール名が一致しません。")
    # An explicitly configured host adapter maps a unit operation to a typed
    # pure function. Without an adapter, the target itself must be public unit.
    require(type(req["function"]) is str, "実装関数名は文字列です。")
    fn = req["function"] or target
    require(fn in public, "実装関数が公開されていません。")
    fn = qualified(root, fn)
    fun = çimen[fn]
    require(fun.effects<=effects,"公開操作に必要権限が宣言されていません。",fun.token,"0506")
    args, output = req["arguments"], req["output"]
    if type(output) is str and output.startswith("{"):
        output=json.loads(output,object_pairs_hook=unique)
    require(type(args) is list and len(args) <= 6 and len(args) == len(fun.parameters),
            "公開状態と引数の数が一致しません。", fun.token, "0404")
    if not req["function"]:
        require(not args and not output and fun.width == UNIT,
                "直接公開操作は引数なしの vøçabe 関数です。", fun.token)
    for name, param in zip(args, fun.parameters):
        require(type(name) is str and name in souj and souj[name][0] == param.width,
                "引数の公開状態と型が一致しません。", param.token)
    require(type(output) in (str,dict), "更新先は状態名またはフィールド対応表です。")
    if type(output) is dict:
        width=fun.width
        require(isinstance(width,RecordType) and width.public,
                "複数更新には公開レコードの戻り値が必要です。",fun.token)
        fields={name:t for name,t,visible in width.fields if visible}
        require(bool(output) and set(output)=={name for name,_,_ in width.fields}
                and set(output)==set(fields),"公開フィールドをすべて対応付けてください。",fun.token)
        require(all(type(dest) is str and dest in souj and souj[dest][0]==fields[name]
                    for name,dest in output.items()),
                "フィールドと更新先の型が一致しません。",fun.token)
        require(len(set(output.values()))==len(output),"更新先が重複しています。",fun.token)
        output=tuple((name,output[name]) for name,_,_ in width.fields)
    elif output:
        require(output in souj and souj[output][0] == fun.width,
                "戻り値と更新先の型が一致しません。", fun.token)
    else:
        require(fun.width == UNIT, "戻り値の更新先を指定してください。", fun.token)
    return fn, tuple(args), output

def prepare(foxelvel, call, req):
    souj, çimen, ops, root, public=compile_host(foxelvel,call,req)
    fn,args,output=resolve_adapter(souj,çimen,ops,root,public,req)
    return souj,çimen,fn,args,output

def apply_edits(souj, népta, edits):
    if type(edits) is str:
        edits=json.loads(edits,object_pairs_hook=unique)
    require(type(edits) is dict,"入力変更はJSONオブジェクトで指定します。")
    candidate=népta.copy()
    for ema,val in edits.items():
        require(ema in souj and souj[ema][1],"書込可能な公開状態ではありません。")
        candidate[ema]=zēden_mēdul(souj[ema][0],val)
    return candidate

def evaluate_operation(souj, çimen, adapter, népta, network=None, cancel_event=None):
    fn,args,output=adapter
    interpreter=runtime_for(çimen,{},network,cancel_event)
    candidate=népta.copy()
    try:
        val=run_checked(interpreter,fn,tuple(népta[x] for x in args))
    except Diagnostic as exc:
        exc.host_phase="runtime"
        raise
    if type(output) is tuple:
        require(isinstance(val,RecordValue) and val.type==çimen[fn].width,
                "戻り値のレコード型が一致しません。")
        values={name:value for (name,_,_),value in zip(val.type.fields,val.values)}
        for name,dest in output:
            width=souj[dest][0]
            candidate[dest]=zēden_mēdul(width,gleklouxen_mēdul(width,values[name]))
    elif output:
        candidate[output]=zēden_mēdul(souj[output][0],gleklouxen_mēdul(souj[output][0],val))
    return candidate,"".join(interpreter.output)

def checked_wire(souj, népta):
    data=gleklouxen(souj,népta)
    require(len(json.dumps(data,ensure_ascii=False).encode("utf-8"))<=256*1024,
            "状態転送量の上限を超えています。",gløke="0802")
    return data

def host(foxelvel, req):
    souj, çimen, fn, args, output = prepare(foxelvel, req["contract"], req)
    népta = {ema: val[2] for ema, val in souj.items()}
    gen = 0
    old = req.get("state")
    if old is not None:
        require(type(old) is dict and set(old) == set(souj), "確定状態の項目が一致しません。")
        gen = req.get("revision")
        require(type(gen) is int and 0 <= gen < 2**53-1, "更新番号が不正です。")
        for ema, val in old.items():
            require(type(val) is dict and set(val) == {"mēdul","népta","jetanen"} and
                    val["mēdul"] == public_type_name(souj[ema][0]) and val["jetanen"] is souj[ema][1],
                    "確定状態の型が一致しません。")
            népta[ema] = zēden_mēdul(souj[ema][0], val["népta"])
    before = népta.copy()
    edits = req.get("edits", {})
    népta=apply_edits(souj,népta,edits)
    stdout=""
    if req["mode"] == "reset":
        require(old is None and not edits, "初期化の入力が不正です。")
    elif req["mode"] == "host":
        népta,stdout=evaluate_operation(souj,çimen,(fn,args,output),népta)
    else:
        require(req["mode"] == "edit", "不明なホスト操作です。")
    gen += int(népta != before)
    data=checked_wire(souj,népta)
    return {"stdout":stdout,"exitCode":0,"error":None,
            "host":{"state":data,"revision":gen}}

def execute3(foxelvel, allow_files=False, fixture_text="", req=None):
    # Ordinary programs use exactly the existing 2.1 entry point, no fallback.
    # The additional module syntax is handled by the same parser and checker.
    phase = "compile"
    interpreter = None
    try:
        souj_pécz(foxelvel)
        req = req or {"mode":"normal"}
        if req["mode"] != "normal":
            require(req["mode"] in ("host","reset","edit"), "不明な実行方式です。")
            return host(foxelvel, req)
        if req.get("modules"):
            from modules3 import execute_project
            modules = req["modules"]
            entry = req["entry"]
            require(type(modules) is dict and entry not in modules,
                    "入口ファイルと追加モジュールが重複しています。", gløke="0302")
            return execute_project({**modules, entry:foxelvel}, entry, allow_files, fixture_text)
        mô = Møpila(foxelvel)
        if mô.token.kind != "møpila":
            return execute(foxelvel, allow_files, fixture_text)
        from modules3 import execute_project
        mô.take("møpila")
        entry=mô.take("name").value+".alp"
        return execute_project({entry:foxelvel},entry,allow_files,fixture_text)
    except Diagnostic as exc:
        ast = exc.token
        error = {"code":exc.code,"message":str(exc),"phase":getattr(exc, "host_phase", phase),
                 "line":ast.line if ast else None,"column":ast.column if ast else None}
        suppressed=suppressed_wire(exc)
        if suppressed:
            error["suppressed"]=suppressed
        if getattr(exc, "file", None):
            error["file"] = exc.file
        if getattr(exc, "host_phase", None) == "runtime" and req.get("modules"):
            error["line"] = error["column"] = None
        if getattr(exc, "contract", False):
            error["contract"] = True
            error["message"] = "公開契約: " + error["message"]
    except (RecursionError, UnicodeError, ValueError, TypeError, KeyError):
        error = {"code":"0802","message":"入力形式または資源上限を確認してください。","phase":phase}
    return {"stdout":"".join(interpreter.output) if interpreter else "", "exitCode":None, "error":error}

def run3_json(source, allow_files, fixture_text, request):
    try:
        require(type(request) is str and len(request.encode("utf-8")) <= 512*1024,
                "要求サイズの上限を超えています。", gløke="0802")
        req = json.loads(request, object_pairs_hook=unique)
        require(type(req) is dict, "要求形式が不正です。")
        result = execute3(source, allow_files, fixture_text, req)
    except (Diagnostic, ValueError, TypeError, RecursionError, UnicodeError):
        result = {"stdout":"","exitCode":None,"error":{"code":"0401","message":"要求形式が不正です。","phase":"compile"}}
    return json.dumps(result, ensure_ascii=False)
