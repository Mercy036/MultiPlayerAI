"""
Dual-tier Collaborative Memory with immutable provenance, per arXiv:2505.18279 Sec 3.2-3.4.

  M = M_private ∪ M_shared
  M(u,a,t) := { m ∈ M | A(m) ⊆ A(u,t)  ∧  R(m) ⊆ R(a,t) }        (Eq. 3)

Simplified here to one contributing agent per fragment (matches the blueprint's
usage): a fragment is visible to (user u, agent a) if
  - private fragments: u is the fragment's own user, AND
  - the fragment's agent is one u is currently allowed to invoke, AND
  - every resource the fragment touched is one a is currently allowed to access.
"""
from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Literal

from .access_graph import AccessGraph

Tier = Literal["private", "shared"]


@dataclass(frozen=True)
class MemoryFragment:
    content: str
    user: str                  # U(m) — originating user
    agent: str                 # A(m) — processing agent
    resources: frozenset[str]  # R(m) — resources accessed while generating this fragment
    tier: Tier
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


class CollaborativeMemory:
    def __init__(self) -> None:
        self._fragments: list[MemoryFragment] = []

    def write(self, fragment: MemoryFragment) -> None:
        self._fragments.append(fragment)

    def write_private(self, *, content: str, user: str, agent: str, resources: set[str]) -> MemoryFragment:
        frag = MemoryFragment(content=content, user=user, agent=agent,
                               resources=frozenset(resources), tier="private")
        self.write(frag)
        return frag

    def write_shared(self, *, content: str, user: str, agent: str, resources: set[str]) -> MemoryFragment:
        frag = MemoryFragment(content=content, user=user, agent=agent,
                               resources=frozenset(resources), tier="shared")
        self.write(frag)
        return frag

    def read(self, *, user: str, agent: str, graph: AccessGraph) -> list[MemoryFragment]:
        allowed_agents = graph.agents_for(user)
        allowed_resources = graph.resources_for(agent)

        out = []
        for m in self._fragments:
            if m.tier == "private" and m.user != user:
                continue
            if m.agent not in allowed_agents:
                continue
            if not m.resources.issubset(allowed_resources):
                continue
            out.append(m)
        return sorted(out, key=lambda f: f.created_at)

    def all(self) -> list[MemoryFragment]:
        return list(self._fragments)
