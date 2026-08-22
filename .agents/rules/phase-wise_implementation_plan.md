# Goal Description

The goal is to design and implement the backend for an AI-Driven Multi-Agent Incident Response System for Indian Railways (IRCTC). This system will follow a Collaborative Memory architecture utilizing dynamic bipartite graphs to manage access control between Users, Agents, and Resources. The pipeline processes a user's prompt via a Coordinator LLM to select accessible agents, aggregates their responses using a Combinator LLM, and stores structured memory fragments via a Fragmentor LLM into a two-tier memory system (Private/Public).

Currently, the objective is to establish a prototype skeleton without writing code, outlining a phase-wise implementation plan to reach the final goal.

## Executive Summary
This project aims to construct the backend for a production-ready, AI-Driven Multi-Agent Incident Response System for Indian Railways (IRCTC). By utilizing a Collaborative Memory framework inspired by a bipartite graph architecture, the system safely distributes cognitive workloads across multiple domain-specialized LLM agents while strictly enforcing role-based access controls (RBAC) and reducing cloud infrastructure costs.

## Architecture Brief
The architecture is fundamentally defined by two temporally dynamic bipartite graphs:
1.  **$G_{UA}$ (User-to-Agent Graph)**: Defines which Users can invoke which specialized Agents based on organizational hierarchy.
2.  **$G_{AR}$ (Agent-to-Resource Graph)**: Defines which Agents can retrieve telemetry or query APIs from specific Resources.

This decoupled, asynchronous architecture uses FastAPI for API delivery, LangGraph for graph-based multi-agent orchestration, and a local open-source embedding model for zero-cost semantic search operations.

## Memory Structure
A robust two-tier memory system is managed via PostgreSQL with the `pgvector` extension:
*   **Private Memory**: Discrete memory fragments entirely localized to the originating user's context (e.g., highly specific dialogues), preventing pollution of macro-level strategic dashboards.
*   **Shared / Public Memory**: Universally applicable state changes synthetically abstracted by the Fragmentor LLM for cross-user visibility.

Each fragment carries immutable provenance metadata: creation timestamp, originating user, processing agent, and the exact external resources accessed.

## Pipeline
The core execution pipeline follows this sequential flow for each query:
1.  **Query Submission**: A user provides a prompt.
2.  **Read Policy**: The system retrieves semantically relevant context from the vector database.
3.  **Coordinator LLM**: Processes the prompt and dynamically selects authorized agents based on $G_{UA}$.
4.  **Agent Execution Layer**: Selected agents run in parallel, retrieving specific data from their allowed tools in $G_{AR}$.
5.  **Combinator LLM**: Synthesizes the disparate agent responses into a unified, actionable output.
6.  **Fragmentor LLM (Write Policy)**: Extracts critical operational variables and securely commits structured fragments to the appropriate memory tier.

## Project Structure
The backend is modularized to support scalability across different incidents:
```text
c:\Users\anmol\Desktop\SIH\Multiplayer\
├── main.py                     # FastAPI entry points
└── core/                       # Core LangGraph, State, and Memory logic
    ├── agents.py
    ├── db.py                   # Async SQLAlchemy engine 
    ├── graph.py
    ├── memory_service.py       # PGVector read/write policies & embeddings
    ├── models.py               # Database schemas
    ├── schemas.py              # Pydantic data models
    ├── state.py
    └── resources/              # Modular incident-specific tools & datasets
        ├── fiba_incident/
        ├── universal/
        ├── x_incident/
        └── y_incident/
```

## Important Basics (Do Not Lose)
*   **Cost Efficiency**: External LLMs (Gemini API / Groq) are strictly reserved for high-level reasoning. Heavy semantic embedding tasks are offloaded to zero-cost, on-device models like `BAAI/bge-small-en-v1.5` via `sentence-transformers`.
*   **Hallucination Prevention**: Agents cannot access tools outside their $G_{AR}$ boundary. Testing environments must utilize mock LLMs to verify state transitions independently of API variance.
*   **DevOps Ready**: The system relies on a `docker-compose` setup for the PGVector instance to mirror production constraints and facilitate CI/CD pipelines.
## Decisions Made

> [!NOTE]
> 1. **Framework & Libraries**: FastAPI will be used for endpoint APIs, and PGVector will be used for Vector DB.
> 2. **LLM Provider**: Gemini API will be used for high-level tasks/agents, with Groq as a fallback.
> 3. **Graph Management**: The graphs ($G_{UA}$ and $G_{AR}$) will be implemented using LangGraph. Each user and agent is a node in the LangGraph, and resources are LangChain tools which agents access based on roles.

## System Entities Identified

Based on the research documents, the following entities will be modeled in the system:

### Users (U)
1. **Loco Pilot (LP)**: On-site tactical execution.
2. **Train Manager (Guard)**: Rear-end coordination.
3. **Section Controller**: Macro-level traffic regulation.
4. **Station Master**: Localized yard and traffic management.
5. **C&W Train Examiner (TXR)**: Technical rolling stock maintenance.
6. **Division Head / Strategy Director**: Holistic systemic oversight.

### Agents (A)
1. `loco_agent` (Locomotive Operations Specialist)
2. `control_agent` (Traffic and Operations Coordinator)
3. `maintenance_agent` (Rolling Stock Diagnostics Expert)
4. `decision_agent` (Strategic Synthesizer)

### Resources (R)
1. **Kavach BIU Telemetry Stream**: Real-time SIL-4 certified data stream.
2. **LHB Maintenance Manual**: Digital knowledge base.
3. **COA (Control Office Application) API**: Nerve center of train operations.
4. **CMS (Crew Management System) API**: Biometric and scheduling database.
5. **CMM (Coaching Maintenance Management System)**: Digital lifecycle registry for coaches.
6. **RTIS (Real-Time Train Information System)**: Macro-level tracking system.
7. **Universal Public Memory**: Shared memory resource accessible via the read policy.

### Access Control Graphs
* **User-to-Agent ($G_{UA}$)**: 
  * Loco Pilot / Train Manager $\rightarrow$ `loco_agent`
  * Section Controller / Station Master $\rightarrow$ `control_agent`
  * C&W TXR $\rightarrow$ `maintenance_agent`
  * Strategy Director $\rightarrow$ All Agents
* **Agent-to-Resource ($G_{AR}$)**:
  * `loco_agent` $\rightarrow$ Kavach BIU, LHB Maintenance Manual
  * `control_agent` $\rightarrow$ COA API, CMS API, RTIS
  * `maintenance_agent` $\rightarrow$ LHB Maintenance Manual, CMM
  * `decision_agent` $\rightarrow$ COA API, CMM

---

## Proposed Changes: Phase-Wise Implementation Plan

The backend will be structured in a modular fashion, adding agents and resources progressively.

### Phase 1: Core Architecture & Graph Skeleton Setup
- **Graph State Management**: Implement the data structures for the bipartite graphs $G_{UA}$ and $G_{AR}$.
- **Node Definitions**: Define the base classes/schemas for `User`, `Agent`, `Resource`, and `MemoryFragment`.
- **Memory Databases**: Initialize the two Vector DB instances:
  - `User Memory DB`: Stores private and public memory fragments associated with users.
  - `Agent Memory DB`: Stores memory fragments generated by agent operations.
- **Fragment Schema**: Define the schema for fragments to include: `invoking_user`, `agents_invoked`, `resources_used`, `summary_keywords`, `content`, and `timestamp`.
- **Phase 1 Verification Criteria**: 
  - Write unit tests using `pytest` to validate Pydantic schemas constraint parsing.
  - Spin up PostgreSQL via `docker-compose` and verify connection via a health check endpoint.
  - Insert dummy records into PGVector tables and perform a cosine distance semantic search to ensure vector operations do not raise exceptions.

### Phase 2: LangGraph & LLM Pipeline Implementation
- **Coordinator LLM**: Implement the routing logic. It receives a user query, checks $G_{UA}$ for accessible agents, and determines which subset of those agents should handle the query.
- **Agent Execution Layer**: Set up the parallel/sequential execution of the selected agents.
- **Combinator LLM**: Implement the aggregation logic to synthesize responses from all invoked agents into a single coherent output.
- **Fragmentor LLM (Write Policy)**: Implement the asynchronous processing module that evaluates the final interaction, extracts critical operational variables, and writes formatted fragments to the Vector DBs.
- **Read Policy**: Implement the retrieval mechanism to fetch relevant memory fragments prior to agent execution.
- **Phase 2 Verification Criteria**:
  - Implement mock LLM responders (e.g., overriding API keys or using stubs) to simulate edge cases and prevent external hallucination dependency during test.
  - Write state-transition tests for LangGraph to ensure the Coordinator routes exactly to the assigned node subsets and Combinator successfully handles missing inputs.
  - Execute end-to-end traversal of the graph (Start $\rightarrow$ Coordinator $\rightarrow$ Agents $\rightarrow$ Combinator $\rightarrow$ Fragmentor) without external API calls.

### Phase 3: Prototype Entities & Mocks Integration
- **Agent Initialization**: Instantiate the four core agents (`loco_agent`, `control_agent`, `maintenance_agent`, `decision_agent`) with their specific system prompts.
- **Resource Stubs**: Create mock APIs and dummy vector stores for the legacy resources (Kavach, LHB Manual, COA, CMS, CMM, RTIS).
- **Access Registration**: Populate the initial access control graphs based on the mappings defined above.
- **Phase 3 Verification Criteria**:
  - Inject adversarial user prompts designed to trigger forbidden agents and write assertion tests confirming that the $G_{UA}$ effectively blocks out-of-scope invocations.
  - Verify that each Agent only successfully executes tools from its specific $G_{AR}$ subset. Tool usage hallucination (an agent trying to use a tool it doesn't have) must fail gracefully.

### Phase 4: Backend Endpoints (API Layer)
- Develop the REST API endpoints to serve as the backend:
  - `POST /api/v1/query`: Main entry point for users to submit prompts.
  - `GET /api/v1/memory/{user_id}`: Retrieve memory fragments for a user.
  - `GET /api/v1/graph`: Inspect the current state of $G_{UA}$ and $G_{AR}$.
  - `POST /api/v1/admin/grant`: Dynamically update access permissions.
- **Phase 4 Verification Criteria**:
  - Implement full integration testing via `httpx` or FastAPI `TestClient` to test request/response structure and HTTP error codes.
  - Conduct load testing (e.g., using `Locust`) on the `/query` endpoint to evaluate async performance, vector database latency, and concurrent agent execution.
  - Execute manual QA by passing the exact scenario from the research paper (Loco Pilot reporting FIBA failure) through Postman/cURL and validating the final memory fragments injected into DB.
