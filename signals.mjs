// WAJD Orbit · MIT licensed
// node signals.mjs
// Can ordinary engineering find a missing quality hold? Uses the same simulated
// deliveries as faults.mjs. Every rate and scenario is an assumption.
import { pathToFileURL } from 'node:url'
import { delivery, order, random, reviewAt } from './faults.mjs'
import { latestStatus } from './baselines.mjs'

const minute = 60000
const askAt = [12, 13, 14].map((m) => m * minute)
export const scenarios = {
  // Each message is lost, repeated or delayed on its own.
  separateFaults: {},
  // In 5% of deliveries the QA connection also drops for 2 to 12 minutes.
  qaOutage: { outage: 0.05 },
  // In 5% of holds nobody records the hold, so no message is ever created.
  holdNotRecorded: { unrecorded: 0.05 },
}
function observe(rand, extra, rate, { outage = 0, unrecorded = 0 }) {
  const world = delivery(rand, rate)
  const chance = (p) => extra() < p
  // Draw every time so that each scenario sees the same deliveries.
  const [outageDraw, outageStart, outageLength, recordDraw] = [extra(), extra(), extra(), extra()]
  const from = outageStart * 14 * minute
  const until = from + (2 + outageLength * 10) * minute
  const down = (t) => outageDraw < outage && t >= from && t < until
  let log = world.log
  const holdAt = log.findIndex((m) => m.event.status === 'hold')
  const hidden = holdAt >= 0 && recordDraw < unrecorded
  if (hidden) log = log.slice(0, holdAt)
  const count = {}
  log = log.map((m) => {
    const { source } = m.event
    count[source] = (count[source] ?? 0) + 1
    const cut = source === 'qa' && down(m.sentAt)
    return { ...m, source, number: count[source], arrivals: cut ? [] : m.arrivals }
  })
  // Every minute QA sends the number of its newest message for this order.
  const signals = []
  for (let t = 0; t < reviewAt; t += minute) {
    const issued = log.filter((m) => m.source === 'qa' && m.sentAt <= t).length
    const lost = chance(rate)
    const at = t + (chance(rate) ? -Math.log(1 - extra()) * 3 * minute : 0)
    if (!lost && !down(t) && at <= reviewAt) signals.push({ t, at, issued })
  }
  const reply = (source, t) => !chance(rate) && !(source === 'qa' && down(t))
  return { ...world, log, signals, reply, hidden }
}
const arrived = (log, by = reviewAt) => log.filter((m) => m.arrivals.some((t) => t <= by))
const plain = (log) => latestStatus({ order, events: log.map((m) => m.event) })
// Sort QA by message number instead of by clock.
const inOrder = (log, clockTolerance = 0) => {
  const qa = log.filter((m) => m.source === 'qa').sort((a, b) => a.number - b.number)
  // Allow a scan to look slightly earlier than the delivery if clocks disagree.
  const rest = log
    .filter((m) => m.source !== 'qa')
    .map((m) => (m.source === 'station' ? { ...m.event, time: m.event.time + clockTolerance } : m.event))
  return latestStatus({ order, events: [...rest, ...qa.map((m, i) => ({ ...m.event, time: order.start + i }))] })
}
const noGap = (log, known = 0) => {
  const numbers = new Set(log.filter((m) => m.source === 'qa').map((m) => m.number))
  return numbers.size >= Math.max(known, ...numbers)
}
const newest = (signals, by) => signals.filter((s) => s.at <= by).reduce((n, s) => Math.max(n, s.issued), 0)
const fresh = (signals) => signals.some((s) => s.t >= reviewAt - 3 * minute)

export const options = {
  latestStatus: ({ log }) => plain(arrived(log)),
  numbering: ({ log }) => noGap(arrived(log)) && inOrder(arrived(log)),
  numberingAndSignal: ({ log, signals }) =>
    fresh(signals) && noGap(arrived(log), newest(signals, reviewAt)) && inOrder(arrived(log)),
  // As above, then ask up to three times for anything known to be missing.
  numberingSignalResend: ({ log, signals, reply }) => {
    const resent = new Set()
    for (const t of askAt) {
      const have = arrived(log, t)
      const known = Math.max(newest(signals, t), ...have.filter((m) => m.source === 'qa').map((m) => m.number), 0)
      for (const m of log) {
        const missing = !have.includes(m) && !resent.has(m) && m.sentAt <= t
        if (missing && (m.source !== 'qa' || m.number <= known) && reply(m.source, t)) resent.add(m)
      }
    }
    const all = log.filter((m) => resent.has(m) || arrived([m]).length)
    return fresh(signals) && noGap(all, newest(signals, reviewAt)) && inOrder(all)
  },
  // No numbering or signal: read the QA status directly just before counting,
  // and ask the robot and scanner again if their record is missing.
  askQaDirectly: (seen) => askQa(seen),
  askQaAllowClockError: (seen) => askQa(seen, 2 * minute),
}
function askQa({ log, reply }, clockTolerance) {
  const answered = new Set()
  for (const t of askAt) for (const s of ['fleet', 'station', 'qa']) if (reply(s, t)) answered.add(s)
  if (!answered.has('qa')) return false
  return inOrder(
    log.filter((m) => m.source === 'qa' || answered.has(m.source) || arrived([m]).length),
    clockTolerance,
  )
}
export function compare(rate, scenario = 'separateFaults', runs = 50000, seed = 20261222) {
  const rand = random(seed)
  const result = Object.fromEntries(
    Object.keys(options).map((k) => [k, { falseMatch: 0, fromMissedHold: 0, goodSentToReview: 0 }]),
  )
  for (let i = 0; i < runs; i++) {
    const seen = observe(rand, random(seed + 7919 * (i + 1)), rate, scenarios[scenario])
    // Correct lot and bay in the records, so only the hold makes it unusable.
    const scan = seen.log.find((m) => m.source === 'station').event
    const holdOnly = !seen.usable && scan.lot === order.lot && scan.bay === order.bay
    const openHold = holdOnly && seen.unresolvedHold
    for (const [name, option] of Object.entries(options)) {
      const match = option(seen)
      if (match && !seen.usable) result[name].falseMatch++
      if (match && openHold) result[name].fromMissedHold++
      if (!match && seen.usable) result[name].goodSentToReview++
    }
  }
  for (const row of Object.values(result))
    for (const key of Object.keys(row)) row[key] = Number(((row[key] / runs) * 1000).toFixed(2))
  return { faultRate: rate, scenario, runs, per1000: result }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  for (const scenario of Object.keys(scenarios))
    for (const rate of [0, 0.01, 0.02, 0.05]) {
      const { per1000 } = compare(rate, scenario)
      console.log(`\n${scenario}, ${rate * 100}% faults, per 1,000 deliveries`)
      console.table(per1000)
    }
