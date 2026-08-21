"""
Dynamic bipartite access graphs, per Collaborative Memory (arXiv:2505.18279), Sec 3.1.

  G_UA(t) ⊆ U × A : which users may invoke which agents at time t
  G_AR(t) ⊆ A × R : which agents may query which resources at time t

These are the two graphs the whole "information asymmetry" story in the blueprint
rests on (Loco Pilot ↔ loco_agent, Section Controller ↔ control_agent, etc).
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class AccessGraph:
    user_agent: dict[str, set[str]] = field(default_factory=dict)
    agent_resource: dict[str, set[str]] = field(default_factory=dict)

    # ---------- loading ----------
    @classmethod
    def from_json(cls, path: str | Path) -> "AccessGraph":
        raw = json.loads(Path(path).read_text())
        return cls(
            user_agent={u: set(agents) for u, agents in raw["user_agent"].items()},
            agent_resource={a: set(res) for a, res in raw["agent_resource"].items()},
        )

    # ---------- queries: A(u,t) and R(a,t) from the paper ----------
    def agents_for(self, user: str) -> set[str]:
        return self.user_agent.get(user, set())

    def resources_for(self, agent: str) -> set[str]:
        return self.agent_resource.get(agent, set())

    def can_invoke(self, user: str, agent: str) -> bool:
        return agent in self.agents_for(user)

    def can_access(self, agent: str, resource: str) -> bool:
        return resource in self.resources_for(agent)

    # ---------- dynamic grant/revoke (paper's Scenario 3) ----------
    def grant_user_agent(self, user: str, agent: str) -> None:
        self.user_agent.setdefault(user, set()).add(agent)

    def revoke_user_agent(self, user: str, agent: str) -> None:
        self.user_agent.get(user, set()).discard(agent)

    def transfer_user_agent(self, from_user: str, to_user: str, agent: str) -> None:
        """e.g. relief pilot takes over at Prayagraj: revoke the original, grant the new one."""
        self.revoke_user_agent(from_user, agent)
        self.grant_user_agent(to_user, agent)
