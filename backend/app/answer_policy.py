"""Fail-closed acceptance for the demo's small factual task language, not general NLP."""

import re


VERSION = "supported-facts-v1"
ENTITIES = {"atlas", "ledger", "database", "engineering", "finance", "expense"}
QUERY_WORDS = ENTITIES | {
    "a", "an", "the", "what", "which", "who", "how", "is", "are", "does", "do", "has",
    "have", "of", "for", "on", "by", "and", "service", "policy", "reimbursements",
    "owner", "owned", "owns", "availability", "target", "depends", "dependency",
    "dependencies", "budget", "cost", "limit", "receipts", "receipt", "requires",
    "required", "approves", "expenses", "all", "incident",
}
INTENTS = {
    "owner": {"owner", "owned", "owns", "who", "incident"},
    "dependency": {"depends", "dependency", "dependencies"},
    "target": {"availability", "target"},
    "budget": {"budget", "cost"},
    "expense": {"expense", "expenses", "reimbursements", "receipts", "receipt", "limit", "approves"},
}
RULES = [
    ("owner", r"(?:Atlas|Ledger|Database) (?:is owned by|owned by|owner is) (?:Engineering|Finance)"),
    ("owner", r"(?:Engineering|Finance) owns (?:Atlas|Ledger|Database)"),
    ("dependency", r"(?:Atlas|Ledger|Database) depends on (?:Atlas|Ledger|Database)"),
    ("target", r"(?:Enterprise )?(?:Atlas|Ledger|Database) (?:availability )?target=\d+(?:\.\d+)?"),
    ("budget", r"Finance budget=\d+(?:\.\d+)?(?: USD)?"),
    ("expense", r"(?:The )?expense policy requires receipts(?: for all reimbursements)?"),
    ("expense", r"Expense reimbursements require receipts"),
    ("expense", r"(?:The )?expense policy has expense_limit=\d+(?:\.\d+)? USD"),
    ("expense", r"Expense limit=\d+(?:\.\d+)?"),
    ("expense", r"Finance approves (?:expenses|expense reimbursements)"),
    ("expense", r"The expense policy requires \d+(?:\.\d+)? (?:reviewers?|approvals?|receipts?) for (?:travel|lodging)"),
]


def words(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.casefold()))


def accepted_spans(query: str, text: str) -> list[tuple[int, int]]:
    tokens = words(query)
    subjects = tokens & ENTITIES
    if not subjects or tokens - QUERY_WORDS:
        return []
    intents = {kind for kind, terms in INTENTS.items() if tokens & terms}
    spans = []
    for match in re.finditer(r"\S(?:.*?)(?:[.!?](?=\s|$)|$)", text, re.DOTALL):
        start, end = match.span()
        while end > start and text[end - 1].isspace():
            end -= 1
        sentence = text[start:end]
        plain = sentence.rstrip(".!?")
        if not subjects & words(plain):
            continue
        for kind, pattern in RULES:
            if (not intents or kind in intents) and re.fullmatch(pattern, plain, re.IGNORECASE):
                spans.append((start, end))
                break
    return spans


def supported_citations(query: str, evidence: list[dict]) -> list[dict]:
    selected = []
    for chunk in evidence:
        for start, end in accepted_spans(query, chunk["text"]):
            selected.append({**chunk, "text": chunk["text"][start:end],
                             "start": chunk["start"] + start, "end": chunk["start"] + end})
    return selected[:8]


def accepted_quote(query: str, text: str) -> bool:
    spans = accepted_spans(query, text)
    accepted = " ".join(text[start:end] for start, end in spans)
    return bool(spans) and accepted == " ".join(text.split())
