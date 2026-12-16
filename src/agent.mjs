/**
 * Agent checkout demo (Celo hackathon - Track 2 "Agent Vault (Self)").
 *
 * What it does:
 *  1) Agent Vault sign-in step (REAL integration, fail-closed): fetches token catalog via
 *     the official HTTP API and attempts browser sign-in through the Agent Vault proxy
 *     (@agentvault/playwright). If not configured or the SDK is unavailable, it prints a
 *     clear reason and CONTINUES to the x402 step (no fake sign-in).
 *  2) Performs a REAL x402-paid cheap data lookup on a buy/usebuy.ai service:
 *     - makes the request, receives HTTP 402 Payment Required
 *     - reads the challenge (amount/token/recipient/chain)
 *     - FAILS CLOSED if price > MAX_SPEND_USD ($0.05 default)
 *     - signs an EIP-3009 authorization locally and retries with payment
 *     - prints the result and settlement tx hash
 *
 * Usage:
 *   npm run demo -- "Find current Celo block number for a research workflow"
 *   BUY_SERVICE_URL=... VAULT_TARGET_URL=https://example.com/login npm run demo -- "my task"
 */
import "dotenv/config";
import { pathToFileURL } from "node:url";
import { createPublicClient, formatUnits, http, getAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { x402Client, wrapFetchWithPayment } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { signInWithVault } from "./agent-vault.mjs";
import { checkBeforePay } from "./vet402.mjs";

const MAX_SPEND_USD = Number(process.env.MAX_SPEND_USD || "0.05");
const DEFAULT_SERVICE_URL = "https://gateway.usebuy.ai/chainstack/celo";

function requireEnv(name) {
  const v = (process.env[name] || "").trim();
  if (!v) throw new Error(`Missing ${name} in environment (.env).`);
  return v;
}

function parseTask() {
  const args = process.argv.slice(2).filter((a) => a !== "--");
  return args.join(" ").trim() || "Buy a cheap, verifiable on-chain data point (current Celo block number) for a research workflow.";
}

/** Decode x402 payment requirements from a 402 response (header or JSON body). */
function decodePaymentRequired(res, bodyText) {
  // x402 v2: payment requirements in `payment-required` header (base64 JSON).
  const header = res.headers.get("payment-required") || res.headers.get("x-payment-required");
  if (header) {
    try { return JSON.parse(Buffer.from(header, "base64").toString("utf8")); } catch { /* fall through */ }
  }
  // Fallback: some gateways return JSON body with accepts/paymentRequirements.
  if (bodyText) {
    try {
      const j = JSON.parse(bodyText);
      if (j && (Array.isArray(j.accepts) || j.paymentRequirements || j.x402Version)) return j;
    } catch { /* ignore */ }
  }
  return null;
}

/** Pick the first accept option (prefer Celo mainnet USDC). */
function pickAccept(paymentRequired) {
  const accepts = paymentRequired?.accepts || paymentRequired?.paymentRequirements || [];
  const list = Array.isArray(accepts) ? accepts : [];
  if (list.length === 0) return null;
  // Prefer the asset this demo actually holds (USDT from the hackathon faucet).
  const usdt = list.find(
    (a) => a.network === "eip155:42220" && String(a.asset || "").toLowerCase() === "0x48065fbbe25f71c9282ddf5e1cd6d6a887483d5e".toLowerCase(),
  );
  if (usdt) return usdt;
  const usdc = list.find(
    (a) => a.network === "eip155:42220" && String(a.asset || "").toLowerCase() === "0xcebA9300f2b948710d2653dD7B07f33A8B32118C".toLowerCase(),
  );
  return usdc || list[0];
}

function usdAmountFromAccept(accept) {
  // For USDC/USDT/USAT (6 decimals) amount is base units string.
  // For 18-decimal tokens, also base units. We conservatively treat unknown
  // tokens as "cannot verify price" and fail closed.
  const amount = String(accept?.amount || accept?.maxAmountRequired || "0");
  const decimals = Number(accept?.extra?.decimals ?? 6); // buy offers carry decimals in supportedAssets; header may omit
  // Heuristic: known 6-decimal stables on Celo mainnet.
  const asset = String(accept?.asset || "").toLowerCase();
  const sixDecimal = new Set([
    "0xcebA9300f2b948710d2653dd7b07f33a8b32118c", // USDC
    "0x48065fbbe25f71c9282ddf5e1cd6d6a887483d5e", // USDT
    "0xd2ab3c9a02dbbab236bfec45d1d755df4267f771", // USAT
    "0x01c5c0122039549ad1493b8220cabedd739bc44e", // USDC sepolia
  ]);
  const dec = sixDecimal.has(asset) ? 6 : (Number.isFinite(decimals) ? decimals : 6);
  const value = Number(formatUnits(BigInt(amount), dec));
  return { amountRaw: amount, decimals: dec, usd: value, asset };
}

async function agentVaultStep() {
  console.log("== Agent Vault (Self) ==");
  console.log("Goal: sign in on a regular website via Agent Vault without exposing secrets (mock tokens).");
  const targetUrl = (process.env.VAULT_TARGET_URL || "").trim();
  const result = await signInWithVault(targetUrl);
  if (result.ok) {
    console.log("VAULT_SIGNIN=OK");
  } else {
    console.log(`VAULT_SIGNIN=SKIPPED:${result.reason}`);
    console.log("(Continuing to x402 payment step; sign-in was NOT faked.)");
  }
  console.log("");
  return result;
}

async function runX402Purchase(task) {
  console.log("== x402 payment (buy/usebuy.ai) ==");
  const pk = requireEnv("PRIVATE_KEY");
  const rpcUrl = process.env.CELO_RPC_URL || "https://forno.celo.org";
  const serviceUrl = (process.env.BUY_SERVICE_URL || DEFAULT_SERVICE_URL).trim();
  const account = privateKeyToAccount(pk);

  // The paid request: a cheap Celo JSON-RPC call through the buy gateway.
  // This is a real paid data lookup (on-chain data) usable in a research workflow.
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "eth_blockNumber",
    params: [],
  });

  console.log(`Task:      ${task}`);
  console.log(`Service:   ${serviceUrl}`);
  console.log(`Payer:     ${account.address}`);
  console.log(`Max spend: $${MAX_SPEND_USD.toFixed(2)} (fail-closed)`);
  console.log("");

  // 1) Preflight: get the 402 challenge and inspect price before signing anything.
  console.log("Step 1: preflight request (expect 402) ...");
  const preflight = await fetch(serviceUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });

  const preflightBody = await preflight.clone().text().catch(() => "");
  if (preflight.status !== 402) {
    throw new Error(
      `Expected HTTP 402 Payment Required, got ${preflight.status}. Body: ${preflightBody.slice(0, 300)}`,
    );
  }

  const paymentRequired = decodePaymentRequired(preflight, preflightBody);
  if (!paymentRequired) {
    throw new Error("402 response missing/invalid payment-required header/body; cannot inspect price (fail closed).");
  }
  const accept = pickAccept(paymentRequired);
  if (!accept) throw new Error("402 challenge contains no accepts entries.");

  const price = usdAmountFromAccept(accept);
  console.log("402 challenge:");
  console.log(`  network:   ${accept.network}`);
  console.log(`  asset:     ${accept.asset}`);
  console.log(`  amount:    ${price.amountRaw} (decimals ${price.decimals}, ~${price.usd} USD)`);
  console.log(`  payTo:     ${accept.payTo}`);
  console.log(`  scheme:    ${accept.scheme}`);
  console.log(`  maxAmount: ${accept.maxAmountRequired || "(n/a)"}`);

  // 2) Fail closed on price.
  if (!(price.usd > 0) || !Number.isFinite(price.usd)) {
    throw new Error(`Could not determine a valid USD price from challenge; refusing to pay.`);
  }
  if (price.usd > MAX_SPEND_USD) {
    throw new Error(
      `Price $${price.usd} exceeds max allowed $${MAX_SPEND_USD}. Refusing to sign/payment (fail closed).`,
    );
  }
  console.log(`Price check OK: $${price.usd} <= $${MAX_SPEND_USD}`);
  console.log("");

  // Optional, with VET402_API_KEY: vet402 is asked about this URL before the wallet signs.
  // Only BLOCK stops the call. Any other answer, or none, leaves the call as it was.
  const vet = await checkBeforePay(serviceUrl, "POST");
  if (vet.checked && vet.recommendation === "BLOCK") {
    throw new Error(
      `vet402 BLOCK: ${serviceUrl} refused before payment (resource ${vet.resourceId.slice(0, 12)})`,
    );
  }

  // 3) Pay using @x402/fetch (handles 402 -> sign EIP-3009/Permit2 -> retry with payment).
  console.log("Step 2: signing payment locally and retrying with X-PAYMENT ...");
  // Default selector takes accepts[0] (USDC). We only hold USDT from the faucet,
  // so force the USDT accept explicitly; otherwise the gateway verifies a
  // signature against a token with zero balance.
  const client = new x402Client((_version, accepts) => {
    const list = Array.isArray(accepts) ? accepts : [];
    const usdt = list.find((a) =>
      String(a?.asset || "").toLowerCase() === "0x48065fbbe25f71c9282ddf5e1cd6d6a887483d5e",
    );
    return usdt || list[0];
  });
  // Spend controls: atomic cap per payment, in token base units (6 decimals for USDC).
  const capBaseUnits = Math.floor(MAX_SPEND_USD * 10 ** price.decimals).toString();
  client.setSpendControls({
    allowedAssets: [
      {
        network: accept.network,
        asset: getAddress(accept.asset),
        maxAmountPerPayment: capBaseUnits,
      },
    ],
    // Also lift the library's default $1 cap for default assets (harmless here).
    maxAmountPerPayment: `$${Math.max(1, Math.ceil(MAX_SPEND_USD))}`,
  });

  // Register the EVM exact scheme. rpcUrl enables chain reads needed for Permit2 flows;
  // EIP-3009 works either way. The private key signs locally; it is never sent anywhere.
  client.register(
    "eip155:*",
    new ExactEvmScheme(account, { rpcUrl }),
  );

  const payFetch = wrapFetchWithPayment(fetch, client);
  const paid = await payFetch(serviceUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });

  const responseText = await paid.text();
  let responseBody;
  try { responseBody = JSON.parse(responseText); } catch { responseBody = responseText; }

  // Extract settlement info from payment-response header (base64 JSON).
  const payRespHeader = paid.headers.get("payment-response") || paid.headers.get("x-payment-response");
  let settlement = null;
  if (payRespHeader) {
    try { settlement = JSON.parse(Buffer.from(payRespHeader, "base64").toString("utf8")); } catch { /* ignore */ }
  }

  console.log("");
  console.log("== Result ==");
  console.log(`HTTP status: ${paid.status}`);
  console.log(`Response:    ${typeof responseBody === "string" ? responseBody.slice(0, 500) : JSON.stringify(responseBody)}`);

  if (settlement) {
    const txHash = settlement.transaction || settlement.txHash || settlement.hash || settlement.transactionHash;
    const network = settlement.network || accept.network;
    console.log(`Settlement:  ${JSON.stringify(settlement)}`);
    if (txHash) {
      console.log(`Tx hash:     ${txHash}`);
      if (String(network).includes("42220")) {
        console.log(`Explorer:    https://celoscan.io/tx/${txHash}`);
      }
    }
  } else {
    console.log("Settlement:  (no payment-response header decoded; see verbose logs / receipt).");
  }

  if (paid.status >= 400) {
    throw new Error(`Paid request failed with HTTP ${paid.status}: ${responseText.slice(0, 300)}`);
  }

  return { ok: true, status: paid.status, settlement, response: responseBody };
}

async function main() {
  const task = parseTask();
  console.log("Celo Agent Checkout demo (Track 2: Agent Vault / x402)");
  console.log(`Date: ${new Date().toISOString()}`);
  console.log("");

  // Part 1: Agent Vault sign-in (real integration; fail-closed, never faked).
  await agentVaultStep();

  // Part 2: Real x402 paid data lookup.
  const result = await runX402Purchase(task);

  console.log("");
  console.log("DONE. x402 payment flow completed (see tx hash above).");
  console.log("NOTE: x402 settlement is performed by the facilitator; this project does not sell an");
  console.log("x402 service, so no seller PayTo registration applies. Our own on-chain txs (e.g.");
  console.log("ERC-8004 registration) carry the ERC-8021 attribution tag in calldata.");
  return result;
}

export { runX402Purchase };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("ERROR:", err?.shortMessage || err?.message || err);
    process.exit(1);
  });
}
