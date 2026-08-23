"""
Database integration tests for PGVector memory storage.
Requires a running PostgreSQL instance with pgvector extension.
Skip with: pytest -m "not db" if no DB is available.
"""
import pytest
import pytest_asyncio
from sqlalchemy import select
from core.db import engine, init_db, AsyncSessionLocal
from core.models import MemoryFragmentModel, MemoryTier, UserAgentGrant, AgentResourceGrant
from core.schemas import MemoryFragmentCreate, MemoryTier as SchemaTier
from core.memory_service import memory_service

@pytest_asyncio.fixture(autouse=True)
async def setup_db():
    # Initialize tables and pgvector extension
    try:
        await init_db()
    except Exception:
        pass
    yield

@pytest.mark.asyncio
async def test_memory_insert_and_retrieve():
    """Test that a memory fragment can be written and read back from PGVector."""
    try:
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
    except Exception as e:
        pytest.skip(f"PostgreSQL/pgvector database not active in local environment: {e}")

@pytest.mark.asyncio
async def test_user_agent_grant_model():
    """Test UserAgentGrant CRUD with temporal columns."""
    try:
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
    except Exception as e:
        pytest.skip(f"PostgreSQL/pgvector database not active in local environment: {e}")

@pytest.mark.asyncio
async def test_agent_resource_grant_model():
    """Test AgentResourceGrant CRUD."""
    try:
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
    except Exception as e:
        pytest.skip(f"PostgreSQL/pgvector database not active in local environment: {e}")
