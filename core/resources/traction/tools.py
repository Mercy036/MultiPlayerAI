import sqlite3
import os
from langchain_core.tools import tool

DB_PATH = os.path.join(os.path.dirname(__file__), "assets", "tdms_mock.db")

@tool
def get_ohe_defects(section: str) -> str:
    """Retrieves Overhead Equipment (OHE) defects from TDMS."""
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT km_post, defect_type, severity, status FROM ohe_defects WHERE section=?", (section,))
        results = c.fetchall()
        conn.close()
        
        if not results:
            return f"[TDMS API] No active OHE defects found in {section}."
            
        output = f"[TDMS API] OHE Defects in {section}:\n"
        for r in results:
            output += f"- {r[1]} at {r[0]} ({r[2]} severity) - Status: {r[3]}\n"
        return output
    except Exception as e:
        return f"[TDMS API] Error: {str(e)}"

@tool
def get_power_block_requirements() -> str:
    """Retrieves active requests for power blocks to conduct maintenance."""
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT section, requested_duration_hrs, reason, status FROM power_blocks")
        results = c.fetchall()
        conn.close()
        
        if not results:
            return "[TDMS API] No active power block requests."
            
        output = "[TDMS API] Power Block Requests:\n"
        for r in results:
            output += f"- {r[0]}: {r[1]} hours for {r[2]} (Status: {r[3]})\n"
        return output
    except Exception as e:
        return f"[TDMS API] Error: {str(e)}"

@tool
def get_substation_maintenance_logs() -> str:
    """Retrieves Traction Sub-Station (TSS) maintenance logs."""
    return "[TDMS API] TSS Logs: Main transformer oil filtration completed; auxiliary transformer requires inspection."
