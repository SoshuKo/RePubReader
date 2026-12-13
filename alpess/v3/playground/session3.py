"""Persistent, typed host session for Alpess 3.0 applications."""
from threading import RLock, Event
from dataclasses import dataclass
from uuid import uuid4
from host3 import (compile_host, resolve_adapter, apply_edits, evaluate_operation,
                   checked_wire, require, public_type_name)
from interpreter import MAX_STEPS
from network3 import Network, NET
from records3 import row_array

SESSION_STEPS = 10_000_000
MAX_NUMBER = 2**53-1

@dataclass
class Pending:
    ticket: str
    origin: dict
    serial: int
    stop: object
    future: object
    writes: int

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
        self._operation_effects={name:tuple(sorted(value[2])) for name,value in ops.items()}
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
        self._pending=None
        self._pool=None

    def _live(self):
        require(not self._closed,"実行セッションは破棄されています。",gløke="4012")

    def _origin(self):
        return {"identity":self._identity,"generation":self._generation,"revision":self._revision}

    def _snapshot(self):
        return {**self._origin(),"state":checked_wire(self._schema,self._values),
                "remaining":self._remaining,"serial":self._serial,
                "pending":self._pending is not None}

    def manifest(self):
        """Export only the verified public contract, not implementation internals."""
        with self._lock:
            self._live()
            fields={}
            for name,(width,writable,_) in self._schema.items():
                item={"mēdul":public_type_name(width),"jetanen":writable}
                if row_array(width):
                    item["columns"]={key:public_type_name(t) for key,t,_ in width.element.fields}
                fields[name]=item
            operations={}
            for name,(_,_,output) in self._operations.items():
                writes=([dest for _,dest in output] if type(output) is tuple
                        else [output] if output else [])
                operations[name]={"arguments":[],"result":"vøçabe",
                                  "por":list(self._operation_effects[name]),"writes":writes}
            return {"version":"3.0","fields":fields,"operations":operations}

    def snapshot(self):
        with self._lock:
            self._live()
            return self._snapshot()

    def _request(self,origin,serial):
        self._live()
        require(self._pending is None,"公開操作は実行中です。",gløke="4014")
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

    def begin(self,origin,serial,name):
        """Start one background operation; no value is published until poll."""
        with self._lock:
            self._request(origin,serial)
            require(type(name) is str and name in self._operations,"未宣言の公開操作です。")
            require(self._remaining>=MAX_STEPS,"実行予算が不足しています。",gløke="0802")
            if self._pool is None:
                from concurrent.futures import ThreadPoolExecutor
                self._pool=ThreadPoolExecutor(max_workers=1,thread_name_prefix="alpess-session")
            self._remaining-=MAX_STEPS
            stop=Event()
            writes=self._network.writes if self._network else 0
            future=self._pool.submit(evaluate_operation,self._schema.copy(),
                    self._functions.copy(),self._operations[name],self._values.copy(),
                    self._network,stop)
            ticket=uuid4().hex
            self._pending=Pending(ticket,self._origin(),serial,stop,future,writes)
            return {**self._snapshot(),"ticket":ticket,"status":"pending"}

    def _ticket(self,ticket):
        self._live()
        require(type(ticket) is str and self._pending is not None and self._pending.ticket==ticket,
                "要求が存在しないか失効しています。")
        return self._pending

    def _discard(self,pending):
        pending.stop.set()
        pending.future.cancel()

    def cancel(self,ticket):
        with self._lock:
            pending=self._ticket(ticket)
            self._discard(pending)
            return {**self._snapshot(),"ticket":ticket,"status":"cancelling"}

    def poll(self,ticket):
        with self._lock:
            pending=self._ticket(ticket)
            if not pending.future.done():
                return {**self._snapshot(),"ticket":ticket,
                        "status":"cancelling" if pending.stop.is_set() else "pending"}
            self._pending=None
            cancelled=pending.stop.is_set() or pending.origin!=self._origin()
            try:
                if cancelled:
                    if self._network and self._network.writes!=pending.writes:
                        self._network.mark_unknown()
                    return {**self._snapshot(),"ticket":ticket,"status":"cancelled","changed":()}
                candidate,stdout=pending.future.result()
                changed=self._commit(candidate)
                return {**self._snapshot(),"ticket":ticket,"status":"committed",
                        "changed":changed,"stdout":stdout}
            except Exception:
                if self._network and self._network.writes!=pending.writes:
                    self._network.mark_unknown()
                raise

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
            require(self._pending is None,"実行中の要求を取り消してから権限を失効してください。",gløke="4014")
            if self._network:
                self._network.revoke()

    def restart(self):
        with self._lock:
            self._live()
            require(self._generation<MAX_NUMBER,"世代番号の上限です。",gløke="0802")
            if self._pending is not None:
                self._discard(self._pending)
            self._generation+=1
            self._serial=0
            self._full=True
            self._changed.clear()
            return self._snapshot()

    def dispose(self):
        with self._lock:
            if self._closed:
                return
            self._closed=True
            if self._pending is not None:
                pending=self._pending
                self._discard(pending)
                # The detached worker owns its private state. Quarantine
                # uncertain POSTs before this network is reused.
                if self._network:
                    network=self._network
                    def quarantine(future):
                        if network.writes!=pending.writes:
                            network.mark_unknown()
                    pending.future.add_done_callback(quarantine)
                self._pending=None
            if self._pool is not None:
                self._pool.shutdown(wait=False,cancel_futures=True)
                self._pool=None
            self._values.clear()
            self._operations.clear()
            self._operation_effects.clear()
            self._functions.clear()
            self._schema.clear()
            self._changed.clear()
