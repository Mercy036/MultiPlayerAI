# Phase 1: Requirements Analysis & Design
## IRCTC Incident Management Agent — Hackathon Prototype

**Scope note:** This is scoped for a hackathon (working prototype, not production). Wherever the full research framework would require heavy infrastructure, we pick the lightest option that still demonstrates the concept end-to-end.

---

## 1. Use-Case Analysis

### 1.1 User Roles

| Role | Who they are | What they need from the agent |
|---|---|---|
| **Passenger** | End user reporting a problem or asking about their journey | Report an incident (delay, safety issue, cleanliness, TTE misconduct, etc.), check ticket/PNR status, get train running status, track their own incident |
| **Support Staff (Agent)** | IRCTC helpdesk / station staff | See incidents across passengers on trains they're responsible for, update incident status, see patterns other staff have already logged (so they don't duplicate investigation) |
| **Admin / Supervisor** | Oversight role | See everything, override permissions, view audit trail of who accessed what |

For the demo, 3 roles is enough to show asymmetric access — this maps directly to Scenario 2 (Asymmetric Collaborative Memory) in the paper, and a supervisor with full visibility is analogous to the "Strategy Director" role in that scenario.

### 1.2 Core Tasks

1. **Report an incident** — passenger describes a problem in natural language; agent structures it (train no., PNR, category, severity, description) and logs it.
2. **Check status** — "where is train 12345 now", "what's the status of my complaint #123".
3. **Answer journey questions** — PNR status, seat/berth info, schedule — grounded in data, not invented.
4. **Cross-passenger pattern detection (the "collaborative" payoff)** — if 5 passengers on the same train report the same AC failure, staff should see that as one aggregated incident, not 5 isolated ones. This is the single best demo of *why* collaborative memory matters here — it's the moment worth building the whole memory model around.
5. **Escalate** — flag an incident as urgent / route to supervisor.

### 1.3 Data Sources (mocked for the hackathon)

Real IRCTC APIs aren't accessible for a hackathon, so mock everything behind the same interface you'd use for the real thing — swapping in real APIs later is then just a config change:

- `train_schedule_kb` — small static/JSON dataset of a handful of trains, stations, timings
- `ticket_db` — mock PNR → passenger/seat records (SQLite or even a JSON file is fine)
- `incident_log` — where reported incidents are stored (this doubles as one of the "resources" in the access-control model)

### 1.4 Multi-User Scenarios to Demonstrate

Pick **one or two** of these for the demo — trying to show all three scenarios from the paper is too much for a hackathon:

- **Asymmetric access (recommended focus):** Passengers only see their own incidents (private memory). Support staff see aggregated/anonymized incident patterns for trains they cover (shared memory). Supervisor sees everything.
- **Optional stretch:** Dynamic access — a staff member's train assignment changes mid-demo, and their visible incident set updates accordingly.

---

## 2. Research Review — What We're Borrowing From the Paper

The paper (*Collaborative Memory: Multi-User Memory Sharing in LLM Agents with Dynamic Access Control*, Rezazadeh et al., Accenture, 2025) gives us three ideas to reuse directly, simplified for prototype scope:

| Paper concept | What it means for us | Hackathon simplification |
|---|---|---|
| **Bipartite access graphs** (user↔agent, agent↔resource) | Formal model of who can invoke which agent, and which agent can touch which data | A simple Python dict/JSON config (`{user_id: [agent_ids]}`, `{agent_id: [resource_ids]}`) — no need for a real graph DB |
| **Two-tier memory** (private / shared) | Passenger-specific context stays private; general incident knowledge becomes shared across staff | Two tables/collections: `private_memory` (keyed by user) and `shared_memory` (keyed by agent/train) |
| **Provenance on every fragment** (who/what/when contributed it) | Every memory fragment records the contributing user, agent, resource, and timestamp — needed for audit and for filtering by permission | Just extra fields on each memory record: `user_id, agent_id, resource_ids, created_at` |
| **Read/write policies** | Read policy filters what a given user+agent combination is allowed to see; write policy decides whether new info goes to private or shared memory | Start with the paper's "Simple" read policy (return admissible fragments as-is) and a lightweight write policy: an LLM call that extracts a key-value fragment and tags it private or shared, following the paper's own prompt template (Table 1 of the paper) |

The paper's headline empirical result worth citing to teammates: collaborative memory cut redundant resource/API calls by roughly 60% at high query overlap without hurting accuracy — that's the concrete payoff we're chasing (fewer duplicate lookups when many passengers report the same train problem).

---

## 3. Requirement Specification

### 3.1 Functional Requirements

- **FR1** — Agent accepts natural-language incident reports and extracts structured fields (train no., PNR if given, category, description, severity).
- **FR2** — Agent answers status/lookup queries grounded in the mock data sources (no fabricated train times or PNR data).
- **FR3** — Agent stores each interaction as a memory fragment with provenance (user, agent, resource, timestamp).
- **FR4** — Memory is split private/shared; write policy decides which tier a fragment goes to.
- **FR5** — Read policy filters what a given user can retrieve, based on the access graph.
- **FR6** — Support staff view shows aggregated incidents (e.g., "3 reports of AC failure on 12345 today") pulled from shared memory across passengers.
- **FR7** — Basic REST API exposing at least: `POST /query`, `POST /incident`, `GET /memory`.

### 3.2 Non-Functional Requirements

- **NFR1 (Grounding):** every factual answer about trains/tickets must come from memory or the mock data source, never invented. If the agent isn't sure, it says so or asks a clarifying question, rather than guessing.
- **NFR2 (Access control):** a user must never be able to read another user's private memory fragment, even through this indirection (paraphrased/aggregated content is fine; raw private fragments are not).
- **NFR3 (Simplicity/speed):** SQLite/in-memory storage, no external infra beyond the LLM API — this needs to run on a laptop and demo cleanly in a few minutes.
- **NFR4 (Extensibility):** the mock resources should sit behind the same function signatures a real IRCTC API integration would use, so swapping them later is low-effort.
- **NFR5 (Auditability):** every memory fragment carries enough provenance to answer "who said this, when, and via which agent" — useful for the demo narrative even if you don't build a UI for it.

### 3.3 Tech Stack

- **Language:** Python
- **Agent framework:** [Google Antigravity SDK](https://antigravity.google/docs/sdk/overview/) (`pip install google-antigravity`) — this is Google's Python SDK for building agents on Gemini models. Relevant pieces for this project:
  - `Agent` / `LocalAgentConfig` for defining the coordinator and each domain agent
  - Custom Python tools/functions for hitting the mock `train_schedule_kb`, `ticket_db`, `incident_log`
  - Built-in support for **agent skills** and **subagent delegation** — maps well onto the paper's per-domain specialist agents (e.g., an `IncidentReportSkill`, a `MemoryQuerySkill`, a `StatusLookupSkill`)
  - Structured outputs (Pydantic models) — useful for forcing the LLM to emit a clean incident record instead of free text
  - MCP server support, if you want to expose the mock IRCTC data as an MCP tool rather than a plain Python function
- **API layer:** FastAPI (lightweight, auto-generates OpenAPI docs — handy for judges/teammates)
- **Storage:** SQLite (or plain JSON files if that's faster to stand up for a hackathon) for `ticket_db`, `incident_log`, and the two memory tiers
- **LLM:** Gemini model via the Antigravity SDK for the coordinator/agents; a cheap/fast model is fine for the demo

### 3.4 Completion Criteria for Phase 1

- [ ] Roles, tasks, and data sources documented (this doc)
- [ ] One concrete demo scenario chosen and scripted (recommend: asymmetric access, "multiple passengers report same fault" storyline)
- [ ] Access graph sketched for the demo's users/agents/resources (even just a table)
- [ ] Memory schema (fields for private + shared fragments) drafted
- [ ] Team agrees on scope: which FRs are "must demo" vs. "nice to have" given hackathon time
- [ ] Tech stack confirmed and everyone can run `pip install google-antigravity` + get a Gemini API key before Phase 2 starts

---

## 4. Suggested Demo Storyline (for scripting Phase 5 later, but worth deciding now)

1. Passenger A reports "AC not working in coach B4, train 12345" → logged privately + a shareable fragment extracted.
2. Passenger B reports a similar issue on the same train → agent recognizes overlap via shared memory instead of treating it as brand new.
3. Support staff logs in, asks "what's going on with train 12345 today" → agent answers using shared memory, citing 2 reports, without re-querying passenger-private data.
4. Supervisor view shows full picture across trains.

This single flow demonstrates FR1, FR3–FR6, and directly showcases the paper's core claim (resource savings + coherent cross-user answers) in under two minutes.

---

**Next step (Phase 2):** turn the access graph and memory schema above into actual Python data structures / Antigravity agent scaffolding.
