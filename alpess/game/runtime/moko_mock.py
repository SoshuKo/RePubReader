"""Local verification host for MOKO A01–A03, A20, and A22."""

from dataclasses import dataclass, replace
from unicodedata import normalize


class SessionHandle:
    """Identity is assigned by the host and checked on every API call."""

    __slots__ = ()


@dataclass(frozen=True)
class MokoError:
    gløke: int
    vel: str


@dataclass(frozen=True)
class Reply:
    value: object = None
    error: MokoError | None = None


@dataclass(frozen=True)
class Consent:
    çøskucue: bool = False
    bannen: bool = False
    sosnarrt: bool = False
    sēnit: bool = False
    mēsle: bool = False
    cérrmidø: bool = False
    zēden: bool = False
    fliklønt: bool = False
    ceslørt: bool = False
    veljubē: bool = False


@dataclass(frozen=True)
class Resource:
    ema: str
    vel: str
    dradluiebe: str = "gilt"
    suden: bool = True
    flidép: str | None = None


@dataclass
class _Session:
    consent: Consent
    allowed_ids: frozenset[str]
    closed: bool = False


def _fold(text):
    return normalize("NFC", text.casefold())


INVALID_INPUT = Reply(error=MokoError(7000, "空でない文字列を指定してください。"))
INVALID_SESSION = Reply(error=MokoError(7001, "このセッションは利用できません。"))
NO_PERMISSION = Reply(error=MokoError(7002, "必要な権限または検索・閲覧への同意がありません。"))
NO_RESOURCE = Reply(error=MokoError(7011, "必要な試験資料を利用できません。"))


class MokoMock:
    """Use only host-provided records; this layer has no network or file API."""

    def __init__(self, catalog=None, *, enabled=False, consent=Consent(), allowed_ids=()):
        self._catalog = None if catalog is None else tuple(catalog)
        if self._catalog is not None:
            ids = [resource.ema for resource in self._catalog]
            if "" in ids or len(set(ids)) != len(ids):
                raise ValueError("Catalog resource IDs must be nonempty and unique")
            if any(resource.dradluiebe not in ("gilt", "colden", "zēsen") for resource in self._catalog):
                raise ValueError("Invalid resource classification")
        self._enabled = enabled
        self._consent = consent
        self._allowed_ids = frozenset(allowed_ids)
        self._sessions = {}

    def ciezen(self):
        if not self._enabled:
            return NO_PERMISSION
        handle = SessionHandle()
        self._sessions[handle] = _Session(self._consent, self._allowed_ids)
        return Reply(handle)

    def _session(self, handle):
        if type(handle) is not SessionHandle:
            return None
        return self._sessions.get(handle)

    def tacrēnen(self, handle):
        session = self._session(handle)
        if session is None:
            return INVALID_SESSION
        session.closed = True
        return Reply()

    def çumega(self, handle):
        session = self._session(handle)
        if session is None or session.closed:
            return INVALID_SESSION
        return Reply(session.consent)

    def set_search_consent(self, handle, allowed):
        """Apply a consent change supplied by the host."""
        session = self._session(handle)
        if session is None or session.closed:
            return INVALID_SESSION
        if type(allowed) is not bool:
            return INVALID_INPUT
        session.consent = replace(session.consent, sēnit=allowed)
        return Reply()

    def _request(self, handle, value):
        session = self._session(handle)
        if session is None or session.closed:
            return None, INVALID_SESSION
        if not session.consent.sēnit:
            return None, NO_PERMISSION
        if not isinstance(value, str) or not value.strip():
            return None, INVALID_INPUT
        if self._catalog is None:
            return None, NO_RESOURCE
        return session, None

    def _visible(self, session):
        for resource in self._catalog:
            if resource.suden and (
                resource.dradluiebe == "gilt"
                or (resource.dradluiebe == "colden" and resource.ema in session.allowed_ids)
            ):
                yield resource

    def sēnit(self, handle, query):
        session, error = self._request(handle, query)
        if error is not None:
            return error
        needle = _fold(query.strip())
        return Reply(tuple(resource for resource in self._visible(session)
                           if needle in _fold(resource.ema) or needle in _fold(resource.vel)))

    def sampo(self, handle, page_id):
        session, error = self._request(handle, page_id)
        if error is not None:
            return error
        for resource in self._visible(session):
            if resource.ema == page_id:
                return Reply(resource)
        return NO_RESOURCE
