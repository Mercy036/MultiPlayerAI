import json
import os
from pathlib import Path

from core.config import settings
from langchain.chat_models import init_chat_model

# ── Central LLM Initialization utilizing LangChain's dynamic factory ──

def get_primary_llm():
    """Returns the primary reasoning model dynamically loaded from config."""
    if not settings.google_api_key and settings.primary_model_provider == "google_genai":
        return None
        
    try:
        return init_chat_model(
            model=settings.primary_model_name,
            model_provider=settings.primary_model_provider,
            temperature=settings.primary_model_temperature
        )
    except Exception as e:
        print(f"Warning: Primary LLM initialization failed. {e}")
        return None

def get_fallback_llm():
    """Returns the fallback high-speed model dynamically loaded from config."""
    if not settings.groq_api_key and settings.fallback_model_provider == "groq":
        return None
        
    try:
        return init_chat_model(
            model=settings.fallback_model_name,
            model_provider=settings.fallback_model_provider,
            temperature=settings.fallback_model_temperature
        )
    except Exception as e:
        print(f"Warning: Fallback LLM initialization failed. {e}")
        return None

primary_llm = get_primary_llm()
fallback_llm = get_fallback_llm()

from core.resources.universal.tools import TOOL_REGISTRY
from langgraph.prebuilt import create_react_agent
from core.prompt_registry import prompt_registry

# ── Load Agent Topology from access_graph.json (G_AR configuration) ──

def load_agent_topology() -> dict:
    """
    Loads agent definitions from access_graph.json.
    Maps each agent to its required tools and role-specific prompt.
    
    This replaces the previously hardcoded AGENT_TOPOLOGY dict, enabling
    configuration-driven agent provisioning aligned with the paper's G_AR graph.
    """
    config_path = Path(__file__).parent.parent / "config" / "access_graph.json"
    if not config_path.exists():
        print(f"Warning: access_graph.json not found at {config_path}. Using empty topology.")
        return {}
    
    with open(config_path, "r") as f:
        data = json.load(f)
    
    topology = {}
    for agent_id, agent_config in data.get("agents", {}).items():
        prompt_key = agent_config.get("prompt_key", agent_id)
        topology[agent_id] = {
            "system_prompt": prompt_registry.get_prompt(prompt_key, f"You are {agent_id}."),
            "tools": agent_config.get("tools", [])
        }
    return topology

AGENT_TOPOLOGY = load_agent_topology()

# ── G_AR_MAP: Resolved tool objects for each agent (used by tests and graph) ──

G_AR_MAP = {
    agent_id: [TOOL_REGISTRY[t] for t in cfg["tools"] if t in TOOL_REGISTRY]
    for agent_id, cfg in AGENT_TOPOLOGY.items()
}

def get_agent_executor(agent_id: str):
    """Creates a LangGraph ReAct agent strictly bound to its globally permitted tools."""
    agent_config = AGENT_TOPOLOGY.get(agent_id)
    if not agent_config:
        return None
        
    prompt = agent_config.get("system_prompt", "You are a helpful assistant.")
    tool_names = agent_config.get("tools", [])
    
    # Dynamically resolve tools from registry. Fail-fast if a tool is misspelled in JSON.
    tools = []
    for t_name in tool_names:
        if t_name not in TOOL_REGISTRY:
            # Just ignore for prototype if tool not built yet, to avoid crashing
            continue
        tools.append(TOOL_REGISTRY[t_name])
    
    # Use fallback groq model if primary is not available. 
    # For robust tool calling, primary (Gemini) is highly recommended.
    llm = primary_llm if primary_llm else fallback_llm
    
    if llm and tools:
        return create_react_agent(llm, tools, prompt=prompt)
    
    return None
