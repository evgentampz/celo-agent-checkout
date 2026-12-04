# Agent Vault sign-in evidence (real run)

**Date:** 2026-12-04  
**Operator:** evgentampz  
**Route:** Agent Vault hosted MCP (OAuth) — primary no-API-key route  
**Target:** `https://news.ycombinator.com/login` (low-value account, plain username/password form)

## Plain-language summary

On 2026-12-04 we ran a real Agent Vault hosted MCP sign-in flow against Hacker News. OpenCode was connected to the hosted Agent Vault MCP server over OAuth, and the vault access was set to "All logins". The agent fetched the token catalog for the HN login page, opened the page in an Agent Vault session, filled the username/password fields using **mock tokens** from the vault (real credentials never reached the agent), submitted the form, and verified the signed-in state. Verification showed a logout link present (`a[href^='logout']` count = 1) and `observe_page` reported `accountControl: true` / "looks signed in". No credentials were printed. Agent Vault snapshots are unavailable after a sensitive fill, so the tool outputs below are the evidence record; any screenshot of the signed-in page should be taken from the user's own browser.

## Verified facts (exact)

- Agent Vault hosted MCP OAuth connected; access chosen: **All logins**.
- `get_token_catalog` with `url=https://news.ycombinator.com/login` → **status ok**, one login label `ycombinator`, tokens `username`/`password` (mock tokens only).
- Sign-in session: `s_8759f6a95d0fac62a97eaf7287f8d822`.
- Steps: `open_page` `https://news.ycombinator.com/login` → `fill_login` 2/2 with `input[name="acct"]` / `input[name="pw"]` mock tokens → `click` `input[type="submit"] >> nth=0` → `open_page` `https://news.ycombinator.com/`.
- Verification: `count` of `a[href^='logout']` = **1**; `observe_page` → `accountControl: true`, `reason: "accountControl; looks signed in"`. No credentials were printed.
- Note: Agent Vault snapshots are unavailable after a sensitive fill, so the tool outputs above are the evidence; screenshots of the signed-in page should be taken from the user's own browser.

## Tool outputs (quoted record)

### 1) get_token_catalog

Request (conceptual): `get_token_catalog(url="https://news.ycombinator.com/login")`

```text
status: ok
url: https://news.ycombinator.com/login
logins (1):
  - label: ycombinator
    tokens: username, password  (mock tokens only; values not recorded)
```

### 2) open_page (login page)

Request: `open_page(url="https://news.ycombinator.com/login")`

```text
status: ok
session: s_8759f6a95d0fac62a97eaf7287f8d822
url: https://news.ycombinator.com/login
```

### 3) fill_login

Request: `fill_login` (session `s_8759f6a95d0fac62a97eaf7287f8d822`, login `ycombinator`, mock tokens)

```text
status: ok
filled: 2/2
fields:
  - input[name="acct"]  <- username (mock token)
  - input[name="pw"]    <- password (mock token)
note: real credentials were substituted by Agent Vault proxy; agent saw mock tokens only.
```

### 4) submit + navigate

Requests:

```text
click(selector="input[type=\"submit\"] >> nth=0")  -> ok
open_page(url="https://news.ycombinator.com/")     -> ok (same session s_8759f6a95d0fac62a97eaf7287f8d822)
```

### 5) verification

Requests / results:

```text
count(selector="a[href^='logout']") -> 1

observe_page() ->
  accountControl: true
  reason: "accountControl; looks signed in"
```

## Safety / honesty notes

- No credentials (real or mock token values) were printed or recorded.
- No API key was required or used for this hosted MCP OAuth route.
- This evidence covers the Agent Vault sign-in step only. The x402 paid on-chain flow and ERC-8004 registration remain pending real funded on-chain runs (see README status).
