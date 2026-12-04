# Agent Vault sign-in prompt (paste into the connected agent)

Use this after you connected the `agent-vault` MCP server in OpenCode (`/mcps` → `agent-vault` → sign in) and granted access in Vault → Connected apps.

## Prompt (copy exactly)

```text
Using Agent Vault, sign in to https://news.ycombinator.com/login with the saved login, fill acct and pw with vault tokens, submit, and report only OK/SKIPPED:<reason> plus a screenshot path. Never print credentials.
```

## If access is missing

If the agent is turned away / refused (e.g. cannot see the login or tool access is denied), it means vault access was not granted for this connected app. Fix:

1. Open https://app.agentvault.io
2. Go to **Vault → Connected apps**
3. Select `agent-vault` → **Choose access**
4. Enable the login/identity access needed for `https://news.ycombinator.com/login` and **Save**
5. Re-run the prompt above (and ask the agent to call `get_token_catalog` first if needed)

The agent should report `SKIPPED:<reason>` (not guess, not print secrets) when access is missing.
