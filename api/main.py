from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from contextlib import asynccontextmanager
from core.db import init_db, AsyncSessionLocal
from core.memory_service import memory_service
from core.graph import app as graph_engine
from core.seed import seed_access_graph
from api.schemas import QueryRequest, QueryResponse
from typing import List

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB (creates tables and vector extension if they don't exist)
    await init_db()
    # Seed access graph for demo/prototyping
    await seed_access_graph()
    yield
    # Cleanup logic (if any) goes here

app = FastAPI(
    title="Multiplayer AI Backend API",
    description="REST API wrapping the LangGraph Multi-Agent Engine",
    version="1.0.0",
    lifespan=lifespan
)

@app.post("/api/v1/query", response_model=QueryResponse)
async def submit_query(request: QueryRequest):
    """
    Submits a query to the multi-agent system.
    Pipeline: Coordinator → Agents → Fragmentor (π_write) → Combinator
    
    Note: Memory write (Fragmentor) is now a graph node, not a background task.
    This ensures memory persistence is part of the transaction, not fire-and-forget.
    """
    # Build initial state for the graph — all fields must match GraphState
    initial_state = {
        "user_id": request.user_id,
        "user_role": request.user_role,
        "user_input": request.user_input,
        "retrieved_context": [],
        "authorized_agents": [],
        "selected_agents": [],
        "agent_responses": {},
        "tools_used": [],
        "final_response": None,
        "errors": []
    }
    
    try:
        import uuid
        thread_id = request.thread_id if request.thread_id else str(uuid.uuid4())
        config = {"configurable": {"thread_id": thread_id}}
        
        final_state = await graph_engine.ainvoke(initial_state, config)
        
        return QueryResponse(
            final_response=final_state.get("final_response", "Error: No response generated."),
            agents_used=final_state.get("selected_agents", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/memory/{user_id}")
async def get_user_memory(user_id: str):
    """
    Retrieves chronological memory fragments for a given user.
    """
    try:
        async with AsyncSessionLocal() as session:
            results = await memory_service.read_user_memory(
                session, user_id=user_id, agent_id="system", query="*", top_k=10
            )
            return {"user_id": user_id, "memories": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from core.models import UserAgentGrant
from sqlalchemy.future import select
from sqlalchemy import delete, update
from api.schemas import GrantRequest, TransferRequest
from datetime import datetime

@app.post("/api/v1/graph/grant")
async def grant_access(req: GrantRequest):
    """Grant a user access to a specific agent (G_UA mutation)."""
    async with AsyncSessionLocal() as session:
        # Check if active grant already exists
        result = await session.execute(
            select(UserAgentGrant).filter_by(
                user_id=req.user_id, agent_id=req.agent_id
            ).filter(UserAgentGrant.revoked_at.is_(None))
        )
        if result.scalar_one_or_none():
            return {"status": "Already granted"}
            
        grant = UserAgentGrant(user_id=req.user_id, agent_id=req.agent_id)
        session.add(grant)
        await session.commit()
    return {"status": "Granted", "user_id": req.user_id, "agent_id": req.agent_id}

@app.post("/api/v1/graph/revoke")
async def revoke_access(req: GrantRequest):
    """Revoke a user's access to a specific agent (G_UA mutation). Soft-delete via revoked_at."""
    async with AsyncSessionLocal() as session:
        # Soft-revoke: set revoked_at timestamp instead of hard delete
        await session.execute(
            update(UserAgentGrant).where(
                UserAgentGrant.user_id == req.user_id,
                UserAgentGrant.agent_id == req.agent_id,
                UserAgentGrant.revoked_at.is_(None)
            ).values(revoked_at=datetime.utcnow())
        )
        await session.commit()
    return {"status": "Revoked", "user_id": req.user_id, "agent_id": req.agent_id}

@app.post("/api/v1/graph/transfer")
async def transfer_access(req: TransferRequest):
    """Transfer access from one user to another (e.g., Relief Pilot scenario). Atomic."""
    async with AsyncSessionLocal() as session:
        # Soft-revoke from original user
        await session.execute(
            update(UserAgentGrant).where(
                UserAgentGrant.user_id == req.from_user_id,
                UserAgentGrant.agent_id == req.agent_id,
                UserAgentGrant.revoked_at.is_(None)
            ).values(revoked_at=datetime.utcnow())
        )
        # Grant to new user (check idempotency)
        result = await session.execute(
            select(UserAgentGrant).filter_by(
                user_id=req.to_user_id, agent_id=req.agent_id
            ).filter(UserAgentGrant.revoked_at.is_(None))
        )
        if not result.scalar_one_or_none():
            grant = UserAgentGrant(user_id=req.to_user_id, agent_id=req.agent_id)
            session.add(grant)
        # Single commit = atomic transfer
        await session.commit()
    return {
        "status": "Transferred", 
        "from_user_id": req.from_user_id, 
        "to_user_id": req.to_user_id, 
        "agent_id": req.agent_id
    }
