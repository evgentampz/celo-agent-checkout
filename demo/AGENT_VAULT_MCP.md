# Agent Vault sign-in via hosted MCP (OAuth) — primary route

This is the **primary** route for this demo because it needs **no API key** and no secret pasted into the VM. It uses the hosted Agent Vault MCP server with OAuth.

## Official facts (from Agent Vault docs)

- MCP server URL: `https://mcp.agentvault.io/mcp` (streamable HTTP).
- Auth: OAuth dynamic registration. **No API key.**
- Tools exposed by the server: `get_token_catalog`, `open_page`, `fill_login` (see docs).
- After connecting, the agent must call `get_token_catalog`. Access may be refused until you choose access for the connected app in Vault.
- Docs: https://mcp.agentvault.io/skill.md , https://docs.agentvault.io/mcp/tool-reference , https://docs.agentvault.io/get-started/quickstart

## Prerequisites (human, one-time)

1. Have an Agent Vault account at https://app.agentvault.io (email sign-in; no card required for sign-up).
2. Store a login in the vault for the target site (default demo target: `https://news.ycombinator.com/login`, fields `acct`/`pw`).
3. Make sure the target site is allowed for fill (if prompted, approve the destination in the vault dashboard).

## Connect in OpenCode (phone-friendly)

The MCP server is already configured in this workspace as remote server `agent-vault` (`https://mcp.agentvault.io/mcp`).

1. In OpenCode, run `/mcps`.
2. Select `agent-vault` → **sign in** (OAuth).
3. A browser flow opens. Complete sign-in/consent in the browser.
4. **Phone callback note:** the OAuth callback redirects to `127.0.0.1` on your phone, which will fail to load. This is expected. **Copy the whole callback URL from the browser address bar** (the full `http://127.0.0.1/...` URL including query params) and **paste it back into OpenCode** when prompted. OpenCode completes the connection.
5. After connecting, ask the agent to call `get_token_catalog` (this confirms the connection and lists what the vault exposes).
6. If the agent is refused / gets no usable login access: open https://app.agentvault.io → **Vault → Connected apps** → select `agent-vault` → **Choose access**. Enable login/identity access needed for the target site and **Save**. Then retry the prompt.

## Run the sign-in demo

Use the ready prompt in [`SIGNIN_PROMPT.md`](./SIGNIN_PROMPT.md). Paste it to the connected OpenCode agent.

Expected honest outcomes:
- `OK` + a screenshot path — the agent filled and submitted via vault tokens (real credentials never reached the agent).
- `SKIPPED:<reason>` — missing access, missing saved login, approval needed, or another fail-closed reason. The agent must not fake success.

## Safety / honesty

- No API key is used in this route.
- Never paste or print credentials, tokens, or API keys.
- The agent should report only `OK`/`SKIPPED:<reason>` plus a screenshot path.
- No real end-to-end run is claimed in this repo until a human completes the steps above and records evidence.
