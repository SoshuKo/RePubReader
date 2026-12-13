"""Checked cooperative Alpess tasks, using the existing AST and value model."""
from collections import deque
from dataclasses import dataclass
from itertools import chain
from frontend import (Diagnostic, Expression, UNIT, BOOLEAN, STRING, OPERATIONS,
                      LENGTH_FUNCTIONS, FILE_READ, FILE_WRITE, COMPARISONS,
                      Declaration, Assignment, Return, LoopControl, Conditional,
                      ResultMatch, While, ForRange, ForEach)
from interpreter import ReturnValue, LoopJump, MAX_CALL_DEPTH
from records3 import RecordParser, RecordChecker, RecordInterpreter, RecordType, RecordValue

from network3 import NET, GET, POST
from frontend import FILE_RESULT, ERROR, ArrayType, Binding

MAX_TASKS=256

def need(jal,vel,ast=None,gløke="0401"):
    if not jal:
        raise Diagnostic(ast,gløke,vel)

@dataclass(frozen=True)
class TaskType:
    result: object

@dataclass
class Cleanup:
    body: list
    final: list
    binding: object=None
    handler: list=None

@dataclass
class Throw:
    value: Expression

@dataclass(frozen=True)
class Viezoba:
    gløke: int
    vel: str
    souj: tuple=()

def catchable(exc):
    return isinstance(exc,Diagnostic) and (
        hasattr(exc,"error_value") or exc.code in {str(i) for i in range(4000,4015)})

def exception_value(exc):
    return getattr(exc,"error_value",Viezoba(int(exc.code),str(exc)))

def throw_value(value,token):
    error=Diagnostic(token,str(value.gløke),value.vel)
    error.error_value=Viezoba(value.gløke,value.vel,getattr(value,"souj",()))
    return error

def suppressed_wire(exc):
    if not catchable(exc):
        return []
    # Flat, bounded serialization: preserve order without recursive JSON trees.
    result=[]
    pending=[(v,1) for v in reversed(exception_value(exc).souj)]
    while pending and len(result)<256:
        value,depth=pending.pop()
        result.append({"gløke":value.gløke,"vel":value.vel,"depth":depth})
        pending.extend((v,depth+1) for v in reversed(value.souj))
    return result

class AsyncParser(RecordParser):
    def typename(self):
        if self.token.kind=="name" and self.token.value=="støfena":
            self.take("name")
            self.take("[")
            result=self.typename()
            self.take("]")
            return TaskType(result)
        return super().typename()

    def expression(self,minimum=0):
        token=self.token
        if self.accept("nopen"):
            return self.binary_expression(Expression(token,"await","",(self.expression(30),)),minimum)
        if token.kind=="name" and token.value=="carfe":
            nxt=next(self.tokens)
            items=[nxt]
            if nxt.kind==".":
                items.append(next(self.tokens))
            self.tokens=chain(items,self.tokens)
            if len(items)==2 and items[1].kind=="welten":
                self.take("name")
                self.take(".")
                self.take("welten")
                self.take("(")
                args=self.sequence(self.expression)
                self.take(")")
                return self.binary_expression(Expression(token,"cancel","",args),minimum)
        return super().expression(minimum)

    def statement(self):
        if self.accept("fafaen"):
            value=self.expression()
            self.take("newline")
            return Throw(value)
        if self.accept("vusnen"):
            body=self.block()
            binding=None
            handler=None
            if self.accept("vatten"):
                ast=self.token
                need(self.typename()==ERROR,"捕捉型には viezoba が必要です。",ast)
                self.take("->")
                binding=Binding(self.take("name"),ERROR,False)
                handler=self.block()
                need(self.token.kind!="vatten","同じ捕捉型が重複しています。",self.token,"0407")
            final=self.block() if self.accept("cekt") else []
            need(binding is not None or final,"vusnen には vatten または cekt が必要です。",self.token,"0203")
            return Cleanup(body,final,binding,handler)
        return super().statement()

class AsyncChecker(RecordChecker):
    def concrete_width(self,expr):
        if expr.kind=="call" and expr.value=="viezoba":
            self.function.extended_control=True
            return ERROR
        if expr.kind=="field" and expr.value=="souj" and self.concrete_width(expr.operands[0])==ERROR:
            self.function.extended_control=True
            return ArrayType(ERROR)
        if expr.kind=="call" and expr.value in (GET,POST):
            return FILE_RESULT
        if expr.kind=="await":
            task=self.concrete_width(expr.operands[0])
            need(isinstance(task,TaskType),"nopen は støfena[T] を要求します。",expr.token)
            return task.result
        if expr.kind=="cancel":
            return UNIT
        if (expr.kind=="call" and expr.value not in self.module.records
                and expr.value not in OPERATIONS and expr.value not in LENGTH_FUNCTIONS
                and expr.value not in ("zēloma","cafen")):
            fn=self.callee(expr)
            return TaskType(fn.width) if getattr(fn,"asynchronous",False) else fn.width
        return super().concrete_width(expr)

    def value(self,expr,expected=0,*,reachable=True):
        if expr.kind=="call" and expr.value=="viezoba":
            self.function.extended_control=True
            need(len(expr.operands) in (1,2),"viezoba の引数は1個または2個です。",expr.token,"0404")
            if len(expr.operands)==2:
                self.value(expr.operands[0],32,reachable=reachable)
            self.value(expr.operands[-1],STRING,reachable=reachable)
            need(not expected or expected==ERROR,"例外の型が一致しません。",expr.token)
            expr.width=ERROR
            return ERROR
        if expr.kind=="call" and expr.value in (GET,POST):
            need(NET in self.imports,"nēen gløstuess が必要です。",expr.token,"0301")
            need(NET in self.function.effects,"por [gløstuess] が必要です。",expr.token,"0506")
            self.check_arity(expr,1 if expr.value==GET else 2)
            for arg in expr.operands:
                self.value(arg,STRING,reachable=reachable)
            need(not expected or expected==FILE_RESULT,"通信結果の型が不正です。",expr.token)
            expr.width=FILE_RESULT
            return FILE_RESULT
        if expr.kind=="await":
            need(getattr(self.function,"asynchronous",False),
                 "nopen は çefuna 関数内で使用します。",expr.token,"0203")
            need(not getattr(self,"in_cleanup",False),
                 "この実行環境の cekt では nopen を使用できません。",expr.token,"0203")
            task=self.value(expr.operands[0],reachable=reachable)
            need(isinstance(task,TaskType),"nopen はタスクを要求します。",expr.token)
            need(not expected or expected==task.result,"待機結果の型が一致しません。",expr.token)
            expr.width=task.result
            return expr.width
        if expr.kind=="cancel":
            self.function.extended_control=True
            need("carfe" in self.imports,"nēen carfe が必要です。",expr.token,"0301")
            self.check_arity(expr,1)
            need(isinstance(self.value(expr.operands[0],reachable=reachable),TaskType),
                 "carfe.welten はタスクを要求します。",expr.token)
            need(not expected or expected==UNIT,"取消の戻り型は vøçabe です。",expr.token)
            expr.width=UNIT
            return UNIT
        return super().value(expr,expected,reachable=reachable)

    def statement(self,statement,reachable):
        if isinstance(statement,Throw):
            self.value(statement.value,ERROR,reachable=reachable)
            return False
        if isinstance(statement,Cleanup):
            body=self.block(statement.body,reachable)
            handler=self.block(statement.handler,reachable,statement.binding) if statement.binding is not None else False
            old=getattr(self,"in_cleanup",False)
            boundary=getattr(self,"cleanup_loop_boundary",0)
            self.in_cleanup=True
            self.cleanup_loop_boundary=len(self.loop_controls)
            try:
                final=self.block(statement.final,reachable)
            finally:
                self.in_cleanup=old
                self.cleanup_loop_boundary=boundary
            return (body or handler) and final
        if getattr(self,"in_cleanup",False):
            need(not isinstance(statement,Return),"cekt 内から brefen できません。",getattr(getattr(statement,"value",None),"token",None),"0203")
            if isinstance(statement,LoopControl):
                need(len(self.loop_controls)>self.cleanup_loop_boundary,
                     "cekt の外側のループを離脱できません。",statement.token,"0203")
        return super().statement(statement,reachable)

@dataclass(eq=False)
class Task:
    generator: object
    state: str="queued"
    started: bool=False
    cancel: bool=False
    result: object=None
    error: object=None
    observed: bool=False
    waiting: object=None
    waiters: list=None
    resume: object=None
    failure: object=None
    posted: bool=False
    def __post_init__(self):
        self.waiters=[]

@dataclass(frozen=True)
class Wait:
    task: Task
    token: object

@dataclass(frozen=True)
class IOWait:
    method: str
    arguments: tuple
    token: object

class AsyncInterpreter(RecordInterpreter):
    def __init__(self,fixtures,network=None):
        super().__init__(fixtures)
        self.network=network
        self.tasks=[]
        self.ready=deque()
        self.current=None
        self.io_queue=deque()
        self.io_active=None
        self.io_pool=None
        self.io_uncertain=False
        self.ending=False
        self.cancel_event=None

    def cancelled(self,token=None):
        return Diagnostic(token,"4009","タスクは取り消されました。")

    def spawn(self,name,args):
        need(len(self.tasks)<MAX_TASKS,"タスク数の上限を超えました。",gløke="0802")
        self.reserve(128,None)
        task=Task(self.invoke(name,args,1))
        self.tasks.append(task)
        self.ready.append(task)
        return task

    def invoke(self,name,args,depth):
        fn=self.functions[name]
        need(depth<=MAX_CALL_DEPTH,"関数呼び出しの深さが上限に達しました。",fn.token,"0802")
        frame=[None]*(fn.slots+1)
        for param,value in zip(fn.parameters,args):
            frame[param.slot]=value
        try:
            yield from self.block_async(fn.statements,frame,depth)
        except ReturnValue as r:
            return r.value
        return None

    def wake(self,task,result=None,error=None):
        task.waiting=None
        task.resume=result
        task.failure=error
        task.state="queued"
        self.ready.append(task)

    def finish(self,task,result=None,error=None):
        task.state="failed" if error else "done"
        task.result=result
        task.error=error
        for waiter in task.waiters:
            if waiter.state=="waiting" and waiter.waiting is task:
                self.wake(waiter,result,error)
        task.waiters.clear()

    def cancel_task(self,task):
        if task.state in ("done","failed"):
            return
        task.cancel=True
        if task.posted:
            self.io_uncertain=True
        if task.state in ("waiting","io"):
            self.wake(task,error=self.cancelled())

    def step(self,task):
        self.current=task
        try:
            if not task.started:
                if task.cancel:
                    self.finish(task,error=self.cancelled())
                    return
                task.started=True
                req=next(task.generator)
            elif task.failure is not None:
                error=task.failure
                task.failure=None
                req=task.generator.throw(error)
            elif task.cancel:
                req=task.generator.throw(self.cancelled())
            else:
                result=task.resume
                task.resume=None
                req=task.generator.send(result)
        except StopIteration as done:
            self.finish(task,result=done.value)
            return
        except Diagnostic as error:
            self.finish(task,error=error)
            return
        finally:
            self.current=None
        if isinstance(req,IOWait):
            if task.cancel or self.ending:
                self.wake(task,error=self.cancelled(req.token))
            else:
                task.state="io"
                self.io_queue.append((task,req))
            return
        need(isinstance(req,Wait),"実行器の待機状態が不正です。",gløke="0802")
        if task.cancel:
            self.wake(task,error=self.cancelled(req.token))
            return
        target=req.task
        target.observed=True
        cursor=target
        while cursor is not None:
            if cursor is task:
                self.wake(task,error=Diagnostic(req.token,"4010","循環待機です。"))
                return
            cursor=cursor.waiting
        if target.state in ("done","failed"):
            self.wake(task,target.result,target.error)
            return
        task.state="waiting"
        task.waiting=target
        target.waiters.append(task)

    def pump_io(self):
        # There is at most one outstanding HTTP request per interpreter.
        # Queue entries cancelled before submission never reach the transport.
        if self.io_active is not None:
            task,req,future=self.io_active
            if not future.done():
                return
            self.io_active=None
            reply=future.result()
            if task.cancel or task.state!="io" or self.ending:
                if req.method=="POST":
                    self.network.mark_unknown()
            else:
                self.wake(task,reply)
        if self.io_uncertain:
            self.network.mark_unknown()
            self.io_uncertain=False
        while self.io_queue:
            task,req=self.io_queue.popleft()
            if task.cancel or task.state!="io" or self.ending:
                continue
            if self.io_pool is None:
                from concurrent.futures import ThreadPoolExecutor
                self.io_pool=ThreadPoolExecutor(max_workers=1,thread_name_prefix="alpess-http")
            if req.method=="POST":
                task.posted=True
            future=self.io_pool.submit(self.network.request,req.method,*req.arguments)
            self.io_active=(task,req,future)
            break

    def run(self,name,args):
        root=self.spawn(name,args)
        root.observed=True
        writes=self.network.writes if self.network is not None else 0
        try:
            while self.ready or self.io_queue or self.io_active is not None:
                if self.cancel_event is not None and self.cancel_event.is_set() and not self.ending:
                    self.ending=True
                    for task in self.tasks:
                        self.cancel_task(task)
                # Let runnable tasks progress before starting queued I/O. This
                # also makes cancellation before dispatch deterministic.
                if self.ready:
                    task=self.ready.popleft()
                    if task.state=="queued":
                        self.step(task)
                    if root.state in ("done","failed") and not self.ending:
                        self.ending=True
                        for other in self.tasks:
                            if other is not root:
                                self.cancel_task(other)
                self.pump_io()
                if not self.ready and self.io_active is not None:
                    from concurrent.futures import wait
                    wait((self.io_active[2],),timeout=0.05)
            if self.cancel_event is not None and self.cancel_event.is_set():
                raise self.cancelled()
            need(root.state in ("done","failed"),"タスクを完了できませんでした。",gløke="4010")
            if root.error is not None:
                raise root.error
            for task in self.tasks:
                if task.error is not None and not task.observed and task.error.code!="4009":
                    raise Diagnostic(task.error.token,task.error.code,"未待機タスク: "+str(task.error))
            # A discarded task may have sent a request before its cancellation.
            if self.network is not None and any(t.cancel for t in self.tasks) and self.network.writes!=writes:
                self.network.mark_unknown()
            return root.result
        except BaseException:
            if self.io_pool is not None:
                self.io_pool.shutdown(wait=True,cancel_futures=True)
                self.io_pool=None
            if self.network is not None and self.network.writes!=writes:
                self.network.mark_unknown()
            raise
        finally:
            if self.io_pool is not None:
                self.io_pool.shutdown(wait=True,cancel_futures=True)
                self.io_pool=None

    def value_async(self,node,frame,depth):
        self.tick()
        kind=node.kind
        if node.width==UNIT and kind=="unit":
            return None
        if node.constant is not None:
            return node.constant
        if kind=="string":
            return node.value
        if kind=="name":
            return frame[node.slot]
        if kind=="await":
            task=yield from self.value_async(node.operands[0],frame,depth)
            task.observed=True
            if self.current.cancel:
                raise self.cancelled(node.token)
            if task.state=="done":
                return task.result
            if task.state=="failed":
                raise task.error
            return (yield Wait(task,node.token))
        if kind=="cancel":
            task=yield from self.value_async(node.operands[0],frame,depth)
            self.cancel_task(task)
            return None
        if kind=="logical":
            left=yield from self.value_async(node.operands[0],frame,depth)
            return left if bool(left)==(node.value=="vitt") else (yield from self.value_async(node.operands[1],frame,depth))
        if kind=="array":
            self.reserve(8+len(node.operands)*8,node.token)
        if kind=="dictionary":
            self.reserve(16+len(node.operands)*8,node.token)
        if kind=="record":
            self.reserve(16+len(node.operands)*16,node.token)
        values=[]
        for item in node.operands:
            values.append((yield from self.value_async(item,frame,depth)))
        if kind=="array":
            return tuple(values)
        if kind=="dictionary":
            return dict(zip(values[::2],values[1::2]))
        if kind=="record":
            width,names=node.value
            data=dict(zip(names,values))
            return RecordValue(width,tuple(data[name] for name,_,_ in width.fields))
        if kind=="index":
            self.validate_index(values[0],values[1],node.token,reading=True)
            return values[0][values[1]]
        if kind=="field":
            base=values[0]
            if isinstance(base,RecordValue):
                return next(base.values[i] for i,(name,_,_) in enumerate(base.type.fields) if name==node.value)
            if node.value=="souj" and node.operands[0].width==ERROR:
                return getattr(base,"souj",())
            return getattr(base,node.value)
        if kind=="call":
            name=node.value
            if name=="viezoba":
                text=values[-1]
                self.reserve(32+len(text.encode("utf-8")),node.token)
                return Viezoba(values[0] if len(values)==2 else 4000,text)
            if name in LENGTH_FUNCTIONS:
                return len(values[0].encode() if name=="zēlipa.gép" else values[0])
            if name in (FILE_READ,FILE_WRITE):
                return self.file_operation(name,values,node.token)
            if name in (GET,POST):
                need(self.network is not None,"通信権限が付与されていません。",node.token,"4008")
                if self.current.cancel or self.ending:
                    raise self.cancelled(node.token)
                reply=yield IOWait("GET" if name==GET else "POST",tuple(values),node.token)
                if reply.success:
                    self.reserve(len(reply.payload.encode("utf-8"))+16,node.token)
                return reply
            fn=self.functions[name]
            if getattr(fn,"asynchronous",False):
                return self.spawn(name,tuple(values))
            return (yield from self.invoke(name,tuple(values),depth+1))
        if kind=="negation":
            return int(not values[0])
        if kind=="comparison":
            return int(values[0] in values[1] if node.value=="we" else COMPARISONS[node.value](*values))
        if kind=="arithmetic":
            if len(values)==1:
                result=-values[0]
            elif isinstance(values[0],str):
                self.reserve(len(values[0].encode())+len(values[1].encode())+8,node.token)
                return values[0]+values[1]
            elif node.value=="+":
                result=values[0]+values[1]
            elif node.value=="-":
                result=values[0]-values[1]
            else:
                result=values[0]*values[1]
            need(-(1<<(node.width-1))<=result<(1<<(node.width-1)),
                 "整数演算が範囲を超えました。",node.token,"4003")
            return result
        raise Diagnostic(node.token,"0203","実行できない式です。")

    def block_async(self,statements,frame,depth):
        for stmt in statements:
            self.tick()
            yield from self.statement_async(stmt,frame,depth)

    def statement_async(self,stmt,frame,depth):
        if isinstance(stmt,Declaration):
            frame[stmt.binding.slot]=yield from self.value_async(stmt.initial,frame,depth)
        elif isinstance(stmt,Assignment):
            target=stmt.target
            if target.kind!="index":
                frame[target.slot]=yield from self.value_async(stmt.value,frame,depth)
            else:
                base,index=target.operands
                collection=yield from self.value_async(base,frame,depth)
                location=yield from self.value_async(index,frame,depth)
                self.validate_index(collection,location,index.token,reading=False)
                value=yield from self.value_async(stmt.value,frame,depth)
                if isinstance(collection,dict):
                    self.reserve(16+(len(collection)+1)*16,target.token)
                    result=collection.copy()
                    result[location]=value
                else:
                    self.reserve(8+len(collection)*8,target.token)
                    result=collection[:location]+(value,)+collection[location+1:]
                frame[base.slot]=result
        elif isinstance(stmt,Return):
            raise ReturnValue((yield from self.value_async(stmt.value,frame,depth)))
        elif isinstance(stmt,LoopControl):
            raise LoopJump(stmt.token.kind)
        elif isinstance(stmt,Throw):
            value=yield from self.value_async(stmt.value,frame,depth)
            raise throw_value(value,stmt.value.token)
        elif isinstance(stmt,Cleanup):
            pending=None
            try:
                try:
                    yield from self.block_async(stmt.body,frame,depth)
                except Diagnostic as exc:
                    if stmt.binding is None or not catchable(exc):
                        raise
                    frame[stmt.binding.slot]=exception_value(exc)
                    yield from self.block_async(stmt.handler,frame,depth)
            except BaseException as exc:
                pending=exc
                raise
            finally:
                try:
                    yield from self.block_async(stmt.final,frame,depth)
                except Diagnostic as secondary:
                    if catchable(pending) and catchable(secondary):
                        primary=exception_value(pending)
                        extra=exception_value(secondary)
                        self.reserve(16,secondary.token)
                        pending.error_value=Viezoba(primary.gløke,primary.vel,primary.souj+(extra,))
                        raise pending
                    raise
        elif isinstance(stmt,Conditional):
            for condition,body in stmt.arms:
                if (yield from self.value_async(condition,frame,depth)):
                    yield from self.block_async(body,frame,depth)
                    return
            if stmt.otherwise is not None:
                yield from self.block_async(stmt.otherwise,frame,depth)
        elif isinstance(stmt,ResultMatch):
            value=yield from self.value_async(stmt.value,frame,depth)
            for arm in stmt.arms:
                if (arm.token.value=="dluçeben")==value.success:
                    if arm.binding is not None:
                        frame[arm.binding.slot]=value.payload
                    yield from self.block_async(arm.body,frame,depth)
                    return
        elif isinstance(stmt,While):
            while (yield from self.value_async(stmt.condition,frame,depth)):
                if (yield from self.iteration_async(stmt.body,frame,depth)):
                    break
        elif isinstance(stmt,(ForRange,ForEach)):
            if isinstance(stmt,ForRange):
                vals=[]
                for arg in stmt.arguments:
                    vals.append((yield from self.value_async(arg,frame,depth)))
                start,end,*steps=vals
                step=steps[0] if steps else 1
                need(step!=0,"範囲の歩幅は0以外にしてください。",stmt.arguments[-1].token,"4002")
                values=range(start,end,step)
            else:
                values=yield from self.value_async(stmt.iterable,frame,depth)
            for value in values:
                self.tick()
                frame[stmt.binding.slot]=value
                if (yield from self.iteration_async(stmt.body,frame,depth)):
                    break
        elif stmt.kind=="call" and stmt.value=="zēloma":
            arg=stmt.operands[0]
            value=yield from self.value_async(arg,frame,depth)
            if arg.width==BOOLEAN:
                value="jal" if value else "nol"
            elif arg.width==UNIT:
                value="()"
            line=str(value)+"\n"
            self.output_left-=len(line.encode())
            need(self.output_left>=0,"標準出力の上限に達しました。",arg.token,"0802")
            self.output.append(line)
        elif stmt.kind=="call" and stmt.value=="cafen":
            base,item=stmt.operands
            values=yield from self.value_async(base,frame,depth)
            value=yield from self.value_async(item,frame,depth)
            self.reserve(8+(len(values)+1)*8,stmt.token)
            frame[base.slot]=values+(value,)
        else:
            yield from self.value_async(stmt,frame,depth)

    def iteration_async(self,body,frame,depth):
        try:
            yield from self.block_async(body,frame,depth)
        except LoopJump as jump:
            return jump.kind=="welten"
        return False

def runtime_for(functions,fixtures,network=None,cancel_event=None):
    # Synchronous projects keep the exact existing interpreter unless cleanup
    # or task syntax is present. Async projects share the checked AST.
    interpreter=AsyncInterpreter(fixtures,network) if any(
        NET in fn.effects or getattr(fn,"asynchronous",False) or getattr(fn,"extended_control",False)
        for fn in functions.values()) else RecordInterpreter(fixtures)
    interpreter.functions=functions
    if isinstance(interpreter,AsyncInterpreter):
        interpreter.cancel_event=cancel_event
    return interpreter

def run_checked(interpreter,name,args):
    if isinstance(interpreter,AsyncInterpreter):
        return interpreter.run(name,args)
    return interpreter.call(name,args)
