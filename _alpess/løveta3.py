#!/usr/bin/env python3
"""Alpess 3.0 command-line interpreter (not a native compiler)."""
import argparse
from pathlib import Path
import json
import sys
ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/"alpess/playground/runtime"), str(ROOT/"alpess/v3/playground")]
from modules3 import execute_project, MAX_MODULES
from interpreter import MAX_SOURCE_BYTES

def main():
    p = argparse.ArgumentParser(description="Alpess 3.0")
    p.add_argument("entry", help="プロジェクト内の入口 .alp")
    p.add_argument("--root", default=".", help="モジュールのルート")
    p.add_argument("--por", choices=["mēsle"], help="仮想ファイル操作を許可")
    p.add_argument("--fixture", help="教材用 welcome.txt")
    p.add_argument("--json", action="store_true")
    args = p.parse_args()
    try:
        root = Path(args.root).resolve(strict=True)
        entry = Path(args.entry).resolve(strict=True)
        key = entry.relative_to(root).as_posix()
        sources = {}
        size = 0
        for file in root.rglob("*.alp"):
            if file.is_symlink() or file.resolve() != file.absolute() or not file.is_file():
                raise ValueError("シンボリックリンクは使用できません。")
            if len(sources) >= MAX_MODULES:
                raise ValueError("モジュール数の上限を超えています。")
            with file.open("rb") as stream:
                data = stream.read(MAX_SOURCE_BYTES-size+1)
            size += len(data)
            if size > MAX_SOURCE_BYTES:
                raise ValueError("ソースの総量は128 KiBまでです。")
            sources[file.relative_to(root).as_posix()] = data.decode("utf-8")
        fixture = ""
        if args.fixture:
            with Path(args.fixture).open("rb") as stream:
                data = stream.read(65537)
            if len(data)>65536:
                raise ValueError("教材ファイルは64 KiBまでです。")
            fixture = data.decode("utf-8")
        result = execute_project(sources, key, args.por=="mēsle", fixture)
    except (OSError, ValueError, UnicodeError) as exc:
        p.error(str(exc))
    if args.json:
        print(json.dumps(result,ensure_ascii=False))
    else:
        print(result["stdout"],end="")
        if result["error"]:
            error=result["error"]
            print((error.get("file") or key)+": "+str(error.get("code") or "")+" "+error["message"],file=sys.stderr)
    return result["exitCode"] if result["error"] is None else 1

if __name__=="__main__":
    sys.exit(main())
