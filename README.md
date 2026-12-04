# Celo Agent Checkout (Hackathon demo)

**Track:** "Online & Onchain Checkouts | Agent Vault (Self)" — Celo hackathon "Agents Open for Business" (deadline 7 Dec 2026, 09:00 GMT).  
**Named user:** evgentampz  
**Network:** Celo mainnet (real transactions only; testnet references are only for docs/examples).

## What this project does (plain language)

This is a small agent demo. When you give it a task, it does two things:

1. **Buy a tiny piece of online data for a real job.** The real job is: *buy one cheap data/API lookup used in a Russian microtask-exchange research workflow* (for example, fetch a small on-chain/data point through a paid API so the research notes have a verifiable paid source). The agent calls a paid service on `https://usebuy.ai/` (buy gateway) using the x402 payment protocol. It reads the price, refuses if the price is more than $0.05, signs the payment locally, and only then retries the request. It prints the result and the payment/settlement transaction hash.
2. **Sign in on a regular website via Agent Vault (Self) — real integration, fail-closed.** Before the x402 step, the agent runs a real Agent Vault flow using the installed SDK (`@agentvault/playwright`, from the official tarball): it fetches the token catalog for the target URL (`GET {SELF_AGENT_PAY_API_URL}/v1/tokens?url=<encoded>` with Bearer auth), selects the login entry for that URL, launches a browser through the Agent Vault proxy, and fills identifier/password (and TOTP where present, filled from the vault if present) with **mock tokens only**. **No real credential ever reaches the agent** — the proxy substitutes real values inside its own browser. If the key/target/SDK is missing or the flow fails, it prints a clear reason and continues to the x402 step (it never fakes a sign-in). Default target: `https://news.ycombinator.com/login` (chosen because it is a plain username/password form for a low-value account with no personal data and no KYC).

This is honest demo software, not a production wallet.

## What is verified vs remaining

| Item | Status |
|---|---|
| x402 paid request flow (402 challenge → price check → local EIP-3009 sign → retry with payment) | **Implemented in code** (`src/agent.mjs`). Real mainnet run requires funded demo key. |
| Fail closed if price > $0.05 | **Implemented** (preflight price check before signing). |
| ERC-8004 agent identity registration on Celo mainnet | **Implemented script** (`scripts/register-8004.mjs`). Real run requires funded key + attribution tag. |
| ERC-8021 attribution tag appended to every tx we send | **Implemented** (`src/attribution.mjs`, used by registration script). See warning below. |
| Agent Vault: config/env + token catalog fetch (`GET /v1/tokens?url=...`, bearer auth) + target matching + fail-closed wiring | **Implemented in code** (`src/agent-vault.mjs`, wired before x402 in `src/agent.mjs`). |
| Agent Vault: browser sign-in via proxy using `@agentvault/playwright` SDK (tarball) | **Implemented in code** (real SDK API: `tokensForUrl` + `chromium.launch` + page fill/submit). Requires human vault setup + valid key; fails closed with a clear reason when not configured. |
| Agent Vault end-to-end sign-in on a real site | **Needs human setup** (vault account + stored Hacker News login + API key). Not faked. |
| Self Agent ID (ERC-8004 proof-of-human) | **Not used / not required.** No personal KYC and no Self Agent ID. |

## The real job / user

- **User:** evgentampz
- **Job:** buy one cheap data/API lookup used in a Russian microtask-exchange research workflow.
- **How the demo maps to the job:** the agent pays for a small on-chain/data lookup (default: Celo `eth_blockNumber` via the buy gateway) that can be recorded as a verifiable paid data point in the research workflow. The task text is passed on the command line so the same paid-lookup pattern can be aimed at the specific research query.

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

The Agent Vault Playwright SDK is **not on npm**; install it from the official tarball (exact documented command):

```sh
npm install https://app.agentvault.io/sdk/agentvault-playwright.tgz
```

(`npm install` in this repo already includes it as a dependency; the command above is the explicit documented install.)

Edit `.env`:

- `PRIVATE_KEY` — a **throwaway demo private key** (a local `.env` may already contain one for local testing). **Do not commit it.** You may replace it with your own address/key for prizes.
- `ATTRIBUTION_TAG` — your real ERC-8021 code (see warning below).
- `CELO_RPC_URL` — defaults to `https://forno.celo.org`.
- `BUY_SERVICE_URL` — defaults to a cheap buy gateway endpoint (`https://gateway.usebuy.ai/chainstack/celo`).
- `SELF_AGENT_PAY_API_KEY` / `SELF_AGENT_PAY_API_URL` / `SELF_AGENT_PAY_PROXY_URL` / `VAULT_TARGET_URL` — Agent Vault (see below).

## Exact demo commands

Check syntax:

```sh
npm run check
```

Run the paid x402 demo (real mainnet payment; needs funded key):

```sh
npm run demo -- "Find current Celo block number for Russian microtask-exchange research"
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

Agent Vault cannot be set up non-interactively. A human must do these steps once:

1. Open **https://app.agentvault.io** and sign in with email. The account is created on first sign-in. **No card required for sign-up. No KYC / no Self Agent ID.**
2. **Create (or use) a Hacker News account and add that login to the Agent Vault.**
3. Create/copy an API key (`av_...`). **The key is shown once** — copy it then. Put it in `.env` as `SELF_AGENT_PAY_API_KEY`.

Then set `VAULT_TARGET_URL` in `.env` to the sign-in page for that stored login (default: `https://news.ycombinator.com/login`). On the first fill you may need to approve the new destination in the Agent Vault dashboard.

How it works (and why it's safe): the agent uses the `@agentvault/playwright` SDK (installed from the official tarball, not on npm). It fetches the token catalog from `GET {SELF_AGENT_PAY_API_URL}/v1/tokens?url=<encoded>` with `Authorization: Bearer $SELF_AGENT_PAY_API_KEY`, selects the login entry for the target URL, then drives a browser through the Agent Vault proxy (`SELF_AGENT_PAY_PROXY_URL`, default `wss://proxy.agentvault.io/v1`). The agent fills identifier/password (and **2FA/TOTP where present**, filled from the vault if present) with **mock tokens only** — the **real credentials never reach the agent**; the proxy substitutes real values inside its own browser.

SDK install (exact documented command; package is not on npm):

```sh
npm install https://app.agentvault.io/sdk/agentvault-playwright.tgz
```

Environment variables (see `.env.example`):

- `SELF_AGENT_PAY_API_KEY` — your Agent Vault API key (`av_...`, shown once).
- `SELF_AGENT_PAY_API_URL` — API base (default `https://api.agentvault.io`).
- `SELF_AGENT_PAY_PROXY_URL` — proxy WS URL (default `wss://proxy.agentvault.io/v1`).
- `VAULT_TARGET_URL` — sign-in page URL for the stored login (default `https://news.ycombinator.com/login`).

Current code status: token catalog fetch + proxy browser sign-in are implemented for real via the installed SDK (`tokensForUrl` + `chromium.launch`). It fails closed with a clear reason if the key/target/SDK is missing or the flow fails, and it never fakes a sign-in. The x402 demo still runs. No real end-to-end sign-in run is claimed here; a real run requires the human vault setup above.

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
- Agent Vault env vars: https://docs.agentvault.io/reference/environment-variables
- Agent Vault HTTP API: https://docs.agentvault.io/reference/http-api
- Agent Vault sign-in guide: https://docs.agentvault.io/guides/sign-in
- buy/usebuy.ai: https://usebuy.ai/docs
- x402 Celo skill: https://x402.celo.org/skill.md
- Celo ERC-8004 guide: https://docs.celo.org/build-on-celo/build-with-ai/8004
- 8004scan: https://8004scan.io/
- Attribution tags: https://github.com/celo-org/attribution-tags
