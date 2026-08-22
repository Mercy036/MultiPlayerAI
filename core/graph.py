from typing import Dict, Any, List
from langgraph.graph import StateGraph, START, END
from core.state import GraphState
from core.agents import primary_llm, fallback_llm, get_agent_executor
from langchain_core.messages import SystemMessage, HumanMessage

# Dummy RBAC definition (User-to-Agent Graph G_UA)
G_UA_MAP = {
    "Loco Pilot": ["loco_agent"],
    "Train Manager": ["loco_agent"],
    "Section Controller": ["control_agent"],
    "Station Master": ["control_agent"],
    "C&W TXR": ["maintenance_agent"],
    "Strategy Director": ["loco_agent", "control_agent", "maintenance_agent", "decision_agent"]
}

# 1. Read Policy Node
async def read_policy_node(state: GraphState) -> GraphState:
    """Mock implementation: Fetches memories from Vector DB."""
    # In a real run, this calls memory_service.read_user_memory
    state["retrieved_context"] = [{"content": "Mock memory context"}]
    return state

import asyncio
from google import genai
from pydantic import BaseModel, Field

class AgentSelection(BaseModel):
    selected_agents: List[str] = Field(description="List of selected agents.")

# 2. Coordinator Node
async def coordinator_node(state: GraphState) -> GraphState:
    """Evaluates query and selects appropriate agents from authorized list."""
    role = state.get("user_role")
    authorized_agents = G_UA_MAP.get(role, [])
    state["authorized_agents"] = authorized_agents
    
    if not authorized_agents:
        state["selected_agents"] = []
        return state
        
    try:
        from core.config import settings
        client = genai.Client(api_key=settings.google_api_key)
        prompt = f"""
        Given the user query below, select the strictly necessary agents from this authorized list: {authorized_agents} to fulfill the request.
        If none apply, return an empty list.
        User Query: {state.get("user_input")}
        """
        
        def _get_selection():
            interaction = client.interactions.create(
                model=settings.primary_model_name,
                input=prompt,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": AgentSelection.model_json_schema()
                },
            )
            return interaction.output_text

        # Run synchronously in thread to avoid blocking event loop
        output_text = await asyncio.to_thread(_get_selection)
        
        # Output is returned as a JSON string matching the schema.
        selection = AgentSelection.model_validate_json(output_text)
        
        # Intersect with authorized agents to prevent hallucination of access
        final_selection = [agent for agent in selection.selected_agents if agent in authorized_agents]
        state["selected_agents"] = final_selection
    except Exception as e:
        print(f"Warning: Dynamic routing failed. Falling back to all authorized agents. {e}")
        state["selected_agents"] = authorized_agents
        
    return state

# 3. Dynamic Routing Function
def route_to_agents(state: GraphState) -> List[str]:
    """Returns the list of agent node names to route to in parallel."""
    return state.get("selected_agents", [])

# 4. Agent Nodes Definition
def create_agent_node(agent_id: str):
    async def agent_node(state: GraphState):
        executor = get_agent_executor(agent_id)
        
        if executor:
            # Run the LangGraph ReAct agent (which handles tool calling)
            response = await executor.ainvoke({"messages": [("user", state["user_input"])]})
            
            # The output is the content of the last AI message
            if "messages" in response and len(response["messages"]) > 0:
                content = response["messages"][-1].content
            else:
                content = ""
        else:
            # Fallback for deterministic testing without API keys
            content = f"[{agent_id}] Simulated response for: {state['user_input']} using permitted tools."
            
        # ONLY return the delta to prevent InvalidUpdateError during parallel execution
        return {"agent_responses": {agent_id: content}}
    return agent_node

# 5. Combinator Node
async def combinator_node(state: GraphState) -> GraphState:
    """Synthesizes responses from all invoked agents."""
    responses = state.get("agent_responses", {})
    if not responses:
        state["final_response"] = "No agents were able to process the request."
        return state
        
    combined_text = "\n".join([f"{k}: {v}" for k, v in responses.items()])
    
    if primary_llm:
        messages = [
            SystemMessage(content="You are a Combinator. Synthesize the following agent outputs into a single coherent response."),
            HumanMessage(content=combined_text)
        ]
        res = await primary_llm.ainvoke(messages)
        state["final_response"] = res.content
    else:
        state["final_response"] = f"Combined Response:\n{combined_text}"
        
    return state

# 6. Fragmentor Node (Write Policy)
async def fragmentor_node(state: GraphState) -> GraphState:
    """Creates a memory fragment and writes it to DB."""
    # In a real run, this calls memory_service.write_user_memory
    return state

# Build the Graph
workflow = StateGraph(GraphState)

workflow.add_node("read_policy", read_policy_node)
workflow.add_node("coordinator", coordinator_node)
workflow.add_node("combinator", combinator_node)
workflow.add_node("fragmentor", fragmentor_node)

# Add Agent Nodes
for agent in ["loco_agent", "control_agent", "maintenance_agent", "decision_agent"]:
    workflow.add_node(agent, create_agent_node(agent))
    workflow.add_edge(agent, "combinator")

# Define edges
workflow.add_edge(START, "read_policy")
workflow.add_edge("read_policy", "coordinator")

# Add conditional edges from coordinator to agents
workflow.add_conditional_edges("coordinator", route_to_agents)

workflow.add_edge("combinator", "fragmentor")
workflow.add_edge("fragmentor", END)

# Compile the graph
app = workflow.compile()
