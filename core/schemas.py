from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field
import uuid
from enum import Enum

class MemoryTier(str, Enum):
    PRIVATE = "private"
    SHARED = "shared"

class MemoryFragmentCreate(BaseModel):
    """Input schema for creating a memory fragment with full provenance."""
    content: str
    tier: MemoryTier
    user_id: str
    agent_ids: List[str]  # A_contrib: list of contributing agents
    resources_used: List[str] = Field(default_factory=list)

class MemoryFragment(MemoryFragmentCreate):
    """Full memory fragment with auto-generated ID and timestamp."""
    fragment_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class User(BaseModel):
    user_id: str
    role: str

class Agent(BaseModel):
    agent_id: str
    system_prompt: str
    allowed_resources: List[str] = Field(default_factory=list)

class Resource(BaseModel):
    resource_id: str
    type: str
