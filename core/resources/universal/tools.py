from langchain_core.tools import tool

from core.resources.engineering.tools import get_track_defects, get_overdue_track_maintenance, get_track_layout
from core.resources.signalling.tools import get_signal_failures, get_cable_testing_schedule, get_interlocking_plans
from core.resources.traction.tools import get_ohe_defects, get_power_block_requirements, get_substation_maintenance_logs
from core.resources.control_office.tools import get_corridor_availability, get_goods_forecast, get_working_timetable
from core.resources.planning.tools import prioritize_maintenance_tasks, optimize_block_schedule, generate_plan

@tool
def get_kavach_telemetry(train_id: str) -> str:
    """Retrieves real-time SIL-4 certified data stream for a specific train."""
    try:
        speed = 85 if int(str(train_id).replace("T","")) % 2 == 0 else 110
    except ValueError:
        speed = 85
    aspect = "GREEN" if speed > 100 else "YELLOW"
    return f"[Kavach] Telemetry for {train_id}: Speed {speed}kmph, Signal Aspect {aspect}."

@tool
def query_lhb_manual(query: str) -> str:
    """Queries the digital knowledge base for LHB coach maintenance."""
    query_lower = query.lower()
    if "fiba" in query_lower:
        return f"[LHB Manual] Results for '{query}': FIBA actuation requires manual reset of the isolation cock."
    elif "brake" in query_lower:
        return f"[LHB Manual] Results for '{query}': Check brake block thickness. Minimum permissible limit is 16mm."
    else:
        return f"[LHB Manual] Results for '{query}': Refer to chapter 3 of the LHB maintenance guidelines for standard procedures."

@tool
def get_coa_status(train_id: str) -> str:
    """Retrieves the macro-level Control Office Application status for a train."""
    try:
        delay = (int(str(train_id).replace("T","")) * 3) % 45
    except ValueError:
        delay = 15
    if delay == 0:
        return f"[COA API] Train {train_id} running right time at section Alpha."
    return f"[COA API] Train {train_id} running {delay} minutes late at section Alpha."

@tool
def get_cms_crew_info(crew_id: str) -> str:
    """Retrieves biometric and scheduling data for a crew member."""
    hours = (len(str(crew_id)) * 2) % 12
    hours = hours if hours > 0 else 4
    return f"[CMS API] Crew {crew_id}: Shift started {hours} hours ago, breathalyzer passed. Duty limit approaching in {12 - hours} hours."

@tool
def query_cmm_registry(coach_id: str) -> str:
    """Retrieves digital lifecycle registry for coaches."""
    months = (len(str(coach_id)) * 3) % 36
    return f"[CMM Registry] Coach {coach_id}: Last POH done {months} months ago, no critical faults pending."

@tool
def get_rtis_tracking(train_id: str) -> str:
    """Retrieves macro-level GPS tracking data."""
    try:
        val = int(str(train_id).replace("T","")) % 10
    except ValueError:
        val = 5
    lat = 28.6139 + val * 0.01
    lon = 77.2090 + val * 0.01
    return f"[RTIS] Train {train_id} GPS Coordinates: {lat:.4f} N, {lon:.4f} E"

TOOL_REGISTRY = {
    "get_kavach_telemetry": get_kavach_telemetry,
    "query_lhb_manual": query_lhb_manual,
    "get_coa_status": get_coa_status,
    "get_cms_crew_info": get_cms_crew_info,
    "query_cmm_registry": query_cmm_registry,
    "get_rtis_tracking": get_rtis_tracking,

    # Engineering / TMS
    "get_track_defects": get_track_defects,
    "get_overdue_track_maintenance": get_overdue_track_maintenance,
    "get_track_layout": get_track_layout,
    
    # Signalling / SMMS
    "get_signal_failures": get_signal_failures,
    "get_cable_testing_schedule": get_cable_testing_schedule,
    "get_interlocking_plans": get_interlocking_plans,
    
    # Traction / TDMS
    "get_ohe_defects": get_ohe_defects,
    "get_power_block_requirements": get_power_block_requirements,
    "get_substation_maintenance_logs": get_substation_maintenance_logs,
    
    # Control Office / COA
    "get_corridor_availability": get_corridor_availability,
    "get_goods_forecast": get_goods_forecast,
    "get_working_timetable": get_working_timetable,
    
    # Planning
    "prioritize_maintenance_tasks": prioritize_maintenance_tasks,
    "optimize_block_schedule": optimize_block_schedule,
    "generate_plan": generate_plan
}

