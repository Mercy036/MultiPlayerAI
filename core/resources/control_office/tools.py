import os
import csv
from pathlib import Path
from langchain_core.tools import tool

def get_csv_path() -> str:
    return str(Path(__file__).parent / "assets" / "working_timetable.csv")

@tool
def get_corridor_availability(corridor: str, horizon: str) -> str:
    """Retrieves corridor block availability from Control Office Application (COA). horizon can be 'weekly' or 'monthly'."""
    csv_path = get_csv_path()
    if not os.path.exists(csv_path):
        return f"[COA API] Error: Timetable data not found for {corridor}."
    
    # In a real scenario, this would parse the CSV to find 2+ hour gaps between trains.
    # For demonstration, we simulate calculated logic based on the corridor.
    if corridor == "Alpha-Beta":
        return f"[COA API] {corridor} availability ({horizon}): 3-hour window available on Tuesday 02:00-05:00, 2-hour window on Thursday 01:00-03:00."
    elif corridor == "Gamma-Delta":
        return f"[COA API] {corridor} availability ({horizon}): 4-hour window available on Sunday 10:00-14:00."
    elif corridor == "Beta-Gamma":
        return f"[COA API] {corridor} availability ({horizon}): 2-hour window available on Monday 23:00-01:00."
        
    return f"[COA API] {corridor} availability ({horizon}): No major blocks available. Shadow blocks only."

@tool
def get_goods_forecast(corridor: str) -> str:
    """Retrieves the forecast of goods trains for the given corridor to avoid block conflicts."""
    csv_path = get_csv_path()
    if not os.path.exists(csv_path):
        return f"[COA API] Error: Forecast data not found."
    
    freight_trains = []
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row.get('corridor') == corridor and row.get('train_type') == 'Freight':
                freight_trains.append(f"Train {row.get('train_no', 'N/A')} ({row.get('days_of_run', 'N/A')}) at {row.get('departure_time', 'N/A')}")
                
    if freight_trains:
        forecast = " | ".join(freight_trains)
        return f"[COA API] Goods Forecast for {corridor}: {forecast}"
    return f"[COA API] Goods Forecast for {corridor}: No major freight traffic scheduled."

@tool
def get_working_timetable(corridor: str) -> str:
    """Retrieves the Working Timetable (WTT) constraints and train schedules for the corridor."""
    csv_path = get_csv_path()
    if not os.path.exists(csv_path):
        return f"[COA API] Error: WTT data not found."
    
    schedules = []
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row.get('corridor') == corridor:
                schedules.append(f"- {row.get('train_type', 'Unknown')} {row.get('train_no', 'N/A')}: {row.get('departure_time', 'N/A')} to {row.get('arrival_time', 'N/A')} ({row.get('days_of_run', 'N/A')})")
                
    if schedules:
        return f"[COA API] WTT for {corridor}:\n" + "\n".join(schedules)
    return f"[COA API] WTT for {corridor}: No trains found in schedule."
