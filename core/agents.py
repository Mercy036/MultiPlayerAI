from typing import Dict, Any, List
from langchain_core.messages import HumanMessage, AIMessage

# In a real implementation, we would import ChatGoogleGenerativeAI (Gemini) 
# and ChatGroq from langchain_google_genai / langchain_groq
# and setup a fallback chain: `llm = gemini.with_fallbacks([groq])`

class FallbackLLMStub:
    """Mock LLM that acts as Gemini with a Groq fallback."""
    def __init__(self, name: str):
        self.name = name
        
    def invoke(self, prompt: str) -> AIMessage:
        return AIMessage(content=f"Mock response from {self.name} LLM.")

# Instantiate LLMs
coordinator_llm = FallbackLLMStub("Coordinator (Gemini/Groq)")
combinator_llm = FallbackLLMStub("Combinator (Gemini/Groq)")
agent_llms = {
    "loco_agent": FallbackLLMStub("Loco Agent (Gemini/Groq)"),
    "control_agent": FallbackLLMStub("Control Agent (Gemini/Groq)"),
    "maintenance_agent": FallbackLLMStub("Maintenance Agent (Gemini/Groq)"),
    "decision_agent": FallbackLLMStub("Decision Agent (Gemini/Groq)")
}

# ---------------- Nodes ---------------- #

def coordinator_node(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Evaluates the prompt and RBAC, deciding which agents to route to.
    """
    user_role = state.get("user_role")
    # RBAC Mapping
    role_access = {
        "loco_pilot": ["loco_agent"],
        "train_manager": ["loco_agent"],
        "section_controller": ["control_agent"],
        "station_master": ["control_agent"],
        "cw_txr": ["maintenance_agent"],
        "strategy_director": ["loco_agent", "control_agent", "maintenance_agent", "decision_agent"]
    }
    
    accessible_agents = role_access.get(user_role.lower(), [])
    
    # In a real implementation, the Coordinator LLM would pick from `accessible_agents`.
    # For the stub, we just select all accessible agents.
    selected = accessible_agents
    
    return {"selected_agents": selected}

def agent_node_factory(agent_name: str):
    """Factory to create a specific agent node."""
    def _node(state: Dict[str, Any]) -> Dict[str, Any]:
        prompt = state.get("prompt")
        # Here we would use agent_llms[agent_name].bind_tools(RESOURCE_MAPPING[agent_name])
        response = agent_llms[agent_name].invoke(prompt)
        
        # Merge into state
        current_responses = state.get("agent_responses", {})
        current_responses[agent_name] = response.content
        
        # Track resources used (mock)
        resources_used = state.get("resources_used", [])
        resources_used.append(f"mock_tool_for_{agent_name}")
        
        return {
            "agent_responses": current_responses,
            "resources_used": resources_used
        }
    return _node

# Generate specific agent nodes
loco_agent_node = agent_node_factory("loco_agent")
control_agent_node = agent_node_factory("control_agent")
maintenance_agent_node = agent_node_factory("maintenance_agent")
decision_agent_node = agent_node_factory("decision_agent")

def combinator_node(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Synthesizes outputs from all invoked agents into a final response.
    """
    responses = state.get("agent_responses", {})
    if not responses:
        final_resp = "No agents were invoked."
    else:
        # Prompt the combinator LLM to synthesize
        synthesis_prompt = f"Synthesize these agent responses: {responses}"
        final_resp = combinator_llm.invoke(synthesis_prompt).content
        
    return {"final_response": final_resp}
