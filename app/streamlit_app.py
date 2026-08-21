"""
Minimal demo UI. Run with:  streamlit run app/streamlit_app.py

This is a stub — phase 4 of the build plan (memory-inspector panel, dynamic
grant/revoke button for the relief-pilot scenario) is intentionally not built yet.
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import streamlit as st

from src.access_graph import AccessGraph
from src.graph import build_graph
from src.memory import CollaborativeMemory
from src.seed_db import seed

CONFIG_PATH = Path(__file__).resolve().parent.parent / "config" / "access_graph.json"

st.set_page_config(page_title="IRCTC Incident Response — Demo", layout="wide")


@st.cache_resource
def init_backend():
    seed()
    graph_cfg = AccessGraph.from_json(CONFIG_PATH)
    memory = CollaborativeMemory()

    # TODO: swap this stub for a real Anthropic/OpenAI call, e.g.:
    #   from anthropic import Anthropic
    #   client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
    #   def llm_call(system_prompt, user_prompt):
    #       resp = client.messages.create(model="claude-sonnet-5", max_tokens=500,
    #           system=system_prompt, messages=[{"role": "user", "content": user_prompt}])
    #       return resp.content[0].text
    def llm_call(system_prompt: str, user_prompt: str) -> str:
        return f"(stub — wire up your LLM client)\n\n{user_prompt}"

    app = build_graph(graph_cfg, memory, llm_call)
    return app, memory


app, memory = init_backend()

st.title("Indian Railways — AI Incident Response (Demo)")

role = st.selectbox(
    "Acting as",
    ["loco_pilot", "train_manager", "section_controller", "station_master", "txr", "strategy_director"],
)
query = st.text_area("Query", "Confirmed FIBA actuation on Coach 5. Unit is Faiveley make. Provide reset instructions.")

if st.button("Submit"):
    result = app.invoke({"user": role, "query": query, "responses": {}, "agents_invoked": []})
    st.subheader("Routed to")
    st.write(result["agents_invoked"] or "(no authorized agent for this role)")
    st.subheader("Response")
    st.write(result["final_response"])

with st.expander("Raw memory fragments (debug)"):
    for f in memory.all():
        st.write(f"[{f.tier}] user={f.user} agent={f.agent} :: {f.content[:120]}")
