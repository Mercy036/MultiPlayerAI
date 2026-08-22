from pydantic import BaseModel, Field
from typing import List, Optional

class QueryRequest(BaseModel):
    user_id: str = Field(..., description="Unique ID of the user submitting the query")
    user_role: str = Field(..., description="Role of the user (e.g. 'Loco Pilot', 'Strategy Director')")
    user_input: str = Field(..., description="The query string or instruction")
    thread_id: Optional[str] = Field(None, description="Optional ID of the conversation thread")

class QueryResponse(BaseModel):
    final_response: str = Field(..., description="The synthesized output from the AI agents")
    agents_used: List[str] = Field(default_factory=list, description="List of agents that were invoked to fulfill the request")

class GrantRequest(BaseModel):
    user_id: str = Field(..., description="Unique ID of the user")
    agent_id: str = Field(..., description="ID of the agent to grant/revoke access to")

class TransferRequest(BaseModel):
    from_user_id: str = Field(..., description="Unique ID of the original user")
    to_user_id: str = Field(..., description="Unique ID of the new user")
    agent_id: str = Field(..., description="ID of the agent to transfer access for")
