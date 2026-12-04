# Demo run record (Agent Vault sign-in verified)

Filled run record for the verified Agent Vault sign-in step. Placeholders remain only for the still-unperformed x402 payment and ERC-8004 registration (require a funded key and the hackathon attribution tag).

## Environment
- Date/time (with timezone): 2026-12-04 (timezone not captured in tool output; run date verified as 2026-12-04)
- Operator (named user): evgentampz
- Repo commit: 00f2c31
- CELO_RPC_URL: https://forno.celo.org
- BUY_SERVICE_URL: https://gateway.usebuy.ai/chainstack/celo (default)
- Max spend cap: $0.05

## Preflight
- Wallet address (public): (not recorded for this sign-in-only run)
- CELO balance: (not recorded; x402/registration not performed)
- USDC balance: (not recorded; x402/registration not performed)
- ATTRIBUTION_TAG set: (not recorded; no counted on-chain tx sent in this run)

## Command
```sh
npm run demo -- "Find current Celo block number for Russian microtask-exchange research"
```

## Observed output (sign-in step — verified; x402 pending)

### Agent Vault sign-in (hosted MCP OAuth route) — VERIFIED
- Agent Vault status: **OK** (real sign-in verified)
- Evidence: [`demo/SIGNIN_EVIDENCE.md`](./SIGNIN_EVIDENCE.md)
- Route: hosted MCP OAuth (`https://mcp.agentvault.io/mcp`), access chosen: All logins
- Catalog: `get_token_catalog(url="https://news.ycombinator.com/login")` → status ok, 1 login label `ycombinator`, tokens `username`/`password` (mock tokens only)
- Session: `s_8759f6a95d0fac62a97eaf7287f8d822`
- Flow: `open_page https://news.ycombinator.com/login` → `fill_login` 2/2 (`input[name="acct"]`, `input[name="pw"]`, mock tokens) → `click input[type="submit"] >> nth=0` → `open_page https://news.ycombinator.com/`
- Verification: `count(a[href^='logout']) = 1`; `observe_page` → `accountControl: true`, reason `"accountControl; looks signed in"`
- Credentials printed: none (mock tokens only; real values never reached agent)

### x402 paid request (NOT YET PERFORMED — requires funded key)
- 402 challenge: network / asset / amount / payTo — (pending real run)
- Price check: PASS/FAIL (amount <= $0.05) — (pending real run)
- HTTP status after payment: (pending real run)
- Response (block number / payload): (pending real run)
- Settlement tx hash: (pending real run)
- Explorer link: (pending real run)

## ERC-8004 registration (separate command — NOT YET PERFORMED)
Command:
```sh
npm run register
```
- Registration tx hash: (pending — requires funded key + real attribution tag)
- agentId: (pending)
- 8004scan URL: (pending)

## Notes / issues
- Agent Vault sign-in was verified end-to-end via the hosted MCP OAuth route (no API key). Mock tokens only; no credentials printed.
- Agent Vault snapshots are unavailable after a sensitive fill; tool outputs in `demo/SIGNIN_EVIDENCE.md` are the evidence. Signed-in page screenshot should be taken from the user's own browser.
- x402 payment and ERC-8004 registration were NOT performed in this run (need funded demo key + hackathon attribution tag). No tx hashes invented.
