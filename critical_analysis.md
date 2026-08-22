# Critical Analysis: Multiplayer AI Incident Response System

**Perspective**: Senior GenAI/LLMOps Engineer  
**Scope**: All backend source code (`core/`, `api/`, `main.py`, `evaluation/`, `tests/`)  
**Reference**: arXiv 2505.18279v1 ("Collaborative Memory for Multiplayer LLM Agents") + IRCTC Incident System Prototype

---

## Executive Summary

The project attempts to implement a **multi-agent, RBAC-governed incident response system** for Indian Railways, drawing from the Collaborative Memory paper's formalism. After reading every source file, I've identified **structural rot across four dimensions**: a split-brain codebase, incomplete memory semantics, broken test suites, and significant LLMOps gaps. The analysis below is organized by architectural layer, with each issue pinpointed to exact files and lines.

---

## 1. Split-Brain Codebase: Two Divergent Implementations

> [!CAUTION]
> **The project has two incompatible architectures coexisting, and neither is complete.**

### Evidence

| Layer | Active Code (`core/`, `api/`) | Ghost Code (referenced in tests) |
|-------|------------------------------|----------------------------------|
| Graph | [`graph.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/graph.py) — LangGraph StateGraph with DB-driven RBAC | `src.graph.build_graph()` — Function-based builder with `AccessGraph` injection |
| Memory | [`memory_service.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/memory_service.py) — PGVector + Google GenAI embeddings | `src.memory.CollaborativeMemory` — In-memory dict with `write_private()`/`read()` |
| Access | [`models.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/models.py) `UserAgentGrant` table | `src.access_graph.AccessGraph.from_json()` — JSON-loaded bipartite graph |
| Seed | No seeding mechanism | `src.seed_db.seed()` — Referenced but non-existent |
| API | [`api/main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py) — Full FastAPI app | [`main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/main.py) — Separate legacy FastAPI app |

### Critical Issues

1. **No `src/` directory exists**. The smoke test [`test_smoke_end_to_end.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_smoke_end_to_end.py) imports `from src.access_graph`, `from src.graph`, `from src.memory`, `from src.seed_db` (lines 7-10) — **all of which will crash with `ModuleNotFoundError`**. This test is dead code.

2. **Two competing FastAPI apps**:
   - [`main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/main.py) (root) — Uses `memory_manager.read_policy()` and `incident_response_graph` which don't exist in the current `core/` module
   - [`api/main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py) — Uses `graph_engine` (the compiled LangGraph app) and proper DB sessions

3. **Root `main.py` references non-existent symbols**: Line 7 imports `from core.memory import memory_manager` — but [`core/memory.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/memory.py) exports `process_and_store_memory`, not `memory_manager`. Line 6 imports `incident_response_graph` from `core.graph` — but `core/graph.py` exports `app`, not `incident_response_graph`.

4. **`config/access_graph.json` does not exist** despite being referenced in smoke tests (line 19, 37, 52) and README.

---

## 2. The 3-Layer Access Graph Architecture (G_UA, G_AR)

### Paper's Requirement

The paper defines two **time-evolving bipartite graphs**:
- $G_{UA}(t) = (U, A, E_{UA}(t))$ — dynamic user-to-agent permissions
- $G_{AR}(t) = (A, R, E_{AR}(t))$ — dynamic agent-to-resource permissions

Both must support runtime mutation (grant, revoke, transfer) and parameterize **all** memory and execution operations.

### Implementation Status

#### G_UA: Partially Implemented ✅⚠️

The database-backed `UserAgentGrant` table in [`models.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/models.py#L30-L37) plus the CRUD endpoints in [`api/main.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py#L80-L124) (`/grant`, `/revoke`, `/transfer`) is a reasonable implementation of $G_{UA}(t)$.

**Discrepancies**:
- **No temporal dimension**: The `UserAgentGrant` table has no `valid_from`/`valid_until` timestamps, making it impossible to audit historical access states or implement shift-based handover windows. The paper explicitly requires time-evolving graphs $G_{UA}(t)$.
- **No authorization on mutation endpoints**: The `/grant`, `/revoke`, `/transfer` endpoints have **zero authentication or authorization checks** — any caller can escalate any user's privileges.
- **Transfer is non-atomic**: In [`api/main.py` L110-124](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py#L110-L124), the transfer revokes then grants in separate operations within the same session, but if the grant fails (e.g., duplicate check), the revoke has already occurred. No rollback.

#### G_AR: Hardcoded and Static ❌

[`agents.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/agents.py#L46-L63) defines `AGENT_TOPOLOGY` as a hardcoded Python dict:

```python
AGENT_TOPOLOGY = {
    "diagnostics_agent": {"tools": ["query_lhb_manual"]},
    "operations_agent": {"tools": ["get_coa_status", "get_rtis_tracking"]},
    ...
}
```

**Discrepancies**:
- This is not a graph — it's a static config. There is **no database model, no API, and no runtime mutation** for $G_{AR}(t)$.
- The paper requires $G_{AR}(t)$ to be time-evolving (e.g., revoking an agent's access to a resource during a security incident). This is impossible with the current hardcoded approach.
- **Agent name mismatch**: The root `main.py` (lines 79-92) and tests reference `loco_agent`, `control_agent` — but `AGENT_TOPOLOGY` defines `diagnostics_agent`, `operations_agent`, `maintenance_agent`, `decision_agent`. These are **completely different naming schemes**.

#### Disconnected Resource Directories

The [`resources/`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/resources) directory contains `fiba_incident/`, `x_incident/`, `y_incident/` — each with their own `tools.py` and resource mappings (e.g., `FIBA_RESOURCE_MAPPING` in [`fiba_incident/tools.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/resources/fiba_incident/tools.py#L40-L45)). However:
- **None of these are imported or used anywhere**. Only [`universal/tools.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/resources/universal/tools.py) feeds into `TOOL_REGISTRY`.
- `fiba_incident/tools.py` defines different tool names (`kavach_telemetry_tool`, `lhb_manual_tool`) than `universal/tools.py` (`get_kavach_telemetry`, `query_lhb_manual`).
- There is no incident-type-based routing. The system cannot dynamically switch resource pools based on incident classification.

---

## 3. Memory Architecture — Paper vs. Implementation

### Paper's Formal Requirement

**Equation 3** (Read Policy):
$$M(u, a, t) := \{m \in M \mid A(m) \subseteq A(u,t) \land R(m) \subseteq R(a,t)\}$$

**Dual-Transformation Write Policy**:
$$\pi_{write}(u, a, t; c, M(u,a,t)) \to \text{WriteSet}(t)$$

**Fragmentor**: Raw interaction → structured fragments with immutable provenance.

### Implementation Analysis

#### 3a. Memory Tiers: Partially Correct ✅⚠️

[`models.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/models.py#L12-L28) correctly defines a `MemoryTier` enum (`PRIVATE`, `SHARED`) and the `MemoryFragmentModel` with `user_id`, `agent_id`, `resources_used`, `embedding`, and `timestamp`. This structurally aligns with the paper's fragment provenance $(u_{orig}, A_{contrib}, R_{used}, t_{created})$.

**Discrepancy**: The model stores a single `agent_id` string, but the paper defines $A_{contrib}(f) \subseteq A$ as a **set of contributing agents**. In a multi-agent pipeline where the Combinator synthesizes outputs from multiple agents, the resulting memory fragment should attribute all contributing agents, not just one.

In [`memory.py` L32](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/memory.py#L32):
```python
agent_id = selected_agents[0] if selected_agents else "system"
```
This blindly picks the **first** agent, discarding provenance from all other contributors.

#### 3b. Read Policy (π_read): Implemented with Structural Flaws ⚠️

[`memory_service.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/memory_service.py#L55-L112) implements `read_user_memory()` with:

1. ✅ Fetches $A(u,t)$ from `UserAgentGrant` (G_UA)
2. ✅ Fetches $R(a,t)$ from `AGENT_TOPOLOGY` (G_AR)
3. ✅ SQL filter: `SHARED` visible to all, `PRIVATE` only to originating user
4. ✅ Agent attribution filter: `agent_id.in_(allowed_agents)`
5. ✅ Resource subset check: `m_resources.issubset(a_resources)` (line 99)
6. ✅ Semantic ranking via `cosine_distance` on embeddings

**Discrepancies**:

- **No read-time transformation ($T_{read}$)**: The paper specifies that the read policy may apply transformations (redaction, summarization, aggregation) to fragments before surfacing them. The implementation returns raw fragment content with no transformation whatsoever.

- **Resource filter is application-level, not DB-level**: Lines 94-110 perform the $R(m) \subseteq R(a,t)$ check in Python after fetching `top_k * 3` results. This means:
  - If the first `top_k * 3` results from the vector search all fail the resource filter, the user gets **0 results** even though valid results exist deeper in the index.
  - This is semantically incorrect — the filter should be a SQL WHERE clause (e.g., using PostgreSQL `@>` array containment operator).

- **Shared memory visibility is overly permissive**: Any user can read **any** shared fragment as long as the fragment's `agent_id` is in the user's allowed agents. The paper's formal definition is stricter: shared fragments should also be filtered by whether the user's current agent graph covers the fragment's resource provenance. The implementation does check this, but the `agent_id.in_(allowed_agents)` filter only checks the single attributed agent, not the full set $A_{contrib}(f)$.

#### 3c. Write Policy (π_write): Structurally Correct but Missing Guarantees ⚠️

[`memory.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/memory.py#L20-L67) implements `process_and_store_memory()`:

1. ✅ Dual-transformation: Runs two LLM calls concurrently (private extraction + shared extraction)
2. ✅ Stores both tiers with provenance (`user_id`, `agent_id`, `resources_used`)
3. ✅ Uses `asyncio.gather` for concurrent extraction

**Discrepancies**:

- **No content verification**: There is no guardrail ensuring the LLM actually anonymizes/redacts PII from the shared fragment. The `SHARED_WRITE_PROMPT` in [`prompt_registry.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/prompt_registry.py#L15-L19) says "Remove user-specific detail" — but this is a soft instruction to an LLM, not an enforced policy. In a safety-critical railway system, PII leakage through shared memory is a compliance failure.

- **Write is fire-and-forget**: In [`api/main.py` L50](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py#L50), memory write is dispatched as a `BackgroundTask`. If this fails (LLM error, DB error), **the user never knows**, and the memory is silently lost. No retry, no dead-letter queue, no audit log.

- **No provenance immutability**: The paper requires provenance to be immutable once written. The `MemoryFragmentModel` uses standard SQLAlchemy columns with no constraints preventing UPDATE operations on provenance fields (`user_id`, `agent_id`, `resources_used`, `timestamp`).

#### 3d. Fragmentor: Missing ❌

The paper describes a distinct **Fragmentor** component that transforms raw interaction logs into structured fragments. The implementation conflates the Fragmentor with the write policy — the LLM extraction in `memory.py` simultaneously fragments **and** decides tier placement. There is no standalone Fragmentor component that:
- Decomposes a complex multi-tool interaction into multiple atomic fragments
- Chains fragment provenance across multi-hop agent interactions
- Supports supersession (marking old fragments as outdated)

---

## 4. Pipeline Architecture (Coordinator → Agents → Combinator → Fragmentor)

### Paper's Pipeline

$$\text{Coordinator} \xrightarrow{\pi_{read}} \text{Agent(s)} \xrightarrow{\text{Fragmentor}} \xrightarrow{\pi_{write}} \text{Combinator} \xrightarrow{\text{update } M}$$

### Implementation in [`graph.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/graph.py)

The LangGraph pipeline is: `START → coordinator → [agents in parallel] → combinator → END`

**Discrepancies**:

1. **Combinator ≠ Paper's Combinator**: The paper's Combinator applies the write policy and inserts fragments. The implementation's [`combinator_node`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/graph.py#L114-L133) only **synthesizes text** — it's a response aggregator, not a memory-aware Combinator. The write policy runs completely outside the graph (as a background task).

2. **No Fragmentor node in the graph**: The Fragmentor should be a node between Agent output and Combinator, structurally decomposing each agent's output into memory-ready fragments. Instead, `process_and_store_memory` runs post-graph as a background task.

3. **Coordinator mixes two LLM clients**: The [`coordinator_node`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/graph.py#L36-L56) uses the **raw Google GenAI client** (`genai.Client`) with structured output, while agent nodes use **LangChain's `create_react_agent`** with `init_chat_model`. This creates:
   - Two separate authentication paths
   - Two separate retry/error handling strategies
   - Impossible to trace end-to-end through a single observability framework

4. **State field mismatch between API and graph**:
   - [`api/main.py` L31-40](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/api/main.py#L31-L40) initializes state with `"final_response": None` and no `tools_used` field
   - [`state.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/state.py#L28) defines `tools_used: Annotated[List[str], list.__add__]` as a required field
   - This will cause `KeyError` or silent state corruption depending on LangGraph version

5. **`resources_used` state field is never populated**: The `GraphState` doesn't include a `resources_used` field. The root `main.py` references it (line 48), but it's never updated by any node. The `tools_used` field from agent nodes is used instead, but these are **tool names**, not resource identifiers — conflating $G_{AR}$ edges with tool invocation records.

---

## 5. Test Suite: Mostly Broken

| Test File | Status | Issue |
|-----------|--------|-------|
| [`test_smoke_end_to_end.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_smoke_end_to_end.py) | ❌ BROKEN | Imports `from src.*` — the `src/` directory doesn't exist |
| [`test_rbac.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_rbac.py) | ❌ BROKEN | Line 4: `from core.agents import G_AR_MAP` — `G_AR_MAP` doesn't exist in `agents.py` (it defines `AGENT_TOPOLOGY`) |
| [`test_pipeline.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_pipeline.py) | ❌ BROKEN | References `authorized_agents` and `loco_agent` — but `AGENT_TOPOLOGY` uses `diagnostics_agent`. Also requires live DB + LLM API key |
| [`test_db.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_db.py) | ❌ BROKEN | Line 5: `from core.models import UserMemoryModel` — this class doesn't exist (it's `MemoryFragmentModel`). Also references old schema fields (`invoking_user`, `is_public`) |
| [`test_schemas.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_schemas.py) | ❌ BROKEN | Tests `MemoryFragment` with `invoking_user`, `is_public`, `agents_invoked`, `summary_keywords` — none of these fields exist in the current schema |
| [`test_api.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/test_api.py) | ⚠️ PARTIAL | Mocks are set up, but assertions like `"loco_agent" in data["agents_used"]` will fail because the graph uses `diagnostics_agent` |
| [`conftest.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/tests/conftest.py) | ❌ STALE | Patches `core.memory_service.SentenceTransformer` which doesn't exist anymore (embeddings now use Google GenAI, not sentence-transformers) |

> [!WARNING]
> **Not a single test in this project can pass against the current codebase.** Every test file references symbols, models, or modules from a previous iteration that has been refactored away.

---

## 6. LLMOps & Production Readiness

### 6a. Observability

- **LangSmith tracing is configured but disconnected**: [`config.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/core/config.py#L31-L33) defines `langchain_tracing_v2`, `langchain_api_key`, `langchain_project`, and the `.env` file has real credentials. However, these are **never set as environment variables** at runtime. LangSmith auto-detection requires `LANGCHAIN_TRACING_V2=true` in `os.environ`, but `pydantic-settings` loads them into a Python object, not the environment.
- **Error handling is `print`/`logging.error` only**: Every `except` block across the codebase (graph.py L60, L85-87; memory.py L66-67; agents.py L17, L32; memory_service.py L31) logs to stdout/stderr and continues. No structured error reporting, no metrics, no alerting.

### 6b. LLMEval

- [`evaluation/evaluate.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/evaluation/evaluate.py): A basic LLM-as-a-judge framework with 2 test cases. Uses structured output via `Scorecard` Pydantic model. Reasonable concept but:
  - Only 2 data points — not statistically meaningful
  - Requires live DB setup and API keys to run
  - No aggregation, no CI/CD integration, no regression tracking

- [`evaluation/large_eval.py`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/evaluation/large_eval.py): 100-query batch evaluation testing memory-driven tool bypass. **This is the strongest piece of the project** — it correctly validates:
  - Batch 1: Unique queries → tools used (cold start)
  - Batch 2: Repeated private queries → memory recall (no tools)
  - Batch 3: Cross-user shared queries → shared memory recall (no tools)
  
  However, it **fully mocks all LLM and embedding calls**, meaning it validates the *pipeline wiring*, not actual LLM behavior.

### 6c. Security

> [!CAUTION]
> **API keys are committed to version control in [`.env`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/.env)**: Google API key, Groq API key, and LangSmith API key are all in plaintext. These must be rotated immediately.

### 6d. Dependency Issues

[`requirements.txt`](file:///c:/Users/anmol/Desktop/SIH/Multiplayer/requirements.txt) has:
- `fastapi` listed twice (lines 1 and 12)
- `sentence-transformers` listed but no longer used (embeddings migrated to Google GenAI)
- `langchain` is missing (needed for `langchain.chat_models.init_chat_model`)
- `pydantic-settings` is missing (needed for `core/config.py`)
- `python-dotenv` is missing (needed for `load_dotenv()` in config.py)
- `google-genai` is listed but no version pins on anything — reproducibility is impossible

---

## 7. Summary: Issue Severity Matrix

| # | Issue | Severity | Files |
|---|-------|----------|-------|
| 1 | `src/` module doesn't exist — smoke tests are dead code | 🔴 Critical | `test_smoke_end_to_end.py` |
| 2 | Root `main.py` imports non-existent symbols | 🔴 Critical | `main.py` L6-7 |
| 3 | All 6 test files reference stale/non-existent symbols | 🔴 Critical | `tests/*` |
| 4 | API keys committed to `.env` in git | 🔴 Critical | `.env` |
| 5 | G_AR is hardcoded, not dynamic/time-evolving | 🟡 Major | `agents.py` L46-63 |
| 6 | Memory fragment provenance: single `agent_id` vs set | 🟡 Major | `models.py` L23, `memory.py` L32 |
| 7 | No Fragmentor component in graph pipeline | 🟡 Major | `graph.py` |
| 8 | Read policy resource filter is application-level | 🟡 Major | `memory_service.py` L89-110 |
| 9 | Write policy is fire-and-forget with no retry/audit | 🟡 Major | `api/main.py` L50 |
| 10 | Agent naming inconsistency (`loco_agent` vs `diagnostics_agent`) | 🟡 Major | `main.py` vs `agents.py` |
| 11 | No read-time transformation (redaction/summarization) | 🟠 Medium | `memory_service.py` |
| 12 | No provenance immutability enforcement | 🟠 Medium | `models.py` |
| 13 | Grant/revoke/transfer endpoints have no auth | 🟠 Medium | `api/main.py` L80-124 |
| 14 | LangSmith tracing configured but not activated | 🟠 Medium | `config.py` L31-33 |
| 15 | Coordinator uses raw GenAI client, agents use LangChain | 🟠 Medium | `graph.py` L38 vs `agents.py` L84 |
| 16 | `requirements.txt` has duplicates and missing deps | 🟡 Minor | `requirements.txt` |
| 17 | `conftest.py` mocks a non-existent `SentenceTransformer` | 🟡 Minor | `conftest.py` L12 |
| 18 | `fiba_incident/`, `x_incident/`, `y_incident/` tools unused | 🟡 Minor | `resources/*/tools.py` |

---

## 8. Verdict

The project demonstrates a **genuine understanding of the research paper's concepts** — the memory tier model, the G_UA database-backed access control, the dual-transformation write policy, the semantic vector search with provenance filtering, and the LangGraph-based multi-agent pipeline are all architecturally sound ideas. The `large_eval.py` evaluation framework is particularly well-designed.

However, the project has clearly undergone **at least two major rewrites** without cleaning up the previous iteration, resulting in a codebase where:

1. **Nothing runs**. Neither `main.py` nor any test file can execute without `ImportError`.
2. **The theoretical skeleton (`src/`) was deleted** but the tests referencing it were not updated.
3. **The naming convention changed** (from `loco_agent`/`control_agent` to `diagnostics_agent`/`operations_agent`) but hardcoded references to the old names persist across `main.py`, tests, and evaluation scripts.
4. **Key paper concepts are missing**: The Fragmentor, provenance immutability, read-time transformations, and temporal graph dimensions are not implemented.

To make this production-grade, the codebase needs a **clean-slate consolidation**: one canonical module namespace, one set of agent names, one FastAPI app, and a test suite that actually matches the current code.
