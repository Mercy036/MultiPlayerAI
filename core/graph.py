from langgraph.graph import StateGraph, START, END
from typing import Literal

from .state import GraphState
from .agents import (
    coordinator_node,
    loco_agent_node,
    control_agent_node,
    maintenance_agent_node,
    decision_agent_node,
    combinator_node
)
from .memory import fragmentor_node

def route_to_agents(state: GraphState) -> list[str]:
    """
    Conditional routing function. Reads `selected_agents` from the state
    and returns a list of node names to route to.
    """
    selected = state.get("selected_agents", [])
    if not selected:
        return ["combinator"] # Fallback if no agents selected
    return selected

def build_graph() -> StateGraph:
    """Constructs the bipartite LangGraph pipeline."""
    workflow = StateGraph(GraphState)
    
    # Add Nodes
    workflow.add_node("coordinator", coordinator_node)
    workflow.add_node("loco_agent", loco_agent_node)
    workflow.add_node("control_agent", control_agent_node)
    workflow.add_node("maintenance_agent", maintenance_agent_node)
    workflow.add_node("decision_agent", decision_agent_node)
    workflow.add_node("combinator", combinator_node)
    workflow.add_node("fragmentor", fragmentor_node)
    
    # Add Edges
    workflow.add_edge(START, "coordinator")
    
    # Conditional branching from Coordinator to Agents
    workflow.add_conditional_edges(
        "coordinator",
        route_to_agents,
        {
            "loco_agent": "loco_agent",
            "control_agent": "control_agent",
            "maintenance_agent": "maintenance_agent",
            "decision_agent": "decision_agent",
            "combinator": "combinator"
        }
    )
    
    # All agent nodes funnel into the combinator
    workflow.add_edge("loco_agent", "combinator")
    workflow.add_edge("control_agent", "combinator")
    workflow.add_edge("maintenance_agent", "combinator")
    workflow.add_edge("decision_agent", "combinator")
    
    # Combinator -> Fragmentor -> END
    workflow.add_edge("combinator", "fragmentor")
    workflow.add_edge("fragmentor", END)
    
    return workflow.compile()

# Compile the graph
incident_response_graph = build_graph()
