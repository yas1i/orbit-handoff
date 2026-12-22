export const lots = [
  ['BTL-041', 'A01', 120, 108, 12, 0, '12 units issued to line 3. The ERP issue is still pending.'],
  ['BTL-042', 'A02', 80, 72, 0, 8, 'Eight units with this lot ID were scanned in overflow O7.'],
  ['CAP-017', 'B01', 90, 86, 0, 0, 'Two independent counts agree. No signed issue or transfer.'],
  ['CAP-018', 'B02', 64, 64, 0, 0, 'Sixteen cartons of four. Both scans agree.'],
  ['FIL-005', 'B03', 96, 96, 0, 0, 'All 96 are present. Twelve are on quality hold and still owned.'],
  ['FIL-006', 'B04', 48, 50, 0, 0, 'Two extra units were scanned. Their origin is unknown.'],
]
export function reconcile([lot, bin, erp, seen, pending, overflow]) {
  const gap = seen + overflow + pending - erp
  return {
    lot,
    bin,
    gap,
    decision: gap ? 'Investigate' : pending ? 'Verify issue' : overflow ? 'Verify transfer' : 'Balanced',
  }
}
export const inspections = [
  ['P101', 'pass', 'pass', 'P101', 96, 98],
  ['P102', 'pass', 'reject', 'P102', 99, 98],
  ['P103', 'reject', 'reject', 'P103', 97, 99],
  ['P104', 'pass', 'pass', 'P103', 99, 97],
  ['P105', 'reject', 'pass', 'P105', 88, 95],
  ['P106', 'pass', 'pass', 'P106', 95, 95],
  ['P107', 'pass', 'offline', 'P107', 99, 0],
]
export function inspect([unit, a, b, other, ca, cb]) {
  if (unit !== other) return ['Review', 'The second camera saw a different serial number.']
  if (!['pass', 'reject'].includes(a) || !['pass', 'reject'].includes(b))
    return ['Review', 'One camera did not provide a valid decision.']
  if (Math.min(ca, cb) < 95) return ['Review', 'At least one confidence reading is below 95%.']
  if (a !== b) return ['Review', 'Both images are eligible but the decisions conflict.']
  return a === 'pass'
    ? ['Accept', 'Both cameras passed the same unit.']
    : ['Reject', 'Both cameras rejected the same unit.']
}
export const signals = [
  [0, 1, 100, 'good'],
  [2, 2, 104, 'good'],
  [4, 2, 104, 'good'],
  [8, null, null, 'silent'],
  [9, 5, 118, 'good'],
  [10, 4, 116, 'good'],
  [11, 6, 120, 'bad'],
  [12, 7, 122, 'good'],
  [14, 8, 126, 'good'],
  [16, 9, 3, 'good'],
  [18, 10, 6, 'good'],
]
export function monitor(rows) {
  let seq = 0,
    last = -Infinity,
    counter = null,
    recovering = false
  return rows.map(([t, id, value, q]) => {
    let reason = '',
      state = 'Healthy'
    if (t - last > 5 && seq) {
      recovering = true
      state = 'Stale'
      reason = 'No fresh good update for more than five seconds.'
    }
    if (id === null) return [state, reason, seq, counter]
    if (id <= seq) return ['Ignore', 'A replay or late message cannot advance the watermark.', seq, counter]
    const gap = seq > 0 && id !== seq + 1
    seq = id
    if (q !== 'good') {
      recovering = true
      return ['Uncertain', 'Bad signal. Keep the last good counter and restart recovery.', seq, counter]
    }
    const reset = counter !== null && value < counter
    if (gap || reset || recovering) {
      state = 'Recovering'
      reason = reset
        ? 'The counter dropped. Start a new baseline.'
        : gap
          ? 'Missing sequence numbers. Preserve the gap.'
          : 'First good sample after interruption. Wait for a contiguous second reading.'
      recovering = false
    }
    last = t
    counter = value
    return [state, reason || 'Fresh, good and in order.', seq, counter]
  })
}
// One exclusive shared aisle. Jobs are released at the start of each tick.
export const jobs = [
  ['A1', 0, 3, 6],
  ['B1', 0, 2, 2],
  ['A2', 3, 2, 12],
  ['B2', 4, 3, 10],
  ['B3', 9, 2, 15],
]
export function fleet(actions) {
  let waiting = [],
    active = null,
    log = [],
    done = 0,
    late = 0,
    denied = 0
  for (let t = 0; t < actions.length; t++) {
    const action = actions[t]
    waiting.push(...jobs.filter((j) => j[1] === t))
    const blocked = t === 5 || t === 6
    let message = 'Waited'
    if (action !== 'Wait') {
      const k = waiting.findIndex((j) => j[0][0] === action)
      if (active || blocked || k < 0 || action === 'Both') {
        denied++
        message =
          'Denied · ' +
          (blocked
            ? 'closed aisle'
            : active
              ? 'occupied'
              : action === 'Both'
                ? 'conflicting requests'
                : 'empty queue')
      } else {
        const [id, , duration, due] = waiting.splice(k, 1)[0]
        active = { id, remaining: duration, due }
        message = 'Reserved for ' + id
      }
    }
    if (active && !blocked && --active.remaining === 0) {
      done++
      late += Math.max(0, t + 1 - active.due)
      message += ' · ' + active.id + ' exited at ' + (t + 1)
      active = null
    }
    log.push([t, action, message])
  }
  const tick = actions.length
  waiting.push(...jobs.filter((j) => j[1] === tick))
  return {
    tick,
    active,
    waiting,
    log,
    done,
    late,
    denied,
    blocked: tick === 5 || tick === 6,
    finished: done === jobs.length || tick >= 20,
  }
}
export function shift({ robots, buffer, rate, service }) {
  let queue = 0,
    packed = 0,
    reject = 0,
    starved = 0,
    down = 0,
    kwh = 0,
    raw = 600,
    history = []
  for (let t = 0; t < 480; t++) {
    let incoming = 0
    for (let r = 0; r < robots; r++)
      if ((t + (12 * r) / robots) % 12 === 0 && !(t >= 120 && t < 150)) {
        let load = Math.min(10, buffer - queue, raw)
        queue += load
        raw -= load
        incoming += load
      }
    const stop = service ? t >= 180 && t < 190 : t >= 255 && t < 315
    let made = 0,
      scrap = 0
    if (stop) down++
    else {
      made = Math.min(rate, queue)
      queue -= made
      if (made < rate) starved++
      for (let j = 0; j < made; j++)
        if ((t * rate + j + 1) % 37 === 0 || (!service && t >= 220 && t < 255 && (j + t) % 4 === 0)) scrap++
      packed += made - scrap
      reject += scrap
    }
    kwh += (2 + robots * 1.6 + (made ? 4 + rate : 0)) / 60 + incoming * 0.012
    history.push({
      minute: t + 1,
      queue,
      packed,
      reject,
      raw,
      down,
      starved,
      kwh: +kwh.toFixed(2),
      state: stop ? 'Stopped' : made < rate ? 'Starved' : 'Running',
    })
  }
  return history
}

export function compareShifts() {
  const plans = []
  for (const robots of [1, 2, 3])
    for (const buffer of [10, 30, 60])
      for (const rate of [1, 2])
        for (const service of [true, false]) {
          const { packed, kwh, down, starved } = shift({ robots, buffer, rate, service }).at(-1)
          plans.push({
            robots,
            buffer,
            rate,
            service,
            packed,
            kwh,
            down,
            starved,
            passed: packed >= 580 && kwh <= 85,
          })
        }
  return plans.sort((a, b) => Number(b.passed) - Number(a.passed) || b.packed - a.packed || a.kwh - b.kwh)
}
