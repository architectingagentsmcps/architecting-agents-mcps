"""Backward-compatible offline entrypoint; implementation lives in mcps/safe_tools.py."""
from .mcps.safe_tools import add, mcp, word_count

if __name__ == "__main__":
    mcp.run(transport="stdio")
