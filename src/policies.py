"""
Read/write policies, per arXiv:2505.18279 Sec 3.3-3.4 and Table 1.
"""
from __future__ import annotations

from typing import Callable, Optional

from .access_graph import AccessGraph
from .memory import CollaborativeMemory, MemoryFragment

PRIVATE_WRITE_PROMPT = (
    "Extract key concepts from this interaction that would be useful for this specific user. "
    "Create a standalone memory capturing the core information as a concise key-value pair."
)
SHARED_WRITE_PROMPT = (
    "Extract generally applicable knowledge from this interaction that would benefit any "
    "authorized user. Remove user-specific detail. Create a standalone, shareable memory as a "
    "concise key-value pair."
)


def read_policy(memory: CollaborativeMemory, *, user: str, agent: str, graph: AccessGraph) -> str:
    """π_read: build the context string an agent sees, filtered by the access graph."""
    fragments = memory.read(user=user, agent=agent, graph=graph)
    if not fragments:
        return "(no accessible memory yet)"
    return "\n".join(f"- [{f.tier}] {f.content}" for f in fragments)


def write_policy(
    memory: CollaborativeMemory,
    *,
    raw_output: str,
    user: str,
    agent: str,
    resources_used: set[str],
    tier: str,
    llm_summarize: Optional[Callable[[str, str], str]] = None,
) -> MemoryFragment:
    """
    π_write/private or π_write/shared: transform raw agent output into a stored fragment.

    llm_summarize: optional callable(system_prompt, text) -> str. If omitted, stores
    raw_output as-is (fine for a fast demo path); plug in a real LLM call using the
    prompts above for the paper-accurate transform/redaction step.
    """
    prompt = PRIVATE_WRITE_PROMPT if tier == "private" else SHARED_WRITE_PROMPT
    content = llm_summarize(prompt, raw_output) if llm_summarize else raw_output

    write_fn = memory.write_private if tier == "private" else memory.write_shared
    return write_fn(content=content, user=user, agent=agent, resources=resources_used)
