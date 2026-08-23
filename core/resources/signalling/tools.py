from langchain_core.tools import tool

@tool
def get_signal_failures(section: str) -> str:
    """Retrieves signal failures and related anomalies for a given section from SMMS."""
    return f"[SMMS API] Failures in {section}: Intermittent point machine failure at Station B."

@tool
def get_cable_testing_schedule() -> str:
    """Retrieves the cable meggering and testing schedule from SMMS."""
    return "[SMMS API] Schedule: Cable meggering due next week for Alpha-Beta corridor block."

@tool
def get_interlocking_plans(station: str) -> str:
    """Retrieves interlocking plans and relay statuses for a station."""
    return f"[SMMS API] Interlocking at {station}: Route relay interlocking active, all primary routes clear."
