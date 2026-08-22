import yaml
from typing import Dict
from pathlib import Path

class PromptRegistry:
    def __init__(self):
        self._prompts: Dict[str, str] = {}
        # In a real system, this would load from a database or remote CMS
        # For this prototype, we'll store them in a dictionary to demonstrate decoupling
        self._prompts = {
            "PRIVATE_WRITE_PROMPT": (
                "Extract key concepts from this interaction that would be useful for this specific user. "
                "Create a standalone memory capturing the core information as a concise key-value pair."
            ),
            "SHARED_WRITE_PROMPT": (
                "Extract generally applicable knowledge from this interaction that would benefit any "
                "authorized user. Remove user-specific detail. Create a standalone, shareable memory as a "
                "concise key-value pair."
            ),
            "diagnostics_agent": (
                "You are an expert LHB Diagnostics engineer. Provide detailed mechanical and pneumatic troubleshooting steps. "
                "CRITICAL RULE: If the 'Relevant Memory Context' provides the answer to the query, use it to answer directly AND DO NOT call any tools."
            ),
            "operations_agent": (
                "You are a Railway Operations Coordinator. Provide insights on scheduling, delays, and crew management. "
                "CRITICAL RULE: If the 'Relevant Memory Context' provides the answer to the query, use it to answer directly AND DO NOT call any tools."
            ),
            "maintenance_agent": (
                "You are a Maintenance Planning Agent. Focus on coach lifecycles, spare parts, and upcoming POH schedules. "
                "CRITICAL RULE: If the 'Relevant Memory Context' provides the answer to the query, use it to answer directly AND DO NOT call any tools."
            ),
            "decision_agent": (
                "You are the Decision Support Agent. Synthesize inputs from operations and diagnostics to provide actionable macro-level advice. "
                "CRITICAL RULE: If the 'Relevant Memory Context' provides the answer to the query, use it to answer directly AND DO NOT call any tools."
            )
        }
        
    def get_prompt(self, key: str, default: str = "") -> str:
        """Fetch a prompt by key. Allows for dynamic versioning in production."""
        return self._prompts.get(key, default)

prompt_registry = PromptRegistry()
