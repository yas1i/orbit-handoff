// WAJD Orbit · MIT licensed
const fields = ['id', 'transfer', 'source', 'status', 'lot', 'bay', 'time']
const roles = { fleet: ['delivered'], station: ['scan'], qa: ['hold', 'pass', 'release', 'reject'] }
const token = (x) => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(x)
const clock = (x) => Number.isSafeInteger(x) && x >= 0
function shape(obj, keys) {
  if (
    !obj ||
    Array.isArray(obj) ||
    typeof obj !== 'object' ||
    Object.keys(obj).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(obj, k))
  )
    throw Error('Unexpected or missing fields')
}
export function verify(input) {
  const { order, events, mapping = Object.fromEntries(fields.map((k) => [k, k])) } = input
  shape(input, Object.hasOwn(input, 'mapping') ? ['order', 'events', 'mapping'] : ['order', 'events'])
  shape(order, ['transfer', 'lot', 'bay', 'start', 'end'])
  shape(mapping, fields)
  const names = fields.map((k) => mapping[k])
  if (
    !names.every(token) ||
    new Set(names).size !== fields.length ||
    ![order.transfer, order.lot, order.bay].every(token) ||
    !clock(order.start) ||
    !clock(order.end) ||
    order.end <= order.start ||
    !Array.isArray(events) ||
    events.length > 500
  )
    throw Error('Invalid order, mapping or event count')
  const seen = new Map(),
    issues = [],
    steps = []
  let time = -1,
    delivery = false,
    scan = false,
    passed = false,
    released = false,
    duplicates = 0
  for (const row of events) {
    shape(row, names)
    const values = names.map((k) => row[k])
    const [id, transfer, source, status, lot, bay, t] = values
    if (
      !values.slice(0, 6).every(token) ||
      !clock(t) ||
      !Object.hasOwn(roles, source) ||
      !roles[source].includes(status)
    )
      throw Error('Invalid event or source')
    const n = steps.length + 1
    function flag(reason) {
      issues.push('Row ' + n + ' · ' + reason)
    }
    const key = source + ':' + id,
      signature = JSON.stringify(values)
    if (seen.has(key)) {
      if (seen.get(key) !== signature) {
        flag('Conflicting event ID')
        steps.push('Conflict')
      } else {
        duplicates++
        steps.push('Duplicate ignored')
      }
      continue
    }
    seen.set(key, signature)
    if (transfer !== order.transfer) flag('Wrong transfer')
    if (lot !== order.lot) flag('Wrong lot')
    if (bay !== order.bay) flag('Wrong bay')
    if (t < order.start || t > order.end) flag('Outside window')
    if (t <= time) flag('Ambiguous event order')
    time = Math.max(time, t)
    if (status === 'delivered') {
      if (delivery) flag('Second delivery report')
      delivery = true
    }
    if (status === 'scan') {
      if (!delivery) flag('Scan before delivery')
      scan = true
    }
    if (status === 'hold' || status === 'reject') {
      passed = false
      released = false
    }
    if (status === 'pass') {
      passed = true
      released = false
    }
    if (status === 'release') {
      if (!passed) flag('Release without pass')
      released = passed
    }
    steps.push(source + ' / ' + status)
  }
  if (!delivery) issues.push('Missing delivery')
  if (!scan) issues.push('Missing station scan')
  if (!released) issues.push('Missing current QA release')
  return { policy: 'WH-1', decision: issues.length ? 'REVIEW' : 'MATCH', issues, steps, duplicates }
}
