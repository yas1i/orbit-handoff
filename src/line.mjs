// WAJD Orbit · MIT licensed
// A simulated assembly line, minute by minute. Six cells build 40 products.
// Vehicles refill the cells from the 1 day store. Every number is an assumption.
export const cells = [
  { name: 'Press', part: 'Panels', busy: 5.5, idle: 1.2, scrap: 0.3, steps: ['Place panel', 'Press shape', 'Check edge'] },
  { name: 'Weld', part: 'Brackets', busy: 4.6, idle: 0.9, scrap: 0.04, steps: ['Clamp bracket', 'Weld joint', 'Check weld'] },
  { name: 'Fix', part: 'Fixings', busy: 2.4, idle: 0.6, scrap: 0.02, steps: ['Place fixings', 'Tighten', 'Check torque'] },
  { name: 'Fit', part: 'Motors', busy: 1.8, idle: 0.5, scrap: 0.05, steps: ['Fit motor', 'Connect cable', 'Scan part number'] },
  { name: 'Test', busy: 1.2, idle: 0.3, scrap: 0, steps: ['Power on', 'Run test', 'Record result'] },
  { name: 'Pack', busy: 2.1, idle: 0.4, scrap: 0.08, steps: ['Box product', 'Print label', 'Stack on pallet'] },
]
export const ORDER = 40, FULL = 10, TRIP = 4, FAILS = 17, TEST = 4
// callAt: how many parts are left when a refill is asked for.
export const modes = [
  { name: 'Camera count', callAt: 5, text: 'A camera counts the parts left and calls a vehicle at 5.' },
  { name: 'Call button', callAt: 4, text: 'The operator presses a button when 4 parts are left.' },
  { name: 'Late call', callAt: 0, text: 'The operator presses the button only when the parts run out.' },
]
export function runLine({ callAt }) {
  const bins = cells.map((c) => (c.part ? FULL : null)), due = cells.map(() => null), used = cells.map(() => 0), waste = cells.map(() => 0)
  const queue = [ORDER, 0, 0, 0, 0, 0], frames = []
  let tested = 0, held = 0, made = 0, kwh = 0, waited = 0
  for (let minute = 1; made + held < ORDER && minute < 500; minute++) {
    const refilled = due.map((at) => at === minute)
    refilled.forEach((yes, i) => { if (yes) { bins[i] = FULL; due[i] = null } })
    const state = cells.map(() => 'Nothing to do')
    // Work from the last cell back, so a product moves one cell a minute.
    for (let i = cells.length - 1; i >= 0; i--) {
      if (!queue[i]) continue
      if (bins[i] === 0) { state[i] = 'Waiting for parts'; waited++; continue }
      state[i] = 'Working'
      queue[i]--
      if (cells[i].part) bins[i]--
      waste[i] += cells[i].scrap
      // A failed product is held for quality. It is never packed.
      if (i === TEST && ++tested === FAILS) held++
      else if (i < cells.length - 1) queue[i + 1]++
      else made++
    }
    cells.forEach((c, i) => { if (c.part && due[i] === null && bins[i] <= callAt && queue[i]) due[i] = minute + TRIP })
    const kw = cells.map((c, i) => (state[i] === 'Working' ? c.busy : c.idle))
    kw.forEach((p, i) => { used[i] += p / 60; kwh += p / 60 })
    frames.push({ minute, bins: [...bins], due: [...due], refilled, state, kw, used: [...used], waste: [...waste], kwh, tested, passed: tested - held, held, made, waited })
  }
  return frames
}
