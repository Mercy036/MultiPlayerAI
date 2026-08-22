"""
Async PostgreSQL seeding from access_graph.json.

Populates G_UA (UserAgentGrant) and G_AR (AgentResourceGrant) tables
for demonstration and prototyping purposes. Idempotent — skips
rows that already exist.
"""
import json
import logging
from pathlib import Path
from sqlalchemy import select

from core.db import AsyncSessionLocal
from core.models import UserAgentGrant, AgentResourceGrant

logger = logging.getLogger(__name__)

# Default user-to-role mapping for demo seeding
# In production, these would come from an IAM/directory service
DEFAULT_USER_ROLE_MAP = {
    "loco_pilot": "lp_001",
    "train_manager": "tm_001",
    "section_controller": "sc_001",
    "station_master": "sm_001",
    "cw_txr": "cw_001",
    "strategy_director": "sd_001"
}


async def seed_access_graph(user_role_map: dict | None = None):
    """
    Reads access_graph.json and seeds UserAgentGrant + AgentResourceGrant tables.
    
    Args:
        user_role_map: Optional mapping of role_name -> user_id. If None, uses defaults.
    """
    config_path = Path(__file__).parent.parent / "config" / "access_graph.json"
    if not config_path.exists():
        logger.warning(f"access_graph.json not found at {config_path}. Skipping seed.")
        return
    
    with open(config_path, "r") as f:
        data = json.load(f)
    
    role_map = user_role_map or DEFAULT_USER_ROLE_MAP
    
    async with AsyncSessionLocal() as session:
        # ── Seed G_UA: User → Agent grants ──
        roles = data.get("roles", {})
        for role_name, agent_ids in roles.items():
            user_id = role_map.get(role_name)
            if not user_id:
                logger.warning(f"No user_id mapping for role '{role_name}'. Skipping.")
                continue
            
            for agent_id in agent_ids:
                # Check if grant already exists (idempotent)
                result = await session.execute(
                    select(UserAgentGrant).filter_by(
                        user_id=user_id, agent_id=agent_id
                    ).filter(UserAgentGrant.revoked_at.is_(None))
                )
                if result.scalar_one_or_none():
                    continue
                
                grant = UserAgentGrant(user_id=user_id, agent_id=agent_id)
                session.add(grant)
        
        # ── Seed G_AR: Agent → Resource grants ──
        agents = data.get("agents", {})
        for agent_id, agent_config in agents.items():
            for tool_name in agent_config.get("tools", []):
                # Check if grant already exists (idempotent)
                result = await session.execute(
                    select(AgentResourceGrant).filter_by(
                        agent_id=agent_id, resource_id=tool_name
                    ).filter(AgentResourceGrant.revoked_at.is_(None))
                )
                if result.scalar_one_or_none():
                    continue
                
                grant = AgentResourceGrant(agent_id=agent_id, resource_id=tool_name)
                session.add(grant)
        
        await session.commit()
        logger.info("Access graph seeded successfully from access_graph.json.")
        print("Access graph seeded successfully.")
