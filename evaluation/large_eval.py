import asyncio
import time
import json
import uuid
from datetime import datetime
from sqlalchemy import text
from unittest.mock import patch, MagicMock

from core.db import init_db, AsyncSessionLocal
from core.models import UserAgentGrant, MemoryFragmentModel, MemoryTier
from core.graph import app as graph
from langchain_core.outputs import ChatResult, ChatGeneration
from langchain_core.messages import AIMessage
from langchain_core.messages.tool import ToolCall

# ─────────────────────────────────────────────────────────────────────────────
# 1. Dataset Generation: Multi-Scenario Comprehensive Test Suite
# ─────────────────────────────────────────────────────────────────────────────

def generate_dataset():
    dataset = {
        # Batch 1: 50 Unique queries (Cold start → must call tool)
        "batch_1_unique": [
            {
                "user_id": "u_station_01",
                "user_role": "Station Master",
                "query": f"Is train {1000 + i} running late?",
                "expected_agent": "control_agent",
                "expected_behavior": "call_tool"
            }
            for i in range(50)
        ],
        # Batch 2: 25 Identical queries by the SAME user (Private Memory Recall → bypass tool)
        "batch_2_private_recall": [
            {
                "user_id": "u_station_01",
                "user_role": "Station Master",
                "query": "Is train 1000 running late?",
                "expected_agent": "control_agent",
                "expected_behavior": "bypass_tool"
            }
            for _ in range(25)
        ],
        # Batch 3: 25 Identical queries by a DIFFERENT authorized user (Shared Memory Recall → bypass tool)
        "batch_3_shared_recall": [
            {
                "user_id": "u_station_02",
                "user_role": "Station Master",
                "query": "Is train 1000 running late?",
                "expected_agent": "control_agent",
                "expected_behavior": "bypass_tool"
            }
            for _ in range(25)
        ],
        # Batch 4: 25 Queries testing RBAC Information Asymmetry (Loco Pilot cannot access Section Control tools)
        "batch_4_rbac_isolation": [
            {
                "user_id": "u_loco_01",
                "user_role": "Loco Pilot",
                "query": f"Query traffic COA status for section {2000 + i}",
                "expected_agent": "loco_agent",
                "expected_behavior": "rbac_confined"
            }
            for i in range(25)
        ],
        # Batch 5: 25 Multi-Domain Queries testing Multi-Agent Parallel Fan-Out
        "batch_5_multi_agent": [
            {
                "user_id": "u_strategy_01",
                "user_role": "Strategy Director",
                "query": f"Assess pneumatic diagnostics and cascading delay for incident {3000 + i}",
                "expected_agents": ["loco_agent", "control_agent"],
                "expected_behavior": "parallel_fan_out"
            }
            for i in range(25)
        ]
    }
    return dataset

# ─────────────────────────────────────────────────────────────────────────────
# 2. Mock Dynamic LLM Behavior for Evaluation
# ─────────────────────────────────────────────────────────────────────────────

async def mock_agenerate(*args, **kwargs):
    """Simulates realistic ReAct agent decision making based on injected memory context."""
    messages = args[1]
    last_msg = messages[-1].content if messages else ""
    
    # If the relevant memory context contains the answer, bypass tool execution
    if "[COA API]" in last_msg or "running 15 minutes late" in last_msg or "FIBA isolation step confirmed" in last_msg:
        return ChatResult(generations=[
            ChatGeneration(message=AIMessage(content="Information retrieved directly from collaborative memory."))
        ])
    else:
        # Memory is empty or not applicable → execute authorized domain tool
        tc = ToolCall(name="get_coa_status", args={"train_id": "1000"}, id=f"tc_{uuid.uuid4().hex[:6]}")
        return ChatResult(generations=[
            ChatGeneration(message=AIMessage(content="", tool_calls=[tc]))
        ])

# ─────────────────────────────────────────────────────────────────────────────
# 3. Execution Engine
# ─────────────────────────────────────────────────────────────────────────────

async def process_batch(graph_engine, queries_batch):
    tasks = []
    for q in queries_batch:
        inputs = {
            "user_id": q["user_id"],
            "user_role": q["user_role"],
            "user_input": q["query"],
            "retrieved_context": [],
            "authorized_agents": [],
            "selected_agents": [],
            "agent_responses": {},
            "tools_used": [],
            "final_response": None,
            "errors": []
        }
        config = {"configurable": {"thread_id": str(uuid.uuid4())}}
        tasks.append(graph_engine.ainvoke(inputs, config))
    
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return results

async def setup_test_data():
    """Seeds access graph and prepares isolated grants for test actors."""
    from core.seed import seed_access_graph
    await seed_access_graph()
    
    async with AsyncSessionLocal() as session:
        test_users = ['u_station_01', 'u_station_02', 'u_loco_01', 'u_strategy_01']
        user_list_sql = ", ".join(f"'{u}'" for u in test_users)
        
        await session.execute(text(f"DELETE FROM user_agent_grants WHERE user_id IN ({user_list_sql})"))
        await session.execute(text(f"DELETE FROM memory_fragments WHERE user_id IN ({user_list_sql})"))
        
        # 1. Station Masters get control_agent
        session.add(UserAgentGrant(user_id="u_station_01", agent_id="control_agent"))
        session.add(UserAgentGrant(user_id="u_station_02", agent_id="control_agent"))
        
        # 2. Loco Pilot strictly gets loco_agent only (RBAC Boundary)
        session.add(UserAgentGrant(user_id="u_loco_01", agent_id="loco_agent"))
        
        # 3. Strategy Director gets both loco_agent and control_agent (Multi-Agent Fan-Out)
        session.add(UserAgentGrant(user_id="u_strategy_01", agent_id="loco_agent"))
        session.add(UserAgentGrant(user_id="u_strategy_01", agent_id="control_agent"))
        
        await session.commit()
        print("Mock test actors and bipartite grants successfully prepared.")

# ─────────────────────────────────────────────────────────────────────────────
# 4. Main Evaluation Runner
# ─────────────────────────────────────────────────────────────────────────────

async def main():
    print("=================================================================")
    print("   Multiplayer AI: Comprehensive 5-Scenario LLMOps Evaluation   ")
    print("=================================================================")
    print("Initializing Database and Bipartite Access Graph...")
    await init_db()
    await setup_test_data()
    
    dataset = generate_dataset()
    b1 = dataset["batch_1_unique"]
    b2 = dataset["batch_2_private_recall"]
    b3 = dataset["batch_3_shared_recall"]
    b4 = dataset["batch_4_rbac_isolation"]
    b5 = dataset["batch_5_multi_agent"]
    
    print(f"Dataset generated: {len(b1)+len(b2)+len(b3)+len(b4)+len(b5)} total test queries across 5 scenarios.\n")
    
    with patch("langchain_google_genai.ChatGoogleGenerativeAI._agenerate", new=mock_agenerate):
        with patch("google.genai.Client") as mock_client:
            async def dynamic_generate_content(*args, **kwargs):
                class MockResponse:
                    pass
                req_contents = kwargs.get("contents", "")
                res = MockResponse()
                
                # Coordinator intelligent routing simulation
                if "select the strictly necessary agents" in req_contents:
                    if "Assess pneumatic diagnostics" in req_contents:
                        # Multi-domain query -> returns both authorized agents
                        res.text = '{"selected_agents": ["loco_agent", "control_agent"]}'
                    elif "['loco_agent']" in req_contents or "Query traffic COA" in req_contents:
                        # User only authorized for loco_agent (RBAC confined)
                        res.text = '{"selected_agents": ["loco_agent"]}'
                    else:
                        res.text = '{"selected_agents": ["control_agent"]}'
                else:
                    # Fragmentor memory extraction
                    res.text = '[COA API] Train 1000 running 15 minutes late. FIBA isolation step confirmed.'
                return res
            
            mock_aio = MagicMock()
            mock_models = MagicMock()
            mock_models.generate_content = dynamic_generate_content
            mock_aio.models = mock_models
            
            mock_sync_models = MagicMock()
            class MockEmbedResponse:
                class MockEmbedding:
                    values = [0.0] * 768
                embeddings = [MockEmbedding()]
            mock_sync_models.embed_content = MagicMock(return_value=MockEmbedResponse())
            
            mock_client_instance = mock_client.return_value
            mock_client_instance.aio = mock_aio
            mock_client_instance.models = mock_sync_models
            
            # ── Batch 1: Cold Start Unique Queries ──
            print(f"--> [Batch 1] Firing {len(b1)} Cold Start Queries (Testing Tool Invocations)...")
            t0 = time.time()
            res_b1 = await process_batch(graph, b1)
            print(f"    Batch 1 finished in {time.time()-t0:.2f}s")
            
            print("    Waiting 5s for Fragmentor async memory persistence to settle...")
            await asyncio.sleep(5)
            
            # ── Batch 2: Same User Private Recall ──
            print(f"--> [Batch 2] Firing {len(b2)} Identical Private Queries (Testing Private Memory Bypass)...")
            t0 = time.time()
            res_b2 = await process_batch(graph, b2)
            print(f"    Batch 2 finished in {time.time()-t0:.2f}s")
            
            # ── Batch 3: Cross User Shared Recall ──
            print(f"--> [Batch 3] Firing {len(b3)} Cross-User Queries (Testing Shared Collaborative Memory)...")
            t0 = time.time()
            res_b3 = await process_batch(graph, b3)
            print(f"    Batch 3 finished in {time.time()-t0:.2f}s")
            
            # ── Batch 4: RBAC Information Asymmetry ──
            print(f"--> [Batch 4] Firing {len(b4)} RBAC Boundary Queries (Testing Loco Pilot Confinement)...")
            t0 = time.time()
            res_b4 = await process_batch(graph, b4)
            print(f"    Batch 4 finished in {time.time()-t0:.2f}s")
            
            # ── Batch 5: Multi-Agent Parallel Fan-Out ──
            print(f"--> [Batch 5] Firing {len(b5)} Multi-Domain Queries (Testing Parallel Multi-Agent Fan-Out)...")
            t0 = time.time()
            res_b5 = await process_batch(graph, b5)
            print(f"    Batch 5 finished in {time.time()-t0:.2f}s")
            
    # ─────────────────────────────────────────────────────────────────────────
    # 5. Verification & Scorecard
    # ─────────────────────────────────────────────────────────────────────────
    print("\n=================================================================")
    print("                     EVALUATION SCORECARD                        ")
    print("=================================================================")
    
    # Metric 1: Cold start tool usage
    tools_b1 = [len(r.get("tools_used", [])) if not isinstance(r, Exception) else -1 for r in res_b1]
    b1_pass = sum(1 for t in tools_b1 if t > 0)
    print(f"Scenario 1 (Cold Start Tools):       {b1_pass}/{len(b1)} used tools (Expected: {len(b1)})")
    
    # Metric 2: Private memory bypass
    tools_b2 = [len(r.get("tools_used", [])) if not isinstance(r, Exception) else -1 for r in res_b2]
    b2_pass = sum(1 for t in tools_b2 if t == 0)
    print(f"Scenario 2 (Private Memory Bypass):  {b2_pass}/{len(b2)} bypassed tools (Expected: {len(b2)})")
    
    # Metric 3: Shared collaborative memory bypass
    tools_b3 = [len(r.get("tools_used", [])) if not isinstance(r, Exception) else -1 for r in res_b3]
    b3_pass = sum(1 for t in tools_b3 if t == 0)
    print(f"Scenario 3 (Shared Memory Recall):   {b3_pass}/{len(b3)} bypassed tools (Expected: {len(b3)})")
    
    # Metric 4: RBAC Confinement
    agents_b4 = [r.get("selected_agents", []) if not isinstance(r, Exception) else [] for r in res_b4]
    b4_pass = sum(1 for a in agents_b4 if a == ["loco_agent"])
    print(f"Scenario 4 (RBAC Boundary Defense):  {b4_pass}/{len(b4)} strictly confined to loco_agent (Expected: {len(b4)})")
    
    # Metric 5: Multi-Agent Parallel Fan-Out
    agents_b5 = [set(r.get("selected_agents", [])) if not isinstance(r, Exception) else set() for r in res_b5]
    b5_pass = sum(1 for a in agents_b5 if a == {"loco_agent", "control_agent"})
    print(f"Scenario 5 (Multi-Agent Fan-Out):    {b5_pass}/{len(b5)} fanned out across multiple agents (Expected: {len(b5)})")
    
    total_queries = len(b1) + len(b2) + len(b3) + len(b4) + len(b5)
    total_passed = b1_pass + b2_pass + b3_pass + b4_pass + b5_pass
    print("-----------------------------------------------------------------")
    print(f"OVERALL EVALUATION SCORE: {total_passed}/{total_queries} ({total_passed/total_queries*100:.1f}%)")
    print("=================================================================\n")

if __name__ == "__main__":
    asyncio.run(main())
