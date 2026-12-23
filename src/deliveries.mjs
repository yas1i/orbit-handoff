// WAJD Orbit · MIT licensed
// Simulated deliveries for the 3D view. The WH-1 rule makes every decision.
import { verify } from '../verify.mjs'
const order = { transfer: 'T1', lot: 'L1', bay: 'B2', start: 0, end: 100 }
const e = (id, source, status, time, bay = 'B2') => ({ id, transfer: 'T1', source, status, lot: 'L1', bay, time })
const start = [e('q1', 'qa', 'pass', 5), e('q2', 'qa', 'release', 10)]
// at: when the record appears in the film, from 0 to 1. real: what truly happened.
export const cases = [
  { name: 'All agree', real: { bay: 'B2' }, events: [...start, e('f1', 'fleet', 'delivered', 50), e('s1', 'station', 'scan', 60)],
    good: 'Counted', text: 'Robot, scanner and quality all say the same thing.' },
  { name: 'Wrong bay', real: { bay: 'B3' }, events: [...start, e('f1', 'fleet', 'delivered', 50), e('s1', 'station', 'scan', 60, 'B3')],
    good: 'Not counted', text: 'The robot reports bay 2. The scanner saw the tote in bay 3.' },
  { name: 'On hold', real: { bay: 'B2', hold: true }, events: [...start, e('f1', 'fleet', 'delivered', 50), e('s1', 'station', 'scan', 60), e('q3', 'qa', 'hold', 70)],
    good: 'Not counted', text: 'It is in the right place, but quality has put it on hold.' },
  { name: 'Unrecorded hold', real: { bay: 'B2', hold: true, secret: true }, events: [...start, e('f1', 'fleet', 'delivered', 50), e('s1', 'station', 'scan', 60)],
    good: 'Counted by mistake', text: 'Someone set this tote aside but never recorded it. No record check can see that.' },
  { name: 'Moved after scan', real: { bay: 'B2', movedTo: 'B3' }, events: [...start, e('f1', 'fleet', 'delivered', 50), e('s1', 'station', 'scan', 60)],
    good: 'Counted by mistake', text: 'Someone moved the tote after the scan and recorded nothing. Turn on the ceiling camera.' },
  // Out to a lorry. Every record is right about the tote, so only the plate can differ.
  ...[
    { name: 'Right lorry', doors: ['ORBIT 8', 'ORBIT 3'], read: 'ORBIT 8', good: 'Clear to load', text: 'The robot, scanner and quality records agree on door 1.' },
    { name: 'Wrong lorry', doors: ['ORBIT 3', 'ORBIT 8'], read: 'ORBIT 3', good: 'Cleared by mistake', text: 'The records agree on door 1, but the lorries have swapped doors. Turn on the ANPR camera.' },
    { name: 'Misread plate', doors: ['ORBIT 8', 'ORBIT 3'], read: 'ORBIT B', good: 'Clear to load', text: 'The robot, scanner and quality records agree on door 1.' },
  ].map((c) => ({ ...c, booked: 'ORBIT 8', real: { bay: 'D1' }, order: { ...order, bay: 'D1' }, events: [
    ...start.map((r) => ({ ...r, bay: 'D1' })), e('f1', 'fleet', 'delivered', 50, 'D1'), e('s1', 'station', 'scan', 60, 'D1')] })),
].map((c) => ({ order, ...c, ...verify({ order: c.order || order, events: c.events }) }))

// ANPR check, also kept apart from WH-1. The plate the camera reads must equal
// the booked plate. A misread sends a good load to a person.
export function withPlate(c) {
  const agrees = c.read === c.booked, right = c.doors[0] === c.booked
  if (agrees) return { agrees, decision: c.decision, good: c.good, text: `Door 1 is booked for ${c.booked}, and the camera reads ${c.read}.` }
  if (right) return { agrees, needless: true, decision: 'REVIEW', good: 'Sent for a check', text: `The camera misread ${c.booked} as ${c.read}. It is the right lorry, but a person must check.` }
  return { agrees, decision: 'REVIEW', good: 'Do not load', text: `Door 1 is booked for ${c.booked}, but the camera reads ${c.read}.` }
}
// An optional extra check, kept apart from WH-1. The simulated camera reports
// only which bay the tote is in. It cannot see a hold.
export function withCamera(c) {
  const bay = c.real.movedTo || c.real.bay
  const agrees = bay === order.bay
  if (c.decision === 'MATCH' && !agrees)
    return { bay, agrees, decision: 'REVIEW', good: 'Not counted', text: `All three records say bay ${order.bay[1]}. The camera sees the tote in bay ${bay[1]}.` }
  if (c.real.secret) return { bay, agrees, decision: c.decision, good: c.good, text: 'The camera sees the tote in the right bay. It cannot see that someone set it aside.' }
  return { bay, agrees, decision: c.decision, good: c.good, text: c.text }
}
