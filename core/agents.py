from core.config import settings
from langchain.chat_models import init_chat_model

# Central LLM Initialization utilizing LangChain's dynamic factory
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
import json
import os

AGENT_TOPOLOGY = {
    "loco_agent": {
      "prompt": "You are the Locomotive Operations Specialist. Use your tools to answer queries related to on-site tactical execution.",
      "tools": ["get_kavach_telemetry", "query_lhb_manual"]
    },
    "control_agent": {
      "prompt": "You are the Traffic and Operations Coordinator. Use your tools to answer macro-level traffic regulation queries.",
      "tools": ["get_coa_status", "get_cms_crew_info", "get_rtis_tracking"]
    },
    "maintenance_agent": {
      "prompt": "You are the Rolling Stock Diagnostics Expert. Use your tools to provide technical maintenance guidance.",
      "tools": ["query_lhb_manual", "query_cmm_registry"]
    },
    "decision_agent": {
      "prompt": "You are the Strategic Synthesizer. Use your tools to provide holistic systemic oversight.",
      "tools": ["get_coa_status", "query_cmm_registry"]
    }
}

def get_agent_executor(agent_id: str):
    """Creates a LangGraph ReAct agent strictly bound to its globally permitted tools."""
    agent_config = AGENT_TOPOLOGY.get(agent_id)
    if not agent_config:
        return None
        
    prompt = agent_config.get("prompt", "You are a helpful assistant.")
    tool_names = agent_config.get("tools", [])
    
    # Dynamically resolve tools from registry. Fail-fast if a tool is misspelled in JSON.
    tools = []
    for t_name in tool_names:
        if t_name not in TOOL_REGISTRY:
            raise ValueError(f"Configuration Error: Tool '{t_name}' requested by agent '{agent_id}' is not found in TOOL_REGISTRY.")
        tools.append(TOOL_REGISTRY[t_name])
    
    # Use fallback groq model if primary is not available. 
    # For robust tool calling, primary (Gemini) is highly recommended.
    llm = primary_llm if primary_llm else fallback_llm
    
    if llm and tools:
        return create_react_agent(llm, tools, state_modifier=prompt)
    
    return None
