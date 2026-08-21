"""Creates and seeds mock_railway.db with the Agra-Prayagraj FIBA incident from the blueprint."""
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "mock_railway.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS kavach_events (
    train_id TEXT, coach TEXT, fault_type TEXT,
    bp_pressure_kg_cm2 REAL, location_km_from_agra REAL, timestamp TEXT
);
CREATE TABLE IF NOT EXISTS lhb_manual (
    oem TEXT, fault_type TEXT, steps TEXT
);
CREATE TABLE IF NOT EXISTS coa_traffic (
    section TEXT, speed_restriction_kmh INTEGER, eta_delay_min REAL
);
CREATE TABLE IF NOT EXISTS crew_duty (
    pilot_id TEXT, sign_on_time TEXT, hoer_limit_hrs REAL
);
CREATE TABLE IF NOT EXISTS cmm_coach_history (
    coach_id TEXT, defect_log TEXT, oem TEXT, parts_needed TEXT
);
"""

SEED_ROWS = {
    "kavach_events": [
        ("12345", "Coach 5", "FIBA_actuation", 0.9, 50, "2026-08-21T10:00:00Z"),
    ],
    "lhb_manual": [
        (
            "Faiveley",
            "FIBA_actuation",
            "1. Close BP Cut-Off Cock on branch pipeline. "
            "2. Close Air Suspension Isolating Cock for affected bogie. "
            "3. Push left and right buttons gently to reset. "
            "4. Confirm indicators turn green.",
        ),
    ],
    "coa_traffic": [
        ("Agra-Prayagraj", 60, 22.5),
    ],
    "crew_duty": [
        ("LP-2291", "2026-08-21T02:15:00Z", 10),
    ],
    "cmm_coach_history": [
        ("NCR-231514-Coach5", "Prior grease-oozing report, 2026-05-14", "Faiveley", "Secondary air spring (Faiveley)"),
    ],
}


def seed() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.executescript(SCHEMA)
    for table, rows in SEED_ROWS.items():
        conn.execute(f"DELETE FROM {table}")
        placeholders = ",".join("?" * len(rows[0]))
        conn.executemany(f"INSERT INTO {table} VALUES ({placeholders})", rows)
    conn.commit()
    conn.close()
    print(f"Seeded {DB_PATH}")


if __name__ == "__main__":
    seed()
