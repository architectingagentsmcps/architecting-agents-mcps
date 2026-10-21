from .contracts import AgentTask, Proposal
from .server import create_app


def run(task: AgentTask) -> Proposal:
    checks = [e.text == e.source_span and e.content_digest == e.source_digest
              for e in task.evidence]
    passed = bool(checks) and all(checks)
    return Proposal(passed=passed, checks_executed=len(checks),
                    rule="nonempty citations; exact visible source spans and content digest match",
                    status="completed" if passed else "partial",
                    reason_code=None if passed else "EVIDENCE_INSUFFICIENT")


app = create_app("verifier", run)
