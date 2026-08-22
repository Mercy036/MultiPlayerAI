"""
Dual-Transformation Write Policy (π_write).

Extracts both private and shared fragments from an interaction and stores 
them in PGVector with full multi-agent provenance.
"""
from typing import List, Dict, Any
from core.schemas import MemoryFragmentCreate, MemoryTier
from core.config import settings
from core.memory_service import memory_service
from core.db import AsyncSessionLocal
from core.prompt_registry import prompt_registry
from google import genai
import asyncio
import logging

logger = logging.getLogger(__name__)

async def _extract_fragment(client, prompt: str, interaction: str) -> str:
    """Helper to call LLM for memory transformation using native async client."""
    full_prompt = f"{prompt}\n\nInteraction:\n{interaction}"
    res = await client.aio.models.generate_content(
        model=settings.primary_model_name,
        contents=full_prompt
    )
    return res.text

async def process_and_store_memory(state: Dict[str, Any]):
    """
    Dual-Transformation Write Policy (π_write).
    
    Extracts both private and shared fragments and stores them in PGVector.
    Provenance is attributed to ALL agents that contributed to the response,
    matching the paper's A_contrib(f) formalism.
    """
    user_id = state.get("user_id")
    user_input = state.get("user_input", "")
    final_response = state.get("final_response", "")
    selected_agents = state.get("selected_agents", [])
    tools_used = state.get("tools_used", [])
    
    # Multi-agent provenance: attribute ALL agents that contributed
    agent_ids = selected_agents if selected_agents else ["system"]
    
    interaction = f"User Query: {user_input}\nFinal Response: {final_response}"
    client = genai.Client(api_key=settings.google_api_key)
    
    private_prompt = prompt_registry.get_prompt("PRIVATE_WRITE_PROMPT")
    shared_prompt = prompt_registry.get_prompt("SHARED_WRITE_PROMPT")
    
    try:
        # Run private and shared extractions concurrently
        private_content, shared_content = await asyncio.gather(
            _extract_fragment(client, private_prompt, interaction),
            _extract_fragment(client, shared_prompt, interaction)
        )
        
        async with AsyncSessionLocal() as session:
            # Save Private Fragment
            await memory_service.write_user_memory(session, MemoryFragmentCreate(
                content=private_content,
                tier=MemoryTier.PRIVATE,
                user_id=user_id,
                agent_ids=agent_ids,
                resources_used=tools_used
            ))
            
            # Save Shared Fragment
            await memory_service.write_user_memory(session, MemoryFragmentCreate(
                content=shared_content,
                tier=MemoryTier.SHARED,
                user_id=user_id,
                agent_ids=agent_ids,
                resources_used=tools_used
            ))
            
    except Exception as e:
        logger.error(f"Fragmentor write policy failed: {e}")
