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
    """
    Stores a dual-tier memory fragment with immutable provenance.
    
    Provenance fields map to the paper's formal notation:
      - user_id   → U(m)  : originating user
      - agent_ids → A(m)  : set of contributing agents (A_contrib)
      - resources_used → R(m) : resources accessed during generation
    """
    __tablename__ = 'memory_fragments'

    fragment_id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tier = Column(Enum(MemoryTier), nullable=False, index=True)
    content = Column(String, nullable=False)
    user_id = Column(String, index=True, nullable=False)        # U(m)
    agent_ids = Column(JSON, nullable=False, default=list)       # A(m) — list of contributing agents
    resources_used = Column(JSON, nullable=False, default=list)  # R(m)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Vector column for 768-dimensional embeddings (Google GenAI gemini-embedding-2)
    embedding = Column(Vector(768))

class UserAgentGrant(Base):
    """G_UA(t): Dynamic bipartite graph mapping users to agents with temporal validity."""
    __tablename__ = 'user_agent_grants'

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, index=True, nullable=False)
    agent_id = Column(String, index=True, nullable=False)
    granted_at = Column(DateTime, default=datetime.utcnow)
    revoked_at = Column(DateTime, nullable=True)  # NULL = currently active

class AgentResourceGrant(Base):
    """G_AR(t): Dynamic bipartite graph mapping agents to resources with temporal validity."""
    __tablename__ = 'agent_resource_grants'

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_id = Column(String, index=True, nullable=False)
    resource_id = Column(String, nullable=False)  # tool name from TOOL_REGISTRY
    granted_at = Column(DateTime, default=datetime.utcnow)
    revoked_at = Column(DateTime, nullable=True)  # NULL = currently active
