import register from '../rounds/01.json'
// WAJD Orbit · MIT licensed
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { events, initial, replayRound, validTrace } from './round.mjs'
const repo = 'https://github.com/yas1i/orbit-handoff'
function Lab({ start }) {
  const [code, set] = useState(start),
    [vote, pick] = useState('')
  const results = replayRound(code)
  const url = 'https://yas1i.github.io/orbit-handoff/#round1-' + code
  function change(s) {
    set(s)
    pick('')
  }
  return (
    <>
      <div className="row">
        <small>WAJD ORBIT / COMMUNITY LAB · ROUND 01</small>
        <a href="#intro">Seven challenges ↑</a>
      </div>
      <h2>Who can clear the hold?</h2>
      <p>
        Two teams can read the same log and disagree about delivery. Choose a sequence, make your call, then
        invite someone from a different team to try it independently.
      </p>
      <div className="row">
        <small>Replay register · Round 01</small>
        <div>
          {register.map(({ code: c }, i) => (
            <button key={c} className="compact" aria-pressed={code === c} onClick={() => change(c)}>
              Test {String(i + 1).padStart(2, '0')}
            </button>
          ))}
        </div>
      </div>
      <div className="papers">
        <article className="panel">
          <small>01 / Read the event log · fictional tote 041</small>
          <ol>
            {[...code].map((e, i) => (
              <li key={i}>
                {events[e]}
                {vote && <div className="muted">{results[i]}</div>}
              </li>
            ))}
          </ol>
          <div className="flex">
            {['Count receipt', 'Wait'].map((v) => (
              <button key={v} disabled={!!vote} onClick={() => pick(v)}>
                {v}
              </button>
            ))}
          </div>
          {vote && (
            <div role="status" className="rule">
              <b>Your call · {vote}</b>
              <p>Round rule · {results.at(-1)}</p>A delivery report and matching latest scan are required. A
              hold or failed inspection needs a later pass followed by authorised release. A new hold resets
              that sequence. These fictional rules are open to challenge.
            </div>
          )}
          <details>
            <summary>Change the sequence</summary>
            <p>Choose 2–12 events. A change resets your answer.</p>
            {Object.entries(events).map(([key, name]) => (
              <button
                className="compact"
                key={key}
                disabled={code.length >= 12}
                onClick={() => change(code + key)}
              >
                + {name}
              </button>
            ))}
            <p>
              <button disabled={code.length <= 2} onClick={() => change(code.slice(0, -1))}>
                Undo event
              </button>{' '}
              <button onClick={() => change(initial)}>Reset round</button>
            </p>
          </details>
        </article>
        <article className="panel">
          <small>02 / Send a blind replay</small>
          <h3>Same events. Independent answer.</h3>
          <p>
            Select and copy the link below. It carries only the event sequence. Ask a colleague which event
            changed their decision before sharing yours.
          </p>
          <input
            aria-label="Blind replay link"
            readOnly
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.target.select()}
            value={url}
          />
          <p className="mono">Round 1 / {code}</p>
          <small>03 / Build with us</small>
          <p>
            On GitHub, post the round code, your decision and one rule you would change. Reply to another
            participant with the smallest example that tests their rule.
          </p>
          <a target="_blank" rel="noreferrer" href={repo + '/issues/2'}>
            Join the quality review ↗
          </a>
          <p>
            <a target="_blank" rel="noreferrer" href={repo + '/issues/1'}>
              Define receipt
            </a>{' '}
            ·{' '}
            <a target="_blank" rel="noreferrer" href={repo + '/issues/3'}>
              Build an adapter
            </a>{' '}
            ·{' '}
            <a target="_blank" rel="noreferrer" href={repo + '/issues/new/choose'}>
              Propose a case
            </a>
          </p>
          <small>Public comments · Fictional examples only</small>
        </article>
      </div>
      <p>
        Nothing is posted automatically. Round 01 tests a stricter rule than The Last Tote. It does not change
        the original score or authorise a real release.
      </p>
    </>
  )
}
let root,
  revision = 0
export function community(hash) {
  root ||= createRoot(document.getElementById('community'))
  const code = hash.startsWith('#round1-') ? hash.slice(8) : initial
  flushSync(() =>
    root.render(
      validTrace(code) ? (
        <Lab key={++revision} start={code} />
      ) : (
        <p>
          Invalid replay. <a href="#community">Open the original round</a>
        </p>
      ),
    ),
  )
}
