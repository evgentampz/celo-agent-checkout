/**
 * Agent Vault (Self) integration for the Celo hackathon demo.
 *
 * Real integration using the installed SDK `@agentvault/playwright` (tarball:
 * https://app.agentvault.io/sdk/agentvault-playwright.tgz).
 *
 * What it does:
 * - Reads SELF_AGENT_PAY_API_KEY / SELF_AGENT_PAY_API_URL / SELF_AGENT_PAY_PROXY_URL / VAULT_TARGET_URL.
 * - Fetches the token catalog for the target URL via the SDK (GET /v1/tokens?url=<encoded>, Bearer auth).
 * - Selects the login entry for the target URL.
 * - Drives a browser through the Agent Vault proxy (chromium.launch) and fills identifier/password
 *   (and TOTP if present) with MOCK tokens only, then submits. Real credentials never reach the agent.
 *
 * Human one-time setup (cannot be automated): sign in at https://app.agentvault.io, store a login for the
 * target site, create/copy an API key (av_..., shown once), set env vars. First fill may need dashboard approval.
 */

const DEFAULT_API_URL = "https://api.agentvault.io";
const DEFAULT_PROXY_URL = "wss://proxy.agentvault.io/v1";
export const DEFAULT_TARGET_URL = "https://news.ycombinator.com/login";

const SDK_PKG = "@agentvault/playwright";
const SDK_INSTALL_CMD = "npm install https://app.agentvault.io/sdk/agentvault-playwright.tgz";

function env(name) {
  return (process.env[name] || "").trim();
}

export function vaultStatus() {
  const apiKey = env("SELF_AGENT_PAY_API_KEY");
  const apiUrl = env("SELF_AGENT_PAY_API_URL") || DEFAULT_API_URL;
  const proxyUrl = env("SELF_AGENT_PAY_PROXY_URL") || DEFAULT_PROXY_URL;
  const targetUrl = env("VAULT_TARGET_URL") || DEFAULT_TARGET_URL;
  return {
    configured: Boolean(apiKey),
    apiUrl,
    proxyUrl,
    targetUrl,
    hasTarget: Boolean(targetUrl),
  };
}

function printMissingKeyHint() {
  console.log("Agent Vault: SELF_AGENT_PAY_API_KEY is not configured.");
  console.log("Human setup steps (one-time, cannot be done non-interactively):");
  console.log("  1. Open https://app.agentvault.io and sign in with email (account created on first sign-in; no card required).");
  console.log("  2. Create (or use) a Hacker News account and add that login to the Agent Vault.");
  console.log("  3. Create/copy an API key (av_...) — it is shown once. Set SELF_AGENT_PAY_API_KEY in .env.");
  console.log("  4. Set VAULT_TARGET_URL to the sign-in page for that stored login (default: https://news.ycombinator.com/login).");
  console.log("  5. On first fill you may need to approve the destination in the Agent Vault dashboard.");
  console.log("Docs: https://docs.agentvault.io/  Env: SELF_AGENT_PAY_API_URL / SELF_AGENT_PAY_PROXY_URL");
}

async function loadSdk() {
  try {
    return await import(/* @vite-ignore */ SDK_PKG);
  } catch (err) {
    const detail = err?.message || String(err);
    const e = new Error(
      `Agent Vault SDK unavailable (${SDK_PKG}). Install with: ${SDK_INSTALL_CMD}. Import error: ${detail}`
    );
    e.cause = err;
    throw e;
  }
}

function pickLogin(logins, targetUrl) {
  if (!Array.isArray(logins) || logins.length === 0) return null;
  const targetHost = safeHost(targetUrl);
  const match = logins.find((l) => {
    const w = String(l?.website || "").toLowerCase();
    if (!w) return false;
    return targetHost === w || targetHost.endsWith(`.${w}`) || w.endsWith(`.${targetHost}`) || targetHost.includes(w);
  });
  return match || logins[0];
}

function safeHost(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return String(url || "").toLowerCase();
  }
}

function pickIdentifierToken(login) {
  // Prefer username when present, else email.
  const tokens = login?.tokens || {};
  if (tokens.username) return { token: tokens.username, kind: "username" };
  if (tokens.email) return { token: tokens.email, kind: "email" };
  return null;
}

async function fillLoginForm(page, login, targetUrl) {
  const tokens = login?.tokens || {};
  const identifier = pickIdentifierToken(login);
  if (!identifier) {
    throw new Error("Selected login has no username/email token to fill as identifier (set one in the vault).");
  }
  if (!tokens.password) {
    throw new Error("Selected login has no password token.");
  }

  // Hacker News sign-in (default target): plain form with acct/pw fields on the same page.
  // Also support common fallback selectors for alternate configured targets.
  const idSelector = 'input[name="acct"], #login_field, input[name="username"], input[type="email"]';
  const pwSelector = 'input[name="pw"], #password, input[name="password"], input[type="password"]';
  await page.waitForSelector(idSelector, { state: "visible", timeout: 30000 });
  await page.fill(idSelector, identifier.token);
  await page.fill(pwSelector, tokens.password);

  // Submit the sign-in form.
  try {
    await page.click('input[type="submit"][value="login"], input[name="commit"][type="submit"], button[type="submit"], input[type="submit"]', { timeout: 5000 });
  } catch {
    await page.press(pwSelector, "Enter");
  }

  // Optional TOTP: if the login has a TOTP token, fill it when a prompt appears.
  if (tokens.totp) {
    const otpSelector = 'input#app_totp, input[name="app_otp"], input[autocomplete="one-time-code"]';
    try {
      await page.waitForSelector(otpSelector, { state: "visible", timeout: 15000 });
      await page.fill(otpSelector, tokens.totp);
      try {
        await page.click('button[type="submit"], input[type="submit"]', { timeout: 3000 });
      } catch {
        try { await page.press(otpSelector, "Enter"); } catch { /* ignore */ }
      }
    } catch {
      // No TOTP prompt appeared within timeout; continue (site may not require 2FA this session).
    }
  }

  // Give navigation a moment to settle after submit.
  try {
    await page.waitForLoadState("networkidle");
  } catch {
    // Best-effort; the fill/submit already happened.
  }
}

/**
 * Attempt a real Agent Vault sign-in flow.
 * - missing key/target/SDK => {ok:false, reason} (fail closed)
 * - otherwise fetches token catalog for the target URL (GET /v1/tokens?url=..., Bearer auth)
 *   via the SDK, selects the login entry, drives the Agent Vault proxy browser to fill
 *   identifier/password (+ TOTP if present) with MOCK tokens only, submits, closes browser.
 * Never prints token values or the API key.
 */
export async function signInWithVault(targetUrl) {
  const apiKey = env("SELF_AGENT_PAY_API_KEY");
  const apiUrl = env("SELF_AGENT_PAY_API_URL") || DEFAULT_API_URL;
  const proxyUrl = env("SELF_AGENT_PAY_PROXY_URL") || DEFAULT_PROXY_URL;
  const resolvedTarget = (targetUrl || env("VAULT_TARGET_URL") || DEFAULT_TARGET_URL).trim();

  if (!apiKey) {
    printMissingKeyHint();
    return { ok: false, reason: "API key not configured" };
  }
  if (!resolvedTarget) {
    const reason = "VAULT_TARGET_URL not configured (which site to sign in to?)";
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  }

  let sdk;
  try {
    sdk = await loadSdk();
  } catch (err) {
    const reason = err?.message || String(err);
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  }

  const { chromium, tokensForUrl } = sdk;
  if (typeof chromium?.launch !== "function" || typeof tokensForUrl !== "function") {
    const exportsList = Object.keys(sdk || {}).join(", ") || "(none)";
    const reason = `@agentvault/playwright API unexpected (exports: ${exportsList}); expected chromium.launch and tokensForUrl.`;
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  }

  console.log("Agent Vault: key configured; fetching token catalog (real HTTP API) ...");
  console.log(`  API:     ${apiUrl}`);
  console.log(`  Proxy:   ${proxyUrl}`);
  console.log(`  Target:  ${resolvedTarget}`);
  console.log("  (token values will NOT be printed)");

  let catalog;
  try {
    // tokensForUrl() performs: GET {baseUrl}/v1/tokens?url=<encoded> with Authorization: Bearer <apiKey>
    catalog = await tokensForUrl(resolvedTarget, { apiKey, baseUrl: apiUrl });
  } catch (err) {
    const reason = `token catalog fetch failed: ${err?.message || err}`;
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  }

  const logins = Array.isArray(catalog?.logins) ? catalog.logins : [];
  console.log(`  Catalog logins for target: ${logins.length}`);
  const login = pickLogin(logins, resolvedTarget);
  if (!login) {
    const reason = "no login entry found in vault for target URL (add a login in app.agentvault.io first)";
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  }

  const identifier = pickIdentifierToken(login);
  if (!identifier) {
    const reason = "login entry for target has no username/email token (cannot fill identifier)";
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  }
  if (!login?.tokens?.password) {
    const reason = "login entry for target has no password token";
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  }

  // Label/website are non-secret metadata; safe to print for observability.
  const loginLabel = login.label || "(unlabeled)";
  const loginWebsite = login.website || "(no website)";
  console.log(`  Selected login: label=${loginLabel} website=${loginWebsite} identifier=${identifier.kind} totp=${login?.tokens?.totp ? "present" : "absent"}`);

  let browser;
  try {
    browser = await chromium.launch({ apiKey, proxyUrl });
    const page = await browser.newPage();
    console.log("  Browser: launched via Agent Vault proxy; navigating to target ...");
    await page.goto(resolvedTarget, { waitUntil: "domcontentloaded" });

    await fillLoginForm(page, login, resolvedTarget);

    console.log("  Sign-in form filled with mock tokens and submitted (real credentials never exposed to agent).");
    return { ok: true, targetUrl: resolvedTarget, loginLabel };
  } catch (err) {
    const reason = `browser sign-in failed: ${err?.message || err}`;
    console.log(`Agent Vault: ${reason}`);
    return { ok: false, reason };
  } finally {
    if (browser) {
      try { await browser.close(); } catch { /* best-effort close */ }
    }
  }
}
