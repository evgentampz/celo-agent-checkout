# On-chain evidence (real mainnet runs)

**Date:** 2026-12-04  
**Network:** Celo mainnet  
**Operator:** evgentampz  
**Wallet (public):** `0x866CB926B016EEBF3bE41319d80968936146981E`  
**Explorer:** https://celoscan.io/address/0x866CB926B016EEBF3bE41319d80968936146981E

## Plain-language summary

On 2026-12-04 we performed real (mainnet) on-chain actions for this demo wallet. We claimed faucet funds (CELO and USDT) to the demo wallet, registered the agent identity on the ERC-8004 Identity Registry on Celo mainnet (agentId 10251), and completed a real x402 paid API purchase through the buy gateway. The x402 flow hit a real 402 challenge priced at $0.01 in USDT, enforced the $0.05 price cap, signed the payment locally, retried the request, received an HTTP 200 JSON-RPC result, and recorded the settlement transaction hash. All facts below are taken from the verified run outputs; no secrets are included.

## 1) Faucet claims (funding)

Wallet: `0x866CB926B016EEBF3bE41319d80968936146981E`  
Balances after claims: **0.25 CELO**, **0.1 USDT**.

| Claim | Amount | Tx hash | Celoscan |
|---|---:|---|---|
| CELO | (faucet claim) | `0x45042a78657cd33e99e5fc7400fd4c93c8d732a8fe914dc0a49d859500c57a1a` | https://celoscan.io/tx/0x45042a78657cd33e99e5fc7400fd4c93c8d732a8fe914dc0a49d859500c57a1a |
| USDT | 0.1 USDT | `0x51274ffd1c631a65336f0e843d4ad431a816ec9fd27fa5602668d54a2880568a` | https://celoscan.io/tx/0x51274ffd1c631a65336f0e843d4ad431a816ec9fd27fa5602668d54a2880568a |

Quoted run output (recorded):

```text
Wallet: 0x866CB926B016EEBF3bE41319d80968936146981E
CELO claim tx: 0x45042a78657cd33e99e5fc7400fd4c93c8d732a8fe914dc0a49d859500c57a1a
USDT claim tx: 0x51274ffd1c631a65336f0e843d4ad431a816ec9fd27fa5602668d54a2880568a
Balances after claims: 0.25 CELO, 0.1 USDT
```

## 2) ERC-8004 agent identity registration (Celo mainnet)

- Registry: `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` (ERC-8004 Identity Registry, Celo mainnet)
- Registration tx: `0x20bb80a9f3a21d39f920e61b3747cf9c370272195b31b1945d9d2d8b78fe6f7a`
- agentId: **10251**
- 8004scan: https://8004scan.io/agent/10251
- Celoscan tx: https://celoscan.io/tx/0x20bb80a9f3a21d39f920e61b3747cf9c370272195b31b1945d9d2d8b78fe6f7a
- verifyTx result: `{"codes":["celo_011f8f8a29c5"],"schemaId":0}`

Quoted run output (recorded):

```text
ERC-8004 registration tx: 0x20bb80a9f3a21d39f920e61b3747cf9c370272195b31b1945d9d2d8b78fe6f7a
agentId: 10251
8004scan: https://8004scan.io/agent/10251
registry: 0x8004A169FB4a3325136EB29fA0ceB6D2e539a432
verifyTx: {"codes":["celo_011f8f8a29c5"],"schemaId":0}
```

### 2b) Assigned attribution code from Loops House

After enrollment, the platform assigned code `celo_9b3106eb3013` (NOT the self-derived `celo_011f8f8a29c5`). Only the assigned code is credited by the event. The code was wired into `src/attribution.mjs` via `ATTRIBUTION_TAG`, and a fresh tagged transaction was sent from the agent wallet:

- Tx: `0xa67c2fec98982035bf437f42a2e9e9841aa20fe8dbd06da1b3737f0dd9f81f24`
- Explorer: https://celoscan.io/tx/0xa67c2fec98982035bf437f42a2e9e9841aa20fe8dbd06da1b3737f0dd9f81f24
- `verifyTx`: `{"codes":["celo_9b3106eb3013"],"schemaId":0}`
- Loops House "Verify tag" accepted this hash; "Check on Celo" accepted the ERC-8004 identity; the playground shows **ALL SET**.

## 3) x402 paid request (real purchase)

- Service: `https://gateway.usebuy.ai/chainstack/celo`
- Job: buy a cheap, verifiable on-chain data point (current Celo block number) for a research workflow (Celo JSON-RPC `eth_blockNumber` via buy gateway).
- 402 challenge asset: `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` (USDT on Celo mainnet)
- Amount: `10000` base units = **$0.01** (USDT, 6 decimals)
- Price cap enforced by code: **$0.05** (challenge amount <= cap → PASS)
- Payer (same demo wallet): `0x866CB926B016EEBF3bE41319d80968936146981E`
- HTTP result after payment: **200** with JSON-RPC `result: 0x50964f2`
- Settlement tx: `0x0b76891321cb38e3851812f9f151a66a52ce0a1cc8ffe5e29e22b83454341650`
- Celoscan tx: https://celoscan.io/tx/0x0b76891321cb38e3851812f9f151a66a52ce0a1cc8ffe5e29e22b83454341650

Quoted run output (recorded):

```text
x402 service: https://gateway.usebuy.ai/chainstack/celo
402 challenge: asset=0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e (USDT) amount=10000 base units ($0.01)
price cap: $0.05 (PASS)
payer: 0x866CB926B016EEBF3bE41319d80968936146981E
HTTP: 200
JSON-RPC result: 0x50964f2
settlement tx: 0x0b76891321cb38e3851812f9f151a66a52ce0a1cc8ffe5e29e22b83454341650
```

## Notes / honesty

- These are real Celo mainnet transactions. Explorer links above are the source of truth for on-chain confirmation.
- No private keys, API keys, or real credentials are recorded here. Agent Vault sign-in evidence (separate, verified real run) is in [`SIGNIN_EVIDENCE.md`](./SIGNIN_EVIDENCE.md).
- The x402 settlement transaction is submitted by the facilitator (not by this client), so the ERC-8021 calldata attribution tag cannot be appended to that settlement tx; our own on-chain tx (ERC-8004 registration) carries the attribution tag in code.
- Loops House registration remains **pending the human**; the assigned attribution code must be confirmed at the time of that registration.
