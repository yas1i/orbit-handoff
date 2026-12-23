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

import { simulate } from './faults.mjs'
import { compare } from './signals.mjs'
test('published fault results match a fresh run', () => {
  const { per1000 } = simulate(0.02)
  const table = readFileSync('HANDOFF.md', 'utf8').split('## Message faults')[1].split('## Known gaps')[0]
  const page = readFileSync('src/handoff.jsx', 'utf8')
  for (const { falseMatch, goodSentToReview } of Object.values(per1000)) {
    assert.ok(table.includes(`| ${falseMatch.toFixed(1)} | ${goodSentToReview.toFixed(1)} |`))
    for (const n of [falseMatch, goodSentToReview]) assert.ok(page.includes(n.toFixed(1)), n)
  }
})
test('every reason the rule can give has a next step on the page', () => {
  const rule = readFileSync('verify.mjs', 'utf8')
  const page = readFileSync('src/handoff.jsx', 'utf8')
  const reasons = [...rule.matchAll(/(?:flag|issues\.push)\('([^']+)'\)/g)].map((m) => m[1])
  assert.equal(new Set(reasons).size, 12)
  for (const r of reasons) assert.ok(page.includes(`'${r}': '`), r)
})

test('an ordinary signal finds a lost hold but not a hold nobody recorded', () => {
  const lost = compare(0.02, 'separateFaults', 20000).per1000
  assert.ok(lost.latestStatus.fromMissedHold > 0)
  assert.equal(lost.numberingAndSignal.fromMissedHold, 0)
  assert.equal(lost.askQaDirectly.fromMissedHold, 0)
  const outage = compare(0.02, 'qaOutage', 20000).per1000
  assert.equal(outage.numberingSignalResend.fromMissedHold, 0)
  const unrecorded = compare(0, 'holdNotRecorded', 20000).per1000
  for (const row of Object.values(unrecorded)) assert.ok(row.fromMissedHold > 0)
})

test('an old quality answer is worse than received messages unless both are used', async () => {
  const { run } = await import('./study.mjs')
  const { counts } = run({ lag: 10 * 60000 }, 20000)
  assert.ok(counts.askTolerant.wrongHold > 10 * counts.latestStatus.wrongHold)
  assert.ok(counts.askTolerantPlusMessages.wrongHold * 10 < counts.askTolerant.wrongHold)
  assert.deepEqual(run({}, 5000), run({}, 5000))
})

test('the 3D view shows the decision the rule makes', async () => {
  const { cases, withCamera, withPlate } = await import('./src/deliveries.mjs')
  const got = cases.map((c) => [c.name, c.decision, c.good])
  assert.deepEqual(got, [
    ['All agree', 'MATCH', 'Counted'],
    ['Wrong bay', 'REVIEW', 'Not counted'],
    ['On hold', 'REVIEW', 'Not counted'],
    ['Unrecorded hold', 'MATCH', 'Counted by mistake'],
    ['Moved after scan', 'MATCH', 'Counted by mistake'],
    ['Right lorry', 'MATCH', 'Clear to load'],
    ['Wrong lorry', 'MATCH', 'Cleared by mistake'],
    ['Misread plate', 'MATCH', 'Clear to load'],
  ])
  // ANPR catches the wrong lorry, but a misread also stops the right one.
  assert.deepEqual(
    cases.filter((c) => c.booked).map((c) => [withPlate(c).decision, withPlate(c).good]),
    [
      ['MATCH', 'Clear to load'],
      ['REVIEW', 'Do not load'],
      ['REVIEW', 'Sent for a check'],
    ],
  )
  // The camera catches a moved tote. It cannot catch an unrecorded hold.
  assert.deepEqual(
    cases.filter((c) => !c.booked).map((c) => withCamera(c).good),
    ['Counted', 'Not counted', 'Not counted', 'Counted by mistake', 'Not counted'],
  )
})
test('Order loop closes, repeats safely and stops with a named owner', async () => {
  const { run, steps } = await import('./src/loop.mjs')
  // Each step is started by the event that the step before it created.
  steps.slice(1).forEach((s, i) => assert.equal(s.on, steps[i].done))
  const totals = (r) => [r.closed, r.supplied, r.passed, r.shipped, r.stock]
  assert.deepEqual(totals(run()), [true, 40, 40, 40, 20])
  // Lose the answer at every step in turn: the result must not change.
  for (let n = 1; n <= steps.length; n++) {
    const r = run({ lostReply: n })
    assert.deepEqual(totals(r), [true, 40, 40, 40, 20])
    assert.equal(r.log.filter((x) => x.repeat).length, 1)
  }
  // Silence or a false sender at any step stops there and names an owner.
  for (let n = 1; n <= steps.length; n++) {
    const quiet = run({ silent: n }), fake = run({ forged: n })
    assert.deepEqual([quiet.closed, quiet.at, quiet.shipped], [false, n, 0])
    assert.equal(quiet.log.filter((x) => x.state === 'silent').length, 3)
    assert.ok(quiet.owner)
    assert.deepEqual([fake.at, fake.shipped, fake.owner], [n, 0, 'Security lead'])
    assert.equal(fake.log.some((x) => x.step === n && x.state === 'received'), false)
  }
  const wrong = run({ bay: 'B3' }), short = run({ stock: 30 }), failed = run({ pass: 39 })
  assert.deepEqual([wrong.at, wrong.supplied, wrong.shipped], [6, 0, 0])
  assert.deepEqual([short.at, short.picked, short.stock, short.owner], [2, 0, 30, 'Buyer'])
  assert.deepEqual([failed.at, failed.shipped, failed.owner], [8, 0, 'Quality lead'])
})
test('Orbit accepts only whole, signed, current messages and records', async () => {
  const { run, steps } = await import('./src/loop.mjs')
  for (let n = 1; n <= steps.length; n++)
    for (const set of [{ changed: n }, { replayed: n }]) {
      const r = run(set)
      assert.deepEqual([r.at, r.shipped, r.owner], [n, 0, 'Security lead'])
    }
  // A trusted system passes on a record that its maker did not sign.
  for (const source of ['qa', 'fleet', 'station']) {
    const r = run({ falseRecord: source })
    assert.deepEqual([r.at, r.supplied, r.owner], [6, 0, 'Security lead'])
  }
})
test('Orbit advises, plant control decides, and the plant runs without Orbit', async () => {
  const { run } = await import('./src/loop.mjs')
  const no = run({ bayClear: false })
  assert.deepEqual([no.at, no.supplied, no.route[6]], [7, 0, { from: 'Orbit', to: 'Plant control' }])
  const off = run({ offline: true })
  assert.deepEqual([off.closed, off.shipped], [true, 40])
  assert.equal(off.log.some((x) => x.from === 'Orbit' || x.to === 'Orbit'), false)
  // By hand is not a way round the check.
  assert.deepEqual([run({ offline: true, bay: 'B3' }).supplied, run({ offline: true, falseRecord: 'fleet' }).supplied], [0, 0])
})
test('A saved log shows any later change', async () => {
  const { run, saveLog, checkLog } = await import('./src/loop.mjs')
  const good = saveLog(run()), copy = (f) => { const x = JSON.parse(JSON.stringify(good)); f(x); return x }
  assert.equal(checkLog(copy(() => {})), '')
  for (const [i] of good.entries.entries()) {
    assert.notEqual(checkLog(copy((x) => (x.entries[i].second += 1))), '')
    assert.notEqual(checkLog(copy((x) => x.entries.splice(i, 1))), '')
  }
  assert.notEqual(checkLog(copy((x) => x.entries.push(x.entries[0]))), '')
  assert.notEqual(checkLog(good, 'ab'.repeat(32)), '')
})
test('Assembly line keeps its counts straight', async () => {
  const { runLine, modes, ORDER, FULL } = await import('./src/line.mjs')
  const [camera, button, late] = modes.map((m) => runLine(m))
  for (const frames of [camera, button, late]) {
    const end = frames.at(-1)
    assert.deepEqual([end.tested, end.passed, end.held, end.made], [ORDER, ORDER - 1, 1, ORDER - 1])
    assert.ok(Math.abs(end.used.reduce((a, b) => a + b) - end.kwh) < 1e-9)
    for (const f of frames) for (const b of f.bins) assert.ok(b === null || (b >= 0 && b <= FULL))
    frames.slice(1).forEach((f, i) => assert.ok(f.kwh > frames[i].kwh))
  }
  // Calling too late makes the line wait, take longer and use more energy.
  assert.equal(camera.at(-1).waited, 0)
  assert.ok(late.at(-1).waited > 0 && late.length > camera.length && late.at(-1).kwh > camera.at(-1).kwh)
})
