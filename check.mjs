import { readFileSync } from 'node:fs'
import { score } from './challenge.mjs'
const [input, map] = process.argv.slice(2)
const parse = (f) => JSON.parse(readFileSync(f, 'utf8'))
try {
  const result = score(parse(input), map ? parse(map) : undefined)
  console.log(JSON.stringify(result, null, 2))
  process.exitCode = result.passed ? 0 : 1
} catch {
  console.error('Provide the ten synthetic records and a valid mapping file.')
  process.exitCode = 2
}
