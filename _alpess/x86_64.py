"""Encode the private single-unit calling convention as x86-64 machine code.

The assembler packages byte sequences and relocations into ELF. Alpess
functions use System V argument registers and return scalar values in RAX.
"""

from frontend import (
    ArrayType, Assignment, BOOLEAN, Conditional, Declaration, DictionaryType, FILE_READ, FILE_WRITE,
    ForEach, ForRange, LoopControl, ResultMatch, Return, STRING, UNIT, While,
)

ARGUMENT_STORE = ("48 89 7d", "48 89 75", "48 89 55",
                  "48 89 4d", "4c 89 45", "4c 89 4d")
ARGUMENT_POP = ("5f", "5e", "5a", "59", "41 58", "41 59")
OPERATIONS = {"+": "01 c8", "-": "29 c8", "*": "0f af c1"}
SET_CONDITION = {"==": "94", "!=": "95", "<": "9c", "<=": "9e", ">": "9f", ">=": "9d"}
STRING_LENGTH_ROUTINES = {
    "zēlipa.gép": "alpess_string_bytes", "gensen": "alpess_string_scalars", "døziva": "alpess_string_scalars",
}
PRINT_ROUTINES = {BOOLEAN: "alpess_print_boolean", STRING: "alpess_print_string", UNIT: "alpess_print_unit"}
FILE_ROUTINES = {FILE_READ: "alpess_file_read", FILE_WRITE: "alpess_file_write"}


class Encoder:
    def __init__(self, functions, fixtures=None):
        self.functions = functions
        self.labels = {name: f".Lfunction_{index}" for index, name in enumerate(functions)}
        self.text = [".text", ".globl main", ".type main, @function", "main:"]
        self.data = [".section .rodata"]
        self.strings = {}
        self.stack_slots = 0
        self.next_label = 0
        self.loops = []
        self.fixtures = fixtures or {}

    def opcode(self, encoding, extra=b""):
        data = bytes.fromhex(encoding) + extra
        self.text.append(".byte " + ", ".join(f"0x{byte:02x}" for byte in data))

    def relative(self, encoding, symbol):
        self.opcode(encoding)
        self.text.append(f".long {symbol} - . - 4")

    def branch_label(self):
        self.next_label += 1
        return f".Lbranch_{self.next_label}"

    def mark(self, label):
        self.text.append(f"{label}:")

    def jump_if_boolean(self, truth, label):
        self.opcode("48 85 c0")  # test rax, rax
        self.relative("0f 85" if truth else "0f 84", label)  # jnz / jz

    def stack(self, subtract, byte_count):
        if byte_count:
            if byte_count <= 127:
                self.opcode("48 83 ec" if subtract else "48 83 c4", bytes([byte_count]))
            else:
                self.opcode("48 81 ec" if subtract else "48 81 c4", byte_count.to_bytes(4, "little"))

    @staticmethod
    def frame_offset(slot):
        return (-8 * slot).to_bytes(4, "little", signed=True)

    def call(self, label):
        padding = 8 if self.stack_slots % 2 else 0
        self.stack(True, padding)
        self.relative("e8", label)
        self.stack(False, padding)

    def expression(self, expression):
        if expression.constant is not None:
            # movabs rax, imm64
            self.opcode("48 b8", expression.constant.to_bytes(8, "little", signed=True))
        elif expression.kind == "name":
            self.opcode("48 8b 85", self.frame_offset(expression.slot))  # mov rax, [rbp + disp32]
        elif expression.kind == "string":
            self.relative("48 8d 05", self.intern_string(expression.value))  # lea rax, [rip + disp32]
        elif expression.kind == "array":
            self.array_literal(expression.operands)
        elif expression.kind == "dictionary":
            self.dictionary_literal(expression)
        elif expression.kind == "index":
            collection = expression.operands[0].width
            target = "alpess_dictionary_get" if isinstance(collection, DictionaryType) else "alpess_array_get"
            self.call_with_operands(target, expression.operands)
        elif expression.kind == "call":
            name = expression.value
            if name in FILE_ROUTINES:
                target = FILE_ROUTINES[name]
            elif name in STRING_LENGTH_ROUTINES:
                target = STRING_LENGTH_ROUTINES[name]
                collection = expression.operands[0].width
                if isinstance(collection, ArrayType):
                    target = "alpess_array_length"
                elif isinstance(collection, DictionaryType):
                    target = "alpess_dictionary_length"
            else:
                target = self.labels[name]
            self.call_with_operands(target, expression.operands)
        elif expression.kind == "error_field":
            target = "alpess_error_code" if expression.value == "gløke" else "alpess_error_message"
            self.call_with_operands(target, expression.operands)
        elif expression.kind == "comparison":
            self.comparison(expression)
        elif expression.kind == "negation":
            self.expression(expression.operands[0])
            self.opcode("48 83 f0 01")  # xor rax, 1
        elif expression.kind == "logical":
            end = self.branch_label()
            left, right = expression.operands
            self.expression(left)
            self.jump_if_boolean(expression.value == "vitt", end)
            self.expression(right)
            self.mark(end)
        else:
            self.arithmetic(expression)

    def call_with_operands(self, target, operands):
        for operand in operands:
            self.push_expression(operand)
        for pop in reversed(ARGUMENT_POP[:len(operands)]):
            self.opcode(pop)
            self.stack_slots -= 1
        self.call(target)

    def push_expression(self, expression):
        self.expression(expression)
        self.opcode("50")  # push rax
        self.stack_slots += 1

    def array_literal(self, elements):
        self.opcode("48 bf", len(elements).to_bytes(8, "little"))  # movabs rdi, count
        self.call("alpess_array_new")
        self.opcode("50")  # push rax (array under construction)
        self.stack_slots += 1
        for index, item in enumerate(elements):
            self.expression(item)
            self.opcode("48 8b 0c 24")  # mov rcx, [rsp]
            offset = 8 * (index + 1)  # Skip the length field in AlpessArray.
            self.opcode("48 89 81", offset.to_bytes(4, "little", signed=True))
        self.opcode("58")  # pop rax
        self.stack_slots -= 1

    def dictionary_literal(self, expression):
        entries = expression.operands
        self.opcode("48 bf", (len(entries) // 2).to_bytes(8, "little"))  # movabs rdi, capacity
        self.opcode("be", int(expression.width.key == STRING).to_bytes(4, "little"))  # mov esi, string_keys
        self.call("alpess_dictionary_new")
        self.opcode("50")  # push rax (dictionary under construction)
        self.stack_slots += 1
        for key, value in zip(entries[::2], entries[1::2]):
            self.push_expression(key)
            self.expression(value)
            self.opcode("48 89 c2 5e 48 8b 3c 24")  # mov rdx, rax; pop rsi; mov rdi, [rsp]
            self.stack_slots -= 1
            self.call("alpess_dictionary_put")
        self.opcode("58")  # pop rax
        self.stack_slots -= 1

    def indexed_assignment(self, statement):
        base, index = statement.target.operands
        is_dictionary = isinstance(base.width, DictionaryType)
        self.push_expression(base)
        self.push_expression(index)
        if not is_dictionary:
            self.opcode("48 8b 7c 24 08 48 8b 34 24")  # mov rdi, [rsp + 8]; mov rsi, [rsp]
            self.call("alpess_array_get")  # Validate the location before evaluating the right side.
        self.expression(statement.value)
        self.opcode("48 89 c2 5e 5f")  # mov rdx, rax; pop rsi; pop rdi
        self.stack_slots -= 2
        self.call("alpess_dictionary_set" if is_dictionary else "alpess_array_set")
        self.store_rax(base.slot)

    def comparison(self, expression):
        if expression.value == "we":
            collection = expression.operands[1].width
            target = "alpess_dictionary_contains" if isinstance(collection, DictionaryType) else "alpess_string_contains"
            self.call_with_operands(target, expression.operands)
            return
        if expression.operands[0].width == STRING:
            self.call_with_operands("alpess_string_compare", expression.operands)
            self.opcode("48 85 c0")  # test rax, rax
        else:
            self.binary_operands(*expression.operands)
            self.opcode("48 39 c8")  # cmp rax, rcx
        self.opcode("0f " + SET_CONDITION[expression.value] + " c0")  # setcc al
        self.opcode("0f b6 c0")  # movzx eax, al

    def binary_operands(self, left, right):
        self.push_expression(left)
        self.expression(right)
        self.opcode("48 89 c1 58")  # mov rcx, rax; pop rax
        self.stack_slots -= 1

    def arithmetic(self, expression):
        if expression.width == STRING:
            self.call_with_operands("alpess_string_concat", expression.operands)
            return
        left, *right = expression.operands
        prefix = "48 " if expression.width == 64 else ""
        if not right:
            self.expression(left)
            self.opcode(prefix + "f7 d8")  # neg
        else:
            self.binary_operands(left, right[0])
            self.opcode(prefix + OPERATIONS[expression.value])
        self.relative("0f 80", ".Loverflow")  # jo
        if expression.width == 32:
            self.opcode("48 98")  # cdqe: sign-extend EAX

    def intern_string(self, value):
        data = value.encode("utf-8")
        if data not in self.strings:
            label = f".Lstring_{len(self.strings)}"
            self.strings[data] = label
            # Match the runtime's AlpessString layout. Payload bytes are length-delimited.
            self.data.extend([".balign 8", f"{label}:", f".quad {len(data)}"])
            for start in range(0, len(data), 32):
                self.data.append(".byte " + ", ".join(str(byte) for byte in data[start:start + 32]))
        return self.strings[data]

    def fixture_data(self):
        entries = [(self.intern_string(name), self.intern_string(text))
                   for name, text in self.fixtures.items()]
        self.data.extend([".balign 8", ".globl alpess_fixture_count", ".hidden alpess_fixture_count",
                          "alpess_fixture_count:", f".quad {len(entries)}",
                          '.section .data.rel.ro,"aw",@progbits', ".balign 8",
                          ".globl alpess_fixture_table", ".hidden alpess_fixture_table",
                          "alpess_fixture_table:"])
        for name, content in entries:
            self.data.append(f".quad {name}, 1, {content}")

    def conditional(self, statement):
        end = self.branch_label()
        for condition, body in statement.arms:
            next_arm = self.branch_label()
            self.expression(condition)
            self.jump_if_boolean(False, next_arm)
            for child in body:
                self.statement(child)
            self.relative("e9", end)  # jmp
            self.mark(next_arm)
        if statement.otherwise is not None:
            for child in statement.otherwise:
                self.statement(child)
        self.mark(end)

    def result_match(self, statement):
        first, second = statement.arms
        otherwise = self.branch_label()
        end = self.branch_label()
        self.store(statement.value, statement.slot)
        self.opcode("48 83 38 00")  # cmp qword [rax], 0
        self.relative("0f 84" if first.token.value == "dluçeben" else "0f 85", otherwise)
        self.result_arm(first, statement.slot)
        self.relative("e9", end)
        self.mark(otherwise)
        self.result_arm(second, statement.slot)
        self.mark(end)

    def result_arm(self, arm, slot):
        if arm.binding is not None:
            self.opcode("48 8b 85", self.frame_offset(slot))  # mov rax, [rbp + disp32]
            self.opcode("48 8b 40 08")  # mov rax, [rax + 8] (payload)
            self.store_rax(arm.binding.slot)
        for child in arm.body:
            self.statement(child)

    def loop_body(self, statements, next_iteration, end):
        self.loops.append((next_iteration, end))
        for statement in statements:
            self.statement(statement)
        self.loops.pop()

    def while_loop(self, statement):
        start = self.branch_label()
        end = self.branch_label()
        self.mark(start)
        self.expression(statement.condition)
        self.jump_if_boolean(False, end)
        self.loop_body(statement.body, start, end)
        self.relative("e9", start)  # jmp
        self.mark(end)

    def range_loop(self, statement):
        current_slot = statement.binding.slot
        limit_slot = statement.limit_slot
        step_slot = statement.step_slot
        start, limit, *step = statement.arguments
        self.store(start, current_slot)
        self.store(limit, limit_slot)
        if step:
            self.expression(step[0])
        else:
            self.opcode("b8 01 00 00 00")  # mov eax, 1
        self.store_rax(step_slot)
        test = self.branch_label()
        descending = self.branch_label()
        body = self.branch_label()
        advance = self.branch_label()
        end = self.branch_label()
        self.jump_if_boolean(True, test)
        self.call("alpess_zero_step")
        self.opcode("0f 0b")  # ud2 if the terminating runtime returns

        self.mark(test)
        self.opcode("48 8b 85", self.frame_offset(current_slot))  # mov rax, [rbp + current]
        self.opcode("48 83 bd", self.frame_offset(step_slot) + b"\x00")  # cmp [rbp + step], 0
        self.relative("0f 8c", descending)  # jl
        self.opcode("48 3b 85", self.frame_offset(limit_slot))  # cmp rax, [rbp + limit]
        self.relative("0f 8d", end)  # jge
        self.relative("e9", body)  # jmp
        self.mark(descending)
        self.opcode("48 3b 85", self.frame_offset(limit_slot))  # cmp rax, [rbp + limit]
        self.relative("0f 8e", end)  # jle

        self.mark(body)
        self.loop_body(statement.body, advance, end)
        self.mark(advance)
        self.opcode("48 8b 85", self.frame_offset(current_slot))  # mov rax, [rbp + current]
        self.opcode("48 03 85", self.frame_offset(step_slot))  # add rax, [rbp + step]
        # A signed overflow here means the mathematical next value has
        # crossed every representable endpoint in the direction of the step.
        self.relative("0f 80", end)  # jo
        self.store_rax(current_slot)
        self.relative("e9", test)  # jmp
        self.mark(end)

    def collection_loop(self, statement):
        self.expression(statement.iterable)
        if isinstance(statement.iterable.width, DictionaryType):
            self.opcode("48 89 c7")  # mov rdi, rax
            self.call("alpess_dictionary_keys")
        self.store_rax(statement.array_slot)
        self.opcode("31 c0")  # xor eax, eax
        self.store_rax(statement.index_slot)
        start = self.branch_label()
        advance = self.branch_label()
        end = self.branch_label()
        self.mark(start)
        self.opcode("48 8b 8d", self.frame_offset(statement.array_slot))  # mov rcx, [rbp + array]
        self.opcode("48 8b 85", self.frame_offset(statement.index_slot))  # mov rax, [rbp + index]
        self.opcode("48 3b 01")  # cmp rax, [rcx] (length)
        self.relative("0f 83", end)  # jae
        self.opcode("48 8b 44 c1 08")  # mov rax, [rcx + rax*8 + 8]
        self.store_rax(statement.binding.slot)
        self.loop_body(statement.body, advance, end)
        self.mark(advance)
        self.opcode("48 ff 85", self.frame_offset(statement.index_slot))  # inc qword [rbp + index]
        self.relative("e9", start)
        self.mark(end)

    def statement(self, statement):
        if isinstance(statement, Conditional):
            self.conditional(statement)
        elif isinstance(statement, ResultMatch):
            self.result_match(statement)
        elif isinstance(statement, While):
            self.while_loop(statement)
        elif isinstance(statement, ForRange):
            self.range_loop(statement)
        elif isinstance(statement, ForEach):
            self.collection_loop(statement)
        elif isinstance(statement, LoopControl):
            next_iteration, end = self.loops[-1]
            self.relative("e9", end if statement.token.kind == "welten" else next_iteration)
        elif isinstance(statement, Return):
            self.expression(statement.value)
            self.opcode("c9 c3")  # leave; ret
        elif isinstance(statement, Declaration):
            self.store(statement.initial, statement.binding.slot)
        elif isinstance(statement, Assignment):
            if statement.target.kind == "index":
                self.indexed_assignment(statement)
            else:
                self.store(statement.value, statement.target.slot)
        else:
            self.expression_statement(statement)

    def store(self, expression, slot):
        self.expression(expression)
        self.store_rax(slot)

    def store_rax(self, slot):
        self.opcode("48 89 85", self.frame_offset(slot))  # mov [rbp + disp32], rax

    def expression_statement(self, expression):
        if expression.kind == "call" and expression.value == "cafen":
            self.call_with_operands("alpess_array_append", expression.operands)
            self.store_rax(expression.operands[0].slot)
        elif expression.kind == "call" and expression.value == "zēloma":
            argument = expression.operands[0]
            self.expression(argument)
            self.opcode("48 89 c7")  # mov rdi, rax
            self.call(PRINT_ROUTINES.get(argument.width, "alpess_print_integer"))
        else:
            self.expression(expression)

    def function(self, name, function):
        label = self.labels[name]
        self.text.extend([f".type {label}, @function", f"{label}:"])
        self.opcode("55 48 89 e5")  # push rbp; mov rbp, rsp
        self.stack(True, 16 * ((function.slots + 1) // 2))
        for parameter, store in zip(function.parameters, ARGUMENT_STORE):
            offset = -8 * parameter.slot
            self.opcode(store, offset.to_bytes(1, "little", signed=True))  # mov [rbp + disp8], argument
        for statement in function.statements:
            self.statement(statement)
        if function.width == UNIT:
            self.opcode("31 c0 c9 c3")  # xor eax, eax; leave; ret
        self.text.append(f".size {label}, . - {label}")

    def assembly(self):
        self.relative("e9", self.labels["asmel"])  # jmp (same unit, no frame needed)
        self.text.append(".size main, . - main")
        for name, function in self.functions.items():
            self.function(name, function)
        self.text.append(".Loverflow:")
        # An overflow can happen inside a more deeply nested expression.
        # Restore 16-byte stack alignment before calling the terminating runtime.
        self.opcode("48 83 e4 f0")
        self.relative("e8", "alpess_integer_overflow")
        self.opcode("0f 0b")  # ud2 if the terminating runtime returns
        self.fixture_data()
        return "\n".join(self.text + self.data + ['.section .note.GNU-stack,"",@progbits', ""])
