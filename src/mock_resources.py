"""
Mock external railway systems (Kavach BIU telemetry, LHB Manual, COA, CMS, CMM),
backed by SQLite — stands in for the real enterprise APIs described in the blueprint.

Run `python -m src.seed_db` once before using these.
"""
from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "mock_railway.db"


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def kavach_biu_latest_event(train_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM kavach_events WHERE train_id = ? ORDER BY timestamp DESC LIMIT 1",
            (train_id,),
        ).fetchone()
        return dict(row) if row else None


def lhb_manual_lookup(oem: str, fault_type: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM lhb_manual WHERE oem = ? AND fault_type = ?",
            (oem, fault_type),
        ).fetchone()
        return dict(row) if row else None


def coa_traffic_status(section: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM coa_traffic WHERE section = ?", (section,)).fetchone()
        return dict(row) if row else None


def cms_crew_duty(pilot_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM crew_duty WHERE pilot_id = ?", (pilot_id,)).fetchone()
        return dict(row) if row else None


def cmm_coach_history(coach_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM cmm_coach_history WHERE coach_id = ?", (coach_id,)
        ).fetchone()
        return dict(row) if row else None


# Maps a resource name in the access graph to its lookup function.
# NOTE: each function's real args (train_id, coach id, section, pilot_id) should come
# from the incident state at call time — see the TODO in src/graph.py.
RESOURCE_FUNCS = {
    "kavach_biu": kavach_biu_latest_event,
    "lhb_manual": lhb_manual_lookup,
    "coa_api": coa_traffic_status,
    "cms_api": cms_crew_duty,
    "cmm_db": cmm_coach_history,
}
