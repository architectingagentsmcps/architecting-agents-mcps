from .contracts import AgentTask, Proposal
from .server import create_app


def run(task: AgentTask) -> Proposal:
    return Proposal(tool="safe_search", query=task.objective, top_k=5,
                    allowed_tools=["safe_search"])


app = create_app("executor", run)
