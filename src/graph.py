"""
LangGraph skeleton for the incident-response multi-agent system.

Maps onto Figure 7 of arXiv:2505.18279:
    user query -> Coordinator -> {authorized agents in parallel} -> Aggregator -> response

Each agent node reads through π_read (filtered by the access graph), calls whatever
mock resources it's authorized for, generates a response, and writes back through
π_write (private always; promoted to shared per the write policy).

NOTE on state: LangGraph runs the fanned-out agent nodes in parallel, so any state key
they write to needs a reducer (Annotated[..., merge_fn]) instead of a plain type, or you'll
hit InvalidUpdateError. `hits`/`responses` below show the pattern for lists/dicts.
"""
from __future__ import annotations

import operator
from typing import Annotated, Callable, Optional, TypedDict

from langgraph.graph import END, StateGraph

from .access_graph import AccessGraph
from .agents.prompts import AGENT_PROMPTS
from .memory import CollaborativeMemory
from .mock_resources import RESOURCE_FUNCS
from .policies import read_policy, write_policy


def _merge_dicts(a: dict, b: dict) -> dict:
    out = dict(a)
    out.update(b)
    return out


class IncidentState(TypedDict):
    user: str
    query: str
    active_agents: list[str]
    responses: Annotated[dict[str, str], _merge_dicts]
    agents_invoked: Annotated[list[str], operator.add]
    final_response: Optional[str]


LlmCall = Callable[[str, str], str]  # (system_prompt, user_prompt) -> text


def build_graph(access_graph: AccessGraph, memory: CollaborativeMemory, llm_call: LlmCall):
    """
    llm_call: your Anthropic/OpenAI wrapper, e.g.
        def llm_call(system_prompt, user_prompt):
            resp = client.messages.create(model=..., system=system_prompt,
                                           messages=[{"role": "user", "content": user_prompt}])
            return resp.content[0].text
    Kept as an injected dependency so this module has no SDK coupling and is easy to
    unit-test with a stub.
    """

    def coordinator(state: IncidentState) -> dict:
        # TODO: replace with real intent routing (e.g. an LLM classifying the query);
        # for the demo, route purely on what the requesting user's role is allowed to invoke.
        return {"active_agents": sorted(access_graph.agents_for(state["user"]))}

    def make_agent_node(agent_name: str):
        def node(state: IncidentState) -> dict:
            context = read_policy(memory, user=state["user"], agent=agent_name, graph=access_graph)
            resources_used = access_graph.resources_for(agent_name)

            resource_snippets = []
            for r in resources_used:
                fn = RESOURCE_FUNCS.get(r)
                if fn:
                    # TODO: pass real args (train_id / coach / section / pilot_id) — pull
                    # these from state once you extend IncidentState with the live incident.
                    resource_snippets.append(f"{r}: <fetched via {fn.__name__}(...)>")

            system_prompt = AGENT_PROMPTS[agent_name]
            user_prompt = (
                f"Query: {state['query']}\n\n"
                f"Relevant memory:\n{context}\n\n"
                f"Available resources:\n" + "\n".join(resource_snippets)
            )
            output = llm_call(system_prompt, user_prompt)

            # Always write privately; promote to shared when this agent's output represents
            # a state change others need (Event t=3 in the blueprint). TODO: replace this
            # always-True stub with a real decision (rule-based or an LLM judge call).
            write_policy(memory, raw_output=output, user=state["user"], agent=agent_name,
                         resources_used=resources_used, tier="private")
            promote_to_shared = True
            if promote_to_shared:
                write_policy(memory, raw_output=output, user=state["user"], agent=agent_name,
                             resources_used=resources_used, tier="shared")

            return {"responses": {agent_name: output}, "agents_invoked": [agent_name]}
        return node

    def aggregator(state: IncidentState) -> dict:
        responses = state["responses"]
        if len(responses) == 1:
            final = next(iter(responses.values()))
        elif responses:
            final = "\n\n".join(f"[{agent}]\n{resp}" for agent, resp in responses.items())
        else:
            final = "No authorized agent could handle this query."
        return {"final_response": final}

    graph = StateGraph(IncidentState)
    graph.add_node("coordinator", coordinator)
    for agent_name in AGENT_PROMPTS:
        graph.add_node(agent_name, make_agent_node(agent_name))
    graph.add_node("aggregator", aggregator)

    graph.set_entry_point("coordinator")

    def router(state: IncidentState) -> list[str]:
        return state["active_agents"] or ["aggregator"]

    graph.add_conditional_edges("coordinator", router, list(AGENT_PROMPTS) + ["aggregator"])
    for agent_name in AGENT_PROMPTS:
        graph.add_edge(agent_name, "aggregator")
    graph.add_edge("aggregator", END)

    return graph.compile()
