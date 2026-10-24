import asyncio

from app.development_lab import mcp_lab


def test_real_stdio_initialization_tools_resources_prompts_and_adverse_calls():
    result = asyncio.run(mcp_lab())
    assert result["status"] == "completed" and result["result"] == 13
    assert set(result["tools"]) == {"add", "word_count"}
    assert result["resources"] == ["learning://agent-contract"]
    assert result["prompts"] == ["review_contract"]
    assert result["unknown_tool_rejected"] and result["invalid_arguments_rejected"]
    assert result["sdk_version"] == "1.9.0"
    assert result["protocol_version"]
