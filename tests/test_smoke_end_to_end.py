"""End-to-end smoke test: run the real graph with a stub LLM, no API key needed."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.access_graph import AccessGraph
from src.graph import build_graph
from src.memory import CollaborativeMemory
from src.seed_db import seed


def stub_llm(system_prompt: str, user_prompt: str) -> str:
    return f"[stub response]\nsystem={system_prompt[:40]}...\nquery snippet={user_prompt[:60]}..."


def test_loco_pilot_only_reaches_loco_agent():
    seed()
    graph_cfg = AccessGraph.from_json(Path(__file__).resolve().parent.parent / "config" / "access_graph.json")
    memory = CollaborativeMemory()
    app = build_graph(graph_cfg, memory, stub_llm)

    result = app.invoke({
        "user": "loco_pilot",
        "query": "Confirmed FIBA actuation on Coach 5. Unit is Faiveley make. Provide reset instructions.",
        "responses": {},
        "agents_invoked": [],
    })

    assert result["agents_invoked"] == ["loco_agent"]
    assert "loco_agent" in result["responses"]
    assert result["final_response"]


def test_strategy_director_reaches_all_agents():
    seed()
    graph_cfg = AccessGraph.from_json(Path(__file__).resolve().parent.parent / "config" / "access_graph.json")
    memory = CollaborativeMemory()
    app = build_graph(graph_cfg, memory, stub_llm)

    result = app.invoke({
        "user": "strategy_director",
        "query": "Provide a synthesis of today's major network disruptions.",
        "responses": {},
        "agents_invoked": [],
    })

    assert set(result["agents_invoked"]) == {"loco_agent", "control_agent", "maintenance_agent", "decision_agent"}


def test_private_memory_not_visible_to_other_users():
    graph_cfg = AccessGraph.from_json(Path(__file__).resolve().parent.parent / "config" / "access_graph.json")
    memory = CollaborativeMemory()
    memory.write_private(content="secret bogie isolation detail", user="loco_pilot",
                          agent="loco_agent", resources={"lhb_manual"})

    visible_to_owner = memory.read(user="loco_pilot", agent="loco_agent", graph=graph_cfg)
    assert len(visible_to_owner) == 1

    # section_controller can't invoke loco_agent at all -> sees nothing from it
    visible_to_other = memory.read(user="section_controller", agent="control_agent", graph=graph_cfg)
    assert len(visible_to_other) == 0


if __name__ == "__main__":
    test_loco_pilot_only_reaches_loco_agent()
    test_strategy_director_reaches_all_agents()
    test_private_memory_not_visible_to_other_users()
    print("All smoke tests passed.")
