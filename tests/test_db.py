"""
Database integration tests for PGVector memory storage.
Requires a running PostgreSQL instance with pgvector extension.
Skip with: pytest -m "not db" if no DB is available.
"""
import pytest
import asyncio
from sqlalchemy import select
from core.db import engine, init_db, AsyncSessionLocal
from core.models import MemoryFragmentModel, MemoryTier, UserAgentGrant, AgentResourceGrant
from core.schemas import MemoryFragmentCreate, MemoryTier as SchemaTier
from core.memory_service import memory_service

import os
if os.getenv("SKIP_DB_TESTS") == "1":
    import pytest
    pytest.skip("Skipping DB tests because SKIP_DB_TESTS=1", allow_module_level=True)

@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    asyncio.set_event_loop(loop)
    yield loop
    # Clean up and unset as current loop
    loop.close()
    try:
        asyncio.set_event_loop(None)
    except Exception:
        pass

@pytest.fixture(scope="session", autouse=True)
async def setup_db():
    # Initialize tables and pgvector extension
    await init_db()
    yield

@pytest.mark.asyncio
async def test_memory_insert_and_retrieve():
    """Test that a memory fragment can be written and read back from PGVector."""
    async with AsyncSessionLocal() as session:
        # 1. Insert a fragment
        frag_data = MemoryFragmentCreate(
            content="Testing FIBA actuation at KMS 123.",
            tier=SchemaTier.PRIVATE,
            user_id="lp_001",
            agent_ids=["loco_agent"],
            resources_used=["query_lhb_manual"]
        )
        
        db_memory = await memory_service.write_user_memory(session, frag_data)
        assert db_memory.fragment_id is not None
        assert len(db_memory.embedding) == 768  # Google GenAI gemini-embedding-2 dimension

        # 2. Verify the record persisted
        result = await session.execute(
            select(MemoryFragmentModel).filter_by(fragment_id=db_memory.fragment_id)
        )
        record = result.scalar_one()
        assert record.content == "Testing FIBA actuation at KMS 123."
        assert record.tier == MemoryTier.PRIVATE
        assert record.user_id == "lp_001"
        assert record.agent_ids == ["loco_agent"]
        assert record.resources_used == ["query_lhb_manual"]


@pytest.mark.asyncio
async def test_user_agent_grant_model():
    """Test UserAgentGrant CRUD with temporal columns."""
    async with AsyncSessionLocal() as session:
        grant = UserAgentGrant(user_id="test_user", agent_id="loco_agent")
        session.add(grant)
        await session.commit()
        
        # Verify active grant exists
        result = await session.execute(
            select(UserAgentGrant).filter_by(
                user_id="test_user", agent_id="loco_agent"
            ).filter(UserAgentGrant.revoked_at.is_(None))
        )
        record = result.scalar_one()
        assert record.granted_at is not None
        assert record.revoked_at is None  # Active


@pytest.mark.asyncio
async def test_agent_resource_grant_model():
    """Test AgentResourceGrant CRUD."""
    async with AsyncSessionLocal() as session:
        grant = AgentResourceGrant(agent_id="loco_agent", resource_id="get_kavach_telemetry")
        session.add(grant)
        await session.commit()
        
        result = await session.execute(
            select(AgentResourceGrant).filter_by(
                agent_id="loco_agent", resource_id="get_kavach_telemetry"
            ).filter(AgentResourceGrant.revoked_at.is_(None))
        )
        record = result.scalar_one()
        assert record.agent_id == "loco_agent"
        assert record.resource_id == "get_kavach_telemetry"
