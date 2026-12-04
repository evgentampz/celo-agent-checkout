/**
 * ERC-8021 attribution tag helpers for Celo hackathon txs.
 *
 * Rules (from hackathon): the attribution tag MUST be appended to the calldata
 * of EVERY transaction meant to be counted, wired in code BEFORE the first tx.
 * It cannot be added retroactively. See https://github.com/celo-org/attribution-tags
 *
 * This module is the single place used by all transaction-sending code.
 */
import { toDataSuffix, withAttribution } from "@celo/attribution-tags";
import { concatHex } from "viem";

/**
 * Returns the configured attribution tag code from env.
 * Throws if missing/placeholder so we never send an untagged counted tx.
 */
export function requireAttributionTag(env = process.env) {
  const tag = (env.ATTRIBUTION_TAG || "").trim();
  if (!tag || tag === "celo_your_code_here" || tag === "0x" ) {
    throw new Error(
      "ATTRIBUTION_TAG is missing or placeholder. Set a real ERC-8021 code in .env " +
        "(see https://github.com/celo-org/attribution-tags BUILDERS.md). " +
        "Refusing to send an untagged transaction.",
    );
  }
  return tag;
}

/**
 * Append the ERC-8021 attribution suffix to raw calldata bytes.
 * If data is empty/undefined, returns the suffix alone (valid for plain transfers).
 */
export function appendAttribution(data, tag) {
  const suffix = toDataSuffix(tag);
  if (!data || data === "0x") return suffix;
  // Avoid double-tagging if suffix already present at the end.
  const d = data.toLowerCase();
  const s = suffix.toLowerCase().replace(/^0x/, "");
  if (d.endsWith(s)) return data;
  return concatHex([data, suffix]);
}

/**
 * Wrap a viem wallet client so EVERY sendTransaction/writeContract/sendCalls
 * call carries the attribution tag automatically. Use this for all tx-sending code.
 */
export function taggedWalletClient(walletClient, tag) {
  const code = tag || requireAttributionTag();
  return walletClient.extend(withAttribution(code));
}

export { toDataSuffix };
