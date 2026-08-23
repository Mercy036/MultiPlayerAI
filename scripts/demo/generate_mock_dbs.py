import sqlite3
import csv
import os
from pathlib import Path
from datetime import datetime, timedelta

def get_asset_path(department: str, filename: str) -> str:
    base_dir = Path(__file__).parent.parent.parent / "core" / "resources" / department / "assets"
    os.makedirs(base_dir, exist_ok=True)
    return str(base_dir / filename)

def generate_tms():
    db_path = get_asset_path("engineering", "tms_mock.db")
    if os.path.exists(db_path): os.remove(db_path)
    
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    
    c.execute('''CREATE TABLE track_defects
                 (id INTEGER PRIMARY KEY, section TEXT, km_post TEXT, defect_type TEXT, severity TEXT, reported_date TEXT, status TEXT)''')
    
    defects = [
        ("Alpha-Beta", "KM 142/3", "Weld Failure", "CRITICAL", "2024-05-10", "Pending"),
        ("Alpha-Beta", "KM 145/1", "Minor Gauge Variation", "LOW", "2024-05-08", "Pending"),
        ("Gamma-Delta", "KM 210/5", "Rail Fracture", "CRITICAL", "2024-05-11", "Under Repair"),
        ("Gamma-Delta", "KM 212/8", "Ballast Deficiency", "MEDIUM", "2024-05-01", "Pending"),
        ("Beta-Gamma", "KM 180/0", "Loose Fastenings", "LOW", "2024-05-09", "Pending")
    ]
    c.executemany("INSERT INTO track_defects (section, km_post, defect_type, severity, reported_date, status) VALUES (?,?,?,?,?,?)", defects)
    
    c.execute('''CREATE TABLE maintenance_schedule
                 (id INTEGER PRIMARY KEY, section TEXT, task TEXT, due_date TEXT, status TEXT)''')
    
    schedules = [
        ("Alpha-Beta", "Deep Screening (BCM)", "2024-05-15", "Scheduled"),
        ("Alpha-Beta", "Tie Tamping", "2024-05-18", "Scheduled"),
        ("Gamma-Delta", "Rail Renewal", "2024-05-20", "Pending"),
        ("Beta-Gamma", "Ultrasonic Flaw Detection (USFD)", "2024-05-12", "Overdue")
    ]
    c.executemany("INSERT INTO maintenance_schedule (section, task, due_date, status) VALUES (?,?,?,?)", schedules)
    
    conn.commit()
    conn.close()
    print(f"Generated {db_path}")

def generate_smms():
    db_path = get_asset_path("signalling", "smms_mock.db")
    if os.path.exists(db_path): os.remove(db_path)
    
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    
    c.execute('''CREATE TABLE signal_failures
                 (id INTEGER PRIMARY KEY, station TEXT, equipment TEXT, failure_type TEXT, severity TEXT, reported_date TEXT, status TEXT)''')
    
    failures = [
        ("Station Alpha", "Point Machine 101", "Intermittent Operation", "HIGH", "2024-05-10", "Pending"),
        ("Station Beta", "Track Circuit 4T", "Dropping Intermittently", "CRITICAL", "2024-05-11", "Pending"),
        ("Station Gamma", "Home Signal", "Red Lamp Fused", "CRITICAL", "2024-05-12", "Under Repair"),
        ("Station Delta", "Axle Counter", "Communication Error", "MEDIUM", "2024-05-09", "Pending")
    ]
    c.executemany("INSERT INTO signal_failures (station, equipment, failure_type, severity, reported_date, status) VALUES (?,?,?,?,?,?)", failures)
    
    c.execute('''CREATE TABLE cable_testing
                 (id INTEGER PRIMARY KEY, corridor TEXT, last_tested_date TEXT, next_due_date TEXT)''')
    
    testing = [
        ("Alpha-Beta", "2023-05-10", "2024-05-10"),
        ("Beta-Gamma", "2023-08-15", "2024-08-15"),
        ("Gamma-Delta", "2023-01-20", "2024-01-20") # Overdue
    ]
    c.executemany("INSERT INTO cable_testing (corridor, last_tested_date, next_due_date) VALUES (?,?,?)", testing)
    
    conn.commit()
    conn.close()
    print(f"Generated {db_path}")

def generate_tdms():
    db_path = get_asset_path("traction", "tdms_mock.db")
    if os.path.exists(db_path): os.remove(db_path)
    
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    
    c.execute('''CREATE TABLE ohe_defects
                 (id INTEGER PRIMARY KEY, section TEXT, km_post TEXT, defect_type TEXT, severity TEXT, status TEXT)''')
    
    defects = [
        ("Alpha-Beta", "KM 146/2", "Catenary Wire Tension Low", "HIGH", "Pending"),
        ("Alpha-Beta", "KM 148/5", "Broken Dropper", "MEDIUM", "Pending"),
        ("Beta-Gamma", "KM 185/1", "Pantograph Flash Marks", "CRITICAL", "Pending"),
        ("Gamma-Delta", "KM 205/9", "Insulator Flashover", "CRITICAL", "Under Repair")
    ]
    c.executemany("INSERT INTO ohe_defects (section, km_post, defect_type, severity, status) VALUES (?,?,?,?,?)", defects)
    
    c.execute('''CREATE TABLE power_blocks
                 (id INTEGER PRIMARY KEY, section TEXT, requested_duration_hrs INTEGER, reason TEXT, status TEXT)''')
    
    blocks = [
        ("Alpha-Beta", 2, "Insulator Replacement", "Requested"),
        ("Beta-Gamma", 3, "Annual Maintenance Contract (AMC)", "Approved"),
        ("Gamma-Delta", 4, "Wiring Adjustment", "Requested")
    ]
    c.executemany("INSERT INTO power_blocks (section, requested_duration_hrs, reason, status) VALUES (?,?,?,?)", blocks)
    
    conn.commit()
    conn.close()
    print(f"Generated {db_path}")

def generate_coa_csv():
    csv_path = get_asset_path("control_office", "working_timetable.csv")
    
    data = [
        ["train_no", "train_type", "corridor", "departure_time", "arrival_time", "days_of_run"],
        ["12001", "Express", "Alpha-Beta", "06:00", "08:30", "Daily"],
        ["12002", "Express", "Alpha-Beta", "09:00", "11:30", "Daily"],
        ["54001", "Passenger", "Alpha-Beta", "07:30", "10:45", "Daily"],
        ["54002", "Passenger", "Alpha-Beta", "12:00", "15:15", "Daily"],
        ["12345", "Superfast", "Beta-Gamma", "14:00", "18:00", "Mon,Wed,Fri"],
        ["80001", "Freight", "Alpha-Beta", "23:00", "03:00", "Daily"],
        ["80002", "Freight", "Alpha-Beta", "02:00", "06:00", "Daily"],
        ["80003", "Freight", "Gamma-Delta", "01:00", "05:00", "Tue,Thu,Sat"]
    ]
    
    with open(csv_path, 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerows(data)
    print(f"Generated {csv_path}")

if __name__ == "__main__":
    print("Generating Mock Databases for Demonstration...")
    generate_tms()
    generate_smms()
    generate_tdms()
    generate_coa_csv()
    print("Generation Complete.")
