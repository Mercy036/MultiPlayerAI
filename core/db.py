import os
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy import text
from .models import Base, UserAgentGrant, AgentResourceGrant

# Using asyncpg for asynchronous database operations
DATABASE_URL = os.getenv("DATABASE_URL", "******localhost:5432/multiplayer_db")
# Normalize scheme: ensure SQLAlchemy asyncpg driver is present (postgresql+asyncpg://)
if DATABASE_URL.startswith("postgresql://") and "+" not in DATABASE_URL.split("://",1)[1].split("@",1)[0]:
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
elif DATABASE_URL.startswith("postgres://") and "+" not in DATABASE_URL.split("://",1)[1].split("@",1)[0]:
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+asyncpg://", 1)

# Some providers (Neon) include query params like sslmode and channel_binding which asyncpg.connect
# doesn't accept as keyword arguments. Detect and strip those, and provide a proper connect_args when needed.
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
_parsed = urlsplit(DATABASE_URL)
_qs = dict(parse_qsl(_parsed.query, keep_blank_values=True))
_connect_args = {}
if "sslmode" in _qs or "channel_binding" in _qs:
    # Request SSL for asyncpg and remove unsupported params
    _connect_args["ssl"] = True
    _qs.pop("sslmode", None)
    _qs.pop("channel_binding", None)
_new_query = urlencode(_qs)
DATABASE_URL = urlunsplit((_parsed.scheme, _parsed.netloc, _parsed.path, _new_query, _parsed.fragment))

# Lazily create engine and sessionmaker so they are bound to the active event loop when first used.
engine = None
_session_maker = None

def _ensure_engine_and_session():
    """Create engine and sessionmaker on first access, avoiding event-loop mismatch in tests."""
    global engine, _session_maker
    if _session_maker is None:
        # create engine now
        engine = create_async_engine(DATABASE_URL, echo=False, connect_args=_connect_args if _connect_args else None)
        _session_maker = async_sessionmaker(engine, expire_on_commit=False)
    return engine, _session_maker

# Provide a callable factory compatible with 'async with AsyncSessionLocal() as session:'
class AsyncSessionFactory:
    def __call__(self, *args, **kwargs):
        _ensure_engine_and_session()
        return _session_maker(*args, **kwargs)

AsyncSessionLocal = AsyncSessionFactory()

async def init_db():
    """Initializes the database, creating all tables and ensuring pgvector extension exists."""
    async with engine.begin() as conn:
        # Create pgvector extension if it doesn't exist
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        # Create all tables
        await conn.run_sync(Base.metadata.create_all)

async def get_db():
    """Dependency for getting a database session."""
    async with AsyncSessionLocal() as session:
        yield session


