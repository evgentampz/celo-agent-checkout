import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";

// Test-only key (32-byte hex).
const TEST_PK = "0x0000000000000000000000000000000000000000000000000000000000000001";
const USDT = "0x48065fbbe25f71c9282ddf5e1cd6d6a887483d5e";
const PAY_TO = "0x20faAca5F980E29639A0FCC6dcA6988E18ed333B";
const RESOURCE_ID = "1888bce2f285".padEnd(64, "0");

delete process.env.VET402_API_KEY;
process.env.PRIVATE_KEY = TEST_PK;
process.env.MAX_SPEND_USD = "0.05";
process.env.CELO_RPC_URL = "http://127.0.0.1:9"; // unused if EIP-3009 signs offline

const { runX402Purchase } = await import("../src/agent.mjs");
const { checkBeforePay } = await import("../src/vet402.mjs");

let decision = "ALLOW";
const vetCalls = [];
let signed = 0;

function paymentRequiredHeader(requestUrl) {
  const body = {
    x402Version: 2,
    error: "payment_required",
    resource: { url: requestUrl },
    accepts: [
      {
        scheme: "exact",
        network: "eip155:42220",
        amount: "10000",
        payTo: PAY_TO,
        asset: USDT,
        maxTimeoutSeconds: 60,
        extra: { decimals: 6, name: "USDT", version: "2" },
      },
    ],
  };
  return Buffer.from(JSON.stringify(body)).toString("base64");
}

const server = createServer((req, res) => {
  const u = req.url ?? "";
  if (u.startsWith("/api/v1/")) {
    vetCalls.push({ url: u, auth: req.headers.authorization });
    if (u.startsWith("/api/v1/resolve")) {
      const q = new URL(u, "http://x").searchParams.get("q") ?? "";
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify(
          q.endsWith("/chainstack/celo")
            ? { resource: { resource_id: RESOURCE_ID } }
            : { endpoints: [{ canonical_url: q, method: "GET", resource_id: RESOURCE_ID }] },
        ),
      );
      return;
    }
    if (decision === "DOWN") {
      res.writeHead(503, { "content-type": "application/json" });
      res.end("{}");
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ recommendation: decision }));
    return;
  }
  const payHeader =
    req.headers["payment-signature"] ||
    req.headers["x-payment-signature"] ||
    req.headers["x-payment"] ||
    req.headers["payment"];
  if (!payHeader) {
    const fullUrl = `http://127.0.0.1:${server.address().port}${u}`;
    res.writeHead(402, {
      "content-type": "application/json",
      "payment-required": paymentRequiredHeader(fullUrl),
    });
    res.end("{}");
    return;
  }
  signed++;
  const receipt = Buffer.from(
    JSON.stringify({ success: true, transaction: `0x${"ab".repeat(32)}`, network: "eip155:42220" }),
  ).toString("base64");
  res.writeHead(200, { "content-type": "application/json", "payment-response": receipt });
  res.end(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x50964f2" }));
});

let serviceUrl = "";
before(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  serviceUrl = `${base}/chainstack/celo`;
  process.env.BUY_SERVICE_URL = serviceUrl;
  process.env.VET402_API = `${base}/api/v1`;
});
after(() => server.close());

const runPay = () => runX402Purchase("test task");

test("without VET402_API_KEY, vet402 is never asked and the call is paid as before", async () => {
  delete process.env.VET402_API_KEY;
  vetCalls.length = 0;
  const before = signed;
  const r = await runPay();
  assert.equal(r.ok, true);
  assert.equal(signed, before + 1);
  assert.equal(vetCalls.length, 0);
});

test("vet402 BLOCK stops the call before anything is signed", async () => {
  process.env.VET402_API_KEY = "test-key";
  decision = "BLOCK";
  const before = signed;
  await assert.rejects(runPay(), /vet402 BLOCK/);
  assert.equal(signed, before, "nothing is signed");
  assert.ok(
    vetCalls.some((c) => c.url === `/api/v1/resolve?method=POST&q=${encodeURIComponent(serviceUrl)}` && !c.auth),
  );
});

test("vet402 ALLOW lets the call through, asked with the key, for this URL as a payer", async () => {
  process.env.VET402_API_KEY = "test-key";
  decision = "ALLOW";
  vetCalls.length = 0;
  const before = signed;
  const r = await runPay();
  assert.equal(r.ok, true);
  assert.equal(signed, before + 1);
  const asked = vetCalls.find((c) => c.url.startsWith(`/api/v1/resources/${RESOURCE_ID}/decision`));
  assert.ok(asked, "the decision was requested");
  assert.match(asked.url, /role=payer/);
  assert.equal(asked.auth, "Bearer test-key");
});

test("vet402 unreachable does not stop the call", async () => {
  process.env.VET402_API_KEY = "test-key";
  decision = "DOWN";
  vetCalls.length = 0;
  const before = signed;
  const r = await runPay();
  assert.equal(r.ok, true);
  assert.equal(signed, before + 1);
  assert.ok(vetCalls.length > 0, "vet402 was asked");
});

test("with no POST record for the URL, another method's record is not used and the call is paid", async () => {
  process.env.VET402_API_KEY = "test-key";
  decision = "BLOCK";
  vetCalls.length = 0;
  const chat = serviceUrl.replace("/chainstack/celo", "/antseed/v1/chat/completions");
  assert.deepEqual(await checkBeforePay(chat, "POST"), {
    checked: false,
    note: "vet402: method mismatch (only GET on record)",
  });
  process.env.BUY_SERVICE_URL = chat;
  const before = signed;
  const r = await runPay();
  assert.equal(r.ok, true);
  assert.equal(signed, before + 1);
  assert.ok(!vetCalls.some((c) => c.url.includes("/decision")), "no decision is asked for");
  process.env.BUY_SERVICE_URL = serviceUrl;
});