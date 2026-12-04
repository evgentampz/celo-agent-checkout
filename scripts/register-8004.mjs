/**
 * Registers this agent on the ERC-8004 Identity Registry on Celo MAINNET.
 *
 * - Uses PRIVATE_KEY from .env (throwaway demo key; replace with your own).
 * - Appends the ERC-8021 ATTRIBUTION_TAG to the registration tx calldata
 *   via src/attribution.mjs (required before the first counted transaction).
 * - Prints the agentId and 8004scan URL. Never prints the private key.
 *
 * Usage: npm run register
 */
import "dotenv/config";
import {
  createPublicClient,
  createWalletClient,
  http,
  parseEventLogs,
  stringToHex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { taggedWalletClient, requireAttributionTag } from "../src/attribution.mjs";

const IDENTITY_REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432"; // Celo mainnet
const SCAN_BASE = "https://8004scan.io";

const abi = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [{ name: "agentURI", type: "string" }],
    outputs: [{ name: "agentId", type: "uint256" }],
  },
  {
    type: "event",
    name: "Registered",
    inputs: [
      { name: "agentId", type: "uint256", indexed: true },
      { name: "agentURI", type: "string", indexed: false },
      { name: "owner", type: "address", indexed: true },
    ],
  },
];

function requireEnv(name) {
  const v = (process.env[name] || "").trim();
  if (!v) throw new Error(`Missing ${name} in environment (.env).`);
  return v;
}

async function main() {
  const rpcUrl = process.env.CELO_RPC_URL || "https://forno.celo.org";
  const pk = requireEnv("PRIVATE_KEY");
  const tag = requireAttributionTag(process.env);

  const account = privateKeyToAccount(pk);
  const publicClient = createPublicClient({ chain: celo, transport: http(rpcUrl) });

  // Wrap wallet client so the attribution tag is appended to every tx automatically.
  const walletClient = taggedWalletClient(
    createWalletClient({ account, chain: celo, transport: http(rpcUrl) }),
    tag,
  );

  // Agent registration file. Hosted location can be updated later via setAgentURI.
  // This points at the public repo (resolves once pushed) and carries minimal metadata.
  const agentURI =
    "https://raw.githubusercontent.com/evgentampz/celo-agent-checkout/main/demo/agent-registration.json";

  console.log("=== ERC-8004 agent registration (Celo mainnet) ===");
  console.log(`Registry:  ${IDENTITY_REGISTRY}`);
  console.log(`Chain:     Celo mainnet (42220)`);
  console.log(`Account:   ${account.address}`);
  console.log(`Agent URI: ${agentURI}`);
  console.log(`Attribution tag: configured (${tag.slice(0, 5)}...)`);
  console.log("");
  console.log("Sending register() transaction with ERC-8021 attribution tag...");

  // Simulate first to get a clear error before spending gas.
  const { request } = await publicClient.simulateContract({
    account,
    address: IDENTITY_REGISTRY,
    abi,
    functionName: "register",
    args: [agentURI],
  });

  // viem wallet client with withAttribution will append the data suffix.
  const hash = await walletClient.writeContract(request);
  console.log(`Tx hash:   ${hash}`);
  console.log("Waiting for confirmation...");

  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") {
    throw new Error(`Registration tx reverted: ${hash}`);
  }

  const logs = parseEventLogs({ abi, eventName: "Registered", logs: receipt.logs });
  const registered = logs.find(
    (l) => l.args.owner?.toLowerCase() === account.address.toLowerCase(),
  );
  if (!registered) {
    throw new Error(
      `Registered event not found in receipt. Check tx on explorer: https://celoscan.io/tx/${hash}`,
    );
  }

  const agentId = registered.args.agentId;
  console.log("");
  console.log("✅ Registered");
  console.log(`agentId:   ${agentId.toString()}`);
  console.log(`8004scan:  ${SCAN_BASE}/agent/${agentId.toString()}`);
  console.log(`Explorer:  https://celoscan.io/tx/${hash}`);
  console.log("");
  console.log("Next: update demo/agent-registration.json registrations[].agentId with this value,");
  console.log("then (optionally) call setAgentURI to point at the final hosted file.");
}

main().catch((err) => {
  console.error("ERROR:", err?.shortMessage || err?.message || err);
  process.exit(1);
});
