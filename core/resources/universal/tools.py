from langchain_core.tools import tool

@tool
def get_kavach_telemetry(train_id: str) -> str:
    """Retrieves real-time SIL-4 certified data stream for a specific train."""
    return f"[Kavach] Telemetry for {train_id}: Speed 85kmph, Signal Aspect GREEN."

@tool
def query_lhb_manual(query: str) -> str:
    """Queries the digital knowledge base for LHB coach maintenance."""
    return f"[LHB Manual] Results for '{query}': FIBA actuation requires manual reset of the isolation cock."

@tool
def get_coa_status(train_id: str) -> str:
    """Retrieves the macro-level Control Office Application status for a train."""
    return f"[COA API] Train {train_id} running 15 minutes late at section Alpha."

@tool
def get_cms_crew_info(crew_id: str) -> str:
    """Retrieves biometric and scheduling data for a crew member."""
    return f"[CMS API] Crew {crew_id}: Shift started 4 hours ago, breathalyzer passed."

@tool
def query_cmm_registry(coach_id: str) -> str:
    """Retrieves digital lifecycle registry for coaches."""
    return f"[CMM Registry] Coach {coach_id}: Last POH done 14 months ago, no critical faults pending."

@tool
def get_rtis_tracking(train_id: str) -> str:
    """Retrieves macro-level GPS tracking data."""
    return f"[RTIS] Train {train_id} GPS Coordinates: 28.6139 N, 77.2090 E"

TOOL_REGISTRY = {
    "get_kavach_telemetry": get_kavach_telemetry,
    "query_lhb_manual": query_lhb_manual,
    "get_coa_status": get_coa_status,
    "get_cms_crew_info": get_cms_crew_info,
    "query_cmm_registry": query_cmm_registry,
    "get_rtis_tracking": get_rtis_tracking
}

