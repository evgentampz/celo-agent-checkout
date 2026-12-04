import 'dotenv/config'
import { codeFromRepo } from '@celo/attribution-tags'

const REPO = 'evgentampz/celo-agent-checkout'
const expected = codeFromRepo(REPO)
const actual = process.env.ATTRIBUTION_TAG

if (!actual) {
  console.error('FAIL: ATTRIBUTION_TAG is not set')
  process.exit(1)
}
if (actual !== expected) {
  console.error(`FAIL: ATTRIBUTION_TAG does not match repository ${REPO}`)
  console.error(`expected ${expected}, got ${actual}`)
  console.error('A stale code tags transactions that credit nobody.')
  process.exit(1)
}
console.log(`OK: ATTRIBUTION_TAG ${actual} matches ${REPO}`)
