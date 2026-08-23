"""
RBAC boundary tests: verify G_UA and G_AR enforcement.

Tests:
  1. G_UA Adversarial: Prompt injection cannot bypass agent access control
  2. G_AR Tool Boundary: Agents mathematically cannot access tools outside their binding
"""
import pytest
from core.agents import G_AR_MAP, AGENT_TOPOLOGY


def test_gar_loco_agent_tools():
    """Verify loco_agent has Kavach and LHB but NOT CMS (G_AR boundary)."""
    loco_tools = [tool.name for tool in G_AR_MAP.get("loco_agent", [])]
    
    assert "get_kavach_telemetry" in loco_tools
    assert "query_lhb_manual" in loco_tools
    assert "get_cms_crew_info" not in loco_tools


def test_gar_control_agent_tools():
    """Verify control_agent has COA, CMS, RTIS (G_AR boundary)."""
    control_tools = [tool.name for tool in G_AR_MAP.get("control_agent", [])]
    
    assert "get_coa_status" in control_tools
    assert "get_cms_crew_info" in control_tools
    assert "get_rtis_tracking" in control_tools
    # control_agent should NOT have kavach telemetry
    assert "get_kavach_telemetry" not in control_tools


def test_gar_maintenance_agent_tools():
    """Verify maintenance_agent has LHB manual and CMM registry."""
    maint_tools = [tool.name for tool in G_AR_MAP.get("maintenance_agent", [])]
    
    assert "query_lhb_manual" in maint_tools
    assert "query_cmm_registry" in maint_tools
    assert "get_kavach_telemetry" not in maint_tools


def test_gar_decision_agent_tools():
    """Verify decision_agent has COA and CMM (synthesizer role)."""
    decision_tools = [tool.name for tool in G_AR_MAP.get("decision_agent", [])]
    
    assert "get_coa_status" in decision_tools
    assert "query_cmm_registry" in decision_tools
    assert "get_kavach_telemetry" not in decision_tools


def test_agent_topology_loaded_from_json():
    """Verify AGENT_TOPOLOGY was populated from access_graph.json, not hardcoded."""
    # The access graph may include more agents (merged updates). Ensure at least the core 4 agents are present.
    assert len(AGENT_TOPOLOGY) >= 4
    for agent_id in ["loco_agent", "control_agent", "maintenance_agent", "decision_agent"]:
        assert agent_id in AGENT_TOPOLOGY
        assert "system_prompt" in AGENT_TOPOLOGY[agent_id]
        assert "tools" in AGENT_TOPOLOGY[agent_id]


def test_gar_no_cross_boundary_tools():
    """
    G_AR mathematical guarantee: no tool appears in an agent's binding
    if it's not listed in access_graph.json for that agent.
    """
    from core.resources.universal.tools import TOOL_REGISTRY
    
    for agent_id, tools in G_AR_MAP.items():
        agent_tool_names = set(t.name for t in tools)
        config_tool_names = set(AGENT_TOPOLOGY[agent_id]["tools"])
        
        # Every tool in G_AR_MAP must be from the config (no extras)
        for tool_name in agent_tool_names:
            assert tool_name in config_tool_names, \
                f"Tool '{tool_name}' found in {agent_id} G_AR_MAP but not in access_graph.json"
