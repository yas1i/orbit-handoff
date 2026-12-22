// WAJD Orbit · MIT licensed
export const events = {
  H: 'QA placed a hold',
  I: 'Inspection passed',
  R: 'Authorised QA release',
  S: 'Receiving station scanned the tote',
  D: 'Robot reported delivery',
  F: 'Inspection failed',
  W: 'Station scanned a different tote',
}
export const initial = 'HDIS'
export function validTrace(code) {
  return typeof code === 'string' && /^[HIRSDFW]{2,12}$/.test(code)
}
export function replayRound(code) {
  if (!validTrace(code)) throw Error('Unknown round or events')
  let held = false,
    inspected = false,
    scan = false,
    delivered = false
  return [...code].map((key) => {
    if (key === 'H' || key === 'F') {
      held = true
      inspected = false
    }
    if (key === 'I') inspected = true
    if (key === 'R' && inspected) held = false
    if (key === 'S' || key === 'W') scan = key === 'S'
    if (key === 'D') delivered = true
    const missing = [
      held ? 'hold open' : '',
      !scan ? 'matching scan missing' : '',
      !delivered ? 'delivery report missing' : '',
    ].filter(Boolean)
    return missing.join(' · ') || 'Count receipt'
  })
}
