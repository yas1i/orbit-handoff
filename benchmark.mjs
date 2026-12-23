import { verify } from './verify.mjs'
import { latestStatus } from './baselines.mjs'
import { readFileSync } from 'node:fs'
const base = JSON.parse(readFileSync(new URL('./sample.json', import.meta.url)))
const variants = {
  complete: [true, () => {}],
  retry: [true, (e) => e.push({ ...e[1] })],
  recovery: [true, (e) => e.unshift({ ...e[2], time: 1, status: 'hold', id: 'h' })],
  noFleet: [false, (e) => e.shift()],
  noScan: [false, (e) => e.splice(1, 1)],
  wrongLot: [false, (e) => (e[1].lot = 'OTHER')],
  wrongBay: [false, (e) => (e[1].bay = 'OTHER')],
  wrongTransfer: [false, (e) => (e[3].transfer = 'OTHER')],
  expired: [false, (e) => (e[3].time += 90)],
  hold: [false, (e) => e.push({ ...e[2], time: e[3].time + 1, status: 'hold', id: 'h' })],
  noRelease: [false, (e) => e.pop()],
  noPass: [false, (e) => e.splice(2, 1)],
  conflict: [false, (e) => e.push({ ...e[0], time: e[3].time + 1 })],
  tie: [false, (e) => (e[1].time = e[0].time)],
  backwards: [false, (e) => e.reverse()],
  double: [false, (e) => e.push({ ...e[0], time: e[3].time + 1, id: 'z' })],
}
const totals = Object.fromEntries(
  ['delivery', 'deliveryAndScan', 'presenceJoin', 'latestStatus', 'WH1'].map((k) => [
    k,
    { falseMatch: 0, missedMatch: 0, correct: 0 },
  ]),
)
for (let i = 0; i < 25; i++)
  for (const [name, [expected, modify]] of Object.entries(variants)) {
    const x = structuredClone(base)
    for (const row of [x.order, ...x.events]) {
      row.lot = 'LOT-' + i
      row.transfer = 'T-' + i
      row.bay = 'LINE-' + i
    }
    x.order.start = i * 100
    x.order.end += i * 100
    for (const row of x.events) row.time += i * 100
    modify(x.events)
    if (name === 'recovery') x.events[0].time += i * 100
    const delivery = x.events.some((e) => e.status === 'delivered')
    const deliveryAndScan =
      delivery &&
      x.events.some(
        (e) =>
          e.status === 'scan' &&
          e.lot === x.order.lot &&
          e.bay === x.order.bay &&
          e.transfer === x.order.transfer,
      )
    const presenceJoin = ['delivered', 'scan', 'pass', 'release'].every((status) =>
      x.events.some(
        (e) =>
          e.status === status &&
          e.lot === x.order.lot &&
          e.transfer === x.order.transfer &&
          e.bay === x.order.bay &&
          e.time >= x.order.start &&
          e.time <= x.order.end,
      ),
    )
    const WH1 = verify(x).decision === 'MATCH'
    const latest = latestStatus(x)
    for (const [key, result] of Object.entries({ delivery, deliveryAndScan, presenceJoin, latestStatus: latest, WH1 }))
      totals[key][result === expected ? 'correct' : result ? 'falseMatch' : 'missedMatch']++
  }
console.log(
  JSON.stringify({ patterns: Object.keys(variants).length, variantsPerPattern: 25, totals }, null, 2),
)
if (totals.WH1.correct !== 400) process.exitCode = 1
