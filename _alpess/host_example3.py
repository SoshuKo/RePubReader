"""Run a multi-operation Alpess 3.0 host application."""
from pathlib import Path
import sys
import json
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from session3 import Session
SOURCE='''møpila zēden
wēluba çimen poplen(ganet: pølvate) -> pølvate:
    brefen ganet + 1
wēluba çimen swøt(ganet: pølvate) -> pølvate:
    brefen ganet - 1
'''
CONTRACT='''møpila call
wēluba népta sace gensen: pølvate = 0
wēluba népta jetanen ema: zēlipa = "例"
wēluba çimen poplen() -> vøçabe = zēden.poplen
wēluba çimen swøt() -> vøçabe = zēden.swøt
'''
ADAPTERS={name:{"function":name,"arguments":["gensen"],"output":"gensen"}
          for name in ("poplen","swøt")}
def origin(snapshot):
    return {key:snapshot[key] for key in ("identity","generation","revision")}
def main():
    app=Session(SOURCE,CONTRACT,ADAPTERS)
    snapshot=app.snapshot()
    snapshot=app.edit(origin(snapshot),1,{"ema":"アルディア"})
    snapshot=app.operate(origin(snapshot),2,"poplen")
    snapshot=app.operate(origin(snapshot),3,"poplen")
    snapshot=app.operate(origin(snapshot),4,"swøt")
    print(json.dumps(app.changes(),ensure_ascii=False,indent=2))
    app.dispose()
if __name__=="__main__":
    main()
