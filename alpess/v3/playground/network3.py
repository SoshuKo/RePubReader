"""Opt-in HTTP capability for trusted Alpess hosts, never the public playground."""
from dataclasses import dataclass
from threading import RLock
from types import MappingProxyType
from urllib.parse import urlsplit
import time
from frontend import IDENTIFIER, RESERVED
from interpreter import Result, FileError

NET="gløstuess"
GET=NET+".gleklouxen"
POST=NET+".zēden"
MAX_BODY=65536
MAX_CALLS=32

@dataclass(frozen=True)
class Route:
    method: str
    url: str

def deny(code,message):
    return Result(False,FileError(code,message))

class Network:
    """Only trusted host code supplies routes. Alpess receives names, not URLs.
    Direct HTTP(S), no redirects, proxies, credentials or retries.
    """
    def __init__(self,routes,*,timeout=15,allow_loopback_http=False):
        if type(routes) is not dict or not 1<=len(routes)<=32:
            raise ValueError("通信経路は1〜32件です。")
        if type(timeout) not in (int,float) or not 0<timeout<=15:
            raise ValueError("通信のタイムアウトは0〜15秒です。")
        checked={}
        for name,route in routes.items():
            if type(name) is not str or not IDENTIFIER.fullmatch(name) or name in RESERVED:
                raise ValueError("通信経路名が不正です。")
            if type(route) is not Route or route.method not in ("GET","POST") or type(route.url) is not str:
                raise ValueError("通信経路の指定が不正です。")
            u=route.url
            if len(u)>2048 or any(ord(c)<33 or ord(c)>126 for c in u) or "\\" in u:
                raise ValueError("URLはエスケープ済みASCIIで指定します。")
            p=urlsplit(u)
            if not p.hostname or p.username is not None or p.password is not None or "#" in u:
                raise ValueError("認証情報・フラグメント付きURLは使用できません。")
            if p.scheme!="https" and not (allow_loopback_http and p.scheme=="http" and p.hostname=="127.0.0.1"):
                raise ValueError("HTTPSが必要です。")
            if p.port is not None and not 1<=p.port<=65535:
                raise ValueError("ポートが不正です。")
            checked[name]=(route.method,p)
        self._routes=MappingProxyType(checked)
        self._timeout=timeout
        self._lock=RLock()
        self._active=True
        self._remaining=MAX_CALLS
        self._unknown=False
        self._writes=0

    @property
    def unknown_write(self):
        with self._lock:
            return self._unknown

    @property
    def writes(self):
        with self._lock:
            return self._writes

    def mark_unknown(self):
        with self._lock:
            self._unknown=True

    def revoke(self):
        with self._lock:
            self._active=False

    def request(self,method,name,body=None):
        # The public Web runtime never grants Network. Import native-only I/O
        # modules only when the trusted host actually makes a request.
        import http.client
        import ssl
        with self._lock:
            if not self._active or type(name) is not str or name not in self._routes:
                return deny(4008,"通信権限または経路が許可されていません。")
            expected,p=self._routes[name]
            if method!=expected or (method=="GET" and body is not None):
                return deny(4008,"通信方式が許可されていません。")
            if method=="POST" and self._unknown:
                return deny(4008,"以前の送信結果が不明です。再送できません。")
            if self._remaining<=0:
                return deny(4008,"通信回数の上限に達しました。")
            payload=None
            if method=="POST":
                if type(body) is not str:
                    return deny(4001,"送信本文は文字列です。")
                try:
                    payload=body.encode("utf-8")
                except UnicodeError:
                    return deny(4001,"送信本文の文字形式が不正です。")
                if len(payload)>MAX_BODY:
                    return deny(4001,"送信本文が上限を超えています。")
            self._remaining-=1
            conn=None
            sent=False
            deadline=time.monotonic()+self._timeout
            try:
                if p.scheme=="https":
                    conn=http.client.HTTPSConnection(p.hostname,p.port,timeout=self._timeout,
                                                     context=ssl.create_default_context())
                else:
                    conn=http.client.HTTPConnection(p.hostname,p.port,timeout=self._timeout)
                path=p.path or "/"
                if p.query:
                    path+="?"+p.query
                headers={"Accept":"text/plain, application/json","Accept-Encoding":"identity",
                         "Connection":"close"}
                if method=="POST":
                    headers["Content-Type"]="text/plain; charset=utf-8"
                    self._writes+=1
                    sent=True
                conn.request(method,path,body=payload,headers=headers)
                response=conn.getresponse()
                if not 200<=response.status<300:
                    raise ValueError("HTTP応答が成功ではありません。")
                if response.getheader("Content-Encoding","identity").lower()!="identity":
                    raise ValueError("圧縮応答は使用できません。")
                content=response.getheader("Content-Length")
                if content is not None and (not content.isdecimal() or int(content)>MAX_BODY):
                    raise ValueError("応答本文が上限を超えています。")
                parts=[]
                size=0
                while True:
                    left=deadline-time.monotonic()
                    if left<=0:
                        raise TimeoutError()
                    if conn.sock is not None:
                        conn.sock.settimeout(left)
                    piece=response.read1(min(8192,MAX_BODY+1-size))
                    if not piece:
                        break
                    size+=len(piece)
                    if size>MAX_BODY:
                        raise ValueError("応答本文が上限を超えています。")
                    parts.append(piece)
                if time.monotonic()>deadline:
                    raise TimeoutError()
                if content is not None and size!=int(content):
                    raise ValueError("応答本文が途中で切断されました。")
                return Result(True,b"".join(parts).decode("utf-8"))
            except (TimeoutError, OSError, http.client.HTTPException, ValueError, UnicodeError) as exc:
                if sent:
                    self._unknown=True
                code=4013 if isinstance(exc,TimeoutError) else 4011
                return deny(code,("送信結果が不明です。" if sent else "通信に失敗しました。"))
            finally:
                if conn is not None:
                    conn.close()
