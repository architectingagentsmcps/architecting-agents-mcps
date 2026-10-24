"""Metadata-only diagnostics: never render exception values, source, or locals."""
import logging
import traceback


logger = logging.getLogger("workbench.failures")


def diagnostic(exc, *, operation, trace_id, run_id=None):
    frames = [{"file": frame.filename.rsplit("/", 1)[-1], "line": frame.lineno,
               "function": frame.name} for frame in traceback.extract_tb(exc.__traceback__)]
    logger.error("operation=%s exception_type=%s run_id=%s trace_id=%s stack=%s",
                 operation, type(exc).__name__, run_id, trace_id, frames)
