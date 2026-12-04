# Screenshot checklist (on-chain receipts now exist)

Real on-chain runs were verified on 2026-12-04 (see [`ONCHAIN_EVIDENCE.md`](./ONCHAIN_EVIDENCE.md)). Screenshots can be captured now from Celoscan/8004scan (and from a local terminal re-run if desired). Save screenshots in this folder with the names below.

1. `01-preflight-balance.png` — wallet/address balance showing CELO/USDT (faucet claims / funded demo wallet). Wallet: `0x866CB926B016EEBF3bE41319d80968936146981E` (https://celoscan.io/address/0x866CB926B016EEBF3bE41319d80968936146981E).
2. `02-demo-402-challenge.png` — terminal showing the HTTP 402 challenge (amount/token/recipient/chain) and the price check passing (< $0.05). (Optional if using on-chain receipt screenshots only.)
3. `03-demo-success.png` — terminal showing successful paid response and the settlement tx hash. (Optional if using on-chain receipt screenshots only.)
4. `04-celoscan-tx.png` — Celoscan page for the x402 settlement tx on Celo mainnet: https://celoscan.io/tx/0x0b76891321cb38e3851812f9f151a66a52ce0a1cc8ffe5e29e22b83454341650 (or the ERC-8004 registration tx: https://celoscan.io/tx/0x20bb80a9f3a21d39f920e61b3747cf9c370272195b31b1945d9d2d8b78fe6f7a).
5. `05-8004scan-agent.png` — 8004scan page showing the registered agent identity (agentId 10251 / owner): https://8004scan.io/agent/10251.
6. `06-agent-vault-signin.png` — terminal showing a real `VAULT_SIGNIN=OK` line and/or the signed-in page (Hacker News) after the Agent Vault flow. (Sign-in evidence: [`SIGNIN_EVIDENCE.md`](./SIGNIN_EVIDENCE.md); snapshots unavailable after sensitive fill.)

Notes:
- On-chain receipts exist now; prefer capturing 04/05 directly from the explorer links above.
- Do not capture or redact secrets badly; never include PRIVATE_KEY.
- x402 settlement is done by the facilitator; the settlement tx hash shown above is the recorded evidence.
