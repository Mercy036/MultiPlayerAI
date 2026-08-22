"""
LangGraph pipeline for the IRCTC multi-agent incident response system.

Pipeline (per arXiv:2505.18279 Figure 7):
    START → Coordinator → [Agents in parallel] → Fragmentor (π_write) → Combinator → END

Coordinator: Evaluates G_UA, selects agents via LLM structured output.
Agents: ReAct tool-calling agents bound by G_AR.
Fragmentor: Extracts and persists dual-tier memory fragments.
Combinator: Synthesizes multi-agent outputs into a coherent response.
"""
from typing import Dict, Any, List
from langgraph.graph import StateGraph, START, END
from core.state import GraphState
from core.agents import primary_llm, fallback_llm, get_agent_executor, AGENT_TOPOLOGY
from langchain_core.messages import SystemMessage, HumanMessage

import asyncio
from google import genai
from pydantic import BaseModel, Field
import logging

logger = logging.getLogger(__name__)

class AgentSelection(BaseModel):
    selected_agents: List[str] = Field(description="List of selected agents.")

# ── Node 1: Coordinator ──
async def coordinator_node(state: GraphState) -> GraphState:
    """
    Evaluates query and selects appropriate agents from authorized list.
    G_UA enforcement: queries the database for user's active agent grants.
    """
    from sqlalchemy.future import select
    from core.db import AsyncSessionLocal
    from core.models import UserAgentGrant
    
    user_id = state.get("user_id")
    
    # Fetch G_UA(t): only active grants
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(UserAgentGrant.agent_id).filter(
                UserAgentGrant.user_id == user_id,
                UserAgentGrant.revoked_at.is_(None)
            )
        )
        authorized_agents = [row[0] for row in result.all()]
        
    state["authorized_agents"] = authorized_agents
    
    if not authorized_agents:
        state["selected_agents"] = []
        return state
        
    # Use primary LLM for intelligent agent selection
    llm = primary_llm if primary_llm else fallback_llm
    
    if llm:
        try:
            from core.config import settings
            client = genai.Client(api_key=settings.google_api_key)
            prompt = f"""
            Given the user query below, select the strictly necessary agents from this authorized list: {authorized_agents} to fulfill the request.
            If none apply, return an empty list.
            User Query: {state.get("user_input")}
            """
            
            response = await client.aio.models.generate_content(
                model=settings.primary_model_name,
                contents=prompt,
                config={
                    "response_mime_type": "application/json",
                    "response_schema": AgentSelection
                }
            )
            
            selection = AgentSelection.model_validate_json(response.text)
            
            # Intersect with authorized agents to prevent hallucination of access
            final_selection = [agent for agent in selection.selected_agents if agent in authorized_agents]
            state["selected_agents"] = final_selection
        except Exception as e:
            logger.error(f"Dynamic routing failed. Falling back to all authorized agents. Error: {e}")
            state["selected_agents"] = authorized_agents
            state["errors"] = [{"node": "coordinator", "error": str(e), "fallback": "all_authorized"}]
    else:
        # No LLM available — route to all authorized agents
        state["selected_agents"] = authorized_agents
        
    return state

# ── Node 2: Dynamic Routing Function ──
def route_to_agents(state: GraphState) -> List[str]:
    """Returns the list of agent node names to route to in parallel."""
    selected = state.get("selected_agents", [])
    if not selected:
        return ["combinator"]
    return selected

# ── Node 3: Agent Node Factory ──
def create_agent_node(agent_id: str):
    async def agent_node(state: GraphState):
        from core.memory_service import memory_service
        from core.db import AsyncSessionLocal
        
        user_id = state.get("user_id")
        query = state.get("user_input")
        
        # π_read: Read Policy per Agent (Enforcing Equation 3)
        try:
            async with AsyncSessionLocal() as session:
                memories = await memory_service.read_user_memory(
                    session, user_id=user_id, agent_id=agent_id, query=query
                )
            context_str = "\n".join(
                [f"[{m['tier']}] {m['content']}" for m in memories]
            ) if memories else "No relevant memories found."
        except Exception as e:
            logger.error(f"Memory retrieval failed for {agent_id}. Error: {e}")
            context_str = "No relevant memories found."
            
        executor = get_agent_executor(agent_id)
        
        if executor:
            input_message = f"Query: {query}\n\nRelevant Memory Context:\n{context_str}"
            response = await executor.ainvoke({"messages": [("user", input_message)]})
            tools_used = []
            if "messages" in response:
                for m in response["messages"]:
                    if getattr(m, "type", "") == "tool" or m.__class__.__name__ == "ToolMessage":
                        tools_used.append(m.name)
                
                if len(response["messages"]) > 0:
                    content = response["messages"][-1].content
                else:
                    content = ""
            else:
                content = ""
        else:
            content = f"[{agent_id}] Simulated response for: {query} with context: {context_str}"
            tools_used = []
            
        return {"agent_responses": {agent_id: content}, "tools_used": tools_used}
    return agent_node

# ── Node 4: Fragmentor (π_write) ──
async def fragmentor_node(state: GraphState) -> GraphState:
    """
    Fragmentor: Extracts and persists dual-tier memory fragments.
    
    Runs the dual-transformation write policy to create both PRIVATE and SHARED
    memory fragments from the interaction. Errors are captured in state for
    observability rather than silently swallowed.
    """
    from core.memory import process_and_store_memory
    try:
        await process_and_store_memory(state)
    except Exception as e:
        logger.error(f"Fragmentor node failed: {e}")
        return {"errors": [{"node": "fragmentor", "error": str(e)}]}
    return state

# ── Node 5: Combinator ──
async def combinator_node(state: GraphState) -> GraphState:
    """Synthesizes responses from all invoked agents into a coherent response."""
    responses = state.get("agent_responses", {})
    if not responses:
        state["final_response"] = "No agents were able to process the request."
        return state
        
    combined_text = "\n".join([f"{k}: {v}" for k, v in responses.items()])
    
    llm = primary_llm if primary_llm else fallback_llm
    if llm:
        messages = [
            SystemMessage(content="You are a Combinator. Synthesize the following agent outputs into a single coherent response."),
            HumanMessage(content=combined_text)
        ]
        res = await llm.ainvoke(messages)
        state["final_response"] = res.content
    else:
        state["final_response"] = f"Combined Response:\n{combined_text}"
        
    return state


# ── Build the Graph ──
workflow = StateGraph(GraphState)

workflow.add_node("coordinator", coordinator_node)
workflow.add_node("fragmentor", fragmentor_node)
workflow.add_node("combinator", combinator_node)

# Add Agent Nodes dynamically from AGENT_TOPOLOGY
for agent_id in AGENT_TOPOLOGY.keys():
    workflow.add_node(agent_id, create_agent_node(agent_id))
    workflow.add_edge(agent_id, "fragmentor")  # Agents → Fragmentor

# Define edges
workflow.add_edge(START, "coordinator")

# Conditional edges from coordinator to agents (or directly to combinator if no agents)
workflow.add_conditional_edges("coordinator", route_to_agents)

# Fragmentor → Combinator → END
workflow.add_edge("fragmentor", "combinator")
workflow.add_edge("combinator", END)

from langgraph.checkpoint.memory import MemorySaver

# Compile the graph with an in-memory checkpointer for multi-turn state
memory_saver = MemorySaver()
app = workflow.compile(checkpointer=memory_saver)

# Alias for clearer imports
graph_engine = app
