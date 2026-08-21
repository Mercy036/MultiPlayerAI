from langchain_core.tools import tool

# Placeholder for universal tools
@tool
def universal_dummy_tool(query: str) -> str:
    """A dummy universal tool."""
    return f"Mock response for universal tool: {query}"

UNIVERSAL_RESOURCE_MAPPING = {
    # "agent_name": [universal_dummy_tool]
}
