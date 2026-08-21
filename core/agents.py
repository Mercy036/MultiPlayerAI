import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq

# Central LLM Initialization
def get_primary_llm():
    """Returns Gemini as the primary high-level reasoning model."""
    try:
        return ChatGoogleGenerativeAI(
            model="gemini-1.5-pro",
            temperature=0.0
        )
    except Exception as e:
        print(f"Warning: Primary LLM initialization failed. {e}")
        return None

def get_fallback_llm():
    """Returns Groq as a fallback high-speed model."""
    try:
        return ChatGroq(
            model_name="llama3-70b-8192", 
            temperature=0.0
        )
    except Exception as e:
        print(f"Warning: Fallback LLM initialization failed. {e}")
        return None

primary_llm = get_primary_llm()
fallback_llm = get_fallback_llm()

# Agent system prompts dictionary (can be converted to Langchain AgentExecutor objects later if needed)
AGENT_PROMPTS = {
    "loco_agent": "You are the Locomotive Operations Specialist. Answer queries related to on-site tactical execution.",
    "control_agent": "You are the Traffic and Operations Coordinator. Answer macro-level traffic regulation queries.",
    "maintenance_agent": "You are the Rolling Stock Diagnostics Expert. Provide technical maintenance guidance.",
    "decision_agent": "You are the Strategic Synthesizer. Provide holistic systemic oversight."
}
