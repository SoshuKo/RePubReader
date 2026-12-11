"""Parse and check the native single-file subset of ALP-LS-210."""

import operator
import re
import unicodedata
from dataclasses import dataclass


RESERVED = set("""
çimen jetanen sace rēvuma kēnula gélat sem møpila nēen aw wēluba chi
ma nela firint suç we smaxen brefen welten naken jal nol de vitt nø amla
vusnen vatten fafaen cekt çefuna nopen makwieg por wuinélt
""".split())
BOOLEAN = 1
STRING = 2
FILE_RESULT = 3  # dēluca[zēlipa, viezoba]
ERROR = 4  # viezoba
UNIT = 5  # vøçabe
WRITE_RESULT = 6  # dēluca[vøçabe, viezoba]
FILE_EFFECT = "mēsle"
FILE_READ = "mēsle.viplueen"
FILE_WRITE = "mēsle.swuzebien"
MOKO_EFFECT = "moko"
MOKO_SESSION = 7
MOKO_RESOURCE = 8
MOKO_SESSION_RESULT = 9
MOKO_SEARCH_RESULT = 10
MOKO_RESOURCE_RESULT = 11
MOKO_TYPES = {"moko.pémta": MOKO_SESSION, "moko.ceslørt": MOKO_RESOURCE}
RESULT_ARMS = {"dluçeben", "foxēten"}
FIELDS = {ERROR: {"gløke": 32, "vel": STRING}, MOKO_RESOURCE: {"ema": STRING, "vel": STRING}}
TYPES = {"pølvate": 64, "pølvate32": 32, "pølvate64": 64, "gøsima": BOOLEAN, "zēlipa": STRING}
LENGTH_FUNCTIONS = {"gensen", "døziva", "zēlipa.gép"}
ORDERING = {"<", "<=", ">", ">="}
EQUALITY = {"==", "!="}
COMPARISONS = {
    "==": operator.eq, "!=": operator.ne,
    "<": operator.lt, "<=": operator.le, ">": operator.gt, ">=": operator.ge,
}
PRELUDE = set(TYPES) | {
    "zēloma", "fofulen", "gensen", "døziva", "pēmuca", "cafen", "viezoba", "snostuien",
    "pølvate8", "pølvate16", "pølvate128", "vemat", "vemat8", "vemat16", "vemat32",
    "vemat64", "vemat128", "fēzume", "fēzume32", "fēzume64", "pécz", "zēlipa",
    "vøçabe", "démø", "lēm", "zømina", "fēloma", "køvola", "dēluca", "téska", "fēma",
}
PRECEDENCE = dict.fromkeys(EQUALITY, 2) | dict.fromkeys(ORDERING, 3) | {
    "vitt": 0, "de": 1, "we": 2, "+": 10, "-": 10, "*": 20,
}
ASSIGNMENTS = {"=", "+=", "-=", "*="}
ALPHABET = "a-zA-ZáéēøçðÁÉĒØÇÐ_"
IDENTIFIER = re.compile(rf"[{ALPHABET}][{ALPHABET}0-9]*")
INTEGER = re.compile(
    r"0x[0-9a-fA-F](?:_?[0-9a-fA-F])*|0b[01](?:_?[01])*|"
    r"0o[0-7](?:_?[0-7])*|[0-9](?:_?[0-9])*"
)
LEXEME = re.compile(
    r'(?P<string>"(?:[^"\\]|\\.)*")|(?P<number>[0-9]\w*)|'
    r"(?P<name>[^\W\d][\w\u0300-\u036f]*)|"
    r"(?P<symbol>->|==|!=|<=|>=|\+=|-=|\*=|[()[\]{}.+,*\-:=<>])"
)
DELIMITERS = {"(": ")", "[": "]", "{": "}"}
ESCAPES = {"\\": "\\", '"': '"', "'": "'", "n": "\n", "r": "\r",
           "t": "\t", "0": "\0"}


@dataclass(frozen=True)
class Token:
    kind: str
    value: str
    line: int
    column: int
    spelling: str = ""


class Diagnostic(Exception):
    def __init__(self, token, code, message, **details):
        self.token = token
        self.code = code
        self.details = details
        super().__init__(message)


def lex(source):
    source = source.removeprefix("\ufeff").replace("\r\n", "\n")
    indent = 0
    delimiters = []
    for line_number, line in enumerate(source.split("\n"), 1):
        carriage_return = line.find("\r")
        if carriage_return != -1:
            token = Token("", "\r", line_number, carriage_return + 1)
            raise Diagnostic(token, "0101", "単独の CR は使えません。")
        column = len(line) - len(line.lstrip(" "))
        if column == len(line) or line[column] == "#":
            continue
        first = Token("", "", line_number, column + 1)
        if not delimiters:
            if column % 4 or column > indent + 4 or line[column] == "\t":
                raise Diagnostic(first, "0102", "字下げは4スペース単位で指定してください。")
            if column > indent:
                yield Token("indent", "", line_number, column + 1)
            for _ in range(column, indent, 4):
                yield Token("dedent", "", line_number, column + 1)
            indent = column
        while column < len(line):
            char = line[column]
            if char == "#":
                break
            if char == " ":
                column += 1
                continue
            match = LEXEME.match(line, column)
            if not match:
                token = Token("", char, line_number, column + 1)
                if char == '"':
                    raise Diagnostic(token, "0103", "文字列が閉じていません。")
                if char == "\t" or unicodedata.category(char) == "Cf":
                    raise Diagnostic(token, "0101", "字句内に使えない制御文字です。")
                raise Diagnostic(token, None, f"この実装で扱えない字句です: {char!r}")
            kind, value = match.lastgroup, match[0]
            token = Token(kind, value, line_number, column + 1)
            if kind == "name":
                normal = unicodedata.normalize("NFC", value)
                if not IDENTIFIER.fullmatch(normal):
                    raise Diagnostic(token, "0201", f"無効な識別子です: {value}")
                kind = normal if normal in RESERVED else kind
                token = Token(kind, normal, line_number, column + 1, value)
            elif kind == "number" and not INTEGER.fullmatch(value):
                raise Diagnostic(token, "0103", f"無効な整数リテラルです: {value}")
            elif kind == "symbol":
                token = Token(value, value, line_number, column + 1)
                if value in DELIMITERS:
                    delimiters.append(DELIMITERS[value])
                elif value in DELIMITERS.values():
                    if not delimiters or delimiters.pop() != value:
                        raise Diagnostic(token, "0201", "対応する開き括弧がありません。")
            yield token
            column = match.end()
        if not delimiters:
            yield Token("newline", "", line_number, len(line) + 1)
    if delimiters:
        raise Diagnostic(Token("eof", "", line_number, 1), "0202", "閉じ括弧が必要です。")
    for _ in range(0, indent, 4):
        yield Token("dedent", "", line_number, 1)
    yield Token("eof", "", line_number, 1)


def decode_string(token):
    result = []
    text = token.value[1:-1]
    cursor = 0
    while cursor < len(text):
        char = text[cursor]
        cursor += 1
        if char != "\\":
            result.append(char)
            continue
        escape = text[cursor]
        cursor += 1
        if escape in ESCAPES:
            result.append(ESCAPES[escape])
            continue
        scalar = re.match(r"\{([0-9a-fA-F]{1,6})\}", text[cursor:]) if escape == "u" else None
        if scalar:
            codepoint = int(scalar[1], 16)
            if codepoint <= 0x10FFFF and not 0xD800 <= codepoint <= 0xDFFF:
                result.append(chr(codepoint))
                cursor += scalar.end()
                continue
        raise Diagnostic(token, "0103", "無効な文字列エスケープです。")
    return "".join(result)


@dataclass(frozen=True)
class ArrayType:
    element: int


@dataclass(frozen=True)
class DictionaryType:
    key: int
    value: int


ValueType = int | ArrayType | DictionaryType
COLLECTIONS = (ArrayType, DictionaryType)
RESULT_PAYLOADS = {
    FILE_RESULT: STRING, WRITE_RESULT: UNIT, MOKO_SESSION_RESULT: MOKO_SESSION,
    MOKO_SEARCH_RESULT: ArrayType(MOKO_RESOURCE), MOKO_RESOURCE_RESULT: MOKO_RESOURCE,
}
OPERATIONS = {
    FILE_READ: (FILE_EFFECT, FILE_RESULT, (STRING,)),
    FILE_WRITE: (FILE_EFFECT, WRITE_RESULT, (STRING, STRING)),
    "moko.ciezen": (MOKO_EFFECT, MOKO_SESSION_RESULT, ()),
    "moko.tacrēnen": (MOKO_EFFECT, WRITE_RESULT, (MOKO_SESSION,)),
    "moko.sēnit": (MOKO_EFFECT, MOKO_SEARCH_RESULT, (MOKO_SESSION, STRING)),
    "moko.sampo": (MOKO_EFFECT, MOKO_RESOURCE_RESULT, (MOKO_SESSION, STRING)),
}


@dataclass
class Expression:
    token: Token
    kind: str
    value: int | str
    operands: tuple = ()
    width: ValueType = 0
    constant: int | None = None
    slot: int = 0


@dataclass
class Binding:
    token: Token
    width: ValueType
    mutable: bool
    slot: int = 0


@dataclass
class Declaration:
    binding: Binding
    initial: Expression


@dataclass
class Assignment:
    target: Expression
    value: Expression


@dataclass
class Return:
    value: Expression


@dataclass
class Conditional:
    arms: list[tuple[Expression, list["Statement"]]]
    otherwise: list["Statement"] | None


@dataclass
class ResultArm:
    token: Token
    binding: Binding | None
    unit_pattern: bool
    body: list["Statement"]


@dataclass
class ResultMatch:
    value: Expression
    arms: list[ResultArm]
    slot: int = 0


@dataclass
class While:
    condition: Expression
    body: list["Statement"]


@dataclass
class ForRange:
    binding: Binding
    arguments: tuple[Expression, ...]
    body: list["Statement"]
    limit_slot: int = 0
    step_slot: int = 0


@dataclass
class ForEach:
    binding: Binding
    iterable: Expression
    body: list["Statement"]
    array_slot: int = 0
    index_slot: int = 0


@dataclass
class LoopControl:
    token: Token


Statement = Expression | Declaration | Assignment | Return | Conditional | ResultMatch | While | ForRange | ForEach | LoopControl


@dataclass
class Function:
    token: Token
    parameters: tuple[Binding, ...]
    width: ValueType
    statements: list[Statement]
    effects: frozenset[str]
    slots: int = 0


class Parser:
    def __init__(self, source, *, moko=False):
        self.tokens = iter(lex(source))
        self.token = next(self.tokens)
        self.moko = moko
        self.modules = {FILE_EFFECT, MOKO_EFFECT} if moko else {FILE_EFFECT}

    def take(self, kind):
        token = self.token
        if token.kind != kind:
            raise Diagnostic(token, "0201", f"{kind} が必要です（実際: {token.value or token.kind}）。")
        self.token = next(self.tokens)
        return token

    def accept(self, kind):
        if self.token.kind == kind:
            return self.take(kind)
        return None

    def sequence(self, item, close=")"):
        if self.token.kind == close:
            return ()
        result = [item()]
        while self.accept(","):
            if self.token.kind == close:
                break
            result.append(item())
        return tuple(result)

    def typename(self):
        token = self.take("name")
        if token.value == "dēluca":
            self.take("[")
            payload = self.typename()
            self.take(",")
            second = self.take("name")
            self.take("]")
            if second.value == "viezoba":
                for result, success in RESULT_PAYLOADS.items():
                    if payload == success:
                        return result
            raise Diagnostic(token, None, "この実装で扱えない dēluca の型です。")
        if token.value == "viezoba":
            return ERROR
        if token.value == "vøçabe":
            return UNIT
        if token.value in ("zømina", "fēloma"):
            self.take("[")
            first_token = self.take("name")
            if token.value == "fēloma":
                first = self.scalar_type(first_token)
                self.take(",")
                collection = DictionaryType(first, self.scalar_type(self.take("name")))
            else:
                collection = ArrayType(self.named_type(first_token))
            self.take("]")
            return collection
        return self.named_type(token)

    def named_type(self, token):
        if self.moko and token.value == MOKO_EFFECT:
            self.take(".")
            member = self.take("name")
            width = MOKO_TYPES.get(f"moko.{member.value}")
            if width is None:
                raise Diagnostic(member, None, f"この実装で扱えない MOKO の型です: {member.value}")
            return width
        return self.scalar_type(token)

    @staticmethod
    def scalar_type(token):
        if token.value not in TYPES:
            raise Diagnostic(token, None, f"この実装で扱えない型です: {token.value}")
        return TYPES[token.value]

    def parameter(self):
        name = self.take("name")
        self.take(":")
        return Binding(name, self.typename(), mutable=False)

    def function(self):
        self.take("çimen")
        name = self.take("name")
        self.take("(")
        parameters = self.sequence(self.parameter)
        self.take(")")
        if len(parameters) > 6:
            raise Diagnostic(name, None, "この実装の引数は6個までです。")
        self.take("->")
        width = self.typename()
        effects = ()
        if self.accept("por"):
            self.take("[")
            effects = self.sequence(self.effect, "]")
            self.take("]")
        return Function(name, parameters, width, self.block(), frozenset(effects))

    def effect(self):
        token = self.take("name")
        if token.value not in self.modules:
            raise Diagnostic(token, None, f"この実装で扱えない権限です: {token.value}")
        return token.value

    def block(self):
        self.take(":")
        self.take("newline")
        self.take("indent")
        statements = [self.statement()]
        while self.token.kind != "dedent":
            statements.append(self.statement())
        self.take("dedent")
        return statements

    def statement(self):
        if self.accept("smaxen"):
            return self.result_match()
        if self.accept("ma"):
            arms = [(self.expression(), self.block())]
            while self.accept("nela"):
                if not self.accept("ma"):
                    return Conditional(arms, self.block())
                arms.append((self.expression(), self.block()))
            return Conditional(arms, None)

        if self.accept("firint"):
            return While(self.expression(), self.block())
        if self.accept("suç"):
            name = self.take("name")
            self.take("we")
            iterable = self.expression()
            if iterable.kind == "call" and iterable.value == "pēmuca":
                if len(iterable.operands) not in (2, 3):
                    raise Diagnostic(iterable.token, "0404", "pēmuca の引数は2個か3個です。")
                return ForRange(Binding(name, 64, mutable=False), iterable.operands, self.block())
            return ForEach(Binding(name, 0, mutable=False), iterable, self.block())

        if self.token.kind in ("welten", "naken"):
            statement = LoopControl(self.take(self.token.kind))
        elif keyword := self.accept("brefen"):
            value = Expression(keyword, "unit", "") if self.token.kind == "newline" else self.expression()
            statement = Return(value)
        elif self.token.kind in ("sace", "jetanen"):
            mutable = self.take(self.token.kind).kind == "jetanen"
            name = self.take("name")
            width = self.typename() if self.accept(":") else 0
            self.take("=")
            statement = Declaration(Binding(name, width, mutable), self.expression())
        else:
            statement = self.expression()
            if self.token.kind in ASSIGNMENTS:
                operator = self.take(self.token.kind)
                if statement.kind == "index" and statement.operands[0].kind == "name":
                    if operator.kind != "=":
                        raise Diagnostic(operator, None, "添字を使う代入は = に対応します。")
                elif statement.kind != "name":
                    raise Diagnostic(operator, "0203", "代入先には変数名を指定してください。")
                value = self.expression()
                if operator.kind != "=":
                    value = Expression(operator, "arithmetic", operator.kind[0], (statement, value))
                statement = Assignment(statement, value)
        self.take("newline")
        return statement

    def result_match(self):
        value = self.expression()
        self.take(":")
        self.take("newline")
        self.take("indent")
        arms = []
        while self.accept("ma"):
            type_token = self.take("name")
            self.take(".")
            variant = self.take("name")
            if type_token.value != "dēluca" or variant.value not in RESULT_ARMS:
                raise Diagnostic(variant, None, "この実装では dēluca の成功・失敗パターンに対応します。")
            self.take("(")
            unit_pattern = bool(self.accept("("))
            binding = None
            if unit_pattern:
                self.take(")")
            else:
                name = self.take("name")
                if name.value != "_":
                    binding = Binding(name, 0, mutable=False)
            self.take(")")
            arms.append(ResultArm(variant, binding, unit_pattern, self.block()))
        self.take("dedent")
        return ResultMatch(value, arms)

    def expression(self, minimum=0):
        token = self.token
        if self.accept("("):
            if self.accept(")"):
                left = Expression(token, "unit", "")
            else:
                left = self.expression()
                self.take(")")
        elif token.kind in ("-", "nø"):
            self.take(token.kind)
            kind = "arithmetic" if token.kind == "-" else "negation"
            left = Expression(token, kind, token.kind, (self.expression(30),))
            return self.binary_expression(left, minimum)
        elif token.kind in ("jal", "nol"):
            self.take(token.kind)
            left = Expression(token, "boolean", int(token.kind == "jal"))
        elif self.accept("number"):
            base = {"0b": 2, "0o": 8, "0x": 16}.get(token.value[:2], 10)
            try:
                value = int(token.value, base)
            except ValueError as error:
                raise Diagnostic(token, "0802", "整数リテラルが実装上限を超えています。") from error
            left = Expression(token, "integer", value)
        elif self.accept("string"):
            left = Expression(token, "string", decode_string(token))
        elif self.accept("["):
            left = Expression(token, "array", "", self.sequence(self.expression, "]"))
            self.take("]")
        elif self.accept("{"):
            entries = self.sequence(self.dictionary_entry, "}")
            left = Expression(token, "dictionary", "", tuple(item for entry in entries for item in entry))
            self.take("}")
        else:
            name = self.take("name")
            left = Expression(name, "name", name.value)
            if self.accept("."):
                member = self.take("name")
                if self.token.kind == "(":
                    left.value += "." + member.value
                else:
                    left = Expression(member, "field", member.value, (left,))
            if self.accept("("):
                left.kind = "call"
                left.operands = self.sequence(self.expression)
                self.take(")")

        while start := self.accept("["):
            index = self.expression()
            self.take("]")
            left = Expression(start, "index", "", (left, index))
        return self.binary_expression(left, minimum)

    def dictionary_entry(self):
        key = self.expression()
        self.take(":")
        return key, self.expression()

    def binary_expression(self, left, minimum):
        while PRECEDENCE.get(self.token.kind, -1) >= minimum:
            operator = self.take(self.token.kind)
            comparison = operator.kind in COMPARISONS or operator.kind == "we"
            # Parentheses start a fresh expression. Outside them a comparison
            # cannot be the unparenthesized operand of another comparison.
            right = self.expression(4 if comparison else PRECEDENCE[operator.kind] + 1)
            if comparison and (self.token.kind in COMPARISONS or self.token.kind == "we"):
                raise Diagnostic(self.token, "0203", "比較を連ねる場合は括弧が必要です。")
            if operator.kind in ("de", "vitt"):
                kind = "logical"
            else:
                kind = "comparison" if comparison else "arithmetic"
            left = Expression(operator, kind, operator.kind, (left, right))
        return left

    def parse(self):
        functions = {}
        imports = set()
        while self.token.kind != "eof":
            if self.accept("nēen"):
                module = self.take("name")
                if module.value not in self.modules:
                    raise Diagnostic(module, None, f"この実装で扱えないモジュールです: {module.value}")
                if module.value in imports:
                    raise Diagnostic(module, "0302", f"インポートが重複しています: {module.value}")
                imports.add(module.value)
                self.take("newline")
                continue
            function = self.function()
            name = function.token.value
            if name in functions:
                original = functions[name].token.spelling
                code = "0302" if original == function.token.spelling else "0104"
                raise Diagnostic(function.token, code, f"関数名が重複しています: {name}")
            if name in PRELUDE:
                raise Diagnostic(function.token, "0302", f"関数名が重複しています: {name}")
            functions[name] = function
        return functions, imports, self.token


def check_range(token, value, width):
    if not -(1 << (width - 1)) <= value < (1 << (width - 1)):
        raise Diagnostic(token, "0601", f"定数が pølvate{width} の範囲を超えています。")
    return value


def type_name(width):
    if isinstance(width, ArrayType):
        return f"zømina[{type_name(width.element)}]"
    if isinstance(width, DictionaryType):
        return f"fēloma[{type_name(width.key)}, {type_name(width.value)}]"
    if width == BOOLEAN:
        return "gøsima"
    if width == STRING:
        return "zēlipa"
    if width in RESULT_PAYLOADS:
        return f"dēluca[{type_name(RESULT_PAYLOADS[width])}, viezoba]"
    if width == UNIT:
        return "vøçabe"
    if width == ERROR:
        return "viezoba"
    if width in MOKO_TYPES.values():
        return next(name for name, value in MOKO_TYPES.items() if value == width)
    return f"pølvate{width}"


class Checker:
    def __init__(self, functions, function, imports, grants):
        self.functions = functions
        self.function = function
        self.imports = imports
        self.grants = grants
        self.effects = self.function_effects(function)
        self.bindings = {}
        self.loop_controls = []
        for parameter in function.parameters:
            self.declare(parameter)

    def declare(self, binding):
        name = binding.token.value
        previous = self.bindings.get(name)
        if previous is not None or name in PRELUDE:
            code = "0302"
            if previous is not None and previous.token.spelling != binding.token.spelling:
                code = "0104"
            raise Diagnostic(binding.token, code, f"既存の名前と重複しています: {name}")
        binding.slot = self.allocate_slot()
        self.bindings[name] = binding

    def allocate_slot(self):
        self.function.slots += 1
        return self.function.slots

    def binding(self, expression):
        binding = self.bindings.get(expression.value)
        if binding is None:
            raise Diagnostic(expression.token, "0301", f"未定義の名前です: {expression.value}")
        expression.slot = binding.slot
        return binding

    def callee(self, expression):
        if expression.value in self.bindings:
            raise Diagnostic(expression.token, "0401", f"この値は呼び出せません: {expression.value}")
        function = self.functions.get(expression.value)
        if function is None:
            raise Diagnostic(expression.token, "0301", f"未定義の関数です: {expression.value}")
        missing = self.function_effects(function) - self.effects
        if missing:
            effects = ", ".join(sorted(missing))
            raise Diagnostic(expression.token, "0506", f"{expression.value} の呼び出しには por [{effects}] が必要です。")
        return function

    def function_effects(self, function):
        return function.effects | self.grants if function.token.value == "asmel" else function.effects

    def concrete_width(self, expression):
        if expression.kind == "name":
            return self.binding(expression).width
        if expression.kind == "call" and expression.value != "zēloma":
            if expression.value in LENGTH_FUNCTIONS:
                return 64
            if expression.value in OPERATIONS:
                return OPERATIONS[expression.value][1]
            return self.callee(expression).width
        if expression.kind == "field":
            base = self.concrete_width(expression.operands[0])
            width = FIELDS.get(base, {}).get(expression.value)
            if width is None:
                raise Diagnostic(expression.token, "0401", f"{type_name(base)} に {expression.value} フィールドはありません。")
            return width
        if expression.kind == "array":
            return self.array_type(expression)
        if expression.kind == "dictionary":
            return self.dictionary_type(expression)
        if expression.kind == "index":
            collection = self.collection_type(expression.operands[0])
            return collection.element if isinstance(collection, ArrayType) else collection.value
        if expression.kind == "string":
            return STRING
        if expression.kind == "unit":
            return UNIT
        if expression.kind in ("boolean", "comparison", "negation", "logical"):
            return BOOLEAN
        if expression.kind == "arithmetic":
            for operand in expression.operands:
                width = self.concrete_width(operand)
                if width:
                    return width
        return 0

    def array_type(self, expression, expected=0):
        if expression.kind != "array":
            width = self.concrete_width(expression)
            if not isinstance(width, ArrayType):
                raise Diagnostic(expression.token, None, "この実装では配列 zømina を指定してください。")
            return width
        if isinstance(expected, ArrayType):
            return expected
        if not expression.operands:
            raise Diagnostic(expression.token, "0402", "空配列には要素型の指定が必要です。")
        return ArrayType(self.infer_scalar(expression.operands))

    def dictionary_type(self, expression, expected=0):
        if isinstance(expected, DictionaryType):
            return expected
        if not expression.operands:
            raise Diagnostic(expression.token, "0402", "空の辞書にはキーと値の型指定が必要です。")
        return DictionaryType(self.infer_scalar(expression.operands[::2]),
                              self.infer_scalar(expression.operands[1::2]))

    def infer_scalar(self, members):
        for item in members:
            width = self.concrete_width(item)
            if width and width not in TYPES.values():
                raise Diagnostic(item.token, None, "この型の値はコレクションの要素として扱えません。")
            if width:
                return width
        return 64

    def collection_type(self, expression):
        width = self.concrete_width(expression)
        if not isinstance(width, COLLECTIONS):
            raise Diagnostic(expression.token, None, "この実装では配列または辞書を指定してください。")
        return width

    def index(self, expression, reachable):
        base, index = expression.operands
        collection = self.value(base, reachable=reachable)
        if isinstance(collection, DictionaryType):
            self.value(index, collection.key, reachable=reachable)
        elif self.value(index, reachable=reachable) not in (32, 64):
            raise Diagnostic(index.token, "0401", "配列の添字には整数が必要です。")

    def value(self, expression, expected=0, *, reachable=True):
        def operand(node, width):
            return self.value(node, width, reachable=reachable)

        if expression.kind == "array":
            width = self.array_type(expression, expected)
        elif expression.kind == "dictionary":
            width = self.dictionary_type(expression, expected)
        else:
            width = self.concrete_width(expression) or expected or 64
        if expected and width != expected:
            raise Diagnostic(expression.token, "0401",
                             f"期待型 {type_name(expected)}、実際の型 {type_name(width)}。",
                             expected_type=type_name(expected), actual_type=type_name(width))
        expression.width = width
        kind = expression.kind
        if kind == "integer":
            if width not in (32, 64):
                raise Diagnostic(expression.token, "0401", f"整数を {type_name(width)} として使えません。")
            expression.constant = check_range(expression.token, expression.value, width)
        elif kind in ("boolean", "unit"):
            expression.constant = expression.value if kind == "boolean" else 0
        elif kind == "array":
            for item in expression.operands:
                operand(item, width.element)
        elif kind == "dictionary":
            for index, item in enumerate(expression.operands):
                operand(item, width.key if index % 2 == 0 else width.value)
        elif kind == "index":
            self.index(expression, reachable)
        elif kind == "field":
            operand(expression.operands[0], 0)
        elif kind == "call" and expression.value in OPERATIONS:
            effect, _, parameters = OPERATIONS[expression.value]
            if effect not in self.imports:
                raise Diagnostic(expression.token, "0301", f"{effect} をインポートしてください。")
            if effect not in self.effects:
                raise Diagnostic(expression.token, "0506", f"{effect} の操作権限が必要です。")
            self.check_arity(expression, len(parameters))
            for argument, parameter in zip(expression.operands, parameters):
                operand(argument, parameter)
        elif kind == "call" and expression.value in LENGTH_FUNCTIONS:
            self.check_arity(expression, 1)
            argument = expression.operands[0]
            if expression.value == "zēlipa.gép":
                operand(argument, STRING)
            else:
                value_width = operand(argument, 0)
                if value_width != STRING and not isinstance(value_width, COLLECTIONS):
                    raise Diagnostic(argument.token, "0401", "文字列、配列、辞書のいずれかが必要です。")
        elif kind == "call" and expression.value != "zēloma":
            function = self.callee(expression)
            self.check_arity(expression, len(function.parameters))
            for argument, parameter in zip(expression.operands, function.parameters):
                operand(argument, parameter.width)
        elif kind == "arithmetic":
            self.arithmetic(expression, reachable)
        elif kind == "comparison" and expression.value == "we":
            left, right = expression.operands
            right_width = self.concrete_width(right)
            key_width = right_width.key if isinstance(right_width, DictionaryType) else STRING
            operand(left, key_width)
            operand(right, right_width if isinstance(right_width, DictionaryType) else STRING)
        elif kind == "comparison":
            left, right = expression.operands
            value_width = self.concrete_width(left) or self.concrete_width(right) or 64
            if value_width not in TYPES.values():
                raise Diagnostic(expression.token, None, "この型の値の比較は実装範囲外です。")
            if value_width == BOOLEAN and expression.value in ORDERING:
                raise Diagnostic(expression.token, "0401", "順序比較には整数または文字列が必要です。")
            operand(left, value_width)
            operand(right, value_width)
            if left.constant is not None and right.constant is not None:
                expression.constant = int(COMPARISONS[expression.value](left.constant, right.constant))
        elif kind == "negation":
            (inner,) = expression.operands
            operand(inner, BOOLEAN)
            if inner.constant is not None:
                expression.constant = 1 - inner.constant
        elif kind == "logical":
            left, right = expression.operands
            operand(left, BOOLEAN)
            stop = int(expression.value == "vitt")
            # Type-check the right operand even when evaluation skips it.
            self.value(right, BOOLEAN, reachable=reachable and left.constant == 1 - stop)
            if left.constant == stop:
                expression.constant = stop
            elif left.constant is not None and right.constant is not None:
                expression.constant = right.constant
        elif kind not in ("name", "string"):
            raise Diagnostic(expression.token, "0401", f"{type_name(width)} が必要です。")
        return width

    def arithmetic(self, expression, reachable):
        width = expression.width
        left, *right = expression.operands
        if width not in TYPES.values():
            raise Diagnostic(expression.token, "0401", "この型の値は算術演算に使えません。")
        if width == STRING:
            if expression.value != "+" or not right:
                raise Diagnostic(expression.token, "0401", "文字列の算術演算には + を使います。")
            self.value(left, STRING, reachable=reachable)
            self.value(right[0], STRING, reachable=reachable)
            return
        if width == BOOLEAN:
            raise Diagnostic(expression.token, "0401", "整数演算に gøsima は使えません。")
        if not right and left.kind == "integer":
            expression.constant = check_range(expression.token, -left.value, width)
            return
        self.value(left, width, reachable=reachable)
        for operand in right:
            self.value(operand, width, reachable=reachable)
        if not reachable or any(operand.constant is None for operand in expression.operands):
            return
        if not right:
            value = -left.constant
        elif expression.value == "+":
            value = left.constant + right[0].constant
        elif expression.value == "-":
            value = left.constant - right[0].constant
        else:
            value = left.constant * right[0].constant
        expression.constant = check_range(expression.token, value, width)

    @staticmethod
    def check_arity(expression, count):
        if len(expression.operands) != count:
            raise Diagnostic(expression.token, "0404", f"引数は {count} 個必要です。")

    def block(self, statements, reachable=True, binding=None):
        outer = self.bindings
        self.bindings = outer.copy()
        falls_through = True
        try:
            if binding is not None:
                self.declare(binding)
            for statement in statements:
                next_path = self.statement(statement, reachable and falls_through)
                falls_through = falls_through and next_path
        finally:
            self.bindings = outer
        return falls_through

    def loop_body(self, body, reachable, binding=None):
        self.loop_controls.append(set())
        falls_through = self.block(body, reachable, binding)
        return falls_through, self.loop_controls.pop()

    def conditional(self, statement, reachable):
        remaining = True
        falls_through = False
        for condition, body in statement.arms:
            self.value(condition, BOOLEAN, reachable=reachable and remaining)
            possible = remaining and condition.constant != 0
            arm_falls_through = self.block(body, reachable and possible)
            falls_through |= possible and arm_falls_through
            if condition.constant == 1:
                remaining = False
        if statement.otherwise is None:
            return falls_through or remaining
        else_falls_through = self.block(statement.otherwise, reachable and remaining)
        return falls_through or (remaining and else_falls_through)

    def mutable_binding(self, expression):
        binding = self.binding(expression)
        if not binding.mutable:
            raise Diagnostic(expression.token, "0501", f"不変の束縛です: {binding.token.value}")
        return binding

    def statement(self, statement, reachable):
        if isinstance(statement, Conditional):
            return self.conditional(statement, reachable)
        if isinstance(statement, ResultMatch):
            result_type = self.value(statement.value, reachable=reachable)
            if result_type not in RESULT_PAYLOADS:
                raise Diagnostic(statement.value.token, "0401", "この smaxen には dēluca が必要です。")
            statement.slot = self.allocate_slot()
            seen = set()
            falls_through = False
            for arm in statement.arms:
                if arm.token.value in seen:
                    raise Diagnostic(arm.token, "0407", "同じパターンが先にあります。")
                seen.add(arm.token.value)
                payload = RESULT_PAYLOADS[result_type] if arm.token.value == "dluçeben" else ERROR
                if arm.unit_pattern and payload != UNIT:
                    raise Diagnostic(arm.token, "0401", f"このパターンの値は {type_name(payload)} です。")
                if arm.binding is not None:
                    arm.binding.width = payload
                falls_through |= self.block(arm.body, reachable, arm.binding)
            if seen != RESULT_ARMS:
                raise Diagnostic(statement.value.token, "0406", "成功と失敗の両方のパターンが必要です。")
            return falls_through
        if isinstance(statement, While):
            self.value(statement.condition, BOOLEAN, reachable=reachable)
            condition = statement.condition.constant
            _, controls = self.loop_body(statement.body, reachable and condition != 0)
            return condition != 1 or "welten" in controls
        if isinstance(statement, ForRange):
            for argument in statement.arguments:
                self.value(argument, 64, reachable=reachable)
            statement.limit_slot = self.allocate_slot()
            statement.step_slot = self.allocate_slot()
            start, end, *steps = (argument.constant for argument in statement.arguments)
            step = steps[0] if steps else 1
            nonempty = None
            if start is not None and end is not None and step is not None:
                nonempty = start < end if step > 0 else step < 0 and start > end
            falls_through, controls = self.loop_body(
                statement.body, reachable and nonempty is not False, statement.binding
            )
            return nonempty is not True or falls_through or bool(controls)
        if isinstance(statement, ForEach):
            iterable = self.collection_type(statement.iterable)
            self.value(statement.iterable, iterable, reachable=reachable)
            statement.binding.width = iterable.element if isinstance(iterable, ArrayType) else iterable.key
            statement.array_slot = self.allocate_slot()
            statement.index_slot = self.allocate_slot()
            self.loop_body(statement.body, reachable, statement.binding)
            return True
        if isinstance(statement, LoopControl):
            if not self.loop_controls:
                token = statement.token
                raise Diagnostic(token, "0203", f"{token.value} はループ内で使います。")
            if reachable:
                self.loop_controls[-1].add(statement.token.kind)
            return False
        if isinstance(statement, Return):
            self.value(statement.value, self.function.width, reachable=reachable)
            return False
        if isinstance(statement, Declaration):
            binding = statement.binding
            binding.width = self.value(statement.initial, binding.width, reachable=reachable)
            self.declare(binding)
        elif isinstance(statement, Assignment):
            target = statement.target
            if target.kind == "index":
                self.mutable_binding(target.operands[0])
                width = self.value(target, reachable=reachable)
            else:
                width = self.mutable_binding(target).width
            self.value(statement.value, width, reachable=reachable)
        elif statement.kind == "call" and statement.value == "cafen":
            self.check_arity(statement, 2)
            base, item = statement.operands
            if base.kind != "name":
                raise Diagnostic(base.token, "0203", "cafen の第1引数には可変の配列変数を指定してください。")
            self.mutable_binding(base)
            array = self.array_type(base)
            self.value(item, array.element, reachable=reachable)
        elif statement.kind == "call" and statement.value == "zēloma":
            self.check_arity(statement, 1)
            argument = statement.operands[0]
            if self.value(argument, reachable=reachable) not in (*TYPES.values(), UNIT):
                raise Diagnostic(argument.token, "0401", "zēloma には整数、真偽値、文字列、() を渡してください。")
        else:
            self.value(statement, reachable=reachable)
        return True


def check(source, grants=frozenset(), *, moko=False):
    functions, imports, eof = Parser(source, moko=moko).parse()
    entry = functions.get("asmel")
    if entry is None:
        raise Diagnostic(eof, None, "この実装では明示的な asmel が必要です。")
    if entry.parameters:
        raise Diagnostic(entry.token, "0404", "asmel に引数は指定できません。")
    if entry.width not in (32, UNIT):
        raise Diagnostic(entry.token, "0401", "asmel の戻り型には pølvate32 または vøçabe が必要です。")
    missing = entry.effects - grants
    if missing:
        effects = ", ".join(sorted(missing))
        raise Diagnostic(entry.token, "0506", f"asmel に必要な権限が付与されていません: {effects}")
    for function in functions.values():
        checker = Checker(functions, function, imports, grants)
        if checker.block(function.statements) and function.width != UNIT:
            raise Diagnostic(function.token, "0405", "すべての実行経路に戻り値が必要です。")
    return functions
