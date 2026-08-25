import sqlite3
import os
from langchain_core.tools import tool

DB_PATH = os.path.join(os.path.dirname(__file__), "assets", "tms_mock.db")

@tool
def get_track_defects(section: str) -> str:
    """Retrieves track defects (e.g. rail fractures, weld failures) for a given section from TMS."""
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT km_post, defect_type, severity, status FROM track_defects WHERE section=?", (section,))
        results = c.fetchall()
        conn.close()
        if not results:
            return f"[TMS API] No active defects found in section {section}."
        
        output = f"[TMS API] Defects in {section}:\n"
        for r in results:
            output += f"- {r[1]} at {r[0]} (Severity: {r[2]}) - Status: {r[3]}\n"
        return output
    except Exception as e:
        return f"[TMS API] Error retrieving defects: {str(e)}"

@tool
def get_overdue_track_maintenance() -> str:
    """Retrieves overdue track maintenance tasks (e.g., deep screening) from TMS."""
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT section, task, due_date FROM maintenance_schedule WHERE status IN ('Pending', 'Scheduled')")
        results = c.fetchall()
        conn.close()
        if not results:
            return "[TMS API] No overdue maintenance tasks found."
        
        output = "[TMS API] Overdue Maintenance:\n"
        for r in results:
            output += f"- {r[1]} in section {r[0]}, due on {r[2]}\n"
        return output
    except Exception as e:
        return f"[TMS API] Error retrieving maintenance: {str(e)}"

@tool
def get_track_layout(section: str) -> str:
    """Retrieves the physical track layout and engineering restrictions for a section."""
    if "Alpha" in section:
        return f"[TMS API] Layout for {section}: Double line, max speed 130kmph, temporary speed restriction of 50kmph at KM 147."
    elif "Gamma" in section:
        return f"[TMS API] Layout for {section}: Single line, max speed 100kmph, no active engineering restrictions."
    else:
        return f"[TMS API] Layout for {section}: Standard broad gauge, max speed 110kmph."
