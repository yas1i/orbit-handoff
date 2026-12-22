import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {score,example} from './challenge.mjs'
const load=file=>JSON.parse(readFileSync(file,'utf8'))
test('reference and game use the same fictional data',()=>{
assert.deepEqual(load('reference.json'),example)
assert.deepEqual(JSON.parse(readFileSync('index.html','utf8').match(/const rows\s*=\s*(\[[\s\S]*?\])/)[1]),example)
assert.equal(score(example).passed,true)
})
test('alternate names produce one confirmed handoff',()=>{
const result=score(load('vendor-example.json'),load('mapping.json'))
assert.equal(result.passed,true)
assert.equal(result.confirmed,1)
assert.equal(result.checks[7].result,'blocked')
})
test('a missing inspection prevents receipt',()=>{
const changed=structuredClone(example)
changed[8].status='confirmed'
assert.equal(score(changed).confirmed,0)
assert.equal(score(changed).passed,false)
})
