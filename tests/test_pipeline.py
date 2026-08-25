"""
Pipeline integration tests: verify the LangGraph pipeline routing and execution.
Uses mocked DB and LLM calls for offline testing.
"""
import pytest
import asyncio
from unittest.mock import patch, MagicMock, AsyncMock
from core.state import GraphState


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


def make_initial_state(user_id: str, user_role: str, query: str) -> dict:
    """Helper to create a valid initial state matching GraphState."""
    return {
        "user_id": user_id,
        "user_role": user_role,
        "user_input": query,
        "retrieved_context": [],
        "authorized_agents": [],
        "selected_agents": [],
        "agent_responses": {},
        "tools_used": [],
        "final_response": None,
        "errors": []
    }


@pytest.mark.asyncio
async def test_coordinator_returns_authorized_agents():
    """Verify coordinator populates authorized_agents from DB grants."""
    from core.graph import coordinator_node
    
    state = make_initial_state("lp_001", "Loco Pilot", "FIBA actuation report")
    
    # Mock DB to return loco_agent for this user
    with patch("core.db.AsyncSessionLocal") as mock_session_cls:
        mock_session = AsyncMock()
        mock_result = MagicMock()
        mock_result.all.return_value = [("loco_agent",)]
        mock_session.execute = AsyncMock(return_value=mock_result)
        mock_session.__aenter__ = AsyncMock(return_value=mock_session)
        mock_session.__aexit__ = AsyncMock(return_value=False)
        mock_session_cls.return_value = mock_session
        
        result = await coordinator_node(state)
    
    assert "loco_agent" in result["authorized_agents"]


@pytest.mark.asyncio
async def test_coordinator_empty_grants():
    """Verify coordinator handles users with no agent grants gracefully."""
    from core.graph import coordinator_node
    
    state = make_initial_state("unknown_user", "Unknown", "Some query")
    
    with patch("core.db.AsyncSessionLocal") as mock_session_cls:
        mock_session = AsyncMock()
        mock_result = MagicMock()
        mock_result.all.return_value = []
        mock_session.execute = AsyncMock(return_value=mock_result)
        mock_session.__aenter__ = AsyncMock(return_value=mock_session)
        mock_session.__aexit__ = AsyncMock(return_value=False)
        mock_session_cls.return_value = mock_session
        
        result = await coordinator_node(state)
    
    assert result["authorized_agents"] == []
    assert result["selected_agents"] == []


def test_route_to_agents_with_selection():
    """Verify route_to_agents returns selected agents list."""
    from core.graph import route_to_agents
    
    state = {"selected_agents": ["loco_agent", "control_agent"]}
    result = route_to_agents(state)
    assert result == ["loco_agent", "control_agent"]


def test_route_to_agents_empty():
    """Verify route_to_agents routes to combinator when no agents selected."""
    from core.graph import route_to_agents
    
    state = {"selected_agents": []}
    result = route_to_agents(state)
    assert result == ["combinator"]


@pytest.mark.asyncio
async def test_combinator_synthesizes_responses():
    """Verify combinator_node combines agent responses into final_response."""
    from core.graph import combinator_node
    
    state = make_initial_state("sd_001", "Strategy Director", "Network status")
    state["agent_responses"] = {
        "loco_agent": "Kavach telemetry nominal.",
        "control_agent": "All sections clear."
    }
    
    # Mock LLM to return combined text
    with patch("core.graph.primary_llm") as mock_llm:
        mock_response = MagicMock()
        mock_response.content = "All systems operational. Kavach nominal, sections clear."
        mock_llm.ainvoke = AsyncMock(return_value=mock_response)
        
        result = await combinator_node(state)
    
    assert result["final_response"] is not None
    assert len(result["final_response"]) > 0


@pytest.mark.asyncio
async def test_combinator_handles_no_responses():
    """Verify combinator gracefully handles empty agent_responses."""
    from core.graph import combinator_node
    
    state = make_initial_state("test", "Test", "query")
    state["agent_responses"] = {}
    
    result = await combinator_node(state)
    assert "No agents" in result["final_response"]
