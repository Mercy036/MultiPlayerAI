from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from sentence_transformers import SentenceTransformer

from .models import UserMemoryModel
from .schemas import MemoryFragmentCreate, MemoryFragment

# Initialize local embedding model lazily. 
# BAAI/bge-small-en-v1.5 is extremely lightweight, fast, and high-performing on MTEB.
embedder = None

class VectorMemoryService:
    def __init__(self):
        self.embedder = embedder

    def get_embedding(self, text: str) -> List[float]:
        """Generate vector embedding for a given text."""
        if not self.embedder:
            try:
                self.embedder = SentenceTransformer("BAAI/bge-small-en-v1.5")
            except Exception as e:
                print(f"Warning: Could not load embedding model. {e}")
                # Fallback mock embedding if model failed to load in constrained environment
                return [0.0] * 384
        return self.embedder.encode(text).tolist()

    async def write_user_memory(self, session: AsyncSession, fragment_data: MemoryFragmentCreate):
        """
        Write policy: Computes embedding and persists memory fragment into PGVector.
        """
        embedding = self.get_embedding(fragment_data.content)
        
        # Serialize metadata
        metadata = {
            "agents_invoked": fragment_data.agents_invoked,
            "resources_used": fragment_data.resources_used,
            "summary_keywords": fragment_data.summary_keywords
        }
        
        db_memory = UserMemoryModel(
            invoking_user=fragment_data.invoking_user,
            content=fragment_data.content,
            is_public=fragment_data.is_public,
            embedding=embedding,
            metadata_=metadata
        )
        
        session.add(db_memory)
        await session.commit()
        await session.refresh(db_memory)
        return db_memory

    async def read_user_memory(self, session: AsyncSession, user_id: str, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Read policy: Retrieves top-k semantically relevant fragments for a given user.
        The user has access to their own private memory and universal public memory.
        """
        query_embedding = self.get_embedding(query)
        
        # We query the DB for memories that belong to this user OR are public
        stmt = select(UserMemoryModel).filter(
            or_(
                UserMemoryModel.invoking_user == user_id,
                UserMemoryModel.is_public == True
            )
        ).order_by(
            UserMemoryModel.embedding.cosine_distance(query_embedding)
        ).limit(top_k)
        
        results = await session.execute(stmt)
        memories = results.scalars().all()
        
        # Map to dicts
        return [
            {
                "fragment_id": m.fragment_id,
                "invoking_user": m.invoking_user,
                "content": m.content,
                "is_public": m.is_public,
                "timestamp": str(m.timestamp),
                "metadata": m.metadata_
            } for m in memories
        ]

# Singleton instance
memory_service = VectorMemoryService()
