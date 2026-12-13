"""Alpess 3.0 checked multi-file native compiler, Linux x86-64."""
from dataclasses import fields,is_dataclass
from pathlib import Path
import os
import platform
import subprocess
from tempfile import TemporaryDirectory
from frontend import Diagnostic, Expression, ERROR, FILE_EFFECT
from modules3 import compile_project, qualified
from records3 import RecordType
from async3 import TaskType, Cleanup, Throw
from network3 import NET, GET, POST
from x86_64 import Encoder

def walk(node):
    # The checked AST has no backreferences. Do not descend into the same
    # object more than once, e.g. shared subexpressions of compound assignment.
    seen=set()
    pending=[node]
    while pending:
        item=pending.pop()
        if is_dataclass(item):
            if id(item) in seen:
                continue
            seen.add(id(item))
            yield item
            pending.extend(getattr(item,f.name) for f in fields(item))
        elif isinstance(item,(list,tuple)):
            pending.extend(item)
        elif isinstance(item,dict):
            pending.extend(item.values())

def unsupported(token):
    raise Diagnostic(token,"0701","このネイティブ実行形式ではタスク・例外処理・HTTPを使用できません。")

def native_functions(sources,entry,grants):
    _,functions,root=compile_project(sources,entry,grants)
    start=qualified(root,"asmel")
    for fn in functions.values():
        if getattr(fn,"asynchronous",False) or NET in fn.effects:
            unsupported(fn.token)
        for item in walk(fn):
            if isinstance(item,(TaskType,Cleanup,Throw)):
                unsupported(getattr(item,"token",fn.token))
            if isinstance(item,Expression):
                if item.kind in ("await","cancel") or (item.kind=="call" and item.value in (GET,POST,"viezoba")):
                    unsupported(item.token)
                if item.kind=="field" and item.operands[0].width==ERROR and item.value=="souj":
                    unsupported(item.token)
                if item.kind=="call" and item.value==start:
                    item.value="asmel"
    functions["asmel"]=functions.pop(start)
    return functions

class Encoder3(Encoder):
    def expression(self,expr):
        if expr.kind=="record":
            width,names=expr.value
            # The runtime array layout is a length followed by 8-byte values.
            # Evaluate named arguments in source order, store in field order.
            order={name:i for i,(name,_,_) in enumerate(width.fields)}
            self.opcode("48 bf",len(names).to_bytes(8,"little"))
            self.call("alpess_array_new")
            self.opcode("50")
            self.stack_slots+=1
            for name,value in zip(names,expr.operands):
                self.expression(value)
                self.opcode("48 8b 0c 24")
                self.opcode("48 89 81",(8*(order[name]+1)).to_bytes(4,"little",signed=True))
            self.opcode("58")
            self.stack_slots-=1
            return
        if expr.kind=="field" and isinstance(expr.operands[0].width,RecordType):
            base=expr.operands[0]
            order=next(i for i,(name,_,_) in enumerate(base.width.fields) if name==expr.value)
            self.expression(base)
            self.opcode("48 8b 80",(8*(order+1)).to_bytes(4,"little",signed=True))
            return
        return super().expression(expr)

def build_native(sources,entry,output,*,grants=frozenset(),fixture="",object_only=False):
    if platform.system()!="Linux" or platform.machine()!="x86_64":
        raise Diagnostic(None,"0701","Linux x86-64が必要です。")
    if grants-{FILE_EFFECT}:
        unsupported(None)
    if fixture and FILE_EFFECT not in grants:
        raise Diagnostic(None,"0506","仮想ファイルには権限が必要です。")
    functions=native_functions(sources,entry,grants)
    fixtures={"lesson/welcome.txt":fixture} if FILE_EFFECT in grants else {}
    assembly=Encoder3(functions,fixtures).assembly()
    output=Path(output).absolute()
    with TemporaryDirectory(prefix=".loveta3-",dir=output.parent) as folder:
        stage=Path(folder)
        source=stage/"code.s"
        product=stage/"product"
        source.write_text(assembly,encoding="ascii")
        command=["cc","-x","assembler",str(source)]
        if object_only:
            command+=["-c"]
        else:
            command+=["-x","c",str(Path(__file__).with_name("runtime.c"))]
        try:
            subprocess.run(command+["-o",str(product)],check=True,timeout=30)
        except (subprocess.CalledProcessError,subprocess.TimeoutExpired,OSError) as exc:
            raise Diagnostic(None,"0701","ELFの生成に失敗しました。") from exc
        os.replace(product,output)
