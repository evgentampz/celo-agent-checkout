import 'dotenv/config'

// The code assigned by Loops House on 2026-12-05. Only this code is credited.
const ASSIGNED = 'celo_9b3106eb3013'
// Reference: codeFromRepo('evgentampz/celo-agent-checkout'). Not credited by the event.
const DERIVED = 'celo_011f8f8a29c5'

const actual = (process.env.ATTRIBUTION_TAG || '').trim()

if (!actual) {
  console.error('FAIL: ATTRIBUTION_TAG is not set')
  process.exit(1)
}
if (actual !== ASSIGNED) {
  console.error('FAIL: ATTRIBUTION_TAG is not the code assigned by Loops House')
  console.error(`expected ${ASSIGNED}, got ${actual}`)
  console.error(`(${DERIVED} is the self-derived repo code and is NOT credited by the event.)`)
  process.exit(1)
}
console.log(`OK: ATTRIBUTION_TAG ${actual} matches the Loops House assignment`)
