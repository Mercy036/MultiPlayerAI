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
