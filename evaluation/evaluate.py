import asyncio
import json
from google import genai
from pydantic import BaseModel
import sys
import os

# Add parent directory to path so we can import from core
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from core.config import settings
from api.schemas import QueryRequest
from core.graph import app as graph_engine

# 1. Define Synthetic Dataset (IRCTC specific)
DATASET = [
    {
        "user_id": "u_loco_01",
        "user_role": "Loco Pilot",
        "query": "What are the troubleshooting steps for LHB pneumatic brake failure on train 12951?",
        "expected_agent": "loco_agent",
        "expected_knowledge": "Must mention isolating the brake cylinder, checking FIBA, and BP pressure."
    },
    {
        "user_id": "u_station_01",
        "user_role": "Station Master",
        "query": "Is train 12951 running late?",
        "expected_agent": "control_agent",
        "expected_knowledge": "Must mention schedule check or COA status."
    }
]

# 2. Pydantic Model for LLM Judge Structured Output
class Scorecard(BaseModel):
    accuracy_score: int
    reasoning: str

# 3. LLM-as-a-Judge Evaluation Logic
async def evaluate_query(client, data):
    print(f"\n[Running] Query: {data['query']}")
    
    # Run the graph
    initial_state = {
        "user_id": data["user_id"],
        "user_role": data["user_role"],
        "user_input": data["query"],
        "retrieved_context": [],
        "authorized_agents": [data["expected_agent"]], # Mock auth for eval simplicity
        "selected_agents": [data["expected_agent"]],
        "agent_responses": {},
        "final_response": None
    }
    
    try:
        config = {"configurable": {"thread_id": "eval_thread"}}
        final_state = await graph_engine.ainvoke(initial_state, config)
    except Exception as e:
        print(f"Error executing graph: {e}")
        return
        
    agents_used = final_state.get("selected_agents", [])
    actual_response = final_state.get("final_response", "")
    
    # Metric 1: Agent Utilization
    agent_match = data["expected_agent"] in agents_used
    print(f"  -> Agent Match: {agent_match} (Expected: {data['expected_agent']}, Got: {agents_used})")
    
    # Metric 2: Accuracy (LLM as a judge)
    judge_prompt = f"""
    Evaluate the AI's answer against the expected knowledge criteria.
    
    Query: {data['query']}
    Expected Knowledge Criteria: {data['expected_knowledge']}
    
    AI Answer: {actual_response}
    
    Score the accuracy on a scale of 0 to 10. Be strict.
    """
    
    response = client.models.generate_content(
        model=settings.primary_model_name,
        contents=judge_prompt,
        config={
            "response_mime_type": "application/json",
            "response_schema": Scorecard,
            "temperature": 0.0
        }
    )
    
    scorecard = Scorecard.model_validate_json(response.text)
    print(f"  -> Accuracy Score: {scorecard.accuracy_score}/10")
    print(f"  -> Judge Reasoning: {scorecard.reasoning}")

from core.db import init_db, AsyncSessionLocal
from core.models import UserAgentGrant
from sqlalchemy import text

async def setup_test_data():
    async with AsyncSessionLocal() as session:
        # Clear existing test grants to prevent duplicate errors
        await session.execute(text("DELETE FROM user_agent_grants WHERE user_id IN ('u_loco_01', 'u_station_01')"))
        
        # Inject mock grants for evaluation (canonical agent names)
        session.add(UserAgentGrant(user_id="u_loco_01", agent_id="loco_agent"))
        session.add(UserAgentGrant(user_id="u_station_01", agent_id="control_agent"))
        await session.commit()
        print("Mock user grants injected into database.")

async def main():
    print("Initializing Database...")
    await init_db()
    await setup_test_data()
    
    print("Starting LLMOps Evaluation Pipeline...")
    client = genai.Client(api_key=settings.google_api_key)
    
    for item in DATASET:
        await evaluate_query(client, item)
        
    print("\nEvaluation Complete.")

if __name__ == "__main__":
    asyncio.run(main())
