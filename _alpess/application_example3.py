"""A minimal real application using only the public Alpess host API."""
from pathlib import Path
import json
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"alpess/playground/runtime"),str(ROOT/"alpess/v3/playground")]
from session3 import Session
SAMPLE=ROOT/"alpess/v3/examples/application"
SOURCE=(SAMPLE/"zēden.alp").read_text(encoding="utf-8")
CONTRACT=(SAMPLE/"call.alp").read_text(encoding="utf-8")
ADAPTERS={"zēden":{"function":"poplen","arguments":["gensen","zēden_jubē","ema"],
                    "output":{"gensen":"gensen","souj":"zēden_jubē","ema":"ema"}}}
def new():
    return Session(SOURCE,CONTRACT,ADAPTERS)
def origin(snapshot):
    return {key:snapshot[key] for key in ("identity","generation","revision")}
def main():
    app=new()
    try:
        print(json.dumps(app.manifest(),ensure_ascii=False))
        snap=app.snapshot()
        for serial,value in ((1,"第一の投稿"),(3,"第二の投稿")):
            snap=app.edit(origin(snap),serial,{"ema":value})
            snap=app.operate(origin(snap),serial+1,"zēden")
        print(json.dumps(app.changes(),ensure_ascii=False))
    finally:
        app.dispose()
if __name__=="__main__":
    main()
