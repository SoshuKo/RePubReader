"""Execute a checked Alpess AST with host-supplied resources."""

import json
from dataclasses import dataclass

from frontend import (
    Assignment, BOOLEAN, COMPARISONS, Conditional, Declaration, Diagnostic,
    FILE_EFFECT, FILE_READ, FILE_WRITE, ForEach, ForRange, LENGTH_FUNCTIONS,
    LoopControl, MOKO_EFFECT, OPERATIONS, ResultMatch, Return, UNIT, While, check,
)

MAX_SOURCE_BYTES = 128 * 1024
MAX_STEPS = 100_000
MAX_OUTPUT_BYTES = 64 * 1024
MAX_DYNAMIC_BYTES = 4 * 1024 * 1024
MAX_CALL_DEPTH = 128


@dataclass(frozen=True)
class FileError:
    gløke: int
    vel: str


@dataclass(frozen=True)
class Result:
    success: bool
    payload: object = None


PATH_DENIED = Result(False, FileError(4008, "仮想ファイルには正規化された相対パスを指定してください。"))
FILE_MISSING = Result(False, FileError(4011, "仮想ファイルが見つかりません。"))


class ReturnValue(Exception):
    def __init__(self, value):
        self.value = value


class LoopJump(Exception):
    def __init__(self, kind):
        self.kind = kind


class Interpreter:
    def __init__(self, fixtures, *, moko_host=None):
        self.files = dict(fixtures)
        self.moko_host = moko_host
        self.functions = {}
        self.output = []
        self.steps_left = MAX_STEPS
        self.output_left = MAX_OUTPUT_BYTES
        self.bytes_left = MAX_DYNAMIC_BYTES
        self.depth = 0

    def tick(self):
        self.steps_left -= 1
        if self.steps_left < 0:
            raise Diagnostic(None, "0802", "実行ステップの上限に達しました。")

    def reserve(self, size, token):
        self.bytes_left -= size
        if self.bytes_left < 0:
            raise Diagnostic(token, "4006", "実行中に作成できるデータ量の上限に達しました。")

    def call(self, name, arguments):
        function = self.functions[name]
        if self.depth >= MAX_CALL_DEPTH:
            raise Diagnostic(function.token, "0802", "関数呼び出しの深さが上限に達しました。")
        self.depth += 1
        frame = [None] * (function.slots + 1)
        for parameter, value in zip(function.parameters, arguments):
            frame[parameter.slot] = value
        try:
            self.block(function.statements, frame)
        except ReturnValue as returned:
            return returned.value
        finally:
            self.depth -= 1
        return None

    def expression(self, node, frame):
        self.tick()
        kind = node.kind
        if node.width == UNIT and kind == "unit":
            return None
        if node.constant is not None:
            return node.constant
        if kind == "string":
            return node.value
        if kind == "name":
            return frame[node.slot]
        if kind == "array":
            self.reserve(8 + len(node.operands) * 8, node.token)
            return tuple(self.expression(item, frame) for item in node.operands)
        if kind == "dictionary":
            self.reserve(16 + len(node.operands) * 8, node.token)
            keys = node.operands[::2]
            values = node.operands[1::2]
            return {self.expression(key, frame): self.expression(value, frame)
                    for key, value in zip(keys, values)}
        if kind == "index":
            base, index = (self.expression(item, frame) for item in node.operands)
            self.validate_index(base, index, node.token, reading=True)
            return base[index]
        if kind == "field":
            base = self.expression(node.operands[0], frame)
            return getattr(base, node.value)
        if kind == "call":
            return self.call_expression(node, frame)

        left, *rest = node.operands
        first = self.expression(left, frame)
        if kind == "negation":
            return int(not first)
        if kind == "logical":
            stop = node.value == "vitt"
            return first if bool(first) == stop else self.expression(rest[0], frame)
        if kind == "comparison":
            second = self.expression(rest[0], frame)
            return int(first in second if node.value == "we" else COMPARISONS[node.value](first, second))
        return self.arithmetic(node, frame, first, rest)

    def arithmetic(self, node, frame, first, rest):
        if not rest:
            result = -first
        else:
            second = self.expression(rest[0], frame)
            if isinstance(first, str):
                self.reserve(len(first.encode()) + len(second.encode()) + 8, node.token)
                return first + second
            if node.value == "+":
                result = first + second
            elif node.value == "-":
                result = first - second
            else:
                result = first * second
        width = node.width
        if not -(1 << (width - 1)) <= result < (1 << (width - 1)):
            raise Diagnostic(node.token, "4003", "整数演算が範囲を超えました。")
        return result

    def call_expression(self, node, frame):
        arguments = [self.expression(argument, frame) for argument in node.operands]
        name = node.value
        if name in LENGTH_FUNCTIONS:
            value = arguments[0]
            return len(value.encode() if name == "zēlipa.gép" else value)
        if name in (FILE_READ, FILE_WRITE):
            return self.file_operation(name, arguments, node.token)
        if name in OPERATIONS and OPERATIONS[name][0] == MOKO_EFFECT:
            return self.moko_operation(node, arguments)
        return self.call(name, arguments)

    def moko_operation(self, node, arguments):
        operation = node.value.removeprefix("moko.")
        reply = getattr(self.moko_host, operation)(*arguments)
        if reply.error is not None:
            return Result(False, reply.error)
        if operation == "ciezen":
            self.reserve(128, node.token)
        if operation == "sēnit":
            self.reserve(8 + 8 * len(reply.value), node.token)
        return Result(True, reply.value)

    def file_operation(self, name, args, token):
        path = args[0]
        if "\0" in path or "\\" in path or any(part in ("", ".", "..") for part in path.split("/")):
            return PATH_DENIED
        if name == FILE_READ:
            return Result(True, self.files[path]) if path in self.files else FILE_MISSING
        self.reserve(32 + len(path.encode()), token)
        self.files[path] = args[1]
        return Result(True)

    @staticmethod
    def validate_index(base, index, token, *, reading):
        if isinstance(base, dict):
            if reading and index not in base:
                raise Diagnostic(token, "4002", "辞書に指定したキーがありません。")
        elif not 0 <= index < len(base):
            raise Diagnostic(token, "4002", "配列の添字が範囲外です。")

    def block(self, statements, frame):
        for statement in statements:
            self.tick()
            self.statement(statement, frame)

    def statement(self, statement, frame):
        if isinstance(statement, Declaration):
            frame[statement.binding.slot] = self.expression(statement.initial, frame)
        elif isinstance(statement, Assignment):
            self.assign(statement, frame)
        elif isinstance(statement, Return):
            raise ReturnValue(self.expression(statement.value, frame))
        elif isinstance(statement, LoopControl):
            raise LoopJump(statement.token.kind)
        elif isinstance(statement, Conditional):
            for condition, body in statement.arms:
                if self.expression(condition, frame):
                    self.block(body, frame)
                    return
            if statement.otherwise is not None:
                self.block(statement.otherwise, frame)
        elif isinstance(statement, ResultMatch):
            value = self.expression(statement.value, frame)
            for arm in statement.arms:
                if (arm.token.value == "dluçeben") == value.success:
                    if arm.binding is not None:
                        frame[arm.binding.slot] = value.payload
                    self.block(arm.body, frame)
                    return
        elif isinstance(statement, While):
            while self.expression(statement.condition, frame):
                if self.iteration(statement.body, frame):
                    break
        elif isinstance(statement, (ForRange, ForEach)):
            self.for_loop(statement, frame)
        elif statement.kind == "call" and statement.value == "zēloma":
            self.print_value(statement.operands[0], frame)
        elif statement.kind == "call" and statement.value == "cafen":
            base, item = statement.operands
            values = self.expression(base, frame)
            value = self.expression(item, frame)
            self.reserve(8 + (len(values) + 1) * 8, statement.token)
            frame[base.slot] = values + (value,)
        else:
            self.expression(statement, frame)

    def assign(self, statement, frame):
        target = statement.target
        if target.kind != "index":
            frame[target.slot] = self.expression(statement.value, frame)
            return
        base, index = target.operands
        collection = self.expression(base, frame)
        location = self.expression(index, frame)
        self.validate_index(collection, location, index.token, reading=False)
        value = self.expression(statement.value, frame)
        if isinstance(collection, dict):
            self.reserve(16 + (len(collection) + 1) * 16, target.token)
            result = collection.copy()
            result[location] = value
        else:
            self.reserve(8 + len(collection) * 8, target.token)
            result = collection[:location] + (value,) + collection[location + 1:]
        frame[base.slot] = result

    def for_loop(self, statement, frame):
        if isinstance(statement, ForRange):
            start, end, *steps = (self.expression(arg, frame) for arg in statement.arguments)
            step = steps[0] if steps else 1
            if step == 0:
                raise Diagnostic(statement.arguments[-1].token, "4002", "範囲の歩幅は0以外にしてください。")
            values = range(start, end, step)
        else:
            values = self.expression(statement.iterable, frame)
        for value in values:
            self.tick()
            frame[statement.binding.slot] = value
            if self.iteration(statement.body, frame):
                break

    def iteration(self, body, frame):
        try:
            self.block(body, frame)
        except LoopJump as jump:
            return jump.kind == "welten"
        return False

    def print_value(self, argument, frame):
        value = self.expression(argument, frame)
        if argument.width == BOOLEAN:
            value = "jal" if value else "nol"
        elif argument.width == UNIT:
            value = "()"
        line = str(value) + "\n"
        self.output_left -= len(line.encode())
        if self.output_left < 0:
            raise Diagnostic(argument.token, "0802", "標準出力の上限に達しました。")
        self.output.append(line)


def verified_function(source, name, parameter_types, return_type, *, grants=frozenset()):
    functions = check(source, grants, moko=MOKO_EFFECT in grants)
    function = functions.get(name)
    if (function is None or function.width != return_type
            or tuple(parameter.width for parameter in function.parameters) != parameter_types):
        return None
    interpreter = Interpreter({})
    interpreter.functions = functions
    return interpreter


def execute(source, allow_files=False, fixture_text="", *, fixtures=None, moko_host=None, allow_moko=False):
    if fixtures is None:
        fixtures = {"lesson/welcome.txt": fixture_text}
    interpreter = Interpreter(fixtures, moko_host=moko_host)
    error = None
    exit_code = None
    phase = "compile"
    try:
        if len(source.encode("utf-8")) > MAX_SOURCE_BYTES:
            raise Diagnostic(None, "0802", "ソースは128 KiBまで入力できます。")
        grants = set()
        if allow_files:
            grants.add(FILE_EFFECT)
        if moko_host is not None and allow_moko:
            grants.add(MOKO_EFFECT)
        interpreter.functions = check(source, frozenset(grants), moko=moko_host is not None)
        phase = "runtime"
        value = interpreter.call("asmel", ())
        exit_code = (value or 0) & 255
    except Diagnostic as diagnostic:
        token = diagnostic.token
        error = {
            "code": diagnostic.code, "message": str(diagnostic), "phase": phase,
            "line": token.line if token else None, "column": token.column if token else None,
        }
    except RecursionError:
        error = {"code": "0802", "message": "入れ子の深さが上限に達しました。", "phase": phase}
    return {"stdout": "".join(interpreter.output), "exitCode": exit_code, "error": error}


def run_json(source, allow_files, fixture_text):
    return json.dumps(execute(source, allow_files, fixture_text), ensure_ascii=False)
