import { readFileSync } from 'node:fs'
import { score } from './challenge.mjs'
import { verify } from './verify.mjs'
const [input, map] = process.argv.slice(2)
const parse = (f) => JSON.parse(readFileSync(f, 'utf8'))
try {
  const result = input === '--verify' ? verify(parse(map)) : score(parse(input), map ? parse(map) : undefined)
  console.log(JSON.stringify(result, null, 2))
  process.exitCode = result.passed || result.decision === 'MATCH' ? 0 : 1
} catch {
  console.error(
    input === '--verify'
      ? 'Invalid handoff. See sample.json.'
      : 'Provide the ten synthetic records and a valid mapping file.',
  )
  process.exitCode = 2
}
