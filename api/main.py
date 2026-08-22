from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from contextlib import asynccontextmanager
from core.db import init_db, AsyncSessionLocal
from core.memory_service import memory_service
from core.memory import process_and_store_memory
from core.graph import app as graph_engine
from api.schemas import QueryRequest, QueryResponse
from typing import List

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB (creates tables and vector extension if they don't exist)
    await init_db()
    yield
    # Cleanup logic (if any) goes here

app = FastAPI(
    title="Multiplayer AI Backend API",
    description="REST API wrapping the LangGraph Multi-Agent Engine",
    version="1.0.0",
    lifespan=lifespan
)

@app.post("/api/v1/query", response_model=QueryResponse)
async def submit_query(request: QueryRequest, background_tasks: BackgroundTasks):
    """
    Submits a query to the multi-agent system.
    Evaluates RBAC and routes to appropriate agents based on user role.
    """
    # Build initial state for the graph
    initial_state = {
        "user_id": request.user_id,
        "user_role": request.user_role,
        "user_input": request.user_input,
        "retrieved_context": [],
        "authorized_agents": [],
        "selected_agents": [],
        "agent_responses": {},
        "final_response": None
    }
    
    try:
        import uuid
        thread_id = request.thread_id if request.thread_id else str(uuid.uuid4())
        config = {"configurable": {"thread_id": thread_id}}
        
        final_state = await graph_engine.ainvoke(initial_state, config)
        
        # Trigger the fragmentor Write Policy in the background
        background_tasks.add_task(process_and_store_memory, final_state)
        
        return QueryResponse(
            final_response=final_state.get("final_response", "Error: No response generated."),
            agents_used=final_state.get("authorized_agents", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/memory/{user_id}")
async def get_user_memory(user_id: str):
    """
    Retrieves chronological memory fragments for a given user.
    """
    try:
        # We need a DB session for memory service
        async with AsyncSessionLocal() as session:
            # We fetch using empty query to just get recent memories (or use a dedicated method in production)
            # memory_service.read_user_memory currently does semantic search.
            # We'll fetch top 10 semantic hits for empty query just as a stub.
            results = await memory_service.read_user_memory(session, user_id=user_id, query="*", top_k=10)
            return {"user_id": user_id, "memories": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from core.models import UserAgentGrant
from sqlalchemy.future import select
from sqlalchemy import delete
from api.schemas import GrantRequest, TransferRequest

@app.post("/api/v1/graph/grant")
async def grant_access(req: GrantRequest):
    """Grant a user access to a specific agent."""
    async with AsyncSessionLocal() as session:
        # Check if already exists
        result = await session.execute(select(UserAgentGrant).filter_by(user_id=req.user_id, agent_id=req.agent_id))
        if result.scalar_one_or_none():
            return {"status": "Already granted"}
            
        grant = UserAgentGrant(user_id=req.user_id, agent_id=req.agent_id)
        session.add(grant)
        await session.commit()
    return {"status": "Granted", "user_id": req.user_id, "agent_id": req.agent_id}

@app.post("/api/v1/graph/revoke")
async def revoke_access(req: GrantRequest):
    """Revoke a user's access to a specific agent."""
    async with AsyncSessionLocal() as session:
        await session.execute(
            delete(UserAgentGrant).where(
                UserAgentGrant.user_id == req.user_id,
                UserAgentGrant.agent_id == req.agent_id
            )
        )
        await session.commit()
    return {"status": "Revoked", "user_id": req.user_id, "agent_id": req.agent_id}

@app.post("/api/v1/graph/transfer")
async def transfer_access(req: TransferRequest):
    """Transfer access from one user to another (e.g., Relief Pilot scenario)."""
    async with AsyncSessionLocal() as session:
        # Revoke from original user
        await session.execute(
            delete(UserAgentGrant).where(
                UserAgentGrant.user_id == req.from_user_id,
                UserAgentGrant.agent_id == req.agent_id
            )
        )
        # Grant to new user
        result = await session.execute(select(UserAgentGrant).filter_by(user_id=req.to_user_id, agent_id=req.agent_id))
        if not result.scalar_one_or_none():
            grant = UserAgentGrant(user_id=req.to_user_id, agent_id=req.agent_id)
            session.add(grant)
        await session.commit()
    return {"status": "Transferred", "from_user_id": req.from_user_id, "to_user_id": req.to_user_id, "agent_id": req.agent_id}
