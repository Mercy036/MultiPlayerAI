"""
API endpoint tests: verify FastAPI routes return correct responses.
Uses ASGI transport for in-process testing with mocked DB and graph engine.
"""
import pytest
from httpx import AsyncClient, ASGITransport
from api.main import app
from unittest.mock import patch, AsyncMock, MagicMock


# Mock init_db and seed so tests don't need a real PostgreSQL instance
@pytest.fixture(autouse=True)
def mock_db_lifecycle():
    with patch("api.main.init_db", new_callable=AsyncMock, return_value=None):
        with patch("api.main.seed_access_graph", new_callable=AsyncMock, return_value=None):
            yield


@pytest.fixture(autouse=True)
def mock_graph_engine():
    """Mock the LangGraph engine to return controlled responses."""
    async def fake_invoke(state, config=None):
        return {
            "final_response": "Mocked pipeline response.",
            "selected_agents": ["loco_agent"],
            "authorized_agents": ["loco_agent"],
            "agent_responses": {"loco_agent": "Mocked agent output."},
            "tools_used": [],
            "errors": []
        }
    
    with patch("api.main.graph_engine") as mock_graph:
        mock_graph.ainvoke = AsyncMock(side_effect=fake_invoke)
        yield


@pytest.mark.asyncio
async def test_query_endpoint_returns_200():
    """Verify /api/v1/query returns 200 with valid payload."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        payload = {
            "user_id": "lp_001",
            "user_role": "Loco Pilot",
            "user_input": "Run diagnostics on the FIBA valve."
        }
        
        response = await ac.post("/api/v1/query", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert "final_response" in data
        assert "agents_used" in data
        assert data["final_response"] == "Mocked pipeline response."
        assert "loco_agent" in data["agents_used"]


@pytest.mark.asyncio
async def test_query_endpoint_with_thread_id():
    """Verify /api/v1/query accepts optional thread_id for multi-turn."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        payload = {
            "user_id": "lp_001",
            "user_role": "Loco Pilot",
            "user_input": "Follow-up on FIBA issue.",
            "thread_id": "test-thread-123"
        }
        
        response = await ac.post("/api/v1/query", json=payload)
        assert response.status_code == 200


@pytest.mark.asyncio
async def test_memory_endpoint():
    """Verify /api/v1/memory/{user_id} returns memories."""
    with patch("api.main.memory_service") as mock_mem:
        mock_mem.read_user_memory = AsyncMock(return_value=[
            {"content": "mocked memory", "tier": "private"}
        ])
        
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            response = await ac.get("/api/v1/memory/lp_001")
            
            assert response.status_code == 200
            data = response.json()
            assert data["user_id"] == "lp_001"
            assert len(data["memories"]) > 0
            assert data["memories"][0]["content"] == "mocked memory"


@pytest.mark.asyncio
async def test_grant_endpoint():
    """Verify /api/v1/graph/grant creates a user-agent grant."""
    with patch("api.main.AsyncSessionLocal") as mock_session_cls:
        mock_session = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = None  # No existing grant
        mock_session.execute = AsyncMock(return_value=mock_result)
        mock_session.add = MagicMock()
        mock_session.commit = AsyncMock()
        mock_session.__aenter__ = AsyncMock(return_value=mock_session)
        mock_session.__aexit__ = AsyncMock(return_value=False)
        mock_session_cls.return_value = mock_session
        
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            response = await ac.post("/api/v1/graph/grant", json={
                "user_id": "new_user",
                "agent_id": "loco_agent"
            })
            
            assert response.status_code == 200
            data = response.json()
            assert data["status"] == "Granted"
