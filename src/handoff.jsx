import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { verify } from '../verify.mjs'
import sample from '../sample.json'
function scenario(i) {
  const x = JSON.parse(JSON.stringify(sample))
  if (i === 0) x.events[1].lot = 'L9'
  if (i === 1) x.events.pop()
  if (i === 2) x.events.push({ ...x.events[0] })
  return JSON.stringify(x, null, 2)
}
function Workbench({ download }) {
  const [text, set] = useState(() => scenario(0))
  let report, input
  try {
    if (text.length > 131072) throw Error()
    input = JSON.parse(text)
    report = verify(input)
  } catch {}
  return (
    <>
      <small>Verified handoff　 /　 Offline test　 /　 WH-1</small>
      <h1>Did the right lot reach the line?</h1>
      <p>
        Compare the order with a fleet report, receiving scan and QA decision. Change one event to see what
        prevents a match.
      </p>
      <div className="papers">
        <article className="panel">
          <small>01　/　Choose a handoff</small>
          <div className="choices">
            {['Wrong lot', 'Missing release', 'Exact retry', 'Complete'].map((name, i) => (
              <button key={name} onClick={() => set(scenario(i))}>
                {name}
              </button>
            ))}
          </div>
          {report && (
            <>
              <b>
                Expected　{input.order.transfer} · {input.order.lot} → {input.order.bay}
              </b>
              <ol>
                {report.steps.map((s, i) => (
                  <li key={i}>
                    {s}　
                    <span className="mono">
                      {input.events[i][input.mapping?.lot || 'lot']} ·{' '}
                      {input.events[i][input.mapping?.bay || 'bay']}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
          <details>
            <summary>Test your own fictional sequence</summary>
            <p>
              Replace the order and events below. Use fictional values only. Changes run locally. Up to 500
              events and 131,072 characters.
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
          <small>02　/　Evidence review</small>
          <div role="status">
            <h2>{report?.decision || 'INVALID INPUT'}</h2>
            {report ? (
              <>
                {report.issues.length ? (
                  <ul>
                    {report.issues.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p>The submitted records agree under WH-1.</p>
                )}
                <p>{report.duplicates} exact retries ignored</p>
              </>
            ) : (
              <p>Check JSON, fields, sources and event types. Choose Complete to restore a valid example.</p>
            )}
          </div>
          <button disabled={!report} onClick={() => download('orbit-WH1', report)}>
            Export decision
          </button>
          <p>
            Source labels are assumed. No physical receipt, safety approval or live machine connection is
            established.
          </p>
          <a
            href="https://github.com/yas1i/orbit-handoff/blob/main/HANDOFF.md"
            target="_blank"
            rel="noreferrer"
          >
            Inspect the rule and reproduce the benchmark ↗
          </a>
          <p>
            <a href="https://github.com/yas1i/orbit-handoff/issues/3" target="_blank" rel="noreferrer">
              Submit an independent test ↗
            </a>
          </p>
        </article>
      </div>
    </>
  )
}
let root,
  revision = 0
export function handoff(download) {
  root ||= createRoot(document.getElementById('verify'))
  flushSync(() => root.render(<Workbench key={++revision} download={download} />))
}
