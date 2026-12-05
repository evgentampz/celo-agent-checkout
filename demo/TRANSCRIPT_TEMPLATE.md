# Demo run record (Agent Vault sign-in + on-chain verified)

Filled run record. Agent Vault sign-in, ERC-8004 registration, and the x402 paid request were verified with real runs on 2026-12-04. Loops House registration remains pending the human (see note).

## Environment
- Date/time (with timezone): 2026-12-04 (timezone not captured in tool output; run date verified as 2026-12-04)
- Operator (named user): evgentampz
- Repo commit: 00f2c31
- CELO_RPC_URL: https://forno.celo.org
- BUY_SERVICE_URL: https://gateway.usebuy.ai/chainstack/celo (default)
- Max spend cap: $0.05

## Preflight
- Wallet address (public): 0x866CB926B016EEBF3bE41319d80968936146981E
- CELO balance (after faucet claims): 0.25 CELO
- USDT balance (after faucet claims): 0.1 USDT
- ATTRIBUTION_TAG set: yes (Loops House assigned `celo_9b3106eb3013`; verifyTx on tagged tx `0xa67c2fec98982035bf437f42a2e9e9841aa20fe8dbd06da1b3737f0dd9f81f24` returned `{"codes":["celo_9b3106eb3013"],"schemaId":0}`; the playground shows ALL SET)

## Command
```sh
npm run demo -- "Find current Celo block number for a research workflow"
```

## Observed output

### Agent Vault sign-in (hosted MCP OAuth route) — VERIFIED
- Agent Vault status: **OK** (real sign-in verified)
- Evidence: [`demo/SIGNIN_EVIDENCE.md`](./SIGNIN_EVIDENCE.md)
- Route: hosted MCP OAuth (`https://mcp.agentvault.io/mcp`), access chosen: All logins
- Catalog: `get_token_catalog(url="https://news.ycombinator.com/login")` → status ok, 1 login label `ycombinator`, tokens `username`/`password` (mock tokens only)
- Session: `s_8759f6a95d0fac62a97eaf7287f8d822`
- Flow: `open_page https://news.ycombinator.com/login` → `fill_login` 2/2 (`input[name="acct"]`, `input[name="pw"]`, mock tokens) → `click input[type="submit"] >> nth=0` → `open_page https://news.ycombinator.com/`
- Verification: `count(a[href^='logout']) = 1`; `observe_page` → `accountControl: true`, reason `"accountControl; looks signed in"`
- Credentials printed: none (mock tokens only; real values never reached agent)

### x402 paid request — VERIFIED (real mainnet run)
- Service: https://gateway.usebuy.ai/chainstack/celo
- 402 challenge: asset `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` (USDT, Celo mainnet), amount `10000` base units = **$0.01** (payTo/recipient as returned by challenge)
- Price check: **PASS** (amount $0.01 <= $0.05 cap)
- HTTP status after payment: **200**
- Response (block number / payload): JSON-RPC `result: 0x50964f2`
- Settlement tx hash: `0x0b76891321cb38e3851812f9f151a66a52ce0a1cc8ffe5e29e22b83454341650`
- Explorer link: https://celoscan.io/tx/0x0b76891321cb38e3851812f9f151a66a52ce0a1cc8ffe5e29e22b83454341650
- Payer: `0x866CB926B016EEBF3bE41319d80968936146981E` (same demo wallet)
- Evidence: [`demo/ONCHAIN_EVIDENCE.md`](./ONCHAIN_EVIDENCE.md)

## ERC-8004 registration — VERIFIED (real mainnet run)
Command:
```sh
npm run register
```
- Registration tx hash: `0x20bb80a9f3a21d39f920e61b3747cf9c370272195b31b1945d9d2d8b78fe6f7a`
- Explorer link: https://celoscan.io/tx/0x20bb80a9f3a21d39f920e61b3747cf9c370272195b31b1945d9d2d8b78fe6f7a
- agentId: **10251**
- 8004scan URL: https://8004scan.io/agent/10251
- Registry: `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`
- verifyTx on registration tx: `{"codes":["celo_011f8f8a29c5"],"schemaId":0}` (self-derived code, not credited by the event)
- Assigned code used for scoring: `celo_9b3106eb3013`
- Tagged tx accepted by Loops House: `0xa67c2fec98982035bf437f42a2e9e9841aa20fe8dbd06da1b3737f0dd9f81f24`
- verifyTx on tagged tx: `{"codes":["celo_9b3106eb3013"],"schemaId":0}`
- Evidence: [`demo/ONCHAIN_EVIDENCE.md`](./ONCHAIN_EVIDENCE.md)

## Notes / issues
- Agent Vault sign-in was verified end-to-end via the hosted MCP OAuth route (no API key). Mock tokens only; no credentials printed.
- Agent Vault snapshots are unavailable after a sensitive fill; tool outputs in `demo/SIGNIN_EVIDENCE.md` are the evidence. Signed-in page screenshot should be taken from the user's own browser.
- x402 and ERC-8004 runs above are real Celo mainnet transactions (2026-12-04). No secrets recorded.
- **Loops House registration is still pending the human.** The assigned attribution code must be confirmed at the time of that registration (do not guess or reuse an unconfirmed code).
