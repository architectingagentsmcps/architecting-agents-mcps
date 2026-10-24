# Develop and inspect an MCP integration

This separate stdio lab adds tools, a resource and a prompt template without
changing the original Workbench SSE/stdio safe-tools service. It uses the
Workbench's pinned Python MCP SDK `1.9.0`; SDK version and negotiated protocol
revision are different facts.

## Run an actual client and server

After installing the Workbench dependency lock, enter `backend`:

```bash
../.venv/bin/python -m app.development_lab mcp
```

The client starts the fixed `app.mcps.development` module with the active Python
interpreter. No shell, arbitrary executable, model key, Docker service or network
MCP endpoint is selected by a proposal. The subprocess has an explicit owner and
closes with the session.

The run initializes the session, records the negotiated protocol and server
capabilities, discovers all three capability families, reads
`learning://agent-contract`, retrieves `review_contract`, calls `add(6, 7)`, and
checks unknown-tool and invalid-argument errors. Expect `status: completed`,
`result: 13`, tools `add`/`word_count`, one resource and one prompt.

Read `backend/app/mcps/development.py` and `mcp_lab` in
`backend/app/development_lab.py`. The server reuses the existing bounded
arithmetic/text implementations. Its prompt returns a template; merely fetching
that prompt does not execute a tool or grant permission. Treat resource content
and prompt arguments as data at the host's admission boundary.

## Capability and version reference

| Capability | Demonstrated status | Boundary or next test |
|---|---|---|
| Initialize / capability negotiation | Real stdio session; actual revision printed | Record the negotiated result, not an assumed current specification |
| Tools: list and call | Real `add`/`word_count` server | Unknown tool and malformed numeric input are rejected |
| Resources: list and read | Fixed synthetic contract resource | Not a general filesystem reader or resource subscription service |
| Prompts: list and get | Parameterized review template | Retrieval is not trusted instruction execution |
| Discovery pagination | Client follows cursors; synthetic multi-page/cycle tests | This small real server normally returns one page; limit 20 pages |
| Streamable HTTP / HTTPS identity | Separate chapter-project and capstone path | Not demonstrated by this stdio command |
| Sampling | Not implemented by this lab | Requires a deliberate host callback, consent, cost and trust policy |
| Elicitation | Not implemented by this lab | Requires version-compatible APIs and safe user-input/consent handling |
| Roots | Not advertised or implemented by this client | Never imply that a root declaration grants filesystem permission |
| Progress / cancellation | Not exercised as protocol features here | Session timeout/closure does not prove cancellation of an external effect |
| Change notifications / subscriptions | Not produced by this lab | Add lifecycle, authorization and stale-cache tests before claiming support |

“Not implemented” describes this sample, not a claim that the entire protocol
lacks that feature. Do not copy a newer SDK example into a pinned environment
and call it compatible. Record SDK pins, negotiated revision, transports,
advertised capabilities and conformance evidence when upgrading.

## Verify and extend

```bash
../.venv/bin/python -m pytest -q tests/test_development_mcp.py \
  tests/test_development_lab.py
```

Add a read-only capability with bounded input/output and repeat discovery and
invocation tests. For remote or effectful integrations, use the separate
authentication, authorization, unknown-outcome and release checklists; successful
initialization is not production qualification.
