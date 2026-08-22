"""
Schema validation tests: verify all Pydantic models have correct fields and defaults.
Tests are fully offline — no DB or API keys required.
"""
import pytest
import uuid
from core.schemas import MemoryFragment, MemoryFragmentCreate, MemoryTier, User, Agent, Resource


def test_memory_fragment_create_required_fields():
    """Verify MemoryFragmentCreate requires content, tier, user_id, agent_ids."""
    frag = MemoryFragmentCreate(
        content="Testing schema validation.",
        tier=MemoryTier.PRIVATE,
        user_id="lp_001",
        agent_ids=["loco_agent"]
    )
    assert frag.content == "Testing schema validation."
    assert frag.tier == MemoryTier.PRIVATE
    assert frag.user_id == "lp_001"
    assert frag.agent_ids == ["loco_agent"]
    assert frag.resources_used == []  # default


def test_memory_fragment_defaults():
    """Verify MemoryFragment auto-generates fragment_id and timestamp."""
    frag = MemoryFragment(
        content="Testing defaults.",
        tier=MemoryTier.SHARED,
        user_id="sm_001",
        agent_ids=["control_agent", "decision_agent"],
        resources_used=["get_coa_status"]
    )
    
    # Check UUID format
    assert isinstance(frag.fragment_id, str)
    uuid.UUID(frag.fragment_id)  # Should not raise
    
    # Check timestamp
    assert frag.timestamp is not None
    
    # Check multi-agent provenance
    assert len(frag.agent_ids) == 2
    assert "control_agent" in frag.agent_ids
    assert "decision_agent" in frag.agent_ids


def test_memory_tier_enum():
    """Verify MemoryTier has exactly PRIVATE and SHARED values."""
    assert MemoryTier.PRIVATE.value == "private"
    assert MemoryTier.SHARED.value == "shared"
    assert len(MemoryTier) == 2


def test_memory_fragment_with_resources():
    """Verify resources_used is properly stored."""
    frag = MemoryFragment(
        content="FIBA troubleshooting data.",
        tier=MemoryTier.PRIVATE,
        user_id="lp_001",
        agent_ids=["loco_agent"],
        resources_used=["get_kavach_telemetry", "query_lhb_manual"]
    )
    assert len(frag.resources_used) == 2
    assert "get_kavach_telemetry" in frag.resources_used


def test_user_schema():
    """Verify User schema."""
    user = User(user_id="lp_001", role="Loco Pilot")
    assert user.user_id == "lp_001"
    assert user.role == "Loco Pilot"


def test_agent_schema():
    """Verify Agent schema with allowed_resources."""
    agent = Agent(
        agent_id="loco_agent",
        system_prompt="You are a Locomotive Operations Specialist.",
        allowed_resources=["get_kavach_telemetry", "query_lhb_manual"]
    )
    assert agent.agent_id == "loco_agent"
    assert "get_kavach_telemetry" in agent.allowed_resources


def test_resource_schema():
    """Verify Resource schema."""
    resource = Resource(resource_id="get_kavach_telemetry", type="telemetry_stream")
    assert resource.resource_id == "get_kavach_telemetry"
    assert resource.type == "telemetry_stream"
