from sqlalchemy import Column, String, Boolean, DateTime, JSON
from sqlalchemy.orm import declarative_base
from pgvector.sqlalchemy import Vector
from datetime import datetime
import uuid

Base = declarative_base()

import enum
from sqlalchemy import Enum

class MemoryTier(enum.Enum):
    PRIVATE = "private"
    SHARED = "shared"

class MemoryFragmentModel(Base):
    __tablename__ = 'memory_fragments'

    fragment_id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tier = Column(Enum(MemoryTier), nullable=False, index=True)
    content = Column(String, nullable=False)
    user_id = Column(String, index=True, nullable=False)   # U(m)
    agent_id = Column(String, index=True, nullable=False)  # A(m)
    resources_used = Column(JSON, nullable=False)          # R(m)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Vector column for 768-dimensional embeddings (Google GenAI text-embedding-004)
    embedding = Column(Vector(768))

class UserAgentGrant(Base):
    """G_UA: Maps which users can access which agents dynamically."""
    __tablename__ = 'user_agent_grants'

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, index=True, nullable=False)
    agent_id = Column(String, index=True, nullable=False)
