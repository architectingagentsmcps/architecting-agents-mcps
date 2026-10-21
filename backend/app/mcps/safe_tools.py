"""Safe arithmetic/text MCP server; stdio offline or authenticated SSE in Compose."""

import hmac
import math
import os

from mcp.server.fastmcp import FastMCP
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from starlette.routing import Route

mcp = FastMCP("workbench-local-safe-tools", host="0.0.0.0", port=8101)


@mcp.tool()
def word_count(text: str) -> dict:
    """Count words in at most 4000 characters of caller-supplied text."""
    if len(text) > 4000:
        raise ValueError("INVALID_INPUT")
    return {"words": len(text.split()), "characters": len(text), "trust": "untrusted-tool-output"}


@mcp.tool()
def add(a: float, b: float) -> dict:
    """Add two bounded finite numbers."""
    if not all(math.isfinite(x) and abs(x) <= 1e9 for x in (a, b)):
        raise ValueError("INVALID_INPUT")
    return {"value": a+b, "trust": "untrusted-tool-output"}


class ServiceAuthentication(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        if request.url.path != "/health":
            key = os.getenv("INTERNAL_SERVICE_KEY", "")
            supplied = request.headers.get("X-Workbench-Service-Key", "")
            if not key or not hmac.compare_digest(key, supplied):
                return JSONResponse({"reason_code": "UNAUTHENTICATED"}, status_code=401)
        return await call_next(request)


async def health(request):
    return JSONResponse({"status": "ok", "server": "workbench-local-safe-tools"})


app = mcp.sse_app()
app.router.routes.append(Route("/health", health))
app.add_middleware(ServiceAuthentication)


if __name__ == "__main__":
    mcp.run(transport="stdio")
