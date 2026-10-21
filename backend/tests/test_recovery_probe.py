from copy import deepcopy

import pytest

from app.core import Chunk, Record, SessionLocal
from app.recovery_probe import check_marker, fingerprint, seed, validate_target, verify

RUN_ID = "a" * 32


@pytest.mark.parametrize("url", [
    "sqlite:///:memory:",
    "postgresql+psycopg://user:secret@postgres/workbench",
    f"postgresql+psycopg://user:secret@other/book_drill_{RUN_ID}_source",
    f"postgresql+psycopg://user:secret@postgres:55432/book_drill_{RUN_ID}_source",
    f"postgresql+psycopg://user:secret@postgres/book_drill_{RUN_ID}_source?options=unsafe",
    f"postgresql+psycopg://user:secret@postgres/book_drill_{'b' * 32}_source",
])
def test_refuses_non_rehearsal_targets(url):
    with pytest.raises(ValueError):
        validate_target(url, RUN_ID)


@pytest.mark.parametrize("suffix", ["source", "restore"])
def test_accepts_only_exact_allocated_database_names(suffix):
    name = f"book_drill_{RUN_ID}_{suffix}"
    assert validate_target(f"postgresql+psycopg://user:secret@postgres:5432/{name}", RUN_ID) == name
    with pytest.raises(ValueError):
        validate_target(f"postgresql+psycopg://user:secret@postgres/{name}", "not-a-run")


def test_complete_synthetic_roundtrip_and_behavior(client):
    manifest = seed(client, SessionLocal, RUN_ID)
    with SessionLocal() as session:
        before = fingerprint(session)
    assert before["record_count"] > 10
    assert before["chunk_count"] == 4
    assert before["embedding_dimensions"] == [64]
    result = verify(client, SessionLocal, manifest)
    assert len(result["checks"]) >= 15
    assert all(check["passed"] for check in result["checks"])
    with SessionLocal() as session:
        after = fingerprint(session)
    assert before["sha256"] != after["sha256"], "Post-restore denial probes create intentional audit/event records"


def test_fingerprint_covers_provenance_versions_expiry_and_vectors(client):
    manifest = seed(client, SessionLocal, RUN_ID)
    with SessionLocal() as session:
        before = fingerprint(session)
        record = session.get(Record, manifest["latest_document_id"])
        original = record.version
        record.version += 1
        session.flush()
        assert fingerprint(session)["sha256"] != before["sha256"]
        record.version = original
        session.flush()
        assert fingerprint(session) == before
        chunk = session.query(Chunk).first()
        chunk.embedding = [1.0] * 64
        session.flush()
        assert fingerprint(session)["sha256"] != before["sha256"]


def test_missing_marker_and_double_seed_are_refused(client):
    with SessionLocal() as session, pytest.raises(ValueError, match="marker"):
        check_marker(session, RUN_ID)
    seed(client, SessionLocal, RUN_ID)
    with pytest.raises(ValueError, match="empty"):
        seed(client, SessionLocal, RUN_ID)
    with SessionLocal() as session, pytest.raises(ValueError, match="marker"):
        check_marker(session, "b" * 32)


def test_tampered_manifest_cannot_pass_verification(client):
    manifest = seed(client, SessionLocal, RUN_ID)
    tampered = deepcopy(manifest)
    tampered["content_digest"] = "not-the-source-digest"
    with pytest.raises(ValueError, match="Latest restored version"):
        verify(client, SessionLocal, tampered)
