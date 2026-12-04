# Agent Vault (Self) setup checklist

Goal: let the agent sign in on a real website via Agent Vault without exposing secrets.
This cannot be fully automated — a human must do these steps once.

## SDK install (not on npm)

The Playwright SDK is distributed as a tarball (not on npm). Exact documented install command:

```sh
npm install https://app.agentvault.io/sdk/agentvault-playwright.tgz
```

This repo already depends on it (`npm install` installs it).

## Human setup (3 steps)

- [ ] 1. Open https://app.agentvault.io and **sign in with email**.
      - Account is created on first sign-in. No card required for sign-up. No KYC / no Self Agent ID.
- [ ] 2. **Create (or use) a Hacker News account and add that login to the Agent Vault.**
      - Target sign-in page (exact URL): `https://news.ycombinator.com/login`
      - Form fields: `acct` (username) and `pw` (password); plain server-rendered form (no OAuth/magic-link/2FA/captcha).
- [ ] 3. **Create/copy an API key** (`av_...`).
      - The key is shown **once** — copy it immediately.
      - Put it in `.env` as `SELF_AGENT_PAY_API_KEY`.

Then set `VAULT_TARGET_URL` in `.env` to the sign-in page for that stored login (default: `https://news.ycombinator.com/login`).
On the first fill you may need to approve the new destination in the Agent Vault dashboard.

## Run

```sh
npm run demo -- "your task"
```

Confirm output shows `VAULT_SIGNIN=OK` (or a clear `VAULT_SIGNIN=SKIPPED:<reason>` when not configured / on failure).

## How it works (safety)

- The agent uses the installed `@agentvault/playwright` SDK (`tokensForUrl` + `chromium.launch`).
- It fetches the token catalog from `GET {SELF_AGENT_PAY_API_URL}/v1/tokens?url=<encoded>` with `Authorization: Bearer $SELF_AGENT_PAY_API_KEY`.
- It selects the login entry for the target URL and drives a browser through the Agent Vault proxy (`SELF_AGENT_PAY_PROXY_URL`).
- The agent fills identifier/password (and **2FA/TOTP where present**, filled from the vault if present) with **mock tokens only**. The **real credentials never reach the agent** — the proxy substitutes real values inside its own browser.
- The agent never prints token values or the API key.

## References

- https://docs.agentvault.io/
- https://docs.agentvault.io/sdk/install
- https://docs.agentvault.io/guides/sign-in
- https://docs.agentvault.io/reference/environment-variables
- https://docs.agentvault.io/reference/http-api
- https://docs.agentvault.io/mcp/setup
