export const keys = ['id', 'asset', 'batch', 'location', 'time', 'status', 'quality']
export const example = [
  ['e1', 'robot-7', 'BTL-041', 'DS-01', 1000, 'picked', 'good'],
  ['e2', 'robot-7', 'BTL-041', 'LS-01', 2200, 'arrived', 'good'],
  ['e2', 'robot-7', 'BTL-041', 'LS-01', 2200, 'arrived', 'good'],
  ['e3', 'robot-7', 'WRONG', 'LS-01', 2400, 'confirmed', 'good'],
  ['e4', 'robot-7', 'BTL-041', 'LS-01', 2000, 'confirmed', 'good'],
  ['e5', 'robot-7', 'BTL-041', 'LS-01', 2600, 'confirmed', 'bad'],
  ['e6', 'robot-7', 'BTL-041', 'LS-01', 2800, 'hold', 'good'],
  ['e7', 'robot-7', 'BTL-041', 'LS-01', 3000, 'confirmed', 'good'],
  ['e8', 'robot-7', 'BTL-041', 'LS-01', 3200, 'inspected', 'good'],
  ['e9', 'robot-7', 'BTL-041', 'LS-01', 3400, 'confirmed', 'good'],
].map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i]])))
export function score(records, mapping = Object.fromEntries(keys.map((k) => [k, k]))) {
  if (!Array.isArray(records) || records.length !== 10)
    throw Error('Provide the ten synthetic event objects in replay order.')
  const fields = keys.map((k) => mapping[k])
  if (
    new Set(fields).size !== keys.length ||
    fields.some((k) => typeof k !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k))
  )
    throw Error('Choose seven distinct field names.')
  const expected = [
    'accepted',
    'accepted',
    'duplicate',
    'batch',
    'late',
    'quality',
    'held',
    'blocked',
    'inspected',
    'confirmed',
  ]
  let stage = 0,
    stamp = -1,
    confirmed = 0
  const seen = new Set()
  const checks = records.map((record, i) => {
    if (
      !record ||
      typeof record !== 'object' ||
      Array.isArray(record) ||
      Object.keys(record).length !== 7 ||
      fields.some((k) => !Object.hasOwn(record, k))
    )
      throw Error('Each event needs exactly the seven mapped fields.')
    const [id, asset, batch, location, time, status, quality] = fields.map((k) => record[k])
    let result = 'invalid'
    if (
      typeof id === 'string' &&
      id.length &&
      asset === 'robot-7' &&
      Number.isSafeInteger(time) &&
      time >= 0 &&
      location === (i ? 'LS-01' : 'DS-01')
    ) {
      if (seen.has(id)) result = 'duplicate'
      else if (batch !== 'BTL-041') result = 'batch'
      else if (time <= stamp) result = 'late'
      else if (quality !== 'good') result = 'quality'
      else if (stage === 3 && status === 'confirmed') result = 'blocked'
      else if (['picked', 'arrived', 'hold', 'inspected', 'confirmed'][stage] === status) {
        result = ['accepted', 'accepted', 'held', 'inspected', 'confirmed'][stage++]
        if (result === 'confirmed') confirmed++
        stamp = time
        seen.add(id)
      }
    }
    const exact = keys.every((key, j) => record[fields[j]] === example[i][key])
    return { row: i + 1, expected: expected[i], result, match: result === expected[i] && exact }
  })
  return {
    version: 'Orbit handoff 1',
    checks,
    confirmed,
    passed: checks.every((c) => c.match) && confirmed === 1,
  }
}
