from typing import TypedDict, List, Dict, Any, Optional, Annotated

def merge_dicts(a: Dict[str, str], b: Dict[str, str]) -> Dict[str, str]:
    if not a:
        a = {}
    if not b:
        b = {}
    res = a.copy()
    res.update(b)
    return res

def merge_errors(a: List[Dict], b: List[Dict]) -> List[Dict]:
    return (a or []) + (b or [])

class GraphState(TypedDict):
    """
    Maintains the state of the graph traversal for a single incident query.
    """
    # Request Info
    user_id: str
    user_role: str
    user_input: str
    
    # Memory Context
    retrieved_context: List[Dict[str, Any]]
    
    # Execution State
    authorized_agents: List[str]
    selected_agents: List[str]
    agent_responses: Annotated[Dict[str, str], merge_dicts]
    tools_used: Annotated[List[str], list.__add__]
    
    # Final Output
    final_response: Optional[str]
    
    # Observability
    errors: Annotated[List[Dict[str, Any]], merge_errors]
