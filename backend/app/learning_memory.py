"""An explicit, owner-approved preference-to-context path on the existing record store."""

import time
from typing import Literal

from pydantic import Field, ValidationError
from sqlalchemy import update

from .core import Record, fail, get, put, records
from .schemas import StrictModel

CONTRACT = "approved-preference-v1"


class Preference(StrictModel):
    output_style: Literal["concise", "detailed"]
    source_reference: str = Field(min_length=1, max_length=120)
    ttl_seconds: int = Field(ge=1, le=86400, strict=True)


def propose(session, principal, payload):
    try:
        value = Preference.model_validate(payload, strict=True)
    except ValidationError:
        fail("INVALID_INPUT", 422)
    return put(session, principal, "memory", {
        "key": "learning-output-style", "value": value.output_style,
        "learning_contract": CONTRACT, "purpose": "answer-presentation",
        "source_reference": value.source_reference, "status": "proposed",
    }, expires=time.time() + value.ttl_seconds)


def owned(session, principal, identifier):
    record = get(session, principal, "memory", identifier)
    if (record.owner != principal.id or record.data.get("learning_contract") != CONTRACT):
        fail("NOT_FOUND_OR_NOT_VISIBLE", 404)
    return record


def approve(session, principal, identifier, expected_version):
    record = owned(session, principal, identifier)
    if type(expected_version) is not int or record.version != expected_version:
        fail("CONFLICT", 409)
    if record.data["status"] != "proposed":
        fail("CONFLICT", 409)
    result = session.execute(update(Record).where(
        Record.id == record.id, Record.version == expected_version,
        Record.owner == principal.id, Record.tenant == principal.tenant,
        Record.expires > time.time(),
    ).values(version=expected_version + 1, data={**record.data, "status": "approved"}))
    if result.rowcount != 1:
        fail("CONFLICT", 409)
    session.flush()
    session.refresh(record)
    return record


def context(session, principal):
    eligible = [record for record in records(session, principal, "memory")
                if record.owner == principal.id
                and record.data.get("learning_contract") == CONTRACT
                and record.data.get("status") == "approved"
                and record.data.get("value") in {"concise", "detailed"}]
    eligible.sort(key=lambda record: (record.created, record.id), reverse=True)
    selected = eligible[:1]
    return {
        "output_style": selected[0].data["value"] if selected else "detailed",
        "memory": [{"id": record.id, "version": record.version,
                    "source_reference": record.data["source_reference"],
                    "expires_at": record.expires, "purpose": record.data["purpose"]}
                   for record in selected],
        "trust": "presentation-data-only; never permissions, facts or effect history",
    }


def forget(session, principal, identifier):
    record = owned(session, principal, identifier)
    session.delete(record)
    session.flush()
    return {"status": "deleted", "id": identifier,
            "scope": "Primary record and future lab context reads; not backups or prior responses."}
