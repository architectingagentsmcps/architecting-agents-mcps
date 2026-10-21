import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import recovery_drill

RUN_ID = "a" * 32


class RecoveryDrillTests(unittest.TestCase):
    def test_lock_rejects_overlapping_runs_and_releases_after_failure(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "rehearsal.lock"
            with self.assertRaisesRegex(RuntimeError, "deliberate"):
                with recovery_drill.rehearsal_lock(path):
                    with self.assertRaisesRegex(ValueError, "Another rehearsal"):
                        with recovery_drill.rehearsal_lock(path):
                            self.fail("Overlapping lock was acquired")
                    raise RuntimeError("deliberate")
            self.assertFalse(path.exists())

    def test_database_identifiers_and_base_url_cannot_escape_allocated_scope(self):
        name = recovery_drill.database_name(RUN_ID, "source")
        target = recovery_drill.database_url(
            "postgresql+psycopg://workbench:secret@postgres:5432/workbench", name, RUN_ID)
        self.assertTrue(target.endswith(name))
        for run_id, suffix in [("'; DROP DATABASE workbench;--", "source"), (RUN_ID, "workbench")]:
            with self.assertRaises(ValueError):
                recovery_drill.database_name(run_id, suffix)
        for name in ["workbench", f"book_drill_{'b' * 32}_source"]:
            with self.assertRaises(ValueError):
                recovery_drill.database_url("postgresql+psycopg://workbench:secret@postgres:5432/workbench", name, RUN_ID)

    def test_invalid_bounds_make_no_docker_calls(self):
        rehearsal = recovery_drill.Rehearsal()
        with patch.object(rehearsal, "command") as command, self.assertRaises(ValueError):
            rehearsal.run(requests=10000)
        command.assert_not_called()

    def test_failure_reports_stage_and_attempts_cleanup(self):
        rehearsal = recovery_drill.Rehearsal()
        with patch.object(rehearsal, "compose", side_effect=recovery_drill.CommandFailure("engine unavailable")):
            report = rehearsal.run()
        self.assertEqual(report["status"], "failed")
        self.assertEqual(report["error"]["stage"], "preflight")
        self.assertTrue(report["cleanup"]["passed"])

    def test_cleanup_only_drops_exact_allocated_databases(self):
        rehearsal = recovery_drill.Rehearsal()
        source = recovery_drill.database_name(rehearsal.run_id, "source")
        rehearsal.created_databases = [source, "workbench"]
        with patch.object(rehearsal, "sql") as sql:
            rehearsal.cleanup()
        sql.assert_called_once_with(f'DROP DATABASE IF EXISTS "{source}";')
        self.assertFalse(rehearsal.report["cleanup"]["passed"])

    def test_cleanup_never_removes_mismatched_container_owner(self):
        rehearsal = recovery_drill.Rehearsal()
        rehearsal.container_names = [f"book-drill-{rehearsal.run_id}-gateway"]
        with patch.object(rehearsal, "command", side_effect=[b"a" * 64, b"not-this-run"]) as command:
            rehearsal.cleanup()
        self.assertEqual(command.call_count, 2)
        self.assertFalse(rehearsal.report["cleanup"]["passed"])
        self.assertFalse(any(call.args[0][1] == "rm" for call in command.call_args_list))

    def test_existing_postgres_is_not_stopped_and_cleanup_failure_is_explicit(self):
        rehearsal = recovery_drill.Rehearsal()
        rehearsal.created_databases = [recovery_drill.database_name(rehearsal.run_id, "source")]
        with patch.object(rehearsal, "sql", side_effect=recovery_drill.CommandFailure("database in use")), \
             patch.object(rehearsal, "compose") as compose:
            rehearsal.cleanup()
        compose.assert_not_called()
        self.assertFalse(rehearsal.report["cleanup"]["passed"])
        self.assertIn("database in use", rehearsal.report["cleanup"]["resources"][0]["error"])

    def test_secret_values_and_database_credentials_are_redacted(self):
        rehearsal = recovery_drill.Rehearsal()
        rehearsal.secrets.update({"unique-private-token", "unique-private-password"})
        diagnostic = rehearsal.safe_error("unique-private-token unique-private-password "
                                         "postgresql+psycopg://user:another-password@postgres:5432/db")
        for secret in ["unique-private-token", "unique-private-password", "another-password"]:
            self.assertNotIn(secret, diagnostic)

    def test_new_learning_activity_is_not_stopped_during_cleanup(self):
        rehearsal = recovery_drill.Rehearsal()
        rehearsal.started_postgres = True
        with patch.object(rehearsal, "compose", return_value=b"postgres\nbackend\n") as compose:
            rehearsal.cleanup()
        compose.assert_called_once_with(["ps", "--status", "running", "--services"])
        self.assertEqual(rehearsal.report["cleanup"]["resources"][0]["action"],
                         "left-running-other-learning-services-active")


if __name__ == "__main__":
    unittest.main()
