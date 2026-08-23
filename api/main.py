from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import asyncio
from datetime import datetime

from api.websocket import ws_manager, ROOM_STORE, process_ai_reasoning

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Setup can go here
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
    template = websocket.query_params.get("template", "")

    user_info = {
        "user_id": user_id,
        "name": user_name,
        "role": user_role,
        "role_label": role_label,
        "template": template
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

            elif event_type == "APPROVE_USER":
                # Admin approves a waiting user with a role
                room = ROOM_STORE.get(room_id)
                target_user_id = data.get("target_user_id")
                granted_role = data.get("role", "viewer")
                granted_role_label = data.get("role_label", "Viewer")

                if room and target_user_id in room.get("waiting_room", {}):
                    waiting_user = room["waiting_room"].pop(target_user_id)
                    room["participants"][target_user_id] = {
                        "user_id": target_user_id,
                        "name": waiting_user.get("name", "User"),
                        "role": granted_role,
                        "role_label": granted_role_label,
                        "online": True,
                        "connected_at": datetime.now().strftime("%H:%M:%S")
                    }
                    # Notify the approved user
                    for ws, info in ws_manager.socket_user_map.items():
                        if info.get("user_id") == target_user_id:
                            await ws.send_json({
                                "type": "ACCESS_GRANTED",
                                "role": granted_role,
                                "role_label": granted_role_label,
                                "incident": room,
                                "participants": list(room["participants"].values())
                            })
                    # Broadcast updated state to all
                    await ws_manager.broadcast(room_id, {
                        "type": "PARTICIPANT_JOINED",
                        "participant": room["participants"][target_user_id],
                        "participants": list(room["participants"].values()),
                        "timestamp": datetime.now().strftime("%H:%M:%S")
                    })
                    await ws_manager.broadcast(room_id, {
                        "type": "WAITING_USERS_UPDATE",
                        "waiting_users": list(room["waiting_room"].values())
                    })

            elif event_type == "DENY_USER":
                # Admin denies a waiting user
                room = ROOM_STORE.get(room_id)
                target_user_id = data.get("target_user_id")

                if room and target_user_id in room.get("waiting_room", {}):
                    room["waiting_room"].pop(target_user_id)
                    # Notify the denied user
                    for ws, info in ws_manager.socket_user_map.items():
                        if info.get("user_id") == target_user_id:
                            await ws.send_json({"type": "ACCESS_DENIED"})
                    await ws_manager.broadcast(room_id, {
                        "type": "WAITING_USERS_UPDATE",
                        "waiting_users": list(room["waiting_room"].values())
                    })

    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, room_id)
    except Exception as e:
        print(f"WebSocket error: {e}")
        ws_manager.disconnect(websocket, room_id)

@app.get("/api/v1/health")
async def health_check():
    return {"status": "ok"}
