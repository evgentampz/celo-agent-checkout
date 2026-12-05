/**
 * Sends a tiny tagged transaction so the ASSIGNED hackathon attribution code
 * appears in on-chain activity from the agent wallet. Costs only Celo gas.
 * Usage: npm run tag:tx
 */
import 'dotenv/config'
import { createPublicClient, createWalletClient, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { celo } from 'viem/chains'
import { verifyTx } from '@celo/attribution-tags'
import { requireAttributionTag, taggedWalletClient } from '../src/attribution.mjs'

const rpcUrl = process.env.CELO_RPC_URL || 'https://forno.celo.org'
const pk = process.env.PRIVATE_KEY
if (!pk) throw new Error('PRIVATE_KEY missing in .env')

const tag = requireAttributionTag(process.env)
const account = privateKeyToAccount(pk)
const publicClient = createPublicClient({ chain: celo, transport: http(rpcUrl) })
const wallet = taggedWalletClient(
  createWalletClient({ account, chain: celo, transport: http(rpcUrl) }),
  tag,
)

console.log(`Sending tagged 0-value tx from ${account.address} with code ${tag}`)
const hash = await wallet.sendTransaction({ to: account.address, value: 0n })
console.log(`Tx hash: ${hash}`)
const receipt = await publicClient.waitForTransactionReceipt({ hash })
console.log(`Status: ${receipt.status}`)
const decoded = await verifyTx({ client: publicClient, hash })
console.log(`verifyTx: ${JSON.stringify(decoded)}`)
if (!decoded?.codes?.includes(tag)) {
  throw new Error(`Assigned tag ${tag} not found in transaction calldata`)
}
console.log('OK: assigned attribution code is on chain')
