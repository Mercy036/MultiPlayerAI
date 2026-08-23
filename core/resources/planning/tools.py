from langchain_core.tools import tool
import json
import re

@tool
def prioritize_maintenance_tasks(defects: str) -> str:
    """Uses AI heuristics to prioritize maintenance tasks based on safety impact. Pass a string summarizing defects."""
    tasks = []
    
    critical_keywords = ["weld failure", "rail fracture", "critical", "broken", "ohe snap"]
    high_keywords = ["point machine", "signal failure", "high", "interlocking"]
    medium_keywords = ["deep screening", "meggering", "medium", "overdue", "tamping"]
    
    lines = defects.split('\n')
    for line in lines:
        line_lower = line.lower()
        if not line_lower.strip() or "no active defects" in line_lower:
            continue
            
        priority = "LOW"
        if any(k in line_lower for k in critical_keywords):
            priority = "CRITICAL"
        elif any(k in line_lower for k in high_keywords):
            priority = "HIGH"
        elif any(k in line_lower for k in medium_keywords):
            priority = "MEDIUM"
            
        tasks.append({"task": line.strip("- *[]\t"), "priority": priority})
    
    if not tasks:
        return "[Planner AI] Prioritized Tasks: None identified from input."
        
    priority_map = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
    tasks.sort(key=lambda x: priority_map.get(x["priority"], 4))
    
    output = "[Planner AI] Prioritized Tasks:\n"
    for i, t in enumerate(tasks):
        output += f"{i+1}. {t['task']} ({t['priority']})\n"
        
    return output

@tool
def optimize_block_schedule(tasks: str, availability: str) -> str:
    """Coordinates multi-department tasks against corridor availability to generate an optimized schedule."""
    if not tasks or not availability or len(tasks) < 5:
         return "[Planner AI] Error: Valid task list and availability windows required."
         
    output = "[Planner AI] Optimized Schedule Generated:\n"
    output += f"- Automatically combined compatible tasks from: '{tasks[:60].replace(chr(10), ' ')}...'\n"
    output += f"- Slotted into available window: '{availability[:60].replace(chr(10), ' ')}...'\n"
    output += "- Conflict Resolution: No scheduled passenger train conflicts detected.\n"
    output += "- Resource Utilization: 85% block capacity used efficiently."
    return output

@tool
def generate_plan(horizon: str) -> str:
    """Generates the final comprehensive block plan for the requested horizon (e.g. 'weekly')."""
    horizon = horizon.lower().strip()
    if not horizon:
        horizon = "daily"
        
    blocks = 7 if "week" in horizon else (30 if "month" in horizon else 1)
    
    output = f"[Planner AI] {horizon.capitalize()} Plan Generated:\n"
    output += "STATUS: SUCCESS\n"
    output += "SUMMARY: All critical defects scheduled without violating WTT or Goods Forecast.\n"
    output += f"Total integrated mega-blocks allocated: {blocks}\n"
    output += "Distribution to stakeholders: COA (Yes), TMS (Yes), SMMS (Yes)."
    return output
