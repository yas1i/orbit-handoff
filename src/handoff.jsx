import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { verify } from '../verify.mjs'
import sample from '../sample.json'
const cases = ['Wrong lot', 'Missing release', 'Exact retry', 'Complete']
const words = {
  delivered: 'Robot fleet reports delivery',
  scan: 'Receiving station scans the lot',
  hold: 'Quality places a hold',
  pass: 'Quality inspection passes',
  release: 'Quality releases the lot',
  reject: 'Quality rejects the lot',
}
const next = {
  'Wrong transfer': 'This record belongs to another transfer. Check the job number.',
  'Wrong lot': 'The lot does not match the order. Check the label on the tote.',
  'Wrong bay': 'The bay does not match the order. Find where the tote was left.',
  'Outside window': 'The record falls outside the order window. Check the clock and the order.',
  'Ambiguous event order': 'The records are out of order. Check for a late message or a wrong clock.',
  'Second delivery report': 'Delivery was reported twice under different IDs. Check for a second tote.',
  'Scan before delivery': 'The scan came before the delivery report. Check what was scanned.',
  'Release without pass': 'Quality released the lot without a current pass. Ask quality to confirm.',
  'Conflicting event ID': 'One ID carries two different records. Check the connector.',
  'Missing delivery': 'There is no delivery report. Check the fleet system.',
  'Missing station scan': 'Nobody scanned the tote on arrival. Scan it at the bay.',
  'Missing current QA release': 'There is no current quality release. Ask quality for a decision.',
}
function scenario(i) {
  const x = JSON.parse(JSON.stringify(sample))
  if (i === 0) x.events[1].lot = 'L9'
  if (i === 1) x.events.pop()
  if (i === 2) x.events.push({ ...x.events[0] })
  return JSON.stringify(x, null, 2)
}
function Evidence() {
  return (
    <div className="papers evidence">
      <article className="panel">
        <h3>What the tests show</h3>
        <p>
          First column: 325 bad records we designed. Other columns: per 1,000 simulated deliveries with faulty
          messages.
        </p>
        <table>
          <thead>
            <tr>
              <th>Rule</th>
              <th>Wrong, of 325</th>
              <th>Wrong per 1,000</th>
              <th>Good ones sent to review</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Trust the fleet report</td>
              <td>300</td>
              <td>85.3</td>
              <td>17.9</td>
            </tr>
            <tr>
              <td>Latest status query</td>
              <td>100</td>
              <td>1.1</td>
              <td>98.3</td>
            </tr>
            <tr>
              <td>
                <b>WH-1</b>
              </td>
              <td>
                <b>0</b>
              </td>
              <td>
                <b>1.0</b>
              </td>
              <td>
                <b>159.6</b>
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          WH-1 catches conflicting records that a simple query misses. In the simulation both let through about
          1 in 1,000, and WH-1 sends more good deliveries to review. Cutting that number is the next job. The
          simulation assumes 2% of messages are lost, 2% repeated and 2% late.
        </p>
      </article>
      <article className="panel">
        <h3>What is not proven yet</h3>
        <ul>
          <li>We wrote the rules and the test cases. No outside team has tested them.</li>
          <li>The fault rates are assumptions. We have no site data.</li>
          <li>A hold message that never arrives cannot be detected.</li>
          <li>Time saved for an integrator has not been measured.</li>
        </ul>
        <p>
          <b>Could you break it?</b> Write 20 fictional transfers and your answers, then run them.
        </p>
        <a href="https://github.com/yas1i/orbit-handoff/issues/3" target="_blank" rel="noreferrer">
          Submit an independent test ↗
        </a>
        <p>
          <a
            href="https://github.com/yas1i/orbit-handoff/blob/main/HANDOFF.md"
            target="_blank"
            rel="noreferrer"
          >
            Read the rule and reproduce the results ↗
          </a>
        </p>
      </article>
    </div>
  )
}
function Workbench({ download }) {
  const [text, set] = useState(() => scenario(0))
  let report, input
  try {
    if (text.length > 131072) throw Error()
    input = JSON.parse(text)
    report = verify(input)
  } catch {}
  const get = (event, field) => event[input.mapping?.[field] || field]
  const issues = (report?.issues || []).map((s) => {
    const [, row, reason] = s.match(/^(?:Row (\d+) · )?(.*)$/)
    return { row: Number(row) || 0, reason }
  })
  const flagged = new Set(issues.map((x) => x.row))
  const match = report?.decision === 'MATCH'
  return (
    <>
      <small>Verified handoff / Runs in your browser</small>
      <h1>The robot says delivered. Can you count it?</h1>
      <p className="lead">
        For integrators who re-test a robot connection after a software change. Orbit compares the order with the
        robot, scanner and quality records, then shows what does not agree.
      </p>
      <div className="papers">
        <article className="panel">
          <small>1 / Choose a handoff</small>
          <div className="choices">
            {cases.map((name, i) => (
              <button key={name} aria-pressed={text === scenario(i)} onClick={() => set(scenario(i))}>
                {name}
              </button>
            ))}
          </div>
          {report && (
            <>
              <p>
                <b>
                  Order {input.order.transfer}: lot {input.order.lot} to bay {input.order.bay}
                </b>
              </p>
              <ol>
                {input.events.map((e, i) => (
                  <li key={i} className={flagged.has(i + 1) ? 'flagged' : undefined}>
                    {words[get(e, 'status')]}
                    <span className="mono">
                      {' '}
                      lot {get(e, 'lot')}, bay {get(e, 'bay')}
                    </span>
                    {report.steps[i] === 'Duplicate ignored' && <em> Repeat, ignored</em>}
                  </li>
                ))}
              </ol>
            </>
          )}
          <details>
            <summary>Test your own fictional sequence</summary>
            <p>
              Replace the order and events below. Use fictional values only. Nothing leaves your browser. Up to
              500 events and 131,072 characters.
            </p>
            <textarea
              aria-label="Handoff JSON"
              spellCheck={false}
              autoComplete="off"
              value={text}
              maxLength={131072}
              onChange={(e) => set(e.target.value)}
            />
          </details>
        </article>
        <article className="panel">
          <small>2 / Decision</small>
          <div role="status">
            <div className={'verdict ' + (match ? 'match' : 'review')}>
              <h2>{match ? '✓ Records agree' : report ? '! Do not count yet' : '! Cannot read this file'}</h2>
              <span className="mono">{report?.decision || 'INVALID INPUT'}</span>
            </div>
            {!report && (
              <p>Check JSON, fields, sources and event types. Choose Complete to restore a valid example.</p>
            )}
            {match && <p>The order, robot, scan and quality release all match.</p>}
            {issues.length > 0 && (
              <ul>
                {issues.map((x) => (
                  <li key={x.row + x.reason}>
                    <b>
                      {x.reason}
                      {x.row > 0 && ' in record ' + x.row}
                    </b>
                    <br />
                    {next[x.reason]}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button disabled={!report} onClick={() => download('orbit-WH1', report)}>
            Export decision
          </button>
          <p className="muted">
            Orbit checks records, not the physical tote. It does not connect to machines or give safety approval.
          </p>
        </article>
      </div>
      <Evidence />
    </>
  )
}
let root,
  revision = 0
export function handoff(download) {
  root ||= createRoot(document.getElementById('verify'))
  flushSync(() => root.render(<Workbench key={++revision} download={download} />))
}
