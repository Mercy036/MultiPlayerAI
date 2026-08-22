from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_
from google import genai
from core.config import settings

from .models import MemoryFragmentModel, MemoryTier, UserAgentGrant
from .schemas import MemoryFragmentCreate
from core.agents import AGENT_TOPOLOGY

class VectorMemoryService:
    def __init__(self):
        self.client = None

    def get_client(self):
        if not self.client:
            self.client = genai.Client(api_key=settings.google_api_key)
        return self.client

    def get_embedding(self, text: str) -> List[float]:
        """Generate vector embedding for a given text using Google GenAI."""
        client = self.get_client()
        try:
            # gemini-embedding-2 returns 768 dimensions
            response = client.models.embed_content(
                model="gemini-embedding-2",
                contents=text,
            )
            return response.embeddings[0].values
        except Exception as e:
            print(f"Warning: Could not get embedding. {e}")
            return [0.0] * 768

    async def write_user_memory(self, session: AsyncSession, fragment_data: MemoryFragmentCreate):
        """
        Write policy: Computes embedding and persists memory fragment into PGVector.
        """
        import asyncio
        embedding = await asyncio.to_thread(self.get_embedding, fragment_data.content)
        
        db_memory = MemoryFragmentModel(
            tier=MemoryTier(fragment_data.tier),
            content=fragment_data.content,
            user_id=fragment_data.user_id,
            agent_id=fragment_data.agent_id,
            resources_used=fragment_data.resources_used,
            embedding=embedding
        )
        
        session.add(db_memory)
        await session.commit()
        await session.refresh(db_memory)
        return db_memory

    async def read_user_memory(self, session: AsyncSession, user_id: str, agent_id: str, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Read policy: Retrieves top-k semantically relevant fragments.
        Enforces Equation 3: M(u,a,t) := {m ∈ M | A(m) ⊆ A(u,t) ∧ R(m) ⊆ R(a,t)}
        """
        import asyncio
        query_embedding = await asyncio.to_thread(self.get_embedding, query)
        
        # 1. Fetch G_UA allowed agents for user
        result = await session.execute(
            select(UserAgentGrant.agent_id).filter(UserAgentGrant.user_id == user_id)
        )
        allowed_agents = [row[0] for row in result.all()]
        
        # 2. Fetch G_AR allowed resources for the current agent
        allowed_resources = AGENT_TOPOLOGY.get(agent_id, {}).get("tools", [])
        
        if not allowed_agents:
            return []
            
        # 3. Construct Equation 3 filters
        stmt = select(MemoryFragmentModel).filter(
            # Tier restriction: Shared to everyone, or Private to the originating user
            or_(
                MemoryFragmentModel.tier == MemoryTier.SHARED,
                and_(
                    MemoryFragmentModel.tier == MemoryTier.PRIVATE,
                    MemoryFragmentModel.user_id == user_id
                )
            ),
            # A(m) ⊆ A(u,t): The fragment's agent must be in the user's currently allowed agents
            MemoryFragmentModel.agent_id.in_(allowed_agents)
        ).order_by(
            MemoryFragmentModel.embedding.cosine_distance(query_embedding)
        ).limit(top_k * 3) # Fetch slightly more to filter JSON in-memory
        
        results = await session.execute(stmt)
        memories = results.scalars().all()
        
        filtered_memories = []
        for m in memories:
            m_resources = set(m.resources_used) if m.resources_used else set()
            a_resources = set(allowed_resources)
            # R(m) ⊆ R(a,t): Fragment's resources must be in the current agent's allowed resources
            if m_resources.issubset(a_resources):
                filtered_memories.append({
                    "fragment_id": m.fragment_id,
                    "tier": m.tier.value,
                    "content": m.content,
                    "user_id": m.user_id,
                    "agent_id": m.agent_id,
                    "resources_used": m.resources_used,
                    "timestamp": str(m.timestamp)
                })
                if len(filtered_memories) == top_k:
                    break
                    
        return filtered_memories

# Singleton instance
memory_service = VectorMemoryService()
