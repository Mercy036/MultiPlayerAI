from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import asyncio
from datetime import datetime

from core.db import init_db, AsyncSessionLocal
from core.memory_service import memory_service
from core.graph import app as graph_engine
from core.seed import seed_access_graph
from api.schemas import QueryRequest, QueryResponse, GrantRequest, TransferRequest
from core.models import UserAgentGrant
from sqlalchemy.future import select
from sqlalchemy import delete, update

from api.websocket import ws_manager, ROOM_STORE, process_ai_reasoning

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB (creates tables and vector extension if they don't exist)
    await init_db()
    # Seed access graph for demo/prototyping
    await seed_access_graph()
    yield

app = FastAPI(
    title="Collaborative AI Chat API",
    description="Generic Multi-Agent Collaborative Chat Room",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.websocket("/ws/incident/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    # Extract connection details
    user_id = websocket.query_params.get("user_id", "guest_user")
    user_name = websocket.query_params.get("name", "User")
    user_role = websocket.query_params.get("role", "viewer")
    role_label = websocket.query_params.get("role_label", "Viewer")

    user_info = {
        "user_id": user_id,
        "name": user_name,
        "role": user_role,
        "role_label": role_label
    }

    await ws_manager.connect(websocket, room_id, user_info)
    try:
        while True:
            data = await websocket.receive_json()
            event_type = data.get("type")

            if event_type == "SEND_MESSAGE":
                room = ROOM_STORE.get(room_id)
                if room:
                    content = data.get("content", "")
                    sender_id = data.get("user_id", user_id)
                    sender_name = data.get("user_name", user_name)
                    sender_role = data.get("user_role", user_role)
                    sender_role_label = data.get("role_label", role_label)
                    tool_mentions = data.get("tool_mentions", [])

                    human_msg = {
                        "id": f"msg-human-{int(datetime.now().timestamp() * 1000)}",
                        "sender_type": "HUMAN",
                        "sender_id": sender_id,
                        "sender_name": sender_name,
                        "role": sender_role,
                        "role_label": sender_role_label,
                        "content": content,
                        "timestamp": datetime.now().strftime("%H:%M:%S"),
                        "tool_mentions": tool_mentions
                    }
                    room["messages"].append(human_msg)

                    await ws_manager.broadcast(room_id, {
                        "type": "NEW_MESSAGE",
                        "message": human_msg
                    })

                    ask_ai_flag = data.get("ask_ai", False)
                    has_ai_mention = "@ai" in content.lower() or "@gemini" in content.lower()
                    has_tools = bool(tool_mentions)
                    
                    if ask_ai_flag or has_ai_mention or has_tools:
                        asyncio.create_task(
                            process_ai_reasoning(
                                room_id=room_id,
                                user_query=content,
                                user_role=sender_role,
                                user_id=sender_id,
                                user_name=sender_name,
                                role_label=sender_role_label,
                                tool_mentions=tool_mentions,
                                chat_history=room.get("messages", [])
                            )
                        )

            elif event_type == "CHANGE_ROLE":
                # Admin changes someone's role
                room = ROOM_STORE.get(room_id)
                target_user_id = data.get("target_user_id")
                new_role = data.get("new_role")
                new_role_label = data.get("new_role_label")

                if room and target_user_id in room["participants"]:
                    room["participants"][target_user_id]["role"] = new_role
                    room["participants"][target_user_id]["role_label"] = new_role_label
                    
                    await ws_manager.broadcast(room_id, {
                        "type": "ROLE_UPDATED",
                        "user_id": target_user_id,
                        "new_role": new_role,
                        "new_role_label": new_role_label,
                        "participants": list(room["participants"].values())
                    })

    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, room_id)
    except Exception as e:
        print(f"WebSocket error: {e}")
        ws_manager.disconnect(websocket, room_id)

@app.get("/api/v1/health")
async def health_check():
    return {"status": "ok"}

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
