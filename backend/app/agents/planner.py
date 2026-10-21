from .contracts import AgentTask, Proposal, Step
from .server import create_app


def run(task: AgentTask) -> Proposal:
    return Proposal(plan=[
        Step(id=1, tool="safe_search", goal=task.objective, depends_on=[]),
        Step(id=2, operator="source_span_verifier",
             goal="Resolve each citation against visible persisted source", depends_on=[1]),
    ])


app = create_app("planner", run)
