from .contracts import AgentTask, Proposal
from .server import create_app


def run(task: AgentTask) -> Proposal:
    return Proposal(specialists=["engineering", "finance"], allowed_tools=["safe_search"])


app = create_app("supervisor", run)
