// WAJD Orbit · MIT licensed
// node study.mjs > study-results.json
// Varies each assumed fault on its own, then all of them together.
import { fileURLToPath } from 'node:url'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { delivery, order, random, reviewAt } from './faults.mjs'
import { latestStatus } from './baselines.mjs'
import { verify } from './verify.mjs'

const minute = 60000
const askAt = [12, 13, 14].map((m) => m * minute)
export const base = {
  loss: 0.02, // share of messages lost
  repeat: 0.02, // share of messages sent twice
  delay: 0.02, // share of messages delayed, mean delay 3 minutes
  clockSd: 12000, // spread of each system's clock error, ms
  hold: 0.1, // share of deliveries put on hold, half later released
  unrecorded: 0, // share of holds nobody records
  noAnswer: 0, // share of deliveries where QA cannot be asked at all
  lag: 0, // age of the QA system's answer, ms
}
export const ranges = {
  loss: [0, 0.01, 0.02, 0.05, 0.1],
  repeat: [0, 0.01, 0.02, 0.05, 0.1],
  delay: [0, 0.01, 0.02, 0.05, 0.1],
  clockSd: [0, 5000, 12000, 30000, 60000],
  hold: [0.02, 0.05, 0.1, 0.2],
  unrecorded: [0, 0.01, 0.05, 0.1, 0.2],
  noAnswer: [0, 0.05, 0.1, 0.2],
  lag: [0, 2, 4, 6, 8, 10].map((m) => m * minute),
}
function observe(rand, extra, p) {
  const world = delivery(rand, p)
  const [recordDraw, answerDraw] = [extra(), extra()]
  let log = world.log
  const holdAt = log.findIndex((m) => m.event.status === 'hold')
  if (holdAt >= 0 && recordDraw < p.unrecorded) log = log.slice(0, holdAt)
  let number = 0
  log = log.map((m) => ({ ...m, source: m.event.source, number: m.event.source === 'qa' ? ++number : 0 }))
  const signals = []
  for (let t = 0; t < reviewAt; t += minute) {
    const lost = extra() < p.loss
    const at = t + (extra() < p.delay ? -Math.log(1 - extra()) * 3 * minute : 0)
    if (!lost && at <= reviewAt)
      signals.push({ t, issued: log.filter((m) => m.source === 'qa' && m.sentAt <= t).length })
  }
  // The newest successful answer from each system. QA may be old or silent.
  const asked = {}
  for (const t of askAt)
    for (const s of ['fleet', 'station', 'qa'])
      if (extra() >= p.loss && !(s === 'qa' && answerDraw < p.noAnswer)) asked[s] = t
  return { ...world, log, signals, asked }
}
const arrived = (m) => m.arrivals.some((t) => t <= reviewAt)
function decide(log, tolerance = 0) {
  const qa = log.filter((m) => m.source === 'qa').sort((a, b) => a.number - b.number)
  const rest = log
    .filter((m) => m.source !== 'qa')
    .map(({ event }) => (event.source === 'station' ? { ...event, time: event.time + tolerance } : event))
  return latestStatus({ order, events: [...rest, ...qa.map((m, i) => ({ ...m.event, time: order.start + i }))] })
}
const complete = (log, known = 0) => {
  const numbers = log.filter((m) => m.source === 'qa').map((m) => m.number)
  return numbers.length >= Math.max(known, ...numbers)
}
function ask({ log, asked }, p, tolerance, useMessages) {
  if (asked.qa === undefined) return false
  return decide(
    log.filter((m) =>
      m.source === 'qa'
        ? m.sentAt <= asked.qa - p.lag || (useMessages && arrived(m))
        : asked[m.source] !== undefined || arrived(m),
    ),
    tolerance,
  )
}
export const checks = {
  latestStatus: ({ log }) => latestStatus({ order, events: log.filter(arrived).map((m) => m.event) }),
  wh1: ({ log }) => {
    const rows = log.flatMap((m) => m.arrivals.filter((t) => t <= reviewAt).map((t) => [t, m.event]))
    return verify({ order, events: rows.sort((a, b) => a[0] - b[0]).map((r) => r[1]) }).decision === 'MATCH'
  },
  numbered: ({ log }) => complete(log.filter(arrived)) && decide(log.filter(arrived)),
  numberedSignal: ({ log, signals }) =>
    signals.some((s) => s.t >= reviewAt - 3 * minute) &&
    complete(log.filter(arrived), Math.max(0, ...signals.map((s) => s.issued))) &&
    decide(log.filter(arrived)),
  ask: (seen, p) => ask(seen, p, 0, false),
  askTolerant: (seen, p) => ask(seen, p, 2 * minute, false),
  askTolerantPlusMessages: (seen, p) => ask(seen, p, 2 * minute, true),
}
export function run(change = {}, runs = 200000, seed = 20270216) {
  const p = { ...base, ...change }
  const rand = random(seed)
  const extra = random(seed ^ 0x5bd1e995)
  const out = Object.fromEntries(Object.keys(checks).map((k) => [k, { wrong: 0, wrongHold: 0, review: 0 }]))
  let good = 0
  for (let i = 0; i < runs; i++) {
    const seen = observe(rand, extra, p)
    if (seen.usable) good++
    const scan = seen.log.find((m) => m.source === 'station').event
    const placeOk = scan.lot === order.lot && scan.bay === order.bay
    for (const [name, check] of Object.entries(checks)) {
      const match = check(seen, p)
      if (match && !seen.usable) out[name].wrong++
      if (match && seen.unresolvedHold && placeOk) out[name].wrongHold++
      if (!match && seen.usable) out[name].review++
    }
  }
  return { runs, good, counts: out }
}
// 200 settings spread evenly over every range at once (Latin hypercube).
export function spreadSettings(points = 200, seed = 7) {
  const rand = random(seed)
  const top = { loss: 0.1, repeat: 0.1, delay: 0.1, clockSd: 60000, hold: 0.2, unrecorded: 0.2, noAnswer: 0.2, lag: 10 * minute }
  const columns = Object.entries(top).map(([k, max]) => {
    const order = Array.from({ length: points }, (_, i) => i)
    for (let i = points - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    return [k, order.map((n) => ((n + rand()) / points) * max)]
  })
  return Array.from({ length: points }, (_, i) => Object.fromEntries(columns.map(([k, v]) => [k, v[i]])))
}
// Every task has its own fixed seed, so the split never changes a result.
async function runAll(tasks, workers = 6) {
  const results = Array(tasks.length)
  let next = 0
  await Promise.all(
    Array.from({ length: workers }, () => new Promise((done, fail) => {
      const worker = new Worker(fileURLToPath(import.meta.url))
      const give = () => (next < tasks.length ? worker.postMessage([next, tasks[next++]]) : done(worker.terminate()))
      worker.on('message', ([i, result]) => { results[i] = result; give() })
      worker.on('error', fail)
      give()
    })),
  )
  return results
}
if (!isMainThread && parentPort) parentPort.on('message', ([i, args]) => parentPort.postMessage([i, run(...args)]))
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const singles = Object.entries(ranges).flatMap(([k, values]) => values.map((value) => [k, value]))
  const settings = spreadSettings()
  const results = await runAll([
    [{}],
    ...singles.map(([k, value]) => [{ [k]: value }]),
    ...settings.map((setting, i) => [setting, 20000, 1000 + i]),
  ])
  const single = {}
  singles.forEach(([k, value], i) => (single[k] ??= []).push({ value, ...results[i + 1] }))
  const spread = settings.map((setting, i) => ({ setting, ...results[i + 1 + singles.length] }))
  console.log(JSON.stringify({ synthetic: true, base, baseResult: results[0], single, spread }))
}
