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

import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { createLab } from './server.mjs'
test('public shell pins script and styles, blocks connections and avoids durable run writes', () => {
  const page = readFileSync('index.html', 'utf8')
  for (const tag of ['script', 'style']) {
    const content = page.slice(page.indexOf('<' + tag + '>') + tag.length + 2, page.indexOf('</' + tag + '>'))
    const digest = createHash('sha256').update(content).digest('base64')
    assert.ok(page.includes(tag + "-src 'sha256-" + digest + "'"))
  }
  assert.ok(page.includes("connect-src 'none'"))
  assert.ok(!page.includes('localStorage.setItem'))
  assert.ok(!page.includes("'unsafe-inline'"))
})
test('loopback service serves only the app and fixed synthetic plans', async (t) => {
  const server = createLab()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  const response = await fetch(base + '/')
  assert.match(await response.text(), /data-runtime="node"/)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.equal((await (await fetch(base + '/api/shifts')).json()).length, 36)
  assert.equal((await fetch(base + '/api/shifts', { method: 'POST', body: 'synthetic' })).status, 405)
  assert.equal(
    (await fetch(base + '/api/shifts', { headers: { Origin: 'https://example.org' } })).status,
    403,
  )
  assert.equal((await fetch(base + '/api/shifts?demo=true')).status, 404)
  assert.equal((await fetch(base + '/README.md')).status, 404)
})
import { replayRound, validTrace } from './src/round.mjs'
test('Round one preserves holds across passes, missing scans and early releases', () => {
  for (const code of ['HDIS', 'HDRIS', 'HDISRH', 'HDISRF', 'HDISRW', 'DIR', 'SIR'])
    assert.notEqual(replayRound(code).at(-1), 'Count receipt')
  for (const code of ['HDISR', 'DS', 'FDIRWS']) assert.equal(replayRound(code).at(-1), 'Count receipt')
  for (const code of ['', 'S', '<script>', 'S'.repeat(13), 'DSc', null]) assert.equal(validTrace(code), false)
})

test('every published round 01 sequence is unique, valid and reproducible', () => {
  const items = load('rounds/01.json')
  assert.ok(items.length)
  assert.equal(new Set(items.map((x) => x.code)).size, items.length)
  for (const item of items) {
    assert.deepEqual(Object.keys(item).sort(), ['code', 'count'])
    assert.ok(validTrace(item.code))
    assert.equal(replayRound(item.code).at(-1) === 'Count receipt', item.count, item.code)
  }
})
import { verify } from './verify.mjs'
test('alternate mapping, novel order, input rejection and no raw identifiers in report', () => {
  const x = load('sample.json')
  const mapping = Object.fromEntries(Object.keys(x.events[0]).map((k) => [k, 'alias_' + k]))
  x.order.transfer = 'NEW-28471'
  x.events = x.events.map((r) =>
    Object.fromEntries(Object.entries({ ...r, transfer: x.order.transfer }).map(([k, v]) => [mapping[k], v])),
  )
  x.mapping = mapping
  assert.equal(verify(x).decision, 'MATCH')
  assert.ok(!JSON.stringify(verify(x)).includes('NEW-28471'))
  x.events[3].alias_source = 'station'
  assert.throws(() => verify(x))
  assert.equal(verify({ ...x, events: [] }).decision, 'REVIEW')
  assert.throws(() => verify({ ...x, events: Array(501).fill({}) }))
})
