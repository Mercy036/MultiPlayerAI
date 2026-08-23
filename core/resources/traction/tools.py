from langchain_core.tools import tool

@tool
def get_ohe_defects(section: str) -> str:
    """Retrieves Overhead Equipment (OHE) defects from TDMS."""
    return f"[TDMS API] OHE Defects in {section}: Catenary wire tension anomaly at KM 146."

@tool
def get_power_block_requirements() -> str:
    """Retrieves active requests for power blocks to conduct maintenance."""
    return "[TDMS API] Power Block Request: 2-hour block required for insulator replacement at KM 145-148."

@tool
def get_substation_maintenance_logs() -> str:
    """Retrieves Traction Sub-Station (TSS) maintenance logs."""
    return "[TDMS API] TSS Logs: Main transformer oil filtration completed; auxiliary transformer requires inspection."
