import pytest
import asyncio
from core.graph import app, G_UA_MAP

@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.mark.asyncio
async def test_loco_pilot_routing():
    """Verify that a Loco Pilot is correctly routed to loco_agent only."""
    initial_state = {
        "user_id": "lp_test",
        "user_role": "Loco Pilot",
        "user_input": "Reporting a FIBA actuation on LHB coach.",
        "retrieved_context": [],
        "authorized_agents": [],
        "selected_agents": [],
        "agent_responses": {},
        "final_response": None
    }
    
    final_state = await app.ainvoke(initial_state)
    
    # 1. Verify Coordinator evaluated RBAC
    assert "loco_agent" in final_state["authorized_agents"]
    assert len(final_state["authorized_agents"]) == 1
    
    # 2. Verify agent node populated the response
    assert "loco_agent" in final_state["agent_responses"]
    
    # 3. Verify Combinator synthesized it
    assert final_state["final_response"] is not None
    assert "loco_agent" in final_state["final_response"]

@pytest.mark.asyncio
async def test_strategy_director_routing():
    """Verify Strategy Director triggers all parallel agents."""
    initial_state = {
        "user_id": "dir_test",
        "user_role": "Strategy Director",
        "user_input": "Give me a holistic overview of current network status.",
        "retrieved_context": [],
        "authorized_agents": [],
        "selected_agents": [],
        "agent_responses": {},
        "final_response": None
    }
    
    final_state = await app.ainvoke(initial_state)
    
    # 1. Verify Coordinator evaluated RBAC
    assert len(final_state["authorized_agents"]) == 4
    
    # 2. Verify dynamic routing invoked at least one agent
    assert len(final_state["selected_agents"]) >= 1
    for agent in final_state["selected_agents"]:
        assert agent in final_state["agent_responses"]
    
    # 3. Verify Combinator
    assert final_state["final_response"] is not None

@pytest.mark.asyncio
async def test_strategy_director_dynamic_routing():
    """Verify Strategy Director query is dynamically narrowed down by the LLM."""
    initial_state = {
        "user_id": "dir_test_dynamic",
        "user_role": "Strategy Director",
        "user_input": "Give me the latest Kavach telemetry for loco 12345.",
        "retrieved_context": [],
        "authorized_agents": [],
        "selected_agents": [],
        "agent_responses": {},
        "final_response": None
    }
    
    final_state = await app.ainvoke(initial_state)
    
    # 1. Verify Coordinator evaluated RBAC (has access to 4)
    assert len(final_state["authorized_agents"]) == 4
    
    # 2. Verify dynamic LLM routing narrowed it down to just the relevant agent
    assert "loco_agent" in final_state["selected_agents"]
    assert "control_agent" not in final_state["selected_agents"]
    
    # 3. Verify execution was restricted
    assert "loco_agent" in final_state["agent_responses"]
    assert "control_agent" not in final_state["agent_responses"]
