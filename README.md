# Celo Agent Checkout (Hackathon demo)

**Track:** "Online & Onchain Checkouts | Agent Vault (Self)" — Celo hackathon "Agents Open for Business" (deadline 7 Dec 2026, 09:00 GMT).  
**Named user:** evgentampz  
**Network:** Celo mainnet (real transactions only; testnet references are only for docs/examples).

## What this project does (plain language)

This is a small agent demo. When you give it a task, it does two things:

1. **Buy a tiny piece of online data for a real job.** The real job is: *buy a cheap, verifiable on-chain data point (the current Celo block number) for a research workflow* (a small paid API lookup so the research notes have a verifiable paid source). The agent calls a paid service on `https://usebuy.ai/` (buy gateway) using the x402 payment protocol. It reads the price, refuses if the price is more than $0.05, signs the payment locally, and only then retries the request. It prints the result and the payment/settlement transaction hash.
2. **Sign in on a regular website via Agent Vault (Self) — real integration, fail-closed.** Before the x402 step, the agent can do a real Agent Vault sign-in. Two routes exist (see [Agent Vault setup](#agent-vault-setup-real-flow-human-steps-required)):
   - **(a) Primary — hosted MCP OAuth route (no API key).** Connect OpenCode to the hosted Agent Vault MCP server (`https://mcp.agentvault.io/mcp`, OAuth dynamic registration) and run the sign-in prompt. The agent uses MCP tools (`get_token_catalog`, `open_page`, `fill_login`) with vault tokens; **real credentials never reach the agent**. Phone-friendly steps: [`demo/AGENT_VAULT_MCP.md`](demo/AGENT_VAULT_MCP.md). Prompt: [`demo/SIGNIN_PROMPT.md`](demo/SIGNIN_PROMPT.md).
   - **(b) Optional — local SDK + API key route.** The repo also includes a local Agent Vault flow using the installed SDK (`@agentvault/playwright`, official tarball): it fetches the token catalog for the target URL (`GET {SELF_AGENT_PAY_API_URL}/v1/tokens?url=<encoded>` with Bearer auth), selects the login entry, launches a browser through the Agent Vault proxy, and fills identifier/password (and TOTP where present, filled from the vault if present) with **mock tokens only**. This route needs a vault API key (`av_...`) in `.env` and is for users who have one; it is **not required** for the MCP route.

   If the chosen route is not configured or the flow fails, it prints a clear reason and continues to the x402 step (it never fakes a sign-in). Default target: `https://news.ycombinator.com/login` (plain username/password form, low-value account, no personal data, no KYC).

This is honest demo software, not a production wallet.

## What is verified vs remaining

| Item | Status |
|---|---|
| x402 paid request flow (402 challenge → price check → local EIP-3009 sign → retry with payment) | **VERIFIED (real mainnet run, 2026-12-04).** Paid $0.01 USDT via buy gateway; HTTP 200, JSON-RPC result `0x50964f2`; settlement tx `0x0b7689…1650`. Evidence: [`demo/ONCHAIN_EVIDENCE.md`](demo/ONCHAIN_EVIDENCE.md). |
| Fail closed if price > $0.05 | **Implemented / enforced** (preflight price check before signing; verified PASS at $0.01 in real run). |
| Optional vet402 seller check (`VET402_API_KEY`) | **Implemented** in `src/vet402.mjs`: when set, [vet402](https://vet402.com/docs/api) is asked about `BUY_SERVICE_URL` before the wallet signs; only a `BLOCK` answer stops the demo. Without the key, for a URL vet402 has no POST record for, or when vet402 does not answer within 3 seconds, nothing changes. |
| ERC-8004 agent identity registration on Celo mainnet | **VERIFIED (real mainnet run, 2026-12-04).** agentId **10251**, tx `0x20bb80…e6f7a`, registry `0x8004A169…9a432`. Evidence: [`demo/ONCHAIN_EVIDENCE.md`](demo/ONCHAIN_EVIDENCE.md), https://8004scan.io/agent/10251. |
| ERC-8021 attribution tag | **VERIFIED with the code assigned by Loops House: `celo_9b3106eb3013`**. Wired in `src/attribution.mjs` via `ATTRIBUTION_TAG`; tagged tx `0xa67c2fec…f81f24`, verifyTx `{"codes":["celo_9b3106eb3013"],"schemaId":0}`. Loops House accepted the tag and the ERC-8004 check (ALL SET). The earlier self-derived code `celo_011f8f8a29c5` is NOT credited by the event and is no longer used. |
| Agent Vault: hosted MCP OAuth route (primary, no API key) | **Documented / configured** (remote MCP `agent-vault` → `https://mcp.agentvault.io/mcp`; see `demo/AGENT_VAULT_MCP.md` + `demo/SIGNIN_PROMPT.md`). |
| Agent Vault: local SDK route (optional, API key) — config/env + token catalog fetch + proxy browser sign-in via `@agentvault/playwright` | **Implemented in code** (`src/agent-vault.mjs`, wired before x402 in `src/agent.mjs`; real SDK API: `tokensForUrl` + `chromium.launch`). For users who have an API key; fails closed with a clear reason when not configured. |
| Agent Vault end-to-end sign-in on a real site | **VERIFIED (real run, 2026-12-04)** via hosted MCP OAuth route. Evidence: [`demo/SIGNIN_EVIDENCE.md`](demo/SIGNIN_EVIDENCE.md). Mock tokens only; no credentials printed. |
| Loops House registration | **PENDING (human).** Assigned attribution code must be confirmed at the time of registration. |
| Self Agent ID (ERC-8004 proof-of-human) | **Not used / not required.** No personal KYC and no Self Agent ID. |

## The real job / user

- **User:** evgentampz
- **Job:** buy a cheap, verifiable on-chain data point (the current Celo block number) for a research workflow.
- **How the demo maps to the job:** the agent pays for a small on-chain data lookup (default: Celo `eth_blockNumber` via the buy gateway) that can be recorded as a verifiable paid data point in the research workflow. The task text is passed on the command line so the same paid-lookup pattern can be aimed at a specific research query.

## Repo contents

- `src/agent.mjs` — main agent: runs Agent Vault sign-in step (fail-closed), then performs x402 purchase with price cap.
- `src/agent-vault.mjs` — Agent Vault integration: env/status, HTTP token catalog fetch, dynamic Playwright SDK import (fail-closed).
- `src/attribution.mjs` — single helper that appends ERC-8021 attribution tag to calldata for outgoing txs.
- `scripts/register-8004.mjs` — registers agent on ERC-8004 Identity Registry (Celo mainnet), prints agentId + 8004scan URL.
- `demo/agent-registration.json` — registration file referenced by the 8004 registration.
- `demo/VAULT_SETUP.md` — human checklist for Agent Vault setup.
- `demo/TRANSCRIPT_TEMPLATE.md` — template to record a real run.
- `demo/SCREENSHOT_CHECKLIST.md` — screenshots to capture after a real run.
- `.env.example` — required environment variables.

## Setup

Requirements: Node.js 22+.

```sh
npm install
cp .env.example .env
```

The Agent Vault Playwright SDK is **not on npm**. It is only needed for the **optional local SDK route** (route b). The primary hosted MCP OAuth route needs no SDK and no API key.

```sh
# Optional (SDK route only): install the Agent Vault Playwright SDK from the official tarball
npm install https://app.agentvault.io/sdk/agentvault-playwright.tgz
```

(`npm install` in this repo already includes it as a dependency for the optional SDK route; the command above is the explicit documented install.)

Edit `.env`:

- `PRIVATE_KEY` — a **throwaway demo private key** (a local `.env` may already contain one for local testing). **Do not commit it.** You may replace it with your own address/key for prizes.
- `ATTRIBUTION_TAG` — your real ERC-8021 code (see warning below).
- `CELO_RPC_URL` — defaults to `https://forno.celo.org`.
- `BUY_SERVICE_URL` — defaults to a cheap buy gateway endpoint (`https://gateway.usebuy.ai/chainstack/celo`).
- `SELF_AGENT_PAY_API_KEY` / `SELF_AGENT_PAY_API_URL` / `SELF_AGENT_PAY_PROXY_URL` / `VAULT_TARGET_URL` — Agent Vault **optional SDK route only** (not needed for the MCP OAuth route). See below.

## Exact demo commands

Check syntax:

```sh
npm run check
```

Run the paid x402 demo (real mainnet payment; needs funded key):

```sh
npm run demo -- "Find current Celo block number for a research workflow"
```

Register the agent identity on ERC-8004 (real mainnet tx; needs funded key + real attribution tag):

```sh
npm run register
```

The demo prints: the Agent Vault step result (`VAULT_SIGNIN=OK` or `VAULT_SIGNIN=SKIPPED:<reason>`), then the 402 challenge (amount/token/recipient/chain), the price check, the paid response, and the settlement tx hash. The register command prints the tx hash, `agentId`, and the 8004scan URL.

## Faucet / funding (for a real run)

You need a small amount of CELO (gas) and a small amount of USDC (the x402 payment) on **Celo mainnet**.

- CELO faucet: https://app.faucetdrops.io/faucet/celo-agentic-hackathons-celo-3585  (code: `PM2M4C`)
- USDT faucet: https://app.faucetdrops.io/faucet/celo-agentic-hackathons-usdt-c654  (code: `QXO4ND`)

Notes: the default demo buys with USDC pricing on the buy gateway; fund the wallet with the token the selected service quotes (the preflight prints the asset). Keep amounts tiny. The buy gateway flow is gas-sponsored for the payment authorization itself, but you still need CELO for the ERC-8004 registration tx.

## Agent Vault setup (real flow, human steps required)

Agent Vault cannot be set up non-interactively. A human must do the vault-side setup once. A **real end-to-end sign-in run is verified** (2026-12-04, hosted MCP OAuth route) — see [`demo/SIGNIN_EVIDENCE.md`](demo/SIGNIN_EVIDENCE.md). The x402 payment and ERC-8004 registration are also **verified on Celo mainnet** (2026-12-04) — see [`demo/ONCHAIN_EVIDENCE.md`](demo/ONCHAIN_EVIDENCE.md). Loops House registration remains pending the human (assigned attribution code must be confirmed then).

### (a) Primary: hosted MCP OAuth route (no API key)

Use this when you cannot safely paste an API key into the VM (e.g. on a phone). No API key is needed.

- MCP server: `https://mcp.agentvault.io/mcp` (streamable HTTP, OAuth dynamic registration). Preconfigured in this workspace as remote MCP `agent-vault`.
- Tools: `get_token_catalog`, `open_page`, `fill_login`.
- Exact phone-friendly steps: [`demo/AGENT_VAULT_MCP.md`](demo/AGENT_VAULT_MCP.md)
- Ready-to-paste agent prompt: [`demo/SIGNIN_PROMPT.md`](demo/SIGNIN_PROMPT.md)

Short version: in OpenCode run `/mcps` → `agent-vault` → sign in; if the `127.0.0.1` callback fails on phone, copy the whole callback URL from the address bar and paste it into OpenCode; ask the agent to call `get_token_catalog`; then in Vault go to **Connected apps → agent-vault → Choose access**, enable login/identity access, save.

### (b) Optional: local SDK + API key route

For a user who has an Agent Vault API key and wants the local scripted flow (`src/agent-vault.mjs`). This route is **optional**; the MCP route above does not use it.

Human setup (one-time): sign in at https://app.agentvault.io (email; no card for sign-up; no KYC / no Self Agent ID), store a login for the target site, create/copy an API key (`av_...`, shown once) and put it in `.env` as `SELF_AGENT_PAY_API_KEY`. Set `VAULT_TARGET_URL` to the sign-in page (default `https://news.ycombinator.com/login`). On first fill you may need to approve the destination in the vault dashboard. Detailed checklist: [`demo/VAULT_SETUP.md`](demo/VAULT_SETUP.md).

How it works (safety): the agent uses the `@agentvault/playwright` SDK (official tarball, not on npm). It fetches the token catalog from `GET {SELF_AGENT_PAY_API_URL}/v1/tokens?url=<encoded>` with `Authorization: Bearer $SELF_AGENT_PAY_API_KEY`, selects the login entry for the target URL, then drives a browser through the Agent Vault proxy (`SELF_AGENT_PAY_PROXY_URL`, default `wss://proxy.agentvault.io/v1`). The agent fills identifier/password (and **2FA/TOTP where present**, filled from the vault if present) with **mock tokens only** — the **real credentials never reach the agent**; the proxy substitutes real values inside its own browser.

SDK install (optional, SDK route only; package is not on npm):

```sh
npm install https://app.agentvault.io/sdk/agentvault-playwright.tgz
```

Environment variables for the SDK route (see `.env.example`; not needed for MCP route):

- `SELF_AGENT_PAY_API_KEY` — your Agent Vault API key (`av_...`, shown once). **Optional** (SDK route only).
- `SELF_AGENT_PAY_API_URL` — API base (default `https://api.agentvault.io`).
- `SELF_AGENT_PAY_PROXY_URL` — proxy WS URL (default `wss://proxy.agentvault.io/v1`).
- `VAULT_TARGET_URL` — sign-in page URL for the stored login (default `https://news.ycombinator.com/login`).

Current code status: the local SDK route is implemented for real in code (`tokensForUrl` + `chromium.launch`) and fails closed with a clear reason when not configured. The hosted MCP OAuth route is documented/configured for no-API-key use. Real runs verified on 2026-12-04: Agent Vault sign-in ([`demo/SIGNIN_EVIDENCE.md`](demo/SIGNIN_EVIDENCE.md)), x402 paid purchase, and ERC-8004 registration ([`demo/ONCHAIN_EVIDENCE.md`](demo/ONCHAIN_EVIDENCE.md), https://8004scan.io/agent/10251). **Loops House registration remains pending the human** (assigned attribution code must be confirmed at registration time).

## ERC-8021 attribution tag warning (important)

The hackathon rules require an ERC-8021 attribution tag appended to the calldata of **every transaction meant to be counted**, wired in code **before the first transaction**. It cannot be added retroactively.

- This repo wires the tag in `src/attribution.mjs` and uses it in `scripts/register-8004.mjs` (and any future tx-sending code should use the same helper).
- Set `ATTRIBUTION_TAG` in `.env` to your real code before sending any counted transaction. The code refuses to send an untagged counted tx.
- **x402 payments:** x402 settlement transactions are submitted by the facilitator, not by this client, so we cannot append our calldata tag to the facilitator's settlement tx. This project does **not** sell an x402 service, so **seller PayTo registration is not applicable** (per hackathon rules). Our own on-chain transactions (ERC-8004 registration) do carry the attribution tag.
- Getting/deriving a code: https://github.com/celo-org/attribution-tags (BUILDERS.md). If a program assigned you a code, include that exact assigned code.

## Security / honesty

- The demo private key is throwaway. Never fund a committed key. `.env` is gitignored.
- No personal identity verification. No Self Agent ID required.
- No secrets or token values are printed. Do not paste your private key into logs.
- Mainnet only for counted activity. Keep purchases cheap (max $0.05 enforced by code).

## Links

- Agent Vault docs: https://docs.agentvault.io/
- Agent Vault MCP skill: https://mcp.agentvault.io/skill.md
- Agent Vault MCP tool reference: https://docs.agentvault.io/mcp/tool-reference
- Agent Vault quickstart (MCP): https://docs.agentvault.io/get-started/quickstart
- Agent Vault env vars: https://docs.agentvault.io/reference/environment-variables
- Agent Vault HTTP API: https://docs.agentvault.io/reference/http-api
- Agent Vault sign-in guide: https://docs.agentvault.io/guides/sign-in
- buy/usebuy.ai: https://usebuy.ai/docs
- x402 Celo skill: https://x402.celo.org/skill.md
- Celo ERC-8004 guide: https://docs.celo.org/build-on-celo/build-with-ai/8004
- 8004scan: https://8004scan.io/
- Attribution tags: https://github.com/celo-org/attribution-tags
