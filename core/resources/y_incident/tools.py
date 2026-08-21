from langchain_core.tools import tool

# Placeholder for tools specific to y_incident
@tool
def y_incident_dummy_tool(query: str) -> str:
    """A dummy tool for y_incident."""
    return f"Mock response for y_incident: {query}"

Y_INCIDENT_RESOURCE_MAPPING = {
    # "agent_name": [y_incident_dummy_tool]
}
