import test from "node:test";
import assert from "node:assert/strict";
import { checkBeforePay } from "../src/vet402.mjs";

const URL_ = "https://gateway.usebuy.ai/chainstack/celo";

function mockFetch(decision) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url, auth: init.headers?.authorization });
    if (url.includes("/resolve")) {
      return new Response(JSON.stringify({ resource: { resource_id: "1888bce2f285".padEnd(64, "0") } }), { status: 200 });
    }
    if (decision === "DOWN") return new Response("{}", { status: 503 });
    return new Response(JSON.stringify({ recommendation: decision }), { status: 200 });
  };
  return { fn, calls };
}

async function withKey(key, body) {
  const orig = process.env.VET402_API_KEY;
  if (key) process.env.VET402_API_KEY = key;
  else delete process.env.VET402_API_KEY;
  try {
    return await body();
  } finally {
    if (orig === undefined) delete process.env.VET402_API_KEY;
    else process.env.VET402_API_KEY = orig;
  }
}

test("off without VET402_API_KEY and makes no request", async () => {
  const { fn, calls } = mockFetch("ALLOW");
  const r = await withKey(null, () => checkBeforePay(URL_, "POST", fn));
  assert.deepEqual(r, { checked: false });
  assert.equal(calls.length, 0);
});

test("returns BLOCK and sends the key only to the decision call", async () => {
  const { fn, calls } = mockFetch("BLOCK");
  const r = await withKey("test-key", () => checkBeforePay(URL_, "POST", fn));
  assert.equal(r.checked, true);
  assert.equal(r.recommendation, "BLOCK");
  assert.equal(calls.at(-1).auth, "Bearer test-key");
  assert.ok(calls.filter((c) => c.url.includes("/resolve")).every((c) => c.auth === undefined));
});

test("vet402 unreachable returns checked:false so the payment is not blocked", async () => {
  const { fn } = mockFetch("DOWN");
  const r = await withKey("test-key", () => checkBeforePay(URL_, "POST", fn));
  assert.equal(r.checked, false);
});
