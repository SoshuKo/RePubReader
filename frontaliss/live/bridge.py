"""Browser worker protocol. The session owns all public state."""
import json
from frontend import Diagnostic
from host3 import unique,require
from session3 import Session

session=None

def run_live(raw):
    global session
    try:
        require(type(raw) is str and len(raw.encode("utf-8"))<=512*1024,
                "要求サイズの上限を超えました。",gløke="0802")
        req=json.loads(raw,object_pairs_hook=unique)
        require(type(req) is dict,"要求形式が不正です。")
        action=req.get("action")
        if action=="init":
            require(set(req)=={"action","source","contract","adapters"},"初期化要求が不正です。")
            candidate=Session(req["source"],req["contract"],req["adapters"])
            if session is not None:
                session.dispose()
            session=candidate
            result={"manifest":session.manifest(),"snapshot":session.snapshot()}
        else:
            require(session is not None,"実行セッションがありません。")
            if action=="edit":
                require(set(req)=={"action","origin","serial","edits"},"入力要求が不正です。")
                result={"snapshot":session.edit(req["origin"],req["serial"],req["edits"])}
            elif action=="operate":
                require(set(req)=={"action","origin","serial","name"},"操作要求が不正です。")
                result={"snapshot":session.operate(req["origin"],req["serial"],req["name"])}
            else:
                require(False,"未知の要求です。")
        result["ok"]=True
    except Diagnostic as exc:
        result={"ok":False,"message":str(exc),"code":exc.code,
                "line":exc.token.line if exc.token else None,
                "file":"call.alp" if getattr(exc,"contract",False) else getattr(exc,"file",None)}
        if session is not None:
            result["snapshot"]=session.snapshot()
    except (ValueError,TypeError,KeyError,RecursionError,UnicodeError):
        result={"ok":False,"message":"入力形式または実行上限を確認してください。"}
        if session is not None:
            result["snapshot"]=session.snapshot()
    return json.dumps(result,ensure_ascii=False)
