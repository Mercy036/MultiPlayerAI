import sys
import asyncio
import pytest
from unittest.mock import patch, MagicMock, AsyncMock

# On Windows, prefer the SelectorEventLoopPolicy for asyncpg compatibility
if sys.platform.startswith("win"):
    try:
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    except Exception:
        pass

# Mock Google GenAI embeddings so tests run offline (no API key needed)
@pytest.fixture(autouse=True)
def mock_genai_embeddings():
    """Replace the VectorMemoryService embedding call with a zero-vector stub."""
    with patch("core.memory_service.VectorMemoryService.get_embedding", return_value=[0.0] * 768):
        yield

# Mock the GenAI Client used by coordinator and fragmentor
@pytest.fixture(autouse=True)
def mock_genai_client():
    """Prevent any real Google GenAI API calls during testing."""
    with patch("google.genai.Client") as mock_cls:
        mock_instance = MagicMock()
        
        # Mock async generate_content (used by coordinator and memory extraction)
        async def fake_generate(*args, **kwargs):
            class FakeResponse:
                text = '{"selected_agents": []}'
            return FakeResponse()
        
        mock_aio = MagicMock()
        mock_models = MagicMock()
        mock_models.generate_content = fake_generate
        mock_aio.models = mock_models
        mock_instance.aio = mock_aio
        
        # Mock sync embed_content
        class FakeEmbedding:
            values = [0.0] * 768
        class FakeEmbedResponse:
            embeddings = [FakeEmbedding()]
        mock_sync_models = MagicMock()
        mock_sync_models.embed_content = MagicMock(return_value=FakeEmbedResponse())
        mock_instance.models = mock_sync_models
        
        mock_cls.return_value = mock_instance
        yield mock_instance
