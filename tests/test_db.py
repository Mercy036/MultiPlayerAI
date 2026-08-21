import pytest
import asyncio
from sqlalchemy import select
from core.db import engine, init_db, AsyncSessionLocal
from core.models import UserMemoryModel
from core.schemas import MemoryFragmentCreate
from core.memory_service import memory_service

@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.fixture(scope="session", autouse=True)
async def setup_db():
    # Initialize tables and pgvector extension
    await init_db()
    yield
    # No teardown here to keep DB alive for inspection, or we could drop all

@pytest.mark.asyncio
async def test_memory_insert_and_search():
    async with AsyncSessionLocal() as session:
        # 1. Insert dummy data
        frag_data = MemoryFragmentCreate(
            invoking_user="lp_001",
            content="Testing FIBA actuation at KMS 123.",
            is_public=False
        )
        
        db_memory = await memory_service.write_user_memory(session, frag_data)
        assert db_memory.fragment_id is not None
        assert len(db_memory.embedding) == 384  # Based on bge-small
        
        # 2. Search for the data
        query = "FIBA issue"
        results = await memory_service.read_user_memory(session, user_id="lp_001", query=query, top_k=1)
        
        assert len(results) >= 1
        top_match = results[0]
        assert top_match["invoking_user"] == "lp_001"
        assert "FIBA actuation" in top_match["content"]
