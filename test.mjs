import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { score, example } from './challenge.mjs'
const load = (file) => JSON.parse(readFileSync(file, 'utf8'))
test('reference and game use the same fictional data', () => {
  assert.deepEqual(load('reference.json'), example)
  assert.deepEqual(
    JSON.parse(readFileSync('index.html', 'utf8').match(/const rows\s*=\s*(\[[\s\S]*?\])/)[1]),
    example,
  )
  assert.equal(score(example).passed, true)
})
test('alternate names produce one confirmed handoff', () => {
  const result = score(load('vendor-example.json'), load('mapping.json'))
  assert.equal(result.passed, true)
  assert.equal(result.confirmed, 1)
  assert.equal(result.checks[7].result, 'blocked')
})
test('a missing inspection prevents receipt', () => {
  const changed = structuredClone(example)
  changed[8].status = 'confirmed'
  assert.equal(score(changed).confirmed, 0)
  assert.equal(score(changed).passed, false)
})
import { reconcile, lots, inspect, inspections, monitor, signals, shift, fleet } from './src/engine.mjs'
test('ERP reconciliation keeps QA holds in owned stock', () => {
  assert.deepEqual(
    lots.map((x) => reconcile(x).gap),
    [0, 0, -4, 0, 0, 2],
  )
  assert.deepEqual(
    lots.map((x) => reconcile(x).decision),
    ['Verify issue', 'Verify transfer', 'Investigate', 'Balanced', 'Balanced', 'Investigate'],
  )
})
test('two-camera decisions require matching serial and confidence', () => {
  assert.deepEqual(
    inspections.map((x) => inspect(x)[0]),
    ['Accept', 'Review', 'Reject', 'Review', 'Review', 'Accept', 'Review'],
  )
})
test('fleet reserves exclusively, blocks closure and supports an on-time schedule', () => {
  const result = fleet('B.A....B..A.B.'.split('').map((x) => (x === '.' ? 'Wait' : x)))
  assert.deepEqual([result.done, result.denied, result.late], [5, 0, 0])
  assert.equal(fleet(['Both']).denied, 1)
  assert.equal(fleet(['A', 'B']).denied, 1)
  assert.equal(fleet([...Array(5).fill('Wait'), 'A']).denied, 1)
})
test('replayed data cannot reset the last good timestamp', () => {
  assert.deepEqual(
    monitor(signals).map((x) => x[0]),
    [
      'Healthy',
      'Healthy',
      'Ignore',
      'Stale',
      'Recovering',
      'Ignore',
      'Uncertain',
      'Recovering',
      'Healthy',
      'Recovering',
      'Healthy',
    ],
  )
  assert.equal(monitor(signals)[6][3], 118)
})
test('all 36 configurations conserve units and have feasible tradeoffs', () => {
  let wins = 0
  for (const robots of [1, 2, 3])
    for (const buffer of [10, 30, 60])
      for (const rate of [1, 2])
        for (const service of [true, false]) {
          const trace = shift({ robots, buffer, rate, service })
          assert.equal(trace.length, 480)
          for (const s of trace) {
            assert.equal(s.raw + s.queue + s.packed + s.reject, 600)
            assert.ok(s.queue <= buffer && s.queue >= 0)
          }
          const end = trace.at(-1)
          if (end.kwh <= 85 && end.packed >= 580) wins++
        }
  assert.ok(wins > 0 && wins < 36)
})
test('incorrect lot never passes the mapping contract', () => {
  const wrong = structuredClone(example)
  wrong[9].batch = 'BTL-042'
  assert.equal(score(wrong).passed, false)
  assert.throws(() => score([], {}))
})

test('published research cards link to all four records and corresponding DOIs', () => {
  const papers = load('src/research.json')
  const page = readFileSync('index.html', 'utf8')
  assert.deepEqual(
    papers.map((p) => p.record),
    [23858322, 22261067, 22087563, 21910586],
  )
  for (const p of papers) {
    for (const file of [page, readFileSync('Space.md', 'utf8'), readFileSync('README.md', 'utf8')]) {
      assert.ok(file.includes('https://zenodo.org/records/' + p.record))
      assert.ok(file.includes('https://doi.org/' + p.doi))
    }
    assert.ok(page.includes('data-paper="' + p.case + '"'))
  }
})
