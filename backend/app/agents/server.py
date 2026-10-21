import hmac
import os
import time
from collections.abc import Callable

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse

from .contracts import AgentRequest, AgentResponse, AgentRole, AgentTask, Proposal


def create_app(role: AgentRole, handler: Callable[[AgentTask], Proposal]) -> FastAPI:
    app = FastAPI(title=f"Workbench {role} agent", version="1.0")

    @app.middleware("http")
    async def request_size(request: Request, call_next):
        if request.method == "POST":
            body = bytearray()
            async for part in request.stream():
                body.extend(part)
                if len(body) > 2200000:
                    return JSONResponse({"reason_code": "INVALID_INPUT"}, status_code=413)
            request._body = bytes(body)
        return await call_next(request)

    @app.get("/health")
    def health():
        return {"status": "ok", "agent": role, "model": "offline-deterministic-v1"}

    @app.post("/execute", response_model=AgentResponse)
    def execute(body: AgentRequest, x_workbench_service_key: str = Header(default="")):
        key = os.getenv("INTERNAL_SERVICE_KEY", "")
        if not key or not hmac.compare_digest(key, x_workbench_service_key):
            raise HTTPException(401, detail={"reason_code": "UNAUTHENTICATED"})
        if body.deadline_at <= time.time():
            raise HTTPException(504, detail={"reason_code": "DEPENDENCY_TIMEOUT"})
        proposal = handler(body.task)
        if time.time() >= body.deadline_at:
            raise HTTPException(504, detail={"reason_code": "DEPENDENCY_TIMEOUT"})
        return AgentResponse(agent=role, trace_id=body.trace_id, proposal=proposal)

    return app
