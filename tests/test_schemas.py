import pytest
from core.schemas import MemoryFragment, User, Agent, Resource
import uuid

def test_memory_fragment_defaults():
    # Test that defaults like fragment_id and timestamp are auto-generated
    frag = MemoryFragment(
        invoking_user="lp_001",
        content="Testing schema defaults."
    )
    assert frag.invoking_user == "lp_001"
    assert frag.content == "Testing schema defaults."
    assert frag.is_public is False
    assert len(frag.agents_invoked) == 0
    assert len(frag.resources_used) == 0
    assert len(frag.summary_keywords) == 0
    
    # Check UUID format
    assert isinstance(frag.fragment_id, str)
    uuid.UUID(frag.fragment_id) # Should not raise error
    
    # Check timestamp
    assert frag.timestamp is not None

def test_user_schema():
    user = User(user_id="lp_001", role="Loco Pilot")
    assert user.user_id == "lp_001"
    assert user.role == "Loco Pilot"

def test_agent_schema():
    agent = Agent(
        agent_id="loco_agent",
        system_prompt="You are a Loco Pilot assistant.",
        allowed_resources=["Kavach", "LHB Manual"]
    )
    assert agent.agent_id == "loco_agent"
    assert "Kavach" in agent.allowed_resources

def test_resource_schema():
    resource = Resource(resource_id="Kavach", type="telemetry_stream")
    assert resource.resource_id == "Kavach"
    assert resource.type == "telemetry_stream"
