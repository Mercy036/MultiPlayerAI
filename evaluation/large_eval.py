import asyncio
import time
import json
import uuid
from core.db import init_db, AsyncSessionLocal
from core.models import UserAgentGrant
from core.graph import app as graph
from langchain_core.outputs import ChatResult, ChatGeneration
from langchain_core.messages import AIMessage
from langchain_core.messages.tool import ToolCall
from unittest.mock import patch

# 1. Dataset Generation
def generate_dataset():
    queries = []
    # 50 Unique queries (Should all use tools)
    for i in range(50):
        queries.append({
            "user_id": f"u_station_01",
            "user_role": "Station Master",
            "query": f"Is train {1000 + i} running late?",
            "expected_agent": "operations_agent",
            "type": "unique"
        })
    # 25 Identical queries by the same user (Should use PRIVATE memory, NO tools)
    for i in range(25):
        queries.append({
            "user_id": f"u_station_01",
            "user_role": "Station Master",
            "query": f"Is train 1000 running late?",
            "expected_agent": "operations_agent",
            "type": "identical_private"
        })
    # 25 Identical queries by a DIFFERENT user (Should use SHARED memory, NO tools)
    for i in range(25):
        queries.append({
            "user_id": f"u_station_02",
            "user_role": "Station Master",
            "query": f"Is train 1000 running late?",
            "expected_agent": "operations_agent",
            "type": "identical_shared"
        })
    return queries

# 2. Mock LLM for Evaluation to bypass 429 Rate Limits
async def mock_agenerate(*args, **kwargs):
    messages = args[1]
    last_msg = messages[-1].content if messages else ""
    
    # Check if the memory context injected by memory_service contains the answer
    if "[COA API]" in last_msg or "running 15 minutes late" in last_msg:
        # The agent sees the answer in memory. Return a direct answer, NO tool call.
        return ChatResult(generations=[ChatGeneration(message=AIMessage(content="Train is late (derived from memory)."))])
    else:
        # Memory is empty. The agent must use the tool.
        tc = ToolCall(name="get_coa_status", args={"train_id": "1000"}, id="mock_tc_123")
        return ChatResult(generations=[ChatGeneration(message=AIMessage(content="", tool_calls=[tc]))])

# 3. Execution Engine
async def process_batch(graph, queries_batch):
    tasks = []
    for q in queries_batch:
        inputs = {
            "user_id": q["user_id"],
            "user_role": q["user_role"],
            "user_input": q["query"],
            "retrieved_context": [],
            "authorized_agents": [], # Coordinator node will populate this
            "selected_agents": [],
            "agent_responses": {},
            "tools_used": []
        }
        config = {"configurable": {"thread_id": str(uuid.uuid4())}}
        tasks.append(graph.ainvoke(inputs, config))
    
    results = await asyncio.gather(*tasks, return_exceptions=True)
    
    # After batch completes, trigger memory extraction for each successful result
    from core.memory import process_and_store_memory
    memory_tasks = []
    for res in results:
        if not isinstance(res, Exception):
            memory_tasks.append(process_and_store_memory(res))
    
    if memory_tasks:
        await asyncio.gather(*memory_tasks, return_exceptions=True)
        
    return results

async def setup_test_data():
    async with AsyncSessionLocal() as session:
        from sqlalchemy import text
        await session.execute(text("DELETE FROM user_agent_grants WHERE user_id IN ('u_station_01', 'u_station_02')"))
        session.add(UserAgentGrant(user_id="u_station_01", agent_id="operations_agent"))
        session.add(UserAgentGrant(user_id="u_station_02", agent_id="operations_agent"))
        await session.commit()
        print("Mock user grants injected into database.")

async def main():
    print("Initializing Database...")
    await init_db()
    await setup_test_data()
    
    print("Generating Dataset...")
    dataset = generate_dataset()
    batch_1 = dataset[:50] # Unique queries (Should use tools)
    batch_2 = dataset[50:75] # Identical Private
    batch_3 = dataset[75:] # Identical Shared
    
    print("Starting LLMOps Memory Evaluation Pipeline (with Mocked LLM)...")
    
    # We patch the ChatGoogleGenerativeAI _agenerate method to simulate agent decisions
    with patch("langchain_google_genai.ChatGoogleGenerativeAI._agenerate", new=mock_agenerate):
        # We also need to mock the coordinator node since it calls the raw genai client
        with patch("google.genai.Client") as mock_client:
            async def dynamic_generate_content(*args, **kwargs):
                class MockResponse:
                    pass
                req_contents = kwargs.get("contents", "")
                res = MockResponse()
                if "select the strictly necessary agents" in req_contents:
                    res.text = '{"selected_agents": ["operations_agent"]}'
                else:
                    # Memory extraction
                    res.text = '[COA API] Train 1000 running 15 minutes late'
                return res
            
            # Setup a deep mock for client.aio.models.generate_content
            import unittest.mock
            mock_aio = unittest.mock.MagicMock()
            mock_models = unittest.mock.MagicMock()
            mock_models.generate_content = dynamic_generate_content
            mock_aio.models = mock_models
            
            # Setup a deep mock for client.models.embed_content
            mock_sync_models = unittest.mock.MagicMock()
            class MockEmbedResponse:
                class MockEmbedding:
                    values = [0.0] * 768
                embeddings = [MockEmbedding()]
            mock_sync_models.embed_content = unittest.mock.MagicMock(return_value=MockEmbedResponse())
            
            mock_client_instance = mock_client.return_value
            mock_client_instance.aio = mock_aio
            mock_client_instance.models = mock_sync_models
            
            print(f"--> Firing Batch 1: {len(batch_1)} Unique Queries concurrently...")
            t0 = time.time()
            res_b1 = await process_batch(graph, batch_1)
            print(f"Batch 1 finished in {time.time()-t0:.2f}s")
            
            # Allow background memory extraction tasks to finish writing to PostgreSQL
            print("Waiting 5 seconds for async memory extraction to settle...")
            await asyncio.sleep(5)
            
            print(f"--> Firing Batch 2: {len(batch_2)} Identical Private Queries concurrently...")
            t0 = time.time()
            res_b2 = await process_batch(graph, batch_2)
            print(f"Batch 2 finished in {time.time()-t0:.2f}s")
            
            print(f"--> Firing Batch 3: {len(batch_3)} Identical Shared Queries concurrently...")
            t0 = time.time()
            res_b3 = await process_batch(graph, batch_3)
            print(f"Batch 3 finished in {time.time()-t0:.2f}s")
            
    # Evaluation
    print("\n--- EVALUATION RESULTS ---")
    if any(isinstance(r, Exception) for r in res_b1):
        print("Batch 1 Encountered Exceptions! First exception:")
        print(next(r for r in res_b1 if isinstance(r, Exception)))
    
    # Validate Batch 1 (Tools should be used for every single query because memory was empty)
    tools_b1 = [len(r.get("tools_used", [])) if not isinstance(r, Exception) else -1 for r in res_b1]
    b1_success = sum(1 for t in tools_b1 if t > 0)
    print(f"Batch 1 (Unique): {b1_success}/{len(batch_1)} used tools (Expected: {len(batch_1)})")
    
    # Validate Batch 2 (Tools should NOT be used because PRIVATE memory should answer it)
    tools_b2 = [len(r.get("tools_used", [])) if not isinstance(r, Exception) else -1 for r in res_b2]
    b2_success = sum(1 for t in tools_b2 if t == 0)
    print(f"Batch 2 (Private Memory Recall): {b2_success}/{len(batch_2)} bypassed tools (Expected: {len(batch_2)})")
    
    # Validate Batch 3 (Tools should NOT be used because SHARED memory should answer it)
    tools_b3 = [len(r.get("tools_used", [])) if not isinstance(r, Exception) else -1 for r in res_b3]
    b3_success = sum(1 for t in tools_b3 if t == 0)
    print(f"Batch 3 (Shared Memory Recall): {b3_success}/{len(batch_3)} bypassed tools (Expected: {len(batch_3)})")

if __name__ == "__main__":
    asyncio.run(main())
