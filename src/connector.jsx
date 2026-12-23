// WAJD Orbit · MIT License
import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { score, keys } from '../challenge.mjs'
const limit = 128 * 1024
const aliases = ['eventId', 'unitName', 'lot', 'bay', 'clockMs', 'state', 'validity']
function Connector({ rows, vendor, download, storeRun }) {
  const [sample, setSample] = useState(null),
    [report, setReport] = useState(null),
    [error, setError] = useState('')
  const file = useRef(null),
    input = useRef(null),
    revision = useRef(0)
  useEffect(
    () => () => {
      revision.current++
    },
    [],
  )
  function reset(wipe = true) {
    revision.current++
    if (wipe) {
      file.current.value = ''
      input.current.value = ''
    }
    setSample(null)
    setReport(null)
    setError('')
  }
  function read(text, mode = 'Custom replay') {
    reset()
    if (new Blob([text]).size > limit) return setError('File too large. Limit 128 KiB.')
    input.current.value = text
    let records
    try {
      records = JSON.parse(text)
    } catch {
      return setError('Use valid JSON with double-quoted field names.')
    }
    if (!Array.isArray(records) || records.length !== 10)
      return setError('Expected ten records in arrival order.')
    const fields = Object.keys(records[0] ?? {})
    if (
      fields.length !== 7 ||
      fields.some((k) => !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k)) ||
      records.some(
        (r) =>
          !r ||
          Object.getPrototypeOf(r) !== Object.prototype ||
          Object.keys(r).length !== 7 ||
          fields.some(
            (k) =>
              !Object.hasOwn(r, k) ||
              !((typeof r[k] === 'string' && r[k].length <= 128) || Number.isSafeInteger(r[k])),
          ),
      )
    )
      return setError(
        'Use seven consistent fields per row. Use short text or integer values only. Field names must start with a letter.',
      )
    setSample({ fields, records, mode, id: revision.current })
  }
  async function choose(e) {
    const f = e.target.files?.[0]
    reset()
    const id = revision.current
    if (!f) return
    if (f.size > limit) return setError('File too large. Limit 128 KiB.')
    try {
      const value = await f.text()
      if (id === revision.current) read(value)
    } catch {
      if (id === revision.current) setError('Unable to read file.')
    }
  }
  function check() {
    setReport(null)
    setError('')
    const mapping = Object.fromEntries(keys.map((k, i) => [k, document.getElementById('field' + i).value]))
    if (Object.values(mapping).includes('') || new Set(Object.values(mapping)).size !== 7)
      return setError('Choose seven distinct field names.')
    const result = score(sample.records, mapping)
    const summary =
      sample.mode +
      ' · ' +
      result.checks.filter((c) => c.match).length +
      '/10 matched · ' +
      result.confirmed +
      ' confirmed'
    setReport({ result, mapping, summary })
    storeRun(result.passed, summary, { mode: sample.mode, ...result })
  }
  return (
    <>
      <div className="panel">
        <small>01 / Get the contract</small>
        <p>
          Use only fictional events. Rename fields while preserving all ten records, their order and their
          values.
        </p>
        <div className="flex">
          <button id="fixture" onClick={() => download('reference', rows)}>
            Download fixture
          </button>
          <button id="demo" onClick={() => read(JSON.stringify(vendor, null, 2), 'Example')}>
            Try example
          </button>
        </div>
        <hr />
        <small>02 / Map your JSON</small>
        <p>
          Only this tab processes the records. File contents stay out of result exports. A separate mapping
          download contains field names.
        </p>
        <input
          id="file"
          ref={file}
          type="file"
          accept=".json"
          onChange={choose}
          aria-label="Synthetic JSON replay"
        />
        <textarea
          id="input"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          ref={input}
          rows={5}
          maxLength={limit}
          onInput={() => reset(false)}
          aria-label="Event JSON"
          placeholder="Paste ten records · 128 KiB maximum"
        />
        <div className="tools">
          <button id="parse" onClick={() => read(input.current.value)}>
            Read fields
          </button>
          <button id="wipe" onClick={() => reset()}>
            Clear input
          </button>
        </div>
        {sample && (
          <div key={sample.id}>
            <div className="mapping" id="mapping">
              {keys.map((k, i) => (
                <label key={k}>
                  {k}
                  <select
                    id={'field' + i}
                    defaultValue={[k, aliases[i]].find((v) => sample.fields.includes(v)) || ''}
                    onChange={() => {
                      setReport(null)
                      setError('')
                    }}
                  >
                    <option value="">Choose field</option>
                    {sample.fields.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="tools">
              <button id="check" onClick={check}>
                Check all ten events
              </button>
            </div>
          </div>
        )}
        <div id="report">
          {error && (
            <p role="alert" className="notice warn">
              {error}
            </p>
          )}
          {report && (
            <>
              <div className={'notice ' + (report.result.passed ? '' : 'warn')}>
                {report.summary} · {report.result.passed ? 'Fixture passed' : 'Mismatch'}
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Expected</th>
                      <th>Observed</th>
                      <th>Contract</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.result.checks.map((c) => (
                      <tr key={c.row}>
                        <td>{c.row}</td>
                        <td>{c.expected}</td>
                        <td>{c.result}</td>
                        <td>{c.match ? 'Exact' : 'Mismatch'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>The contract compares all seven values, even when the decision matches.</p>
              <button id="getMap" onClick={() => download('mapping', report.mapping)}>
                Download mapping
              </button>
            </>
          )}
        </div>
      </div>
      <p className="muted">
        A fixture pass applies only to this example. Share synthetic reproductions only.
      </p>
      <a href="https://github.com/yas1i/orbit-handoff/issues/3" rel="noopener noreferrer" target="_blank">
        Join the manufacturer challenge ↗
      </a>
    </>
  )
}
export function mount(node, props) {
  node.replaceChildren()
  const root = createRoot(node)
  flushSync(() => root.render(<Connector {...props} />))
  return () => root.unmount()
}

function Comparison({ compareShifts, download }) {
  const [plans, setPlans] = useState([]),
    [failure, setFailure] = useState(false)
  const local = document.documentElement.dataset.runtime === 'node'
  async function compare() {
    try {
      const result = local
        ? await (
            await fetch('/api/shifts', {
              credentials: 'omit',
              cache: 'no-store',
              redirect: 'error',
              referrerPolicy: 'no-referrer',
            })
          ).json()
        : compareShifts()
      if (!Array.isArray(result) || result.length !== 36) throw Error()
      setPlans(result)
      setFailure(false)
    } catch {
      setFailure(true)
    }
  }
  return (
    <div className="panel">
      <small>{local ? 'Node · Local comparison' : 'Browser · Local comparison'}</small>
      <h3>Compare shift plans</h3>
      <p>
        Rank all 36 combinations by target achieved, good output and energy. The comparison uses fixed
        synthetic parameters.
      </p>
      {plans.length === 0 ? (
        <button id="compare" onClick={compare}>
          Compare 36 plans
        </button>
      ) : (
        <>
          <p>{plans.filter((p) => p.passed).length} configurations meet both targets.</p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {['AMRs', 'Slots', 'Rate', 'Service', 'Good', 'kWh', 'Target'].map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {plans.map((p, i) => (
                  <tr key={i}>
                    <td>{p.robots}</td>
                    <td>{p.buffer}</td>
                    <td>{p.rate}</td>
                    <td>{p.service ? 'Preventive' : 'Reactive'}</td>
                    <td>{p.packed}</td>
                    <td>{p.kwh}</td>
                    <td>{p.passed ? 'Pass' : 'Miss'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={() => download('shift-comparison', plans)}>Export comparison</button>
        </>
      )}
      {failure && <p role="alert">Comparison unavailable. Restart the local service and retry.</p>}
    </div>
  )
}
export function mountPlans(node, props) {
  const root = createRoot(node)
  flushSync(() => root.render(<Comparison {...props} />))
  return () => root.unmount()
}
export {community} from './community.jsx'
export {handoff} from './handoff.jsx'
export {twin} from './twin.js'
export {loop} from './loop-view.js'
export {lineView} from './line-view.js'
