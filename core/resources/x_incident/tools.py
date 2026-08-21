from langchain_core.tools import tool

# Placeholder for tools specific to x_incident
@tool
def x_incident_dummy_tool(query: str) -> str:
    """A dummy tool for x_incident."""
    return f"Mock response for x_incident: {query}"

X_INCIDENT_RESOURCE_MAPPING = {
    # "agent_name": [x_incident_dummy_tool]
}
