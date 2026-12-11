"""Restore an ordered register using both surviving copies."""
import json

from frontend import ArrayType, DictionaryType, Diagnostic, UNIT
from interpreter import execute, verified_function


def unpack(records):
    order = tuple(records['order'])
    retained = {row[0]: row[1] for row in records['retained']}
    excluded = {row[0]: row[1] for row in records['excluded']}
    if (len(retained) != len(records['retained']) or len(excluded) != len(records['excluded'])
            or retained.keys() & excluded.keys() or len(order) != len(set(order))
            or set(order) != retained.keys() | excluded.keys()):
        raise ValueError('Inconsistent register')
    return order, retained, excluded


def expected_lines(order, retained, excluded):
    return [f'{retained.get(number, excluded.get(number, -1))}\n' for number in order]


def assess_reka(source, records):
    result = execute(source)
    result.update(passed=False, feedback='')
    if result['error'] or result['exitCode'] != 0:
        return result
    order, retained, excluded = unpack(records)
    if result['stdout'] != ''.join(expected_lines(order, retained, excluded)):
        result['feedback'] = '原目録の順に断片番号を一行ずつ出力してください。除外簿も照合します。'
        return result
    cases = [
        (order, retained, excluded),
        ((91, 5, 73, 2), {5: 42, 2: 42, 99: 1}, {91: 11, 73: 89}),
        ((5, 73, 91, 2), {5: 42, 2: 42}, {91: 11, 73: 89}),
        ((4, 1, 8), {}, {8: 19, 4: 33}),
        ((8, 4), {4: 7, 8: 11}, {}),
        ((), {}, {}),
    ]
    try:
        interpreter = verified_function(source, 'restore',
            (ArrayType(64), DictionaryType(64, 64), DictionaryType(64, 64)), UNIT)
        if interpreter is None:
            result['feedback'] = 'restore の引数と戻り値の型を初期コードと同じにしてください。'
            return result
        for case in cases:
            before = len(interpreter.output)
            interpreter.call('restore', case)
            if interpreter.output[before:] != expected_lines(*case):
                result['feedback'] = '別の目録でも元の順に復元し、両方にない番号は -1 を出力してください。'
                return result
        result['passed'] = True
    except (Diagnostic, RecursionError):
        result['feedback'] = '別の目録で照合を完了できませんでした。'
    return result


def run_reka(source, records_json):
    return json.dumps(assess_reka(source, json.loads(records_json)), ensure_ascii=False)
