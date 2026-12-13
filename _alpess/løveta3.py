#!/usr/bin/env python3
"""Alpess 3.0 interpreter and Linux x86-64 compiler."""
import argparse
from pathlib import Path
import json
import sys
ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/"alpess/playground/runtime"), str(ROOT/"alpess/v3/playground")]
from modules3 import execute_project, MAX_MODULES
from interpreter import MAX_SOURCE_BYTES
from network3 import Network, Route
from host3 import unique
from frontend import Diagnostic

def main():
    p = argparse.ArgumentParser(description="Alpess 3.0")
    p.add_argument("entry", help="プロジェクト内の入口 .alp")
    p.add_argument("--root", default=".", help="モジュールのルート")
    p.add_argument("--por", action="append", default=[], choices=["mēsle","gløstuess"], help="実行権限を付与")
    p.add_argument("--routes", help="信頼済みHTTP経路設定JSON")
    p.add_argument("--fixture", help="教材用 welcome.txt")
    p.add_argument("--json", action="store_true")
    build=p.add_mutually_exclusive_group()
    build.add_argument("--native",type=Path,help="ELF実行ファイルを生成")
    build.add_argument("--object",type=Path,help="ELFオブジェクトを生成")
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
        output=args.native or args.object
        if output is not None:
            from native3 import build_native
            if output.resolve() in {(root/path).resolve() for path in sources}:
                raise ValueError("ソースファイルを出力先には指定できません。")
            if args.routes or "gløstuess" in args.por:
                raise ValueError("ネイティブ実行形式にはHTTPを提供しません。")
            build_native(sources,key,output,grants=frozenset(args.por),
                         fixture=fixture,object_only=args.object is not None)
            return 0
        network=None
        if ("gløstuess" in args.por)!=bool(args.routes):
            raise ValueError("通信には --por gløstuess と --routes の両方が必要です。")
        if args.routes:
            with Path(args.routes).open("rb") as stream:
                data=stream.read(65537)
            if len(data)>65536:
                raise ValueError("経路設定は64 KiBまでです。")
            routes=json.loads(data.decode("utf-8"),object_pairs_hook=unique)
            if type(routes) is not dict:
                raise ValueError("経路設定はJSONオブジェクトです。")
            network=Network({name:Route(**route) for name,route in routes.items()})
        result = execute_project(sources,key,"mēsle" in args.por,fixture,network=network)
    except (OSError, ValueError, UnicodeError, TypeError, RecursionError, Diagnostic) as exc:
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
