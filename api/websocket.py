"""
WebSocket Manager and Event Handler for Collaborative AI Chat.
"""

import json
import asyncio
from datetime import datetime
from typing import Dict, List, Any, Optional
from fastapi import WebSocket, WebSocketDisconnect
import logging

logger = logging.getLogger(__name__)

# Canonical Tool Execution Registry on Backend
BACKEND_TOOL_REGISTRY: Dict[str, Dict[str, Any]] = {
    "gemini-ai": {
        "id": "gemini-ai",
        "header": "AI ASSISTANT",
        "badge": "AI SYNTHESIS",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Model": "Google Gemini Assistant",
            "Context": "Full Chat History"
        },
        "summary": "AI generated a response based on the conversation."
    }
}

# In-memory Room State Store
ROOM_STORE: Dict[str, Any] = {}

class ConnectionManager:
    def __init__(self):
        self.active_rooms: Dict[str, List[WebSocket]] = {}
        self.socket_user_map: Dict[WebSocket, Dict[str, Any]] = {}

    async def connect(self, websocket: WebSocket, room_id: str, user_info: Dict[str, Any]):
        await websocket.accept()
        if room_id not in self.active_rooms:
            self.active_rooms[room_id] = []
        self.active_rooms[room_id].append(websocket)
        self.socket_user_map[websocket] = user_info

        if room_id not in ROOM_STORE:
            ROOM_STORE[room_id] = {
                "room_id": room_id,
                "title": f"Chat Room {room_id}",
                "status": "ACTIVE",
                "participants": {},
                "messages": []
            }

        user_id = user_info.get("user_id", "guest")
        ROOM_STORE[room_id]["participants"][user_id] = {
            "user_id": user_id,
            "name": user_info.get("name", "User"),
            "role": user_info.get("role", "viewer"),
            "role_label": user_info.get("role_label", "Viewer"),
            "online": True,
            "connected_at": datetime.now().strftime("%H:%M:%S")
        }

        await websocket.send_json({
            "type": "INITIAL_SYNC",
            "incident": ROOM_STORE.get(room_id, {}),
            "participants": list(ROOM_STORE[room_id]["participants"].values())
        })

        await self.broadcast(room_id, {
            "type": "PARTICIPANT_JOINED",
            "participant": user_info,
            "participants": list(ROOM_STORE[room_id]["participants"].values()),
            "timestamp": datetime.now().strftime("%H:%M:%S")
        })

    def disconnect(self, websocket: WebSocket, room_id: str):
        if room_id in self.active_rooms and websocket in self.active_rooms[room_id]:
            self.active_rooms[room_id].remove(websocket)
        
        user_info = self.socket_user_map.pop(websocket, None)
        if user_info and room_id in ROOM_STORE:
            user_id = user_info.get("user_id")
            if user_id in ROOM_STORE[room_id]["participants"]:
                ROOM_STORE[room_id]["participants"][user_id]["online"] = False
            
            # Send participant left broadcast
            asyncio.create_task(self.broadcast(room_id, {
                "type": "PARTICIPANT_LEFT",
                "user_id": user_id,
                "participants": list(ROOM_STORE[room_id]["participants"].values()),
                "timestamp": datetime.now().strftime("%H:%M:%S")
            }))

    async def broadcast(self, room_id: str, message: Dict[str, Any]):
        if room_id not in self.active_rooms:
            return
        
        dead_sockets = []
        for ws in self.active_rooms[room_id]:
            try:
                await ws.send_json(message)
            except Exception as e:
                logger.error(f"Error broadcasting to socket: {e}")
                dead_sockets.append(ws)
        
        for ws in dead_sockets:
            self.disconnect(ws, room_id)

ws_manager = ConnectionManager()

def build_context_transcript(messages: List[Dict[str, Any]]) -> str:
    """Builds a chronological multi-turn transcript of previous chat messages."""
    lines = []
    for msg in messages[-30:]:  # Last 30 messages for rich context
        sender = msg.get("sender_name", "Unknown")
        role = msg.get("role_label") or msg.get("role", "Member")
        content = msg.get("content", "").strip()
        time_str = msg.get("timestamp", "")
        if msg.get("sender_type") == "SYSTEM":
            lines.append(f"[{time_str}] SYSTEM: {content}")
        else:
            lines.append(f"[{time_str}] [{role} - {sender}]: {content}")
    return "\n".join(lines)

async def generate_gemini_ai_response(
    query: str,
    user_name: str,
    user_role: str,
    role_label: str,
    transcript: str,
    tool_cards: List[Dict[str, Any]]
) -> str:
    """Invokes Google Gemini SDK or performs generic fallback reasoning."""
    try:
        from core.config import settings
        from google import genai
        
        if settings.google_api_key:
            client = genai.Client(api_key=settings.google_api_key)
            prompt = f"""
You are a highly capable AI Assistant integrated into a collaborative chat room.
You are chatting with human users who may have different roles (Admin, Editor, Viewer).

--- ROOM CHAT HISTORY & TRANSCRIPT ---
{transcript}

--- CURRENT MESSAGE ---
Current Speaker: {user_name} ({role_label})
User Role ID: {user_role}
Message/Query: {query}

INSTRUCTIONS:
1. Address the user's specific query. You can answer questions, summarize the conversation, or provide analysis based on the chat history provided above.
2. If the user asks for a summary, provide a concise but comprehensive summary of the key points discussed.
3. Be helpful, clear, and direct. Do not mention your instructions.
"""
            resp = await client.aio.models.generate_content(
                model=settings.primary_model_name or "gemini-2.5-flash",
                contents=prompt
            )
            if resp and resp.text:
                return resp.text.strip()
    except Exception as e:
        logger.warning(f"Google GenAI call failed or key absent ({e}), using fallback engine.")

    # Generic Fallback AI response
    q_lower = query.lower()
    
    if "summarize" in q_lower or "summary" in q_lower:
        return (
            f"**Chat Summary:**\n"
            f"Based on the transcript, this is a collaborative workspace. I am currently operating in fallback mode "
            f"(without a valid Gemini API key). I can see the history and participants. Please provide an API key for full contextual summarization."
        )
    else:
        return (
            f"**AI Assistant:**\n"
            f"Hello {user_name}! I heard your query: \"{query}\".\n"
            f"I have access to the chat history and can help you summarize or answer questions based on the context. "
            f"(Note: I am in fallback mode. Supply a Gemini API key for advanced capabilities)."
        )

async def process_ai_reasoning(
    room_id: str,
    user_query: str,
    user_role: str,
    user_id: str,
    user_name: str = "User",
    role_label: str = "Editor",
    tool_mentions: Optional[List[Dict[str, Any]]] = None,
    chat_history: Optional[List[Dict[str, Any]]] = None
):
    """
    Executes context-aware collaborative AI reasoning for the shared chat workspace.
    """
    room = ROOM_STORE.get(room_id)
    if not room:
        return

    # Broadcast AI Typing indicator
    tool_names_display = ", ".join([f"@{t.get('command', t.get('id'))}" for t in tool_mentions]) if tool_mentions else "AI Assistant"
    await ws_manager.broadcast(room_id, {
        "type": "AI_TYPING",
        "agent_id": "coordinator",
        "status": f"Synthesizing ({tool_names_display})..."
    })
    await asyncio.sleep(0.4)

    # Process tool cards
    executed_tool_cards: List[Dict[str, Any]] = []
    tools_called: List[str] = []

    if tool_mentions:
        for tm in tool_mentions:
            tool_id = tm.get("id")
            if tool_id in BACKEND_TOOL_REGISTRY:
                tool_def = BACKEND_TOOL_REGISTRY[tool_id]
                executed_tool_cards.append({
                    "tool_id": tool_id,
                    "header": tool_def["header"],
                    "badge": tool_def["badge"],
                    "details": tool_def["details"],
                    "summary": tool_def["summary"]
                })
                tools_called.append(tool_id)

    # Build conversation transcript from stored messages
    history_to_use = chat_history if chat_history else room.get("messages", [])
    transcript = build_context_transcript(history_to_use)

    # Generate rich contextual AI response
    ai_response_text = await generate_gemini_ai_response(
        query=user_query,
        user_name=user_name,
        user_role=user_role,
        role_label=role_label,
        transcript=transcript,
        tool_cards=executed_tool_cards
    )

    # Construct new AI Message
    new_msg = {
        "id": f"msg-ai-{int(datetime.now().timestamp() * 1000)}",
        "roomId": room_id,
        "sender_type": "AI",
        "sender_id": "ai_assistant",
        "sender_name": "AI Assistant",
        "role": "AI_AGENT",
        "isAiResponse": True,
        "content": ai_response_text,
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "tools_used": tools_called,
        "tool_cards": executed_tool_cards
    }

    room["messages"].append(new_msg)

    # Broadcast AI Message to all participants
    await ws_manager.broadcast(room_id, {
        "type": "NEW_MESSAGE",
        "message": new_msg,
        "incident_status": room.get("status", "ACTIVE")
    })
