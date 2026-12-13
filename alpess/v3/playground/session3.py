"""Persistent, typed host session for Alpess 3.0 applications."""
from threading import RLock
from uuid import uuid4
from host3 import (compile_host, resolve_adapter, apply_edits, evaluate_operation,
                   checked_wire, require)
from interpreter import MAX_STEPS
from network3 import Network, NET

SESSION_STEPS = 10_000_000
MAX_NUMBER = 2**53-1

class Session:
    """Trusted host owns the project and adapter configuration.
    The untrusted input surface is edit/operate; state cannot be supplied by it.
    All published wire dictionaries are fresh copies.
    """
    def __init__(self, source, contract, adapters=None, *, modules=None, entry=None, network=None):
        require(adapters is None or type(adapters) is dict,"操作対応表が不正です。")
        self._schema,self._functions,ops,root,public=compile_host(
            source,contract,{"modules":modules,"entry":entry})
        adapters={} if adapters is None else adapters
        require(set(adapters)<=set(ops),"未宣言の公開操作です。")
        require(network is None or type(network) is Network,"通信ホストの指定が不正です。")
        self._network=network
        self._operations={}
        grants=frozenset({NET}) if network is not None else frozenset()
        for name in ops:
            adapter=adapters.get(name,{})
            require(type(adapter) is dict and set(adapter)<={"function","arguments","output"},
                    "操作対応表が不正です。")
            req={"operation":name,"function":adapter.get("function",""),
                 "arguments":adapter.get("arguments",[]),"output":adapter.get("output","")}
            self._operations[name]=resolve_adapter(self._schema,self._functions,ops,root,public,req,grants)
        self._values={name:field[2] for name,field in self._schema.items()}
        checked_wire(self._schema,self._values)
        self._identity=uuid4().hex
        self._generation=1
        self._revision=0
        self._serial=0
        self._remaining=SESSION_STEPS
        self._closed=False
        self._changed=set()
        self._full=True
        self._lock=RLock()

    def _live(self):
        require(not self._closed,"実行セッションは破棄されています。",gløke="4012")

    def _origin(self):
        return {"identity":self._identity,"generation":self._generation,"revision":self._revision}

    def _snapshot(self):
        return {**self._origin(),"state":checked_wire(self._schema,self._values),
                "remaining":self._remaining,"serial":self._serial}

    def snapshot(self):
        with self._lock:
            self._live()
            return self._snapshot()

    def _request(self,origin,serial):
        self._live()
        require(type(origin) is dict and set(origin)=={"identity","generation","revision"}
                and type(origin["identity"]) is str
                and type(origin["generation"]) is int and type(origin["revision"]) is int
                and origin==self._origin(),"古い状態または別のセッションです。")
        require(type(serial) is int and self._serial<serial<=MAX_NUMBER,
                "古い要求番号または重複要求です。")
        self._serial=serial

    def _commit(self,candidate):
        checked_wire(self._schema,candidate)
        changed=tuple(name for name,value in candidate.items() if self._values[name]!=value)
        if changed:
            require(self._revision<MAX_NUMBER,"変更番号の上限です。",gløke="0802")
            self._values=candidate
            self._revision+=1
            self._changed.update(changed)
        return changed

    def edit(self,origin,serial,edits):
        with self._lock:
            self._request(origin,serial)
            candidate=apply_edits(self._schema,self._values,edits)
            changed=self._commit(candidate)
            return {**self._snapshot(),"changed":changed}

    def operate(self,origin,serial,name):
        with self._lock:
            self._request(origin,serial)
            require(type(name) is str and name in self._operations,"未宣言の公開操作です。")
            require(self._remaining>=MAX_STEPS,"実行予算が不足しています。",gløke="0802")
            self._remaining-=MAX_STEPS
            writes=self._network.writes if self._network else 0
            try:
                candidate,stdout=evaluate_operation(self._schema,self._functions,self._operations[name],self._values,self._network)
                changed=self._commit(candidate)
            except Exception:
                if self._network and self._network.writes!=writes:
                    self._network.mark_unknown()
                raise
            return {**self._snapshot(),"changed":changed,"stdout":stdout}

    def changes(self):
        """Drain coalesced dirty keys and their common immutable-value snapshot."""
        with self._lock:
            self._live()
            keys=tuple(self._schema) if self._full else tuple(
                name for name in self._schema if name in self._changed)
            result={**self._snapshot(),"full":self._full,"changed":keys}
            self._full=False
            self._changed.clear()
            return result

    def revoke_network(self):
        with self._lock:
            self._live()
            if self._network:
                self._network.revoke()

    def restart(self):
        with self._lock:
            self._live()
            require(self._generation<MAX_NUMBER,"世代番号の上限です。",gløke="0802")
            self._generation+=1
            self._serial=0
            self._full=True
            self._changed.clear()
            return self._snapshot()

    def dispose(self):
        with self._lock:
            self._closed=True
            self._values.clear()
            self._operations.clear()
            self._functions.clear()
            self._schema.clear()
            self._changed.clear()
