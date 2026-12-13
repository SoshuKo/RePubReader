"""Exercise the real Alpess Session bridge, not a mock."""
from pathlib import Path
import sys,json
ROOT=Path(__file__).resolve().parents[1]
LIVE=ROOT/"frontaliss/live"
sys.path[:0]=[str(LIVE),str(ROOT/"alpess/v3/playground"),str(ROOT/"alpess/playground/runtime")]
from bridge import run_live
def request(**kw):
    return json.loads(run_live(json.dumps(kw,ensure_ascii=False)))
def source(name):
    return (LIVE/"examples"/name).read_text(encoding="utf-8")
def event(action,snap,**kw):
    return request(action=action,origin={k:snap[k] for k in ("identity","generation","revision")},
                   serial=snap["serial"]+1,**kw)
init=request(action="init",source=source("zēden.alp"),contract=source("call.alp"),
             adapters=json.loads(source("adapters.json")))
assert init["ok"],init
s=init["snapshot"]
assert s["state"]["gensen"]["népta"]=="400"
edited=event("edit",s,edits={"vel":"実際の投稿"})
assert edited["ok"],edited
post=event("operate",edited["snapshot"],name="zēden")
assert post["ok"],post
assert post["snapshot"]["state"]["zēden_jubē"]["népta"]==[{"ema":"1","vel":"実際の投稿"}]
weight=event("operate",post["snapshot"],name="poplen")
assert weight["ok"],weight
assert weight["snapshot"]["state"]["gensen"]["népta"]=="500"
toggle=event("edit",weight["snapshot"],edits={"smaxen_jal":False})
assert toggle["ok"],toggle
bad=event("edit",toggle["snapshot"],edits={"gensen":"900"})
assert not bad["ok"],bad
stale=event("operate",s,name="poplen")
assert not stale["ok"],stale
too_long=event("edit",bad["snapshot"],edits={"vel":"x"*501})
assert too_long["ok"],too_long
failure=event("operate",too_long["snapshot"],name="zēden")
assert not failure["ok"],failure
assert failure["snapshot"]["state"]["vel"]["népta"]=="x"*501
assert len(failure["snapshot"]["state"]["zēden_jubē"]["népta"])==1
print(json.dumps({"manifest":init["manifest"],"initial":s,"posted":post["snapshot"],
                  "weight":weight["snapshot"],"hidden":toggle["snapshot"]},ensure_ascii=False))
