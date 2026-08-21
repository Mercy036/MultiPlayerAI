import pytest
from unittest.mock import patch, MagicMock
import os

# Prevent HF hub from downloading models during tests
os.environ["HF_HUB_OFFLINE"] = "1"

@pytest.fixture(autouse=True)
def mock_sentence_transformer():
    mock_embedder = MagicMock()
    mock_embedder.encode.return_value = MagicMock(tolist=lambda: [0.0] * 384)
    with patch("core.memory_service.SentenceTransformer", return_value=mock_embedder):
        yield
