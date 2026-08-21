from sqlalchemy import Column, String, Boolean, DateTime, JSON
from sqlalchemy.orm import declarative_base
from pgvector.sqlalchemy import Vector
from datetime import datetime
import uuid

Base = declarative_base()

class UserMemoryModel(Base):
    __tablename__ = 'user_memory'

    fragment_id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    invoking_user = Column(String, index=True, nullable=False)
    content = Column(String, nullable=False)
    is_public = Column(Boolean, default=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Vector column for 384-dimensional embeddings (e.g., from BAAI/bge-small-en-v1.5)
    embedding = Column(Vector(384))
    
    # Store agents_invoked, resources_used, summary_keywords as JSONB
    metadata_ = Column("metadata", JSON)

class AgentMemoryModel(Base):
    __tablename__ = 'agent_memory'

    fragment_id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_id = Column(String, index=True, nullable=False)
    content = Column(String, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    embedding = Column(Vector(384))
    metadata_ = Column("metadata", JSON)
