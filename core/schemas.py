from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field
import uuid

class MemoryFragmentBase(BaseModel):
    invoking_user: str
    agents_invoked: List[str] = Field(default_factory=list)
    resources_used: List[str] = Field(default_factory=list)
    summary_keywords: List[str] = Field(default_factory=list)
    content: str
    is_public: bool = False

class MemoryFragmentCreate(MemoryFragmentBase):
    pass

class MemoryFragment(MemoryFragmentBase):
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

class FragmentorDecision(BaseModel):
    summary_keywords: List[str] = Field(
        description="Extract 3-5 keywords summarizing the core entities and actions of the interaction."
    )
    is_public: bool = Field(
        description="Return True ONLY if the interaction represents a macro-level state change (e.g., an incident, a train delay, equipment failure) that other users should be aware of. Return False if it is a localized, private query."
    )
    extracted_resources: List[str] = Field(
        description="List any specific train IDs, coach numbers, or system resources explicitly mentioned in the interaction."
    )
