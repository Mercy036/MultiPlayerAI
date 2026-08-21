import pytest
from httpx import AsyncClient, ASGITransport
from api.main import app
from unittest.mock import patch

# We mock init_db so the tests don't try to connect to a non-existent PostgreSQL instance during lifespan
@pytest.fixture(autouse=True)
def mock_db_init():
    with patch("api.main.init_db", return_value=None):
        yield

@pytest.fixture(autouse=True)
def mock_memory_service():
    with patch("api.main.memory_service.read_user_memory", return_value=[{"content": "mocked memory"}]):
        yield

@pytest.mark.asyncio
async def test_query_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        payload = {
            "user_id": "lp_api_test",
            "user_role": "Loco Pilot",
            "user_input": "Run diagnostics on the FIBA valve."
        }
        
        response = await ac.post("/api/v1/query", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert "final_response" in data
        assert "agents_used" in data
        assert "loco_agent" in data["agents_used"]

@pytest.mark.asyncio
async def test_memory_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Since we mocked read_user_memory, it should return HTTP 200 without DB connection
        response = await ac.get("/api/v1/memory/lp_api_test")
        
        assert response.status_code == 200
        data = response.json()
        assert data["user_id"] == "lp_api_test"
        assert len(data["memories"]) > 0
        assert data["memories"][0]["content"] == "mocked memory"
