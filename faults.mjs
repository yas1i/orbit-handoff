// WAJD Orbit · MIT licensed
// node faults.mjs
// Simulates what physically happened, then imperfect messages about it. The truth
// never comes from a rule under test. Every rate below is an assumption.
import { pathToFileURL } from 'node:url'
import { verify } from './verify.mjs'
import { latestStatus } from './baselines.mjs'

export const order = { transfer: 'T1', lot: 'LOT-A', bay: 'B1', start: 0, end: 2000000 }
export const reviewAt = 15 * 60000
export const assumed = {
  wrongLot: 0.02,
  wrongBay: 0.02,
  hold: 0.1,
  holdResolved: 0.5,
  scannerMisread: 0.01,
}
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// Pass one rate for every fault, or an object to set each fault on its own.
export function delivery(rand, rate) {
  const { loss, repeat, delay, clockSd, hold: holdRate } =
    typeof rate === 'object'
      ? rate
      : { loss: rate, repeat: rate, delay: rate, clockSd: rate * 600000, hold: assumed.hold }
  const chance = (p) => rand() < p
  const between = (lo, hi) => (lo + rand() * (hi - lo)) * 60000
  const wrongLot = chance(assumed.wrongLot)
  const wrongBay = chance(assumed.wrongBay)
  const hold = chance(holdRate)
  const resolved = hold && chance(assumed.holdResolved)
  const sent = []
  const send = (source, status, time, lot = order.lot, bay = order.bay) =>
    sent.push({ source, status, lot, bay, time })
  const checked = between(0, 0.8)
  send('qa', 'pass', checked)
  send('qa', 'release', checked + between(0.1, 0.6))
  // The fleet reports the job it was given, even with the wrong lot or bay.
  const arrived = between(4, 6)
  send('fleet', 'delivered', arrived)
  const label = wrongLot && !chance(assumed.scannerMisread) ? 'LOT-B' : order.lot
  send('station', 'scan', arrived + between(0.2, 1), label, wrongBay ? 'B2' : order.bay)
  if (hold) {
    const at = between(1.5, 10)
    send('qa', 'hold', at)
    if (resolved) {
      const again = at + between(1, 3)
      send('qa', 'pass', again)
      send('qa', 'release', again + between(0.2, 1))
    }
  }
  // Clock error grows with the fault rate. At 2% it is about 12 seconds.
  const clocks = {}
  for (const source of ['fleet', 'station', 'qa'])
    clocks[source] = Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()) * clockSd
  const received = []
  const log = []
  sent.forEach((m, i) => {
    const lost = chance(loss)
    const at = m.time + (chance(delay) ? -Math.log(1 - rand()) * 180000 : 0)
    const again = chance(repeat) ? at + between(0.1, 5) : Infinity
    const time = Math.max(0, Math.round(m.time + clocks[m.source]))
    const event = { ...m, id: 'm' + i, transfer: order.transfer, time }
    log.push({ event, sentAt: m.time, arrivals: lost ? [] : [at, again] })
    if (!lost) for (const t of [at, again]) if (t <= reviewAt) received.push([t, event])
  })
  received.sort((a, b) => a[0] - b[0])
  return { unresolvedHold: hold && !resolved, usable: !wrongLot && !wrongBay && (!hold || resolved), events: received.map((r) => r[1]), log }
}
const rules = {
  fleetReport: ({ events }) => events.some((e) => e.status === 'delivered'),
  latestStatus,
  WH1: (x) => verify(x).decision === 'MATCH',
}
export function simulate(rate, runs = 50000, seed = 20261222) {
  const rand = random(seed)
  const per1000 = Object.fromEntries(Object.keys(rules).map((k) => [k, { falseMatch: 0, goodSentToReview: 0 }]))
  for (let i = 0; i < runs; i++) {
    const { usable, events } = delivery(rand, rate)
    for (const [name, rule] of Object.entries(rules)) {
      const match = rule({ order, events })
      if (match && !usable) per1000[name].falseMatch++
      if (!match && usable) per1000[name].goodSentToReview++
    }
  }
  for (const row of Object.values(per1000))
    for (const key of Object.keys(row)) row[key] = Number(((row[key] / runs) * 1000).toFixed(1))
  return { faultRate: rate, runs, per1000 }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify({ synthetic: true, assumed, results: [0, 0.01, 0.02, 0.05].map((r) => simulate(r)) }, null, 2))
