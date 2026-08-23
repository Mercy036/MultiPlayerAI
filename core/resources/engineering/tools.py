from langchain_core.tools import tool

@tool
def get_track_defects(section: str) -> str:
    """Retrieves track defects (e.g. rail fractures, weld failures) for a given section from TMS."""
    return f"[TMS API] Defects in {section}: 2 weld failures, 1 minor gauge variation detected."

@tool
def get_overdue_track_maintenance() -> str:
    """Retrieves overdue track maintenance tasks (e.g., deep screening) from TMS."""
    return "[TMS API] Overdue Maintenance: Deep screening pending at KM 145-150 for 2 months."

@tool
def get_track_layout(section: str) -> str:
    """Retrieves the physical track layout and engineering restrictions for a section."""
    return f"[TMS API] Layout for {section}: Double line, max speed 130kmph, temporary speed restriction of 50kmph at KM 147."
