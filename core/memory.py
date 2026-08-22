from typing import List, Dict, Any
from core.schemas import MemoryFragmentCreate, MemoryTier
from core.config import settings
from core.memory_service import memory_service
from core.db import AsyncSessionLocal
from google import genai
import asyncio

PRIVATE_WRITE_PROMPT = (
    "Extract key concepts from this interaction that would be useful for this specific user. "
    "Create a standalone memory capturing the core information as a concise key-value pair."
)

SHARED_WRITE_PROMPT = (
    "Extract generally applicable knowledge from this interaction that would benefit any "
    "authorized user. Remove user-specific detail. Create a standalone, shareable memory as a "
    "concise key-value pair."
)

async def _extract_fragment(client, prompt: str, interaction: str) -> str:
    """Helper to call LLM for memory transformation."""
    full_prompt = f"{prompt}\n\nInteraction:\n{interaction}"
    def _call():
        res = client.models.generate_content(
            model=settings.primary_model_name,
            contents=full_prompt
        )
        return res.text
    return await asyncio.to_thread(_call)

async def process_and_store_memory(state: Dict[str, Any]):
    """
    Dual-Transformation Write Policy.
    Extracts both private and shared fragments and stores them in PGVector.
    """
    user_id = state.get("user_id")
    user_input = state.get("user_input", "")
    final_response = state.get("final_response", "")
    selected_agents = state.get("selected_agents", [])
    resources_used = state.get("resources_used", [])
    
    # Attribute memory to the primary agent used
    agent_id = selected_agents[0] if selected_agents else "system"
    
    interaction = f"User Query: {user_input}\nFinal Response: {final_response}"
    client = genai.Client(api_key=settings.google_api_key)
    
    try:
        # Run private and shared extractions concurrently
        private_content, shared_content = await asyncio.gather(
            _extract_fragment(client, PRIVATE_WRITE_PROMPT, interaction),
            _extract_fragment(client, SHARED_WRITE_PROMPT, interaction)
        )
        
        async with AsyncSessionLocal() as session:
            # Save Private Fragment
            await memory_service.write_user_memory(session, MemoryFragmentCreate(
                content=private_content,
                tier=MemoryTier.PRIVATE,
                user_id=user_id,
                agent_id=agent_id,
                resources_used=resources_used
            ))
            
            # Save Shared Fragment
            await memory_service.write_user_memory(session, MemoryFragmentCreate(
                content=shared_content,
                tier=MemoryTier.SHARED,
                user_id=user_id,
                agent_id=agent_id,
                resources_used=resources_used
            ))
            
    except Exception as e:
        print(f"Warning: Memory fragment extraction failed. {e}")
