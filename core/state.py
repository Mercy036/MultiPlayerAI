from typing import Annotated, List, Dict, Any, Sequence
from typing_extensions import TypedDict
from langchain_core.messages import BaseMessage
import operator

class MemoryFragment(TypedDict):
    fragment_id: str
    invoking_user: str
    agents_invoked: List[str]
    resources_used: List[str]
    summary_keywords: List[str]
    content: str
    timestamp: str
    is_public: bool

class GraphState(TypedDict):
    user_id: str
    user_role: str
    prompt: str
    
    # Context loaded from memory before agents run
    memory_context: List[MemoryFragment]
    
    # Coordinator determines which agents to invoke
    selected_agents: List[str]
    
    # LangGraph message state (for conversations/agent outputs)
    messages: Annotated[Sequence[BaseMessage], operator.add]
    
    # Aggregated outputs from all invoked agents
    agent_responses: Dict[str, str]
    
    # Final combined response
    final_response: str
    
    # Resources used during this execution
    resources_used: List[str]
