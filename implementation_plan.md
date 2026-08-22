# Implementation Plan: Multiplayer AI Backend Consolidation

Fix all 18 issues from the [critical analysis](file:///C:/Users/anmol/.gemini/antigravity-ide/brain/6c5ee402-f90c-4e88-9473-db8cc4261d71/critical_analysis.md) while preserving the working `core/` + `api/` architecture and re-integrating the best ideas from the deleted `src/` module.

---

## Context & Root Cause

Git history (commit `7af755e`) shows the `src/` directory was deliberately deleted, but:
- Tests referencing it were never updated
- Agent names changed from `loco_agent`/`control_agent` → `diagnostics_agent`/`operations_agent` without propagating
- `config/access_graph.json` was also deleted, leaving the smoke tests orphaned

The deleted `src/` code was **mathematically superior** (proper `AccessGraph` dataclass, `frozen=True` fragments, explicit `read_policy`/`write_policy` functions). The current `core/` code is **operationally superior** (async DB, PGVector, Google GenAI embeddings, LangGraph ReAct agents). The plan merges both.

---

## User Review Required

> [!IMPORTANT]
> **Agent Naming Decision**: The deleted `src/` and `access_graph.json` used domain-specific names (`loco_agent`, `control_agent`, `maintenance_agent`, `decision_agent`). The current `core/agents.py` uses generic names (`diagnostics_agent`, `operations_agent`). The paper and IRCTC blueprint align with the domain-specific names. **I recommend reverting to the original names** — please confirm.
Ans. The naming convention should be appropriate for a prototype to show potential
> [!WARNING]
> **API Key Rotation**: The `.env` file contains live API keys committed to git. These should be rotated after we add `.env` to `.gitignore` (it's already listed but was committed before the rule was added). This is a manual step you'll need to do.

---

## Open Questions

> [!IMPORTANT]
> **Q1**: Should the `fiba_incident/`, `x_incident/`, `y_incident/` resource directories be kept for future incident-type-based routing, or should we consolidate everything into `universal/tools.py` for now?

These should remain the same for demonstration puposes





> [!IMPORTANT]
> **Q2**: The root [`main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/main.py) is a legacy FastAPI app that duplicates [`api/main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py). I recommend deleting it entirely. Confirm?

Confirm if it does not hinder any functionality or code. Recheck all of the files to know if the one you are selecting for deletion is being used or called or imported. Be professional, thorough and critical

> [!IMPORTANT]
> **Q3**: The deleted `src/` had a SQLite-based `seed_db.py` for mock railway data. Should we restore seeding logic against the current PostgreSQL schema, or is the DB pre-populated via the `/api/v1/graph/grant` endpoint in practice?
Do whatever is better for prototyping and demonstration
---

## Proposed Changes

### Phase 0 — Triage: Kill Dead Code & Fix Immediate Breakages

Estimated scope: ~30 min

---

#### [DELETE] [`main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/main.py)
- The root `main.py` imports non-existent symbols (`memory_manager`, `incident_response_graph`) and duplicates `api/main.py`. Remove entirely.

#### [MODIFY] [`requirements.txt`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/requirements.txt)
- Remove duplicate `fastapi` (line 12)
- Remove `sentence-transformers` (no longer used — embeddings are via Google GenAI)
- Add missing: `langchain`, `pydantic-settings`, `python-dotenv`
- Pin major versions for reproducibility

#### [MODIFY] [`.gitignore`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/.gitignore)
- Verify `.env` is listed (it is at line 55). Run `git rm --cached .env` to remove from tracking.

#### [MODIFY] [`.env`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/.env)
- After removing from git tracking, rotate all three API keys (Google, Groq, LangSmith).

---

### Phase 1 — Unify Naming & Restore Access Graph Architecture

Estimated scope: ~2 hours

Restores the canonical agent names from the deleted `src/access_graph.json` and makes G_AR database-backed.

---

#### [NEW] [`config/access_graph.json`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/config/access_graph.json)
- Restore from git history (`git show 7af755e^:config/access_graph.json`).
- Uses canonical names: `loco_agent`, `control_agent`, `maintenance_agent`, `decision_agent`.
- Serves as the **seed data** for populating `UserAgentGrant` and a new `AgentResourceGrant` table.

#### [MODIFY] [`core/models.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/models.py)

1. **Add temporal columns to `UserAgentGrant`**:
   ```python
   granted_at = Column(DateTime, default=datetime.utcnow)
   revoked_at = Column(DateTime, nullable=True)  # NULL = currently active
   ```
   This enables $G_{UA}(t)$ — time-evolving access.

2. **Add `AgentResourceGrant` model** for database-backed $G_{AR}(t)$:
   ```python
   class AgentResourceGrant(Base):
       __tablename__ = 'agent_resource_grants'
       id = Column(String, primary_key=True, default=...)
       agent_id = Column(String, index=True, nullable=False)
       resource_id = Column(String, nullable=False)  # tool name from TOOL_REGISTRY
       granted_at = Column(DateTime, default=datetime.utcnow)
       revoked_at = Column(DateTime, nullable=True)
   ```

3. **Fix `MemoryFragmentModel` provenance**:
   - Change `agent_id = Column(String, ...)` → `agent_ids = Column(JSON, nullable=False)` (list of contributing agents, matching the paper's $A_{contrib}(f) \subseteq A$)
   - Add `is_immutable = Column(Boolean, default=True)` constraint marker

#### [MODIFY] [`core/agents.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/agents.py)

1. **Rename agents** back to canonical names:
   - `diagnostics_agent` → `loco_agent`
   - `operations_agent` → `control_agent`
   - (keep `maintenance_agent`, `decision_agent` — already match)

2. **Load `AGENT_TOPOLOGY` from `access_graph.json`** instead of hardcoding:
   ```python
   def load_agent_topology() -> dict:
       config_path = Path(__file__).parent.parent / "config" / "access_graph.json"
       with open(config_path) as f:
           data = json.load(f)
       return {
           agent_id: {
               "system_prompt": prompt_registry.get_prompt(agent_id),
               "tools": agent_config["tools"]
           }
           for agent_id, agent_config in data["agents"].items()
       }
   AGENT_TOPOLOGY = load_agent_topology()
   ```

3. **Expose `G_AR_MAP`** for test compatibility:
   ```python
   G_AR_MAP = {
       agent_id: [TOOL_REGISTRY[t] for t in cfg["tools"] if t in TOOL_REGISTRY]
       for agent_id, cfg in AGENT_TOPOLOGY.items()
   }
   ```

#### [MODIFY] [`core/prompt_registry.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/prompt_registry.py)
- Update agent prompt keys to canonical names: `loco_agent`, `control_agent`, etc.
- Import the rich prompts from the deleted `src/agents/prompts.py` (recovered from git).

#### [NEW] [`core/seed.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/seed.py)
- Async seeding script that reads `access_graph.json` and populates:
  - `UserAgentGrant` rows from the `roles` section (mapping role names to user IDs)
  - `AgentResourceGrant` rows from the `agents` section
- Integrated into `api/main.py` lifespan or callable via CLI.

---

### Phase 2 — Memory Architecture Alignment with Paper

Estimated scope: ~3 hours

Fixes the memory system to properly implement Equation 3, the Fragmentor, and provenance immutability.

---

#### [MODIFY] [`core/schemas.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/schemas.py)
- Update `MemoryFragmentCreate`:
  ```python
  class MemoryFragmentCreate(BaseModel):
      content: str
      tier: MemoryTier
      user_id: str
      agent_ids: List[str]  # Was: agent_id: str — now list for A_contrib
      resources_used: List[str] = Field(default_factory=list)
  ```

#### [MODIFY] [`core/memory_service.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/memory_service.py)

1. **Fix `read_user_memory` — push resource filter to SQL**:
   Replace the Python-level `issubset` check with a PostgreSQL array containment operator:
   ```python
   # Instead of fetching top_k * 3 and filtering in Python:
   stmt = select(MemoryFragmentModel).filter(
       or_(
           MemoryFragmentModel.tier == MemoryTier.SHARED,
           and_(
               MemoryFragmentModel.tier == MemoryTier.PRIVATE,
               MemoryFragmentModel.user_id == user_id
           )
       ),
       MemoryFragmentModel.agent_id.in_(allowed_agents),
       # R(m) ⊆ R(a,t) — push to SQL via PostgreSQL array containment
       func.cast(MemoryFragmentModel.resources_used, ARRAY(String)).contained_by(
           func.cast(allowed_resources, ARRAY(String))
       )
   ).order_by(
       MemoryFragmentModel.embedding.cosine_distance(query_embedding)
   ).limit(top_k)
   ```
   This guarantees exactly `top_k` valid results regardless of data distribution.

2. **Fetch G_AR from database** instead of hardcoded `AGENT_TOPOLOGY`:
   ```python
   # Replace: allowed_resources = AGENT_TOPOLOGY.get(agent_id, {}).get("tools", [])
   result = await session.execute(
       select(AgentResourceGrant.resource_id).filter(
           AgentResourceGrant.agent_id == agent_id,
           AgentResourceGrant.revoked_at.is_(None)  # Only active grants
       )
   )
   allowed_resources = [row[0] for row in result.all()]
   ```

3. **Multi-agent provenance on write**:
   Update `write_user_memory` to accept `agent_ids: List[str]`.

#### [MODIFY] [`core/memory.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/memory.py)

1. **Fix single-agent attribution** (line 32):
   ```python
   # Before: agent_id = selected_agents[0] if selected_agents else "system"
   agent_ids = selected_agents if selected_agents else ["system"]
   ```

2. **Propagate `agent_ids` to both write calls**.

---

### Phase 3 — Pipeline & Graph Corrections

Estimated scope: ~2 hours

Unifies LLM client usage, adds Fragmentor node, fixes state initialization.

---

#### [MODIFY] [`core/graph.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/graph.py)

1. **Unify Coordinator LLM client**: Replace raw `genai.Client` usage with `primary_llm` from `agents.py`. Use LangChain's `with_structured_output()` instead of raw structured output:
   ```python
   from core.agents import primary_llm
   
   selection_llm = primary_llm.with_structured_output(AgentSelection)
   result = await selection_llm.ainvoke(prompt)
   ```
   This puts all LLM calls under one observability framework.

2. **Add Fragmentor node** between agent execution and Combinator:
   ```python
   async def fragmentor_node(state: GraphState) -> GraphState:
       """π_write: Extract and persist memory fragments from agent outputs."""
       from core.memory import process_and_store_memory
       try:
           await process_and_store_memory(state)
       except Exception as e:
           logging.error(f"Fragmentor failed: {e}")
           # TODO: Dead-letter queue for failed fragments
       return state
   ```
   Wire it: `[agents] → fragmentor → combinator → END`

3. **Fix graph variable export**: Rename `app` to `graph_engine` for clarity, or add an alias.

#### [MODIFY] [`core/state.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/state.py)
- Ensure `tools_used` has a proper default in state initialization (or make it `Optional`).

#### [MODIFY] [`api/main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py)

1. **Fix state initialization** — add `tools_used: []` to the initial state dict (line 31-40).
2. **Remove background task for memory** — now handled by the Fragmentor node inside the graph.
3. **Add auth middleware** on `/grant`, `/revoke`, `/transfer` endpoints (at minimum, API key validation).
4. **Add retry logic** for the memory write with exponential backoff.

---

### Phase 4 — Test Suite Rewrite

Estimated scope: ~2 hours

Every test file must be rewritten against the current symbols.

---

#### [MODIFY] [`tests/conftest.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/conftest.py)
- Replace `SentenceTransformer` mock with Google GenAI embedding mock:
  ```python
  @pytest.fixture(autouse=True)
  def mock_genai_embeddings():
      with patch("core.memory_service.VectorMemoryService.get_embedding", return_value=[0.0] * 768):
          yield
  ```

#### [MODIFY] [`tests/test_smoke_end_to_end.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_smoke_end_to_end.py)
- **Complete rewrite**. Remove all `from src.*` imports. Rewrite tests using:
  - The restored `config/access_graph.json` loaded into a Python dict
  - The `core.graph` compiled app with mocked LLM/DB
  - Direct `CollaborativeMemory`-style assertions against `memory_service`
- Port the 3 test cases (loco pilot routing, strategy director all-agents, private memory isolation) to use the `core/` module's API.

#### [MODIFY] [`tests/test_rbac.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_rbac.py)
- Replace `from core.agents import G_AR_MAP` with the newly exposed `G_AR_MAP`.
- Update agent names to canonical (`loco_agent`, `control_agent`).

#### [MODIFY] [`tests/test_pipeline.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_pipeline.py)
- Update agent name references: `loco_agent` not `diagnostics_agent`.
- Mock DB and LLM calls so tests run offline.

#### [MODIFY] [`tests/test_db.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_db.py)
- Replace `UserMemoryModel` → `MemoryFragmentModel`.
- Update `MemoryFragmentCreate` fields: remove `invoking_user`/`is_public`, use `user_id`/`tier`/`agent_ids`.
- Change embedding dimension assertion from 384 → 768.

#### [MODIFY] [`tests/test_schemas.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_schemas.py)
- Rewrite all assertions against current schema: `MemoryFragmentCreate(content=..., tier=MemoryTier.PRIVATE, user_id=..., agent_ids=[...], resources_used=[...])`.
- Remove references to `invoking_user`, `is_public`, `agents_invoked`, `summary_keywords`.

---

### Phase 5 — LLMOps Hardening

Estimated scope: ~1 hour

---

#### [MODIFY] [`core/config.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/config.py)
- After loading settings, **set environment variables** for LangSmith auto-detection:
  ```python
  if settings.langchain_tracing_v2:
      os.environ["LANGCHAIN_TRACING_V2"] = "true"
      os.environ["LANGCHAIN_API_KEY"] = settings.langchain_api_key
      os.environ["LANGCHAIN_PROJECT"] = settings.langchain_project
  ```

#### [MODIFY] [`core/graph.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/graph.py)
- Replace all `logging.error(...)` + continue patterns with structured error objects that propagate into state:
  ```python
  state["errors"] = state.get("errors", []) + [{"node": "coordinator", "error": str(e)}]
  ```
- Add `errors: Annotated[List[Dict], list.__add__]` to `GraphState`.

#### [MODIFY] [`evaluation/evaluate.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/evaluation/evaluate.py)
- Update agent names and pre-populate grants against the canonical naming.

---

## Verification Plan

### Automated Tests

After all phases are complete, the following commands must pass:

```bash
# Phase 0: requirements install cleanly
pip install -r requirements.txt

# Phase 1-4: All unit tests pass offline (mocked LLM/DB)
pytest tests/ -v --tb=short

# Phase 4: Specific test validations
pytest tests/test_smoke_end_to_end.py -v  # Was completely broken, now works
pytest tests/test_rbac.py -v              # G_AR_MAP now exists
pytest tests/test_schemas.py -v           # Schema fields match current models
pytest tests/test_db.py -v                # Requires running PostgreSQL + pgvector

# Phase 5: LangSmith traces appear in dashboard
LANGCHAIN_TRACING_V2=true python -m evaluation.evaluate
```

### Manual Verification
- Confirm `.env` is no longer tracked: `git status .env` should show nothing (not untracked if in `.gitignore`)
- Confirm `config/access_graph.json` loads correctly and seeds DB via `core/seed.py`
- Confirm the API starts cleanly: `uvicorn api.main:app --reload`
- Submit a test query via `/api/v1/query` and verify the full pipeline: Coordinator → Agent → Fragmentor → Combinator
