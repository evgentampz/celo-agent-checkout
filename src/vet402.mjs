/**
 * Optional vet402 check (https://vet402.com/docs/api) before an x402 payment is signed.
 * Off unless VET402_API_KEY is set. vet402 probes x402 seller URLs and makes paid test
 * purchases, and returns a decision about paying one URL.
 *
 * Only BLOCK stops the call. ALLOW, WARN, a URL vet402 does not list for this method, or no
 * answer within 3 seconds: the call goes ahead as before.
 */

const TIMEOUT_MS = 3_000;
// The resource id for each method and URL. It does not change, so a found id is kept. A miss is
// asked again next time, so a record vet402 adds later is picked up without a restart.
const ids = new Map();

function api() {
  return (process.env.VET402_API ?? "https://vet402.com/api/v1").replace(/\/+$/, "");
}

async function getJson(url, headers = {}) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`vet402 HTTP ${res.status}`);
  return res.json();
}

/**
 * Only a record for this method counts. A decision made from another method's record is not
 * used, so the URL is treated as not listed and only the method vet402 has is noted.
 */
function missNote(r, url) {
  const other = r?.method_fallback?.matched_method ?? r?.endpoints?.find((e) => e.canonical_url === url)?.method;
  return other ? `vet402: method mismatch (only ${other} on record)` : "vet402: url not listed";
}

export async function checkBeforePay(url, method) {
  const key = process.env.VET402_API_KEY?.trim();
  if (!key) return { checked: false };
  try {
    const k = `${method} ${url}`;
    let id = ids.get(k);
    if (!id) {
      const r = await getJson(`${api()}/resolve?method=${method}&q=${encodeURIComponent(url)}`);
      id = r?.resource?.resource_id;
      if (!id) return { checked: false, note: missNote(r, url) };
      ids.set(k, id);
    }
    const d = await getJson(`${api()}/resources/${id}/decision?role=payer`, { authorization: `Bearer ${key}` });
    return { checked: true, recommendation: d?.recommendation, resourceId: id };
  } catch (e) {
    return { checked: false, note: `vet402: ${String(e?.message ?? e).slice(0, 80)}` };
  }
}