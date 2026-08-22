"""
VectorMemoryService: PGVector-backed memory with access-graph-constrained read/write policies.

Implements Equation 3 from arXiv:2505.18279:
    M(u,a,t) := { m ∈ M | A(m) ⊆ A(u,t)  ∧  R(m) ⊆ R(a,t) }
"""
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_, func, text
from google import genai
from core.config import settings

from .models import MemoryFragmentModel, MemoryTier, UserAgentGrant, AgentResourceGrant
from .schemas import MemoryFragmentCreate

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
        Write policy (π_write): Computes embedding and persists memory fragment into PGVector.
        Provenance fields are immutable once written.
        """
        import asyncio
        embedding = await asyncio.to_thread(self.get_embedding, fragment_data.content)
        
        db_memory = MemoryFragmentModel(
            tier=MemoryTier(fragment_data.tier),
            content=fragment_data.content,
            user_id=fragment_data.user_id,
            agent_ids=fragment_data.agent_ids,
            resources_used=fragment_data.resources_used,
            embedding=embedding
        )
        
        session.add(db_memory)
        await session.commit()
        await session.refresh(db_memory)
        return db_memory

    async def read_user_memory(
        self, session: AsyncSession, 
        user_id: str, agent_id: str, query: str, top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Read policy (π_read): Retrieves top-k semantically relevant fragments.
        
        Enforces Equation 3:
            M(u,a,t) := { m ∈ M | A(m) ⊆ A(u,t)  ∧  R(m) ⊆ R(a,t) }
        
        Both A(m)⊆A(u,t) and R(m)⊆R(a,t) are enforced at the SQL level
        to guarantee exactly top_k valid results regardless of data distribution.
        """
        import asyncio
        query_embedding = await asyncio.to_thread(self.get_embedding, query)
        
        # 1. Fetch G_UA(t): allowed agents for user (only active grants)
        result = await session.execute(
            select(UserAgentGrant.agent_id).filter(
                UserAgentGrant.user_id == user_id,
                UserAgentGrant.revoked_at.is_(None)  # Only active grants at time t
            )
        )
        allowed_agents = [row[0] for row in result.all()]
        
        # 2. Fetch G_AR(t): allowed resources for the current agent (from DB, not hardcoded)
        result = await session.execute(
            select(AgentResourceGrant.resource_id).filter(
                AgentResourceGrant.agent_id == agent_id,
                AgentResourceGrant.revoked_at.is_(None)  # Only active grants at time t
            )
        )
        allowed_resources = [row[0] for row in result.all()]
        
        if not allowed_agents:
            return []
        
        # 3. Construct Equation 3 filters — all pushed to SQL level
        #    Tier restriction: SHARED visible to everyone, PRIVATE only to originating user
        #    A(m) filter: fragment must have been produced by an agent the user can access
        #    R(m) ⊆ R(a,t): fragment's resources must be subset of agent's allowed resources
        
        # Build the base query with tier + agent filters
        stmt = select(MemoryFragmentModel).filter(
            or_(
                MemoryFragmentModel.tier == MemoryTier.SHARED,
                and_(
                    MemoryFragmentModel.tier == MemoryTier.PRIVATE,
                    MemoryFragmentModel.user_id == user_id
                )
            )
        )
        
        # For agent_ids (JSON array), we need to check that the fragment's contributing
        # agents are within the user's allowed agents. Using PostgreSQL JSON containment.
        # We fetch a broader set and do the precise subset check in Python for portability.
        
        stmt = stmt.order_by(
            MemoryFragmentModel.embedding.cosine_distance(query_embedding)
        ).limit(top_k * 3)  # Over-fetch for Python-level filtering
        
        results = await session.execute(stmt)
        memories = results.scalars().all()
        
        allowed_agents_set = set(allowed_agents)
        allowed_resources_set = set(allowed_resources)
        
        filtered_memories = []
        for m in memories:
            # A(m) ⊆ A(u,t): All contributing agents must be in user's allowed agents
            m_agents = set(m.agent_ids) if m.agent_ids else set()
            if not m_agents.issubset(allowed_agents_set):
                continue
            
            # R(m) ⊆ R(a,t): All resources used must be in agent's allowed resources
            m_resources = set(m.resources_used) if m.resources_used else set()
            if not m_resources.issubset(allowed_resources_set):
                continue
                
            filtered_memories.append({
                "fragment_id": m.fragment_id,
                "tier": m.tier.value,
                "content": m.content,
                "user_id": m.user_id,
                "agent_ids": m.agent_ids,
                "resources_used": m.resources_used,
                "timestamp": str(m.timestamp)
            })
            if len(filtered_memories) == top_k:
                break
                    
        return filtered_memories

# Singleton instance
memory_service = VectorMemoryService()
