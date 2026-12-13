"""Value records and typed host record arrays for Alpess 3.0."""
from dataclasses import dataclass
from itertools import chain
from frontend import (Parser, Checker, Diagnostic, Expression, ArrayType,
                      BOOLEAN, STRING, PRELUDE)
from interpreter import Interpreter

def need(jal, vel, ast=None, gløke="0401"):
    if not jal:
        raise Diagnostic(ast, gløke, vel)

@dataclass(frozen=True)
class RecordType:
    module: str
    name: str
    public: bool
    fields: tuple

@dataclass(frozen=True)
class RecordValue:
    type: RecordType
    values: tuple

class RecordParser(Parser):
    def __init__(self, source, records=None):
        super().__init__(source)
        self.records = {} if records is None else dict(records)

    def named_type(self, token):
        if token.value in self.records:
            return self.records[token.value]
        return super().named_type(token)

    def record(self, module, public):
        ast = self.take("name")
        name = ast.value
        need(name not in self.records and name not in PRELUDE
             and name not in self.functions and name not in self.links
             and name not in self.standard,
             "型名が重複しています。", ast, "0302")
        self.take(":")
        self.take("newline")
        self.take("indent")
        fields = []
        while self.token.kind != "dedent":
            visible = bool(self.accept("wēluba"))
            self.take("sace")
            member = self.take("name")
            self.take(":")
            width = self.typename()
            need(width in (32,64,BOOLEAN,STRING) or public_rows(width),
                 "レコードのフィールドは整数・真偽値・文字列・公開レコード配列に対応します。",member)
            need(member.value not in {f[0] for f in fields},
                 "フィールド名が重複しています。",member,"0302")
            self.take("newline")
            fields.append((member.value,width,visible))
            need(len(fields)<=32,"フィールドは32個までです。",member,"0802")
        self.take("dedent")
        need(bool(fields),"レコードにはフィールドが必要です。",ast)
        self.records[name]=RecordType(module,name,public,tuple(fields))

    def sequence(self, item, close=")"):
        if close!=")" or item!=self.expression:
            return super().sequence(item,close)
        def argument():
            if self.token.kind=="name":
                nxt=next(self.tokens)
                self.tokens=chain((nxt,),self.tokens)
                if nxt.kind=="=":
                    ast=self.take("name")
                    self.take("=")
                    return Expression(ast,"named_arg",ast.value,(self.expression(),))
            return self.expression()
        return super().sequence(argument,close)

class RecordChecker(Checker):
    def concrete_width(self, expr):
        if expr.kind=="call" and expr.value in self.module.records:
            return self.module.records[expr.value]
        if expr.kind=="record":
            return expr.value[0]
        if expr.kind=="named_arg":
            raise Diagnostic(expr.token,"0401","名前付き引数はレコード構築専用です。")
        if expr.kind=="field":
            base=self.concrete_width(expr.operands[0])
            if isinstance(base,RecordType):
                for name,width,visible in base.fields:
                    if name==expr.value:
                        need(base.module==self.module.name or visible,
                             "非公開フィールドです。",expr.token,"0303")
                        return width
                raise Diagnostic(expr.token,"0301","フィールドがありません。")
        return super().concrete_width(expr)

    def infer_scalar(self,members):
        for item in members:
            width=self.concrete_width(item)
            if isinstance(width,RecordType):
                return width
            if width:
                break
        return super().infer_scalar(members)

    def value(self, expr, expected=0, *, reachable=True):
        if expr.kind=="record":
            width=expr.value[0]
            need(not expected or width==expected,"レコード型が一致しません。",expr.token)
            return width
        if expr.kind=="call" and expr.value in self.module.records:
            width=self.module.records[expr.value]
            need(not expected or width==expected,"レコード型が一致しません。",expr.token)
            need(len(expr.operands)==len(width.fields),"全フィールドを指定してください。",expr.token,"0404")
            named=[x.kind=="named_arg" for x in expr.operands]
            need(all(named) or not any(named),"名前付き引数と位置引数を混用できません。",expr.token)
            by_name={name:w for name,w,_ in width.fields}
            names=tuple(x.value for x in expr.operands) if all(named) else tuple(by_name)
            need(len(set(names))==len(names) and set(names)==set(by_name),
                 "フィールド名が一致しません。",expr.token)
            values=tuple(x.operands[0] for x in expr.operands) if all(named) else expr.operands
            for name,item in zip(names,values):
                self.value(item,by_name[name],reachable=reachable)
            expr.kind="record"
            expr.value=(width,names)
            expr.operands=values
            expr.width=width
            return width
        return super().value(expr,expected,reachable=reachable)

class RecordInterpreter(Interpreter):
    def expression(self,node,frame):
        if node.kind=="record":
            self.tick()
            width,names=node.value
            self.reserve(16+len(names)*16,node.token)
            values={name:self.expression(arg,frame) for name,arg in zip(names,node.operands)}
            return RecordValue(width,tuple(values[name] for name,_,_ in width.fields))
        if node.kind=="field" and isinstance(node.operands[0].width,RecordType):
            self.tick()
            base=self.expression(node.operands[0],frame)
            for index,(name,_,_) in enumerate(base.type.fields):
                if name==node.value:
                    return base.values[index]
            raise Diagnostic(node.token,"0301","フィールドがありません。")
        return super().expression(node,frame)

def row_array(width):
    return isinstance(width,ArrayType) and isinstance(width.element,RecordType)

def public_rows(width):
    return row_array(width) and width.element.public and all(
        visible and field_type in (64,BOOLEAN,STRING)
        for _,field_type,visible in width.element.fields)
