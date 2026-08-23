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

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)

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


