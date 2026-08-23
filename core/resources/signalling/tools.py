import sqlite3
import os
from langchain_core.tools import tool

DB_PATH = os.path.join(os.path.dirname(__file__), "assets", "smms_mock.db")

@tool
def get_signal_failures(station: str) -> str:
    """Retrieves signal failures and related anomalies for a given station from SMMS."""
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT equipment, failure_type, severity, status FROM signal_failures WHERE station=?", (station,))
        results = c.fetchall()
        conn.close()
        
        if not results:
            return f"[SMMS API] No active signal failures found at {station}."
            
        output = f"[SMMS API] Failures at {station}:\n"
        for r in results:
            output += f"- {r[0]}: {r[1]} ({r[2]} severity) - Status: {r[3]}\n"
        return output
    except Exception as e:
        return f"[SMMS API] Error: {str(e)}"

@tool
def get_cable_testing_schedule() -> str:
    """Retrieves the cable meggering and testing schedule from SMMS."""
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT corridor, next_due_date FROM cable_testing")
        results = c.fetchall()
        conn.close()
        
        if not results:
            return "[SMMS API] No cable testing scheduled."
            
        output = "[SMMS API] Cable Testing Schedule:\n"
        for r in results:
            output += f"- Corridor {r[0]}: Due on {r[1]}\n"
        return output
    except Exception as e:
        return f"[SMMS API] Error: {str(e)}"

@tool
def get_interlocking_plans(station: str) -> str:
    """Retrieves interlocking plans and relay statuses for a station."""
    if "Alpha" in station:
        return f"[SMMS API] Interlocking at {station}: Route relay interlocking active, all primary routes clear."
    elif "Beta" in station:
        return f"[SMMS API] Interlocking at {station}: Solid State Interlocking (SSI) active. Minor anomaly on Route 4."
    else:
        return f"[SMMS API] Interlocking at {station}: Standard mechanical interlocking active. Clear."
