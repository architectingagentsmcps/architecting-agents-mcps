import re

from .contracts import AgentTask, Proposal
from .server import create_app


def run(task: AgentTask) -> Proposal:
    tokens = set(re.findall(r"[a-z0-9]+", task.objective.lower()))
    finance = bool(tokens & {"finance", "budget", "cost", "invoice", "expense", "expenses", "reimbursement"})
    engineering = bool(tokens & {"engineering", "atlas", "availability", "incident"})
    if finance == engineering:
        return Proposal(status="partial", reason_code="EVIDENCE_INSUFFICIENT")
    return Proposal(route="finance" if finance else "engineering")


app = create_app("router", run)
