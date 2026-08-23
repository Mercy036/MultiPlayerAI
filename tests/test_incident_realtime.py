"""
Real-time incident response, tool mentions, and handover tests for TrustMeBro.
"""
import pytest
from fastapi.testclient import TestClient
from api.main import app

client = TestClient(app)

def test_get_active_incident():
    response = client.get("/api/v1/incidents/active")
    assert response.status_code == 200
    data = response.json()
    assert data["incident_id"] == "INC-9924-A"
    assert "FIBA Failure" in data["title"]
    assert len(data["tasks"]) >= 3
    assert len(data["recommendations"]) >= 2

def test_post_incident_message():
    payload = {
        "user_id": "sc_001",
        "user_name": "Vikas Sharma",
        "user_role": "section_controller",
        "role_label": "Control Room Operator",
        "content": "What is the likely cause and what should we do?"
    }
    response = client.post("/api/v1/incidents/INC-9924-A/messages", json=payload)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["status"] == "Message accepted"
    assert res_data["message"]["sender_name"] == "Vikas Sharma"

def test_post_incident_message_with_tool_mentions():
    payload = {
        "user_id": "lp_001",
        "user_name": "Rajesh Kumar (LP)",
        "user_role": "loco_pilot",
        "role_label": "Loco Pilot",
        "content": "Querying live train status and LHB protocols",
        "tool_mentions": [
            {"id": "train-status", "command": "@train-status"},
            {"id": "lhb-manual", "command": "@lhb-manual"}
        ]
    }
    response = client.post("/api/v1/incidents/INC-9924-A/messages", json=payload)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["status"] == "Message accepted"
    assert len(res_data["message"]["tool_mentions"]) == 2

def test_execute_recommendation():
    response = client.post("/api/v1/incidents/INC-9924-A/recommendations/rec-1/execute")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "Executed"
    rec1 = next(r for r in data["recommendations"] if r["id"] == "rec-1")
    assert rec1["status"] == "EXECUTED"

def test_incident_handover():
    handover_payload = {
        "from_shift": "Shift A (10:00 - 14:00 IST)",
        "to_shift": "Shift B (14:00 - 18:00 IST)",
        "from_user": "Vikas Sharma (CRO)",
        "to_user": "Amitabh Sen (Incoming CRO)",
        "notes": "Coach C-5 isolated. Keep monitoring brake pipe recharge."
    }
    response = client.post("/api/v1/incidents/INC-9924-A/handover", json=handover_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "Handover successful"
    assert "dossier" in data
    assert data["dossier"]["to_shift"] == "Shift B (14:00 - 18:00 IST)"
    assert len(data["dossier"]["pending_critical_tasks"]) > 0

def test_incident_audit_log():
    response = client.get("/api/v1/incidents/INC-9924-A/audit-log")
    assert response.status_code == 200
    data = response.json()
    assert data["incident_id"] == "INC-9924-A"
    assert len(data["audit_events"]) > 0
