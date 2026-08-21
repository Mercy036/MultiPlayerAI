from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import uvicorn
import uuid

from core.graph import incident_response_graph
from core.memory import memory_manager

app = FastAPI(
    title="Multiplayer AI Incident Response System API",
    description="Collaborative AI backend for train incident resolution.",
    version="0.1.0"
)

# ---------------- Models ---------------- #

class QueryRequest(BaseModel):
    user_id: str
    user_role: str
    prompt: str

class QueryResponse(BaseModel):
    final_response: str
    agents_invoked: list[str]
    resources_used: list[str]

# ---------------- Endpoints ---------------- #

@app.post("/api/v1/query", response_model=QueryResponse)
async def execute_query(req: QueryRequest):
    """
    Main endpoint for users to submit an incident prompt.
    Executes the LangGraph pipeline:
    Coordinator -> Agents -> Combinator -> Fragmentor
    """
    
    # 1. Read Policy: Fetch memory context
    memory_context = memory_manager.read_policy(req.user_id, req.user_role, req.prompt)
    
    # 2. Initial state
    initial_state = {
        "user_id": req.user_id,
        "user_role": req.user_role,
        "prompt": req.prompt,
        "memory_context": memory_context,
        "selected_agents": [],
        "agent_responses": {},
        "resources_used": [],
        "final_response": ""
    }
    
    # 3. Execute LangGraph
    # Thread ID for checkpointing (if memory persistence is added via LangGraph savers)
    config = {"configurable": {"thread_id": str(uuid.uuid4())}}
    final_state = incident_response_graph.invoke(initial_state, config=config)
    
    return QueryResponse(
        final_response=final_state.get("final_response", ""),
        agents_invoked=final_state.get("selected_agents", []),
        resources_used=final_state.get("resources_used", [])
    )

@app.get("/api/v1/memory/{user_id}")
async def get_user_memory(user_id: str):
    """
    Retrieve memory fragments for a given user.
    """
    # Filter mock db for this user
    user_memories = [m for m in memory_manager.mock_db if m["invoking_user"] == user_id or m["is_public"]]
    return {"user_id": user_id, "memory_fragments": user_memories}

@app.get("/api/v1/graph/permissions")
async def get_graph_permissions():
    """
    Inspect the current state of G_UA and G_AR graphs.
    """
    # Return statically defined mappings for the prototype
    return {
        "G_UA (User to Agent Roles)": {
            "loco_pilot": ["loco_agent"],
            "train_manager": ["loco_agent"],
            "section_controller": ["control_agent"],
            "station_master": ["control_agent"],
            "cw_txr": ["maintenance_agent"],
            "strategy_director": ["loco_agent", "control_agent", "maintenance_agent", "decision_agent"]
        },
        "G_AR (Agent to Resource Tools)": {
            "loco_agent": ["kavach_telemetry_tool", "lhb_manual_tool"],
            "control_agent": ["coa_api_tool", "cms_api_tool", "rtis_api_tool"],
            "maintenance_agent": ["lhb_manual_tool", "cmm_api_tool"],
            "decision_agent": ["coa_api_tool", "cmm_api_tool"]
        }
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
