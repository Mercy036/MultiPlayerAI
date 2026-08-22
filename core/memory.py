from typing import List, Dict, Any
from core.schemas import MemoryFragment, FragmentorDecision
from core.config import settings
from google import genai
import asyncio

class PGVectorMemoryManager:
    """
    Stub for PGVector Database manager.
    Handles both User Memory (Private/Public) and Agent Memory.
    """
    def __init__(self):
        # In a real implementation, this would connect to a PostgreSQL + PGVector instance.
        self.mock_db: List[MemoryFragment] = []
        
    def read_policy(self, user_id: str, user_role: str, query: str) -> List[MemoryFragment]:
        """
        Retrieves relevant memory fragments based on semantic search and access policies.
        Users can access their own private memory and universal public memory.
        """
        print(f"[Memory] Reading context for User {user_id} ({user_role}) on query: '{query}'")
        # Return mock context
        return []

    def write_policy(self, fragment: MemoryFragment):
        """
        Saves a generated fragment to the PGVector database.
        """
        print(f"[Memory] Writing fragment {fragment.fragment_id} (Public: {fragment.is_public})")
        self.mock_db.append(fragment)

# Singleton instance for the prototype
memory_manager = PGVectorMemoryManager()

async def process_and_store_memory(state: Dict[str, Any]):
    """
    The Background Fragmentor LLM node. Evaluates the full interaction, extracts critical 
    operational variables, and stores structured fragments via the write policy.
    """
    user_id = state.get("user_id")
    user_input = state.get("user_input", "")
    final_response = state.get("final_response", "")
    selected_agents = state.get("selected_agents", [])
    
    try:
        client = genai.Client(api_key=settings.google_api_key)
        prompt = f"""
        Analyze the following interaction and extract the core details:
        User Query: {user_input}
        Final Response: {final_response}
        """
        
        def _get_decision():
            interaction = client.interactions.create(
                model=settings.primary_model_name,
                input=prompt,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": FragmentorDecision.model_json_schema()
                },
            )
            return interaction.output_text

        # Run synchronously in thread to avoid blocking event loop
        output_text = await asyncio.to_thread(_get_decision)
        decision = FragmentorDecision.model_validate_json(output_text)
        
        fragment = MemoryFragment(
            invoking_user=user_id,
            agents_invoked=selected_agents,
            resources_used=decision.extracted_resources,
            summary_keywords=decision.summary_keywords,
            content=final_response,
            is_public=decision.is_public
        )
    except Exception as e:
        print(f"Warning: Fragmentor LLM failed. Falling back to secure defaults. {e}")
        # Fallback to private memory with minimal extraction
        fragment = MemoryFragment(
            invoking_user=user_id,
            agents_invoked=selected_agents,
            resources_used=[],
            summary_keywords=["fallback", "error"],
            content=final_response,
            is_public=False
        )
        
    memory_manager.write_policy(fragment)
