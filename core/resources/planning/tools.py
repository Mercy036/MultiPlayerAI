from langchain_core.tools import tool
import json

@tool
def prioritize_maintenance_tasks(defects: str) -> str:
    """Uses AI heuristics to prioritize maintenance tasks based on safety impact. Pass a string summarizing defects."""
    return f"[Planner AI] Prioritized Tasks: 1. Weld failure (CRITICAL), 2. Point machine failure (HIGH), 3. Deep screening (MEDIUM)."

@tool
def optimize_block_schedule(tasks: str, availability: str) -> str:
    """Coordinates multi-department tasks against corridor availability to generate an optimized schedule."""
    return f"[Planner AI] Optimized Schedule: Combined OHE insulator replacement and Track deep screening during Tuesday 02:00-05:00 block."

@tool
def generate_plan(horizon: str) -> str:
    """Generates the final comprehensive block plan for the requested horizon (e.g. 'weekly')."""
    return f"[Planner AI] {horizon.capitalize()} Plan Generated: All critical defects scheduled without violating WTT or Goods Forecast."
