"""
WebSocket Manager and Event Handler for Collaborative AI Chat.
"""

import json
import asyncio
from datetime import datetime
from typing import Dict, List, Any, Optional
from fastapi import WebSocket, WebSocketDisconnect
import logging
import re

logger = logging.getLogger(__name__)

# Load available roles from config/access_graph.json so users must pick a valid railway role before joining
from pathlib import Path
try:
    _access_graph_path = Path(__file__).resolve().parents[1] / "config" / "access_graph.json"
    with open(_access_graph_path, 'r', encoding='utf-8') as _f:
        _access_graph = json.load(_f)
        AVAILABLE_ROLES = set(_access_graph.get("roles", {}).keys())
except Exception:
    AVAILABLE_ROLES = set()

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
    },
    "ner-status": {
        "id": "ner-status",
        "header": "NER REGIONAL CONNECTIVITY STATUS",
        "badge": "GIS REAL-TIME FEED",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "NH-10 (Siliguri-Gangtok)": "🔴 BLOCKED (Landslide at Likhu Bhir)",
            "NH-2 (Guwahati-Imphal)": "🟡 RESTRICTED (Single-lane at Senapati)",
            "NH-54 (Silchar-Aizawl)": "🟢 OPERATIONAL (Sluggish traffic)",
            "Bogibeel Bridge Access": "🟢 CLEAR",
            "NH-15 (Tezpur-Lakhimpur)": "🟢 CLEAR"
        },
        "summary": "AI Agent fetched current route accessibility status. Landslide at Likhu Bhir blocks NH-10. Alternative routes active."
    },
    "ner-predict-disruption": {
        "id": "ner-predict-disruption",
        "header": "NER METEOROLOGICAL DISRUPTION PREDICTION",
        "badge": "PREDICTIVE RISK",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Sikkim (NH-10 likhu bhir)": "🔴 LANDSLIDE RISK: 88% (Forecast: Heavy rain >80mm)",
            "Silchar-Aizawl Corridor": "🟡 FLOOD RISK: 70% (Barak river rising)",
            "Imphal-Moreh Road": "🟢 SLIPPAGE RISK: 25% (Clear weather forecast)"
        },
        "summary": "ML predictive model analyzed local weather forecasting feeds and terrain models. Heavy rainfall alert triggers high landslide warning for NH-10."
    },
    "ner-alternate-routes": {
        "id": "ner-alternate-routes",
        "header": "AI OPTIMIZED ROUTE REROUTING MATRIX",
        "badge": "ROUTE OPTIMIZATION",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Target Destination": "Gangtok (Sikkim)",
            "Primary Route (NH-10)": "🔴 CLOSED (Landslide block, est. delay: 8 hours)",
            "Alternative Route A (via Lava)": "🟢 OPEN (Est. delay: +90 mins, light vehicles only)",
            "Alternative Route B (via Darjeeling)": "🟡 RESTRICTED (Est. delay: +150 mins, high traffic)"
        },
        "summary": "AI routing engine calculated alternate paths bypassing NH-10 blockage. Route via Lava-Algarah-Melli is recommended."
    },
    "ner-fleet-gps": {
        "id": "ner-fleet-gps",
        "header": "GPS FLEET TELEMETRY & TRACKING",
        "badge": "FLEET TRACKING",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "AS-01-DD-4911 (Medicines)": "📍 Sonapur (MZ) · Status: SLUGGISH · ETA Gangtok: 4h",
            "MZ-02-B-8839 (Food Grains)": "📍 Aizawl Outer · Status: OPERATIONAL · ETA Mamit: 1h",
            "NL-07-C-1102 (Materials)": "📍 Dimapur Depot · Status: STAGED · Pending Clearance"
        },
        "summary": "Real-time query to GPS vehicle tracking system. Medicine supply convoy is moving sluggishly through heavy rain at Sonapur."
    },
    "ner-field-report": {
        "id": "ner-field-report",
        "header": "FIELD INCIDENT & CROWDSOURCED REPORT",
        "badge": "FIELD INPUTS",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "Reporter": "R. Sangma (Sikkim SDRF)",
            "Coordinates": "27.1852° N, 88.5839° E (Likhu Bhir)",
            "Status": "Blocking slide debris is approx. 450 cubic meters. Heavy excavator deployed.",
            "Visual Status": "Uploaded photo verifies roadway collapse (Width: 12 meters)."
        },
        "summary": "Fetched geo-tagged status update uploaded via Mobile App by Sikkim local field authorities."
    },
    "rail-integrate-defects": {
        "id": "rail-integrate-defects",
        "header": "INTEGRATED MAINTENANCE & DEFECT REGISTER",
        "badge": "TMS + SMMS + TDMS",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "TMS (Track Management)": "⚠️ Overdue USFD (Ultrasonic Testing) testing at KM-142.3",
            "SMMS (Signalling Maintenance)": "⚠️ Joint replacement required on Point 11A at TDL",
            "TDMS (Traction Distribution)": "⚠️ OHE contact wire wear exceeding threshold at Section C-D"
        },
        "summary": "Correlated track management (TMS), signalling (SMMS), and traction (TDMS) databases. Identified overlapping defects near Tundla."
    },
    "rail-criticality-matrix": {
        "id": "rail-criticality-matrix",
        "header": "AI MAINTENANCE PRIORITIZATION MATRIX",
        "badge": "CRITICALITY ANALYSIS",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "TMS USFD (KM-142.3)": "🚨 PRIORITY 1: High Safety Risk (Flaw growth detected)",
            "SMMS Point 11A (TDL)": "🚨 PRIORITY 2: High Operational Risk (Point failure imminent)",
            "TDMS OHE Wear (Sec C-D)": "⚠️ PRIORITY 3: Medium Risk (Wear at 18%, warning zone)"
        },
        "summary": "AI model ran safety risk index calculations and prioritized the track flaw (USFD) and point machine joint as immediate safety disconnects."
    },
    "rail-block-schedule": {
        "id": "rail-block-schedule",
        "header": "OPTIMIZED MULTI-DEPARTMENT BLOCK SCHEDULE",
        "badge": "COORDINATED PLAN",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Coordinated block slot": "Sunday, 10:00 - 12:00 (120 mins)",
            "Engineering (Track)": "USFD joint check & rail replacement at KM-142.3",
            "Signalling (S&T)": "Point 11A joint overhaul & signal testing",
            "Electrical (OHE)": "OHE contact wire adjustment & tensioning",
            "Efficiency Gain": "Combined 3 blocks into one, saving 240 mins of track disconnection downtime"
        },
        "summary": "Generated weekly block plan. Coordinated Engineering, S&T, and Traction departments in a single 120-minute slot, minimizing block congestion."
    },
    "failure-analysis": {
        "id": "failure-analysis",
        "header": "PNEUMATIC & MECHANICAL ROOT CAUSE ANALYSIS",
        "badge": "SEVERITY 1 — CRITICAL",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Failure Subsystem": "Secondary Air Suspension Suspension Bellow",
            "BP pressure drop": "Dropped to 1.8 bar (Actuated FIBA Whistle)",
            "Interlock state": "Kavach Emergency Brake Actuated",
            "Isolation path": "CAMTECH Manual Cock Bypass"
        },
        "summary": "AI RCA engine isolated pneumatic failure. Air spring bellow deflation triggered FIBA brake lock."
    },
    "failure-trends": {
        "id": "failure-trends",
        "header": "ZONAL FAILURE TRENDS & REGRESSION",
        "badge": "PREDICTIVE TRENDS",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Fatigue curve status": "14.2% uptick post 12-month POH cycle",
            "Recurring batch": "BellowTech Lot 88 air springs",
            "Zonal status": "Restricted आगरा-टुंडला section chair car rakes"
        },
        "summary": "Fatigue trend curves show higher spring failures post 12 months in Agra-Tundla corridor LHB chair cars."
    },
    "historical-incidents": {
        "id": "historical-incidents",
        "header": "HISTORICAL PRECEDENT MATCH ENGINE",
        "badge": "3 SIMILAR MATCHES",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "INC-8120 (Shatabdi 2025)": "Similarity 96% · Resolved in 9 minutes via manual isolation",
            "INC-7704 (Gatimaan 2025)": "Similarity 93% · Indicator ring reset failed",
            "INC-6921 (Vande Bharat 2024)": "Similarity 89% · Pressure loss at auxiliary spring"
        },
        "summary": "Matched historical records. Recommended immediate manual cock rotation to clear block section at 60 km/h."
    },
    "recurring-problems": {
        "id": "recurring-problems",
        "header": "RECURRING DEFECT PATTERN DIAGNOSTIC",
        "badge": "PATTERN MATCHED",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Defect pattern": "3 auxiliary pressure drops in 45 days",
            "Component ID": "Air Spring Valve Assembly 2B",
            "Depot": "Lucknow Charbagh C&W"
        },
        "summary": "Diagnostics flagged repeating defects on the same LHB coach. Replace valve assembly 2B at next POH."
    },
    "incident-summary": {
        "id": "incident-summary",
        "header": "EXECUTIVE INCIDENT SUMMARIZATION",
        "badge": "ROOM BRIEFING",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "Current Status": "Isolation completed. BP recharged to 5.0 bar.",
            "Speed Restriction": "60 km/h restricted ceiling active",
            "Section Blockage": "Rajdhani 12424 held at TDL outer (delay 12m)"
        },
        "summary": "Generates formal timeline briefing. Rake 12004 cleared block section. Track restored for Rajdhani movement."
    },
    "compare-failures": {
        "id": "compare-failures",
        "header": "MULTI-INCIDENT COMPARISON MATRIX",
        "badge": "COMPARATIVE MATRIX",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Pressure drop current": "2.8 bar (vs 2.2 bar historical average)",
            "Locating cock duration": "3 minutes (vs 7 minutes average)",
            "Total segment delay": "24 mins (vs 45 mins average)"
        },
        "summary": "Side-by-side comparative diagnostics. Current resolution time was 32% faster due to direct collaborative chat coordination."
    },
    "generate-report": {
        "id": "generate-report",
        "header": " statutory inquiry report generator",
        "badge": "RDSO / CRS COMPLIANT",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Form ID": "RDSO-2026-INC-9924-A",
            "Auditor authority": "CRS (Commission of Railway Safety)",
            "Safety integrity": "SIL-4 Compliance verified"
        },
        "summary": "Generates complete compliance paperwork. Logged pneumatic failure telemetry, C&W isolation action, and final safety clearance timestamp."
    },
    # ── New Planning & Maintenance Tools ──
    "block-planner": {
        "id": "block-planner",
        "header": "AI BLOCK PLANNING — WEEKLY OPTIMIZED SCHEDULE",
        "badge": "COORDINATED PLAN",
        "response_type": "block_plan",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Coordinated Slot 1": "Tuesday 02:00–04:30 (Engineering + OHE — KM 0–200)",
            "Coordinated Slot 2": "Sunday 10:00–12:00 (S&T + Engineering — KM 155–175)",
            "Tasks Covered": "7 maintenance tasks across 3 departments",
            "Conflicts Resolved": "2 (Shatabdi hold + Goods train repath)",
            "Downtime Saved": "~4.5 hours vs separate blocks"
        },
        "summary": "Generated optimized weekly block plan. 4 tasks consolidated into 2 coordinated block windows, reducing total disconnection time by 38%."
    },
    "weekly-block-plan": {
        "id": "weekly-block-plan",
        "header": "7-DAY OPTIMIZED MAINTENANCE BLOCK SCHEDULE",
        "badge": "WEEKLY PLAN",
        "response_type": "block_plan",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Mon 01:00–03:00": "Engineering — Rail stress measurement NDLS–AGC",
            "Tue 02:00–04:30": "OHE + Engineering — OHE wire + USFD testing AGC–TDL",
            "Sun 10:00–12:00": "S&T + Engineering — Point 11A + Turnout TDL–FZD",
            "Total Blocks": "5 windows across 7 days",
            "Net Time Saved": "~6 hours"
        },
        "summary": "Generated 7-day coordinated maintenance plan covering Engineering, S&T, and Traction departments with timetable-aware block windows."
    },
    "monthly-block-plan": {
        "id": "monthly-block-plan",
        "header": "30-DAY MAINTENANCE BLOCK CALENDAR",
        "badge": "MONTHLY FORECAST",
        "response_type": "block_plan",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Total Block Windows": "11 coordinated",
            "Tasks Planned": "18 across 3 departments",
            "Highest Risk Week": "Week 3 (monsoon peak)",
            "Goods Train Conflicts": "4 (rerouted via Mathura)",
            "Estimated Downtime": "32 hrs (vs 48 hrs uncoordinated)"
        },
        "summary": "30-day corridor block plan generated. 18 maintenance tasks scheduled across 11 coordinated block windows, factoring goods train movement and seasonal precipitation forecasts."
    },
    "maintenance-planner": {
        "id": "maintenance-planner",
        "header": "INTEGRATED MAINTENANCE TASK PLANNER",
        "badge": "TASKS PRIORITIZED",
        "response_type": "failure_analysis",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "T-001: Rail Joint KM-142.3 (TMS)": "🚨 CRITICAL — Overdue 14 days, USFD flaw detected",
            "T-002: Point Machine 11A (SMMS)": "⚠️ HIGH — Joint wear >4mm, failure risk in 7 days",
            "T-003: OHE Contact Wire Sec-C (TDMS)": "⚠️ MEDIUM — 73% wear limit reached",
            "Critical Tasks (P1)": "2",
            "Est. Total Block Time": "8.5 hours"
        },
        "summary": "Aggregated 9 overdue maintenance tasks across Engineering, S&T, and Traction. Prioritized by safety risk, overdue duration, and corridor impact."
    },
    "asset-risk": {
        "id": "asset-risk",
        "header": "ASSET RISK & REMAINING LIFE ASSESSMENT",
        "badge": "RISK SCORED",
        "response_type": "failure_analysis",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Rail Section KM-142–144": "🚨 Risk: 91% — Remaining life <30 days",
            "Point Machine 11A": "⚠️ Risk: 76% — Failure probability 68% in 7 days",
            "OHE Contact Wire Sec-C": "🟡 Risk: 53% — 4–6 weeks remaining",
            "Assets Assessed": "12",
            "Critical (>85%)" : "1"
        },
        "summary": "Asset risk analysis complete. 3 assets flagged as high-risk. Rail section KM-142 is critical — immediate intervention required."
    },
    "incident-investigator": {
        "id": "incident-investigator",
        "header": "STRUCTURED INCIDENT INVESTIGATION — 5-WHY ANALYSIS",
        "badge": "INVESTIGATION ACTIVE",
        "response_type": "incident_report",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Root Cause": "Deferred valve replacement (POH overdue 6 months)",
            "Contributing Factor 1": "BellowTech Lot 88 batch defect (3× failure rate)",
            "Contributing Factor 2": "CMM alert priority downgraded in Dec 2025 system update",
            "Causal Chain Depth": "5 levels (5-Why complete)",
            "Similar Incidents": "3 matched (INC-8120, 7704, 6921)"
        },
        "summary": "5-Why causal chain analysis complete. Root cause: deferred maintenance triggered by CMM alert suppression. Systemic fix required for batch defect and scheduling system."
    },
    "root-cause-analysis": {
        "id": "root-cause-analysis",
        "header": "DEEP ROOT CAUSE ANALYSIS — CAUSAL CHAIN REPORT",
        "badge": "RCA COMPLETE",
        "response_type": "failure_analysis",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Primary Cause": "Pneumatic valve micro-fracture at 110 km/h dynamic load",
            "Contributing Cause 1": "Maintenance deferred — CMM alert suppressed",
            "Contributing Cause 2": "BellowTech Lot 88 — systemic batch defect",
            "Confidence Level": "97.2%",
            "Recurrence Risk": "HIGH without systemic fix"
        },
        "summary": "Multi-layer RCA completed. Primary failure: pneumatic valve fatigue. Two contributing systemic causes identified requiring immediate corrective actions."
    },
    "route-intelligence": {
        "id": "route-intelligence",
        "header": "ROUTE INTELLIGENCE — COMPREHENSIVE CORRIDOR ANALYSIS",
        "badge": "GIS + WEATHER FUSION",
        "response_type": "route_intelligence",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "NH-10 (Siliguri → Gangtok)": "🔴 CLOSED — Landslide KM-45 (8–12h clearance)",
            "Alt-A: Via Lava-Algarah-Melli": "🟢 OPEN — +90 min, light vehicles only (<3.5T)",
            "Alt-B: Via Darjeeling-Kalimpong": "🟡 RESTRICTED — +150 min, heavy traffic",
            "Air Cargo (Bagdogra)": "🟢 OPEN — Critical medical supplies only",
            "Recommended": "Alt-A for light vehicles, Alt-B for heavy cargo"
        },
        "summary": "Full route analysis completed. NH-10 blocked. Two alternate paths identified with delay and risk assessment. 14 vehicles need immediate redirection."
    },
    "supply-monitor": {
        "id": "supply-monitor",
        "header": "SUPPLY CHAIN STATUS — ESSENTIAL GOODS MONITOR",
        "badge": "STOCK RISK ALERT",
        "response_type": "incident_report",
        "allowed_roles": ["admin", "editor", "viewer"],
        "details": {
            "Gangtok (Medicines)": "⚠️ 2.1 days stock remaining",
            "Lachen (All Supplies)": "🚨 1.3 days — CRITICAL",
            "Mamit (Medicines)": "⚠️ 3 days remaining",
            "Gangtok (Food Grains)": "✅ 6.4 days stock",
            "In-Transit Convoys": "3 active, 1 delayed"
        },
        "summary": "Supply chain monitored across 6 districts. Lachen at 1.3 days — requires emergency air resupply within 24h. Gangtok medicines convoy currently delayed."
    },
    "emergency-logistics": {
        "id": "emergency-logistics",
        "header": "EMERGENCY LOGISTICS RESPONSE PLAN",
        "badge": "PRIORITY DISPATCH",
        "response_type": "incident_report",
        "allowed_roles": ["admin", "editor"],
        "details": {
            "Priority Level": "EMERGENCY — P0",
            "Districts Affected": "3 (Lachen, Gangtok, Mamit)",
            "Convoys Redirected": "4",
            "Air Drops Required": "1 (Lachen — <24h window)",
            "Agencies Coordinated": "SDRF, IAF, NHAI, State Logistics"
        },
        "summary": "Emergency logistics response activated. Priority dispatch matrix generated. Lachen district requires immediate air resupply. 4 convoys rerouted via alternate corridors."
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
        # Require a valid railway role (designbitin) before allowing entry
        role = user_info.get("role")
        if not role or role not in AVAILABLE_ROLES:
            # Inform client that a role selection is required and provide available roles
            await websocket.send_json({
                "type": "ROLE_REQUIRED",
                "message": "You must select a valid railway role (designbitin) before joining the room.",
                "available_roles": sorted(list(AVAILABLE_ROLES))
            })
            # Close the connection to prevent further interaction until role is chosen
            await websocket.close()
            return

        if room_id not in self.active_rooms:
            self.active_rooms[room_id] = []
        self.active_rooms[room_id].append(websocket)
        self.socket_user_map[websocket] = user_info

        if room_id not in ROOM_STORE:
            template = user_info.get("template", "")
            title = f"Chat Room {room_id}"
            messages = []
            if template == "ner":
                title = "NER Smart Logistics Hub"
                messages = [
                    {
                        "id": f"msg-system-{int(datetime.now().timestamp() * 1000)}",
                        "sender_type": "SYSTEM",
                        "content": "NER smart logistics workspace initialized. Real-time GIS feeds active.",
                        "timestamp": datetime.now().strftime("%H:%M:%S")
                    },
                    {
                        "id": f"msg-human-{int(datetime.now().timestamp() * 1000) + 1}",
                        "sender_type": "HUMAN",
                        "sender_id": "field_officer_sikkim",
                        "sender_name": "S. Lepcha",
                        "role": "editor",
                        "role_label": "Field Officer (Sikkim)",
                        "content": "Alert: Likhu Bhir road section on NH-10 is currently blocked due to a fresh landslide active at KM-45. Traffic diverted. Seeking AI routing alternatives.",
                        "timestamp": datetime.now().strftime("%H:%M:%S")
                    }
                ]
            elif template == "rail":
                title = "Automatic Railway Block Planner"
                messages = [
                    {
                        "id": f"msg-system-{int(datetime.now().timestamp() * 1000)}",
                        "sender_type": "SYSTEM",
                        "content": "Automatic Block Planning room initialized. Systems synchronized: TMS, SMMS, TDMS, COA.",
                        "timestamp": datetime.now().strftime("%H:%M:%S")
                    },
                    {
                        "id": f"msg-human-{int(datetime.now().timestamp() * 1000) + 1}",
                        "sender_type": "HUMAN",
                        "sender_id": "dy_cee_ohe",
                        "sender_name": "M. K. Sen",
                        "role": "editor",
                        "role_label": "Dy CEE (Traction)",
                        "content": "OHE contact wire wear is exceeding safety threshold on Line 2 near Tundla. We require a 90-minute block disconnection. S&T and Engineering departments, can we coordinate?",
                        "timestamp": datetime.now().strftime("%H:%M:%S")
                    }
                ]

            ROOM_STORE[room_id] = {
                "room_id": room_id,
                "title": title,
                "status": "ACTIVE",
                "participants": {},
                "waiting_room": {},
                "messages": messages
            }
            is_new_room = True
        else:
            is_new_room = False

        user_id = user_info.get("user_id", "guest")
        
        if user_id in ROOM_STORE[room_id]["participants"]:
            # Reconnecting
            ROOM_STORE[room_id]["participants"][user_id]["online"] = True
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
        elif is_new_room:
            # First user is Admin
            ROOM_STORE[room_id]["participants"][user_id] = {
                "user_id": user_id,
                "name": user_info.get("name", "User"),
                "role": "admin",
                "role_label": "Admin",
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
        else:
            # Entering waiting room
            ROOM_STORE[room_id]["waiting_room"][user_id] = {
                "user_id": user_id,
                "name": user_info.get("name", "User"),
                "requested_at": datetime.now().strftime("%H:%M:%S")
            }
            await websocket.send_json({
                "type": "WAITING_ROOM_STATUS",
                "status": "WAITING"
            })
            await self.broadcast(room_id, {
                "type": "WAITING_USERS_UPDATE",
                "waiting_users": list(ROOM_STORE[room_id]["waiting_room"].values())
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
            elif user_id in ROOM_STORE[room_id].get("waiting_room", {}):
                ROOM_STORE[room_id]["waiting_room"].pop(user_id)
                asyncio.create_task(self.broadcast(room_id, {
                    "type": "WAITING_USERS_UPDATE",
                    "waiting_users": list(ROOM_STORE[room_id]["waiting_room"].values())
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
    """Generate a context-aware AI response without exposing raw Markdown/MDX."""

    def clean_ai_response(text: str) -> str:
        """Convert common Markdown/MDX formatting into clean chat text."""
        if not text:
            return ""

        text = text.replace("```markdown", "").replace("```md", "")
        text = text.replace("```text", "").replace("```", "")

        # Remove heading markers while keeping the heading text.
        text = re.sub(r"^\s{0,3}#{1,6}\s+", "", text, flags=re.MULTILINE)

        # Convert Markdown bullets into readable Unicode bullets.
        text = re.sub(r"^\s*[-*+]\s+", "• ", text, flags=re.MULTILINE)

        # Remove bold/italic/strikethrough markers.
        text = re.sub(r"(\*\*|__)(.*?)\1", r"\2", text, flags=re.DOTALL)
        text = re.sub(r"(?<!\*)\*(?!\s)(.*?)(?<!\s)\*(?!\*)", r"\1", text)
        text = re.sub(r"(?<!_)_(?!\s)(.*?)(?<!\s)_(?!_)", r"\1", text)
        text = re.sub(r"~~(.*?)~~", r"\1", text, flags=re.DOTALL)

        # Convert Markdown inline code to plain text.
        text = re.sub(r"`([^`]+)`", r"\1", text)

        # Remove accidental HTML/MDX tags while preserving their text content.
        text = re.sub(r"</?(?:[A-Za-z][^>]*)>", "", text)

        # Clean excessive whitespace without destroying paragraph structure.
        text = re.sub(r"[ \t]+\n", "\n", text)
        text = re.sub(r"\n{3,}", "\n\n", text)

        return text.strip()

    # Format tool outputs if any were executed.
    tool_outputs_context = ""
    if tool_cards:
        tool_outputs_context = "\n--- EXECUTED OPERATIONAL TOOLS & REAL-TIME DATA ---\n"
        for tc in tool_cards:
            tool_outputs_context += f"[{tc['header']} ({tc['badge']})]\n"
            for k, v in tc.get("details", {}).items():
                tool_outputs_context += f"- {k}: {v}\n"
            tool_outputs_context += f"Summary: {tc['summary']}\n\n"

    try:
        from core.config import settings
        from google import genai

        client = None
        if settings.google_api_key:
            client = genai.Client(api_key=settings.google_api_key)

        if client:
            prompt = f"""
You are an expert AI operational assistant integrated into a live railway/logistics operations command workspace.

You collaborate with human operators who have different roles such as Admin, Engineers, Controllers, and Field Officers.

--- ROOM CHAT HISTORY & TRANSCRIPT ---
{transcript}

{tool_outputs_context}
--- CURRENT MESSAGE ---
Current Speaker: {user_name} ({role_label})
User Role ID: {user_role}
Message/Query: {query}

RESPONSE REQUIREMENTS:
1. Address the user's specific query directly and professionally.
2. Use the room conversation as context. Never assume context from another room.
3. If operational tools were executed above, synthesize their data into the response and reference specific values, recommendations, and implications.
4. Return clean, structured content that is easy for the chat UI to display.
5. IMPORTANT: Do NOT use Markdown or MDX syntax. Do not use **bold**, ## headings, ### headings, Markdown tables, backticks, code fences, or Markdown bullet syntax.
6. Use simple semantic sections with plain-text headings followed by normal paragraphs or Unicode bullet points when a list is necessary.
7. For maintenance/block planning, reference specific block slots, departments, tasks, conflicts, constraints, and downtime savings.
8. For failure analysis, include the failure, severity, evidence, probable cause, impact, and recommended action when relevant.
9. For logistics/NER contexts, reference specific routes, risk percentages, vehicle/convoy details, delays, and recommended actions when relevant.
10. Be concise, authoritative, collaborative, and actionable. Maximum 4 short sections unless more detail is genuinely necessary.
"""

            resp = await client.aio.models.generate_content(
                model=settings.primary_model_name or "gemini-2.5-flash",
                contents=prompt
            )

            if resp and resp.text:
                return clean_ai_response(resp.text)

    except Exception as e:
        logger.warning(
            f"Google GenAI call failed or key absent ({e}), using fallback engine."
        )

    # High-Fidelity Fallback AI response generator.
    q_lower = query.lower()

    # If any tools were run, synthesize their results in the response.
    if tool_cards:
        tc = tool_cards[0]
        t_id = tc.get("tool_id")

        if t_id == "ner-status":
            return clean_ai_response(
                "Regional Connectivity Status\n\n"
                "NH-10 (Siliguri-Gangtok) is currently blocked due to the active landslide at Likhu Bhir. "
                "NH-54 and Bogibeel Bridge access are operational, while NH-2 toward Imphal has restricted single-lane movement.\n\n"
                "Next Action\n"
                "Query @ner-alternate-routes to identify a suitable bypass for the NH-10 blockage."
            )

        elif t_id == "ner-predict-disruption":
            return clean_ai_response(
                "Disruption Risk Prediction\n\n"
                "NH-10 Likhu Bhir has an 88% landslide risk over the next 24 hours because of forecast rainfall above 80 mm. "
                "The Barak river basin near Silchar has a 70% flood risk.\n\n"
                "Recommended Action\n"
                "Delay non-essential shipments on the affected corridors and evaluate alternate routes."
            )

        elif t_id == "ner-alternate-routes":
            return clean_ai_response(
                "Alternate Route Analysis\n\n"
                "Route A via Lava-Algarah-Melli is open and adds approximately 90 minutes, but it is restricted to light vehicles. "
                "Route B via Darjeeling is suitable for heavier cargo but currently has heavier congestion and an estimated 150-minute delay.\n\n"
                "Recommendation\n"
                "Use Route A for light utility vehicles and Route B for heavier cargo where required."
            )

        elif t_id == "ner-fleet-gps":
            return clean_ai_response(
                "Fleet GPS Status\n\n"
                "The critical medicine shipment AS-01-DD-4911 is at Sonapur and moving slowly because of weather conditions. "
                "Vehicle MZ-02-B-8839 carrying food grains is approaching Mamit and is operational.\n\n"
                "Recommended Action\n"
                "Coordinate with the Sonapur field team for the latest road conditions before continuing the medicine shipment."
            )

        elif t_id == "ner-field-report":
            return clean_ai_response(
                "Field Incident Report\n\n"
                "The geo-tagged field report confirms approximately 450 cubic meters of landslide debris at Likhu Bhir and a 12-meter roadway collapse. "
                "Excavators have been deployed.\n\n"
                "Operational Impact\n"
                "Emergency routing plans should account for the active blockage until clearance is confirmed."
            )

        elif t_id == "rail-integrate-defects":
            return clean_ai_response(
                "Integrated Maintenance & Defect Status\n\n"
                "Three concurrent defects were identified near Tundla: overdue USFD testing at KM-142.3, Point 11A joint wear, and OHE contact wire wear. "
                "The data was correlated across TMS, SMMS, and TDMS.\n\n"
                "Next Action\n"
                "Run @rail-criticality-matrix to prioritize the maintenance activities."
            )

        elif t_id == "rail-criticality-matrix":
            return clean_ai_response(
                "Maintenance Criticality Assessment\n\n"
                "Priority 1: TMS USFD track flaw at KM-142.3 — critical safety risk.\n"
                "Priority 2: SMMS Point 11A joint replacement — high operational risk.\n"
                "Priority 3: TDMS OHE contact wire wear — medium risk.\n\n"
                "Recommendation\n"
                "Schedule a coordinated block window to address the three maintenance activities together where corridor constraints permit."
            )

        elif t_id == "rail-block-schedule":
            return clean_ai_response(
                "Optimized Coordinated Block Schedule\n\n"
                "Recommended block: Sunday, 10:00–12:00.\n"
                "Engineering: Track flaw inspection and replacement at KM-142.3.\n"
                "Signalling: Point 11A joint overhaul and signal testing.\n"
                "Traction: OHE contact wire adjustment and tensioning.\n\n"
                "Efficiency Gain\n"
                "The coordinated plan saves approximately 240 minutes of total track disconnection downtime compared with separate blocks."
            )

        else:
            details = "\n".join(
                f"• {k}: {v}"
                for k, v in tc.get("details", {}).items()
            )
            return clean_ai_response(
                f"{tc['header']}\n\n"
                f"Key Details\n"
                f"{details}\n\n"
                f"AI Recommendation\n"
                f"{tc['summary']}"
            )

    # General queries.
    if "summarize" in q_lower or "summary" in q_lower:
        return clean_ai_response(
            "Chat Summary\n\n"
            "This collaborative workspace is managing operational incidents and logistics planning. "
            "Members are coordinating using integrated tools.\n\n"
            "Available Tools\n"
            "Use @ner-status, @rail-integrate-defects, @rail-block-schedule, or another available agent for operational analysis."
        )

    return clean_ai_response(
        f"Collaborative Assistant\n\n"
        f"Hello {user_name}. I can help coordinate this workspace using the room context and available operational agents.\n\n"
        "Available Actions\n"
        "Use tool mentions such as @ner-status or @rail-block-schedule to fetch operational data, analyze failures, optimize maintenance schedules, and plan routing."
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
    # Determine response_type from tool cards for frontend rendering
    response_type = "conversational"
    if executed_tool_cards:
        first_tool_id = executed_tool_cards[0].get("tool_id", "")
        tool_def = BACKEND_TOOL_REGISTRY.get(first_tool_id, {})
        response_type = tool_def.get("response_type", "conversational")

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
        "tool_cards": executed_tool_cards,
        "response_type": response_type
    }

    room["messages"].append(new_msg)

    # Broadcast AI Message to all participants
    await ws_manager.broadcast(room_id, {
        "type": "NEW_MESSAGE",
        "message": new_msg,
        "incident_status": room.get("status", "ACTIVE")
    })