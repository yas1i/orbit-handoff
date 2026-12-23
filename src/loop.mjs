// WAJD Orbit · MIT licensed
// One simulated production order, from order received to shipment. Every step
// starts with an event and every message is signed and needs an answer. Orbit
// uses WH-1 to advise. Plant control decides whether a vehicle moves, and can
// run without Orbit. No real plant system is connected.
import { ed25519 } from '@noble/curves/ed25519.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js'
import { verify } from '../verify.mjs'

// on: the event that starts the step. from sends it, to must answer.
// done: the event that the step creates, which starts the next one.
export const steps = [
  { name: 'Order received', on: 'order.received', from: 'Order system', to: 'Planning', done: 'parts.listed', owner: 'Planner' },
  { name: 'Parts picked', on: 'parts.listed', from: 'Planning', to: 'Main store', done: 'parts.picked', owner: 'Buyer' },
  { name: 'Quality release', on: 'parts.picked', from: 'Main store', to: 'Quality', done: 'parts.released', owner: 'Quality lead', person: true },
  { name: 'To 1 day store', on: 'parts.released', from: 'Quality', to: 'Robot fleet', done: 'robot.delivered', owner: 'Shift lead' },
  { name: 'Bay scan', on: 'robot.delivered', from: 'Robot fleet', to: 'Bay scanner', done: 'tote.scanned', owner: 'Shift lead' },
  { name: 'Orbit check', on: 'tote.scanned', from: 'Bay scanner', to: 'Orbit', done: 'records.match', owner: 'Shift lead' },
  { name: 'Line supplied', on: 'records.match', from: 'Orbit', to: 'Plant control', done: 'cells.supplied', owner: 'Shift lead' },
  { name: 'Built and tested', on: 'cells.supplied', from: 'Plant control', to: 'Assembly line', done: 'products.passed', owner: 'Quality lead' },
  { name: 'Palletised', on: 'products.passed', from: 'Assembly line', to: 'Palletiser', done: 'pallet.ready', owner: 'Dispatch lead' },
  { name: '3PL shipment', on: 'pallet.ready', from: 'Palletiser', to: '3PL carrier', done: 'order.closed', owner: 'Dispatch lead' },
]
export const TRIES = 3
const ORDER = 'O1', CHECK = 5, SUPPLY = 6
const row = (id, source, status, time, bay) => ({ id, transfer: 'T1', source, status, lot: 'L1', bay, time })
// One text for one content, whatever order the fields were written in.
const plain = (x) => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
// Ed25519 signatures. Every system gets a new key pair each time the page opens.
// A real site needs stored, replaceable keys: this page does not manage them.
const keys = new Map()
const keyOf = (system) => keys.get(system) ?? (keys.set(system, ed25519.keygen()), keys.get(system))
const sign = (system, content) => bytesToHex(ed25519.sign(utf8ToBytes(plain(content)), keyOf(system).secretKey))
function signed(content, signature, publicKey) {
  try {
    return ed25519.verify(hexToBytes(signature), utf8ToBytes(plain(content)), publicKey)
  } catch {
    return false
  }
}
const makers = { qa: 'Quality', fleet: 'Robot fleet', station: 'Bay scanner' }
const link = (before, entry) => bytesToHex(sha256(utf8ToBytes(before + plain(entry))))

// These are step numbers, counted from 1: lostReply, silent, forged (signed with
// another key), changed (altered after signing), replayed (from an old order).
// falseRecord is a source whose record carries another key's signature.
// offline: plant control has disconnected Orbit.
export function run({ lostReply = 0, silent = 0, forged = 0, changed = 0, replayed = 0, falseRecord = '', bay = 'B2', stock = 60, pass = 40, bayClear = true, offline = false } = {}) {
  const s = { ordered: 40, stock, picked: 0, supplied: 0, passed: 0, shipped: 0 }
  const log = [], answered = new Map()
  let records = [], advice = null, second = 0, last = ''
  const route = steps.map(({ from, to }, i) => ({
    from: offline && i === SUPPLY ? 'Shift lead' : from,
    to: offline && i === CHECK ? 'Shift lead' : to,
  }))
  // Each log entry carries the fingerprint of the one before it.
  function note(entry, wait = 1) {
    second += wait
    const full = { ...entry, ...route[entry.step - 1], second }
    log.push({ ...full, hash: (last = link(last, full)) })
  }
  const record = (...r) => {
    const x = row(...r), maker = makers[x.source]
    return { row: x, signature: sign(falseRecord === x.source ? 'Intruder' : maker, x) }
  }
  // What each system does, once, when it accepts a message. A string means stop.
  const act = [
    () => {},
    () => {
      if (s.stock < s.ordered) return `The order needs ${s.ordered} motors and the store has ${s.stock}. Purchasing is asked for ${s.ordered - s.stock}.`
      s.stock -= s.ordered
      s.picked = s.ordered
    },
    () => void (records = [record('q1', 'qa', 'pass', 5, 'B2'), record('q2', 'qa', 'release', 10, 'B2')]),
    (m) => void (records = [...m.records, record('f1', 'fleet', 'delivered', 50, 'B2')]),
    (m) => void (records = [...m.records, record('s1', 'station', 'scan', 60, bay)]),
    // Orbit reads and advises. With Orbit off, the shift lead compares the same
    // records. The simulation assumes that person reaches the same answer.
    (m) => {
      const bad = m.records.find((r) => !signed(r.row, r.signature, keyOf(makers[r.row.source]).publicKey))
      if (bad) return { reason: `The record from ${makers[bad.row.source]} has a wrong signature. The line is not supplied from it.`, owner: 'Security lead' }
      const { decision } = verify({ order: { transfer: 'T1', lot: 'L1', bay: 'B2', start: 0, end: 100 }, events: m.records.map((r) => r.row) })
      if (decision !== 'MATCH') return `The robot says bay 2. The scanner says bay ${bay[1]}. The line is not supplied from it.`
      advice = decision
    },
    // Only plant control moves a vehicle, and it can say no.
    (m) => {
      if (m.advice !== 'MATCH') return 'Plant control has no matching advice, so no vehicle moves.'
      if (!bayClear) return 'The records match, but plant control says the bay is not clear. No vehicle moves.'
      s.supplied += s.picked
    },
    () => {
      s.passed = pass
      if (pass < s.ordered) return `${pass} of ${s.ordered} passed first time. The shipment waits for the rest.`
    },
    () => {},
    () => void (s.shipped = s.passed),
  ]
  // The receiver checks who signed, for which order, and that nothing changed.
  // It keeps its answer by message ID, so a repeat never acts twice.
  function receive({ body, signature }, i) {
    const { from, to } = route[i]
    if (body.order !== ORDER || body.from !== from || body.to !== to || body.event !== steps[i].on) return { refused: true }
    if (!signed(body, signature, keyOf(from).publicKey)) return { refused: true }
    const before = answered.get(body.id)
    if (before) return before.signature === signature ? { repeat: true, stop: before.stop } : { refused: true }
    const stop = act[i](body) ?? ''
    answered.set(body.id, { signature, stop })
    return { stop }
  }
  for (const [i, step] of steps.entries()) {
    const n = i + 1, id = `M${n}`
    let body = { id, order: replayed === n ? 'O0' : ORDER, ...route[i], event: step.on, second, records, advice }
    const signature = sign(forged === n ? 'Intruder' : body.from, body)
    if (changed === n) body = { ...body, second: second + 1 }
    let answer = null
    for (let attempt = 1; attempt <= TRIES && !answer; attempt++) {
      note({ step: n, id, attempt, state: 'sent' })
      if (silent === n) { note({ step: n, id, attempt, state: 'silent' }, 5); continue }
      const got = receive({ body, signature }, i)
      note({ step: n, id, attempt, state: got.refused ? 'refused' : 'received', repeat: !!got.repeat })
      if (lostReply === n && attempt === 1) note({ step: n, id, attempt, state: 'lost' }, 5)
      else answer = got
    }
    const { from, to } = route[i]
    const stop = !answer ? `${to} did not answer ${TRIES} times.`
      : !answer.refused ? answer.stop
        : replayed === n ? 'This message belongs to an old order. Nothing moves.'
          : `This message says it is from ${from}, but the signature is wrong. Nothing moves.`
    const owner = answer?.refused ? 'Security lead' : stop?.owner ?? step.owner, reason = stop?.reason ?? stop
    note({ step: n, id, state: stop ? 'stopped' : 'done', event: stop ? 'needs.person' : step.done, ...(stop && { reason, owner }) })
    if (stop) return { ...s, closed: false, at: n, owner, reason, log, route, offline }
  }
  return { ...s, closed: s.shipped === s.ordered, at: steps.length, owner: null, reason: '', log, route, offline }
}
// The log is kept on the plant side, so it still works when Orbit is off.
// The signature covers the count and the last fingerprint, so an entry that is
// changed, removed or added later shows up. It shows a change, it cannot stop one.
const seal = (entries) => ({ order: ORDER, count: entries.length, last: entries.at(-1)?.hash ?? '' })
export function saveLog({ log }) {
  return { simulated: true, ...seal(log), signature: sign('Plant log', seal(log)), publicKey: bytesToHex(keyOf('Plant log').publicKey), entries: log }
}
// Returns '' when the log is whole. Give the key you already trust: a file that
// carries its own key only proves that it is whole, not who made it.
export function checkLog(saved, publicKey = saved.publicKey) {
  let before = ''
  for (const [i, { hash, ...entry }] of saved.entries.entries()) {
    if (link(before, entry) !== hash) return `Entry ${i + 1} was changed, moved or removed.`
    before = hash
  }
  let key
  try { key = hexToBytes(publicKey) } catch { return 'The key is not valid.' }
  return signed(seal(saved.entries), saved.signature, key) ? '' : 'The signature does not match these entries.'
}
export const stories = [
  { name: 'Everything works', set: {}, title: 'Order closed', text: '40 ordered, 40 right first time, 40 shipped. Ready for the next order.' },
  { name: 'Answer lost', set: { lostReply: 7 }, title: 'Supplied once', text: 'Plant control sent the vehicles, but its answer was lost. The repeat had the same ID, so no second load was sent.' },
  { name: 'No answer', set: { silent: 4 } },
  { name: 'Wrong bay', set: { bay: 'B3' } },
  { name: 'Parts short', set: { stock: 30 } },
  { name: 'Failed test', set: { pass: 39 } },
  { name: 'False message', set: { forged: 4 } },
  { name: 'Plant says no', set: { bayClear: false } },
  { name: 'Orbit off', set: { offline: true }, title: 'Closed without Orbit', text: 'Plant control disconnected Orbit. The shift lead compared the records by hand, and the line kept running.' },
].map((x) => {
  let result
  return { ...x, get result() { return (result ??= run(x.set)) } }
})
