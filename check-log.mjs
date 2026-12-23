// WAJD Orbit · MIT licensed
// node check-log.mjs saved-log.json [public key]
import { readFileSync } from 'node:fs'
import { checkLog } from './src/loop.mjs'
const [file, key] = process.argv.slice(2)
const saved = JSON.parse(readFileSync(file, 'utf8')), fault = checkLog(saved, key)
console.log(fault || `Whole: ${saved.entries.length} entries, none changed or removed.${key ? '' : ' Add the public key you trust to check who made it.'}`)
process.exitCode = fault ? 1 : 0
