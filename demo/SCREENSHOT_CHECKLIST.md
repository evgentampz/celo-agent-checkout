# Screenshot checklist (capture after real funded run)

Save screenshots in this folder with the names below.

1. `01-preflight-balance.png` — wallet/address balance showing enough CELO for gas and enough USDC for the tiny purchase (or the faucet confirmation).
2. `02-demo-402-challenge.png` — terminal showing the HTTP 402 challenge (amount/token/recipient/chain) and the price check passing (< $0.05).
3. `03-demo-success.png` — terminal showing successful paid response and the settlement tx hash.
4. `04-celoscan-tx.png` — Celoscan page for the settlement/payment-related tx hash (or the 8004 registration tx) on Celo mainnet.
5. `05-8004scan-agent.png` — 8004scan page showing the registered agent identity (agentId / owner).
6. `06-agent-vault-signin.png` — terminal showing a real `VAULT_SIGNIN=OK` line and the signed-in page (Hacker News) after the Agent Vault flow.

Notes:
- Do not capture or redact secrets badly; never include PRIVATE_KEY.
- If x402 settlement is done by facilitator, capture the settlement tx hash shown by the API response.
