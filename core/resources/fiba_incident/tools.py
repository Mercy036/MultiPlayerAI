from langchain_core.tools import tool

# Resource 1: Kavach BIU Telemetry Stream
@tool
def kavach_telemetry_tool(train_id: str) -> str:
    """Real-time SIL-4 certified data stream from the Brake Interface Unit. Provides exact GPS coordinates and pressure readings."""
    return f"Mock Kavach Telemetry for {train_id}: FIBA actuation suspected on Coach 5. GPS: 27.1767 N, 78.0081 E."

# Resource 2: LHB Maintenance Manual
@tool
def lhb_manual_tool(query: str) -> str:
    """A structured Knowledge Base containing LHB maintenance protocols, including FIBA isolation steps."""
    return f"Mock LHB Manual result for '{query}': Close BP Cut-Off Cock, close Air Suspension Isolating Cock, push reset buttons."

# Resource 3: COA (Control Office Application) API
@tool
def coa_api_tool(block_section: str) -> str:
    """The nerve center of train operations. View live block section status and manipulate train charting."""
    return f"Mock COA Data for {block_section}: Train restricted to 60 km/h. ETA delayed by 22.5 mins."

# Resource 4: CMS (Crew Management System) API
@tool
def cms_api_tool(crew_id: str) -> str:
    """Database for running staff. Tracks sign-on/sign-off times to enforce labor laws."""
    return f"Mock CMS Data for {crew_id}: Crew approaching 10-hour HOER continuous limit due to delay."

# Resource 5: CMM (Coaching Maintenance Management System)
@tool
def cmm_api_tool(coach_id: str) -> str:
    """Comprehensive digital lifecycle registry for passenger coaches. Contains sick defect logs."""
    return f"Mock CMM Data for {coach_id}: Secondary air spring replacement required. Alert stores."

# Resource 6: RTIS (Real-Time Train Information System)
@tool
def rtis_api_tool(train_id: str) -> str:
    """Macro-level tracking system utilizing ISRO Mobile Satellite Services."""
    return f"Mock RTIS Data for {train_id}: Location confirmed independent of 5G-R network."

# Resource Mapping for Agents in the FIBA Incident use-case
FIBA_RESOURCE_MAPPING = {
    "loco_agent": [kavach_telemetry_tool, lhb_manual_tool],
    "control_agent": [coa_api_tool, cms_api_tool, rtis_api_tool],
    "maintenance_agent": [lhb_manual_tool, cmm_api_tool],
    "decision_agent": [coa_api_tool, cmm_api_tool]
}
