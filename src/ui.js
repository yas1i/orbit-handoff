const $ = (id) => document.getElementById(id)
const cases = [
  [
    'The Last Tote',
    'Delivery verification',
    'A robot reaches the filling line. Ten messages follow one tote. Which message completes the delivery?',
  ],
  [
    'The Missing Batch',
    'ERP reconciliation',
    'The stock ledger and the warehouse count disagree. Reconcile six bins before the next material issue.',
  ],
  [
    'The Blind Camera',
    'Inline quality',
    'Two cameras inspect each pack. Decide which units can pass, which are rejects and which need a second look.',
  ],
  [
    'The Blocked Aisle',
    'Fleet coordination',
    'Rival fleet managers share one crossing. Clear five missions by minute 15 with no late jobs or denied requests.',
  ],
  [
    'The Silent Machine',
    'Telemetry recovery',
    'A counter stops reporting. Classify every sample without treating a silent machine as stopped or counting a reset as production.',
  ],
  [
    'The Midnight Shift',
    'Autonomous production',
    'Run an eight-hour factory shift. Ship at least 580 good packs using at most 85 kWh. Decide how much automation the line needs.',
  ],
  [
    'The Universal Connector',
    'Manufacturer replay',
    'Take a synthetic export in your own field names. Map seven signals and prove that your adapter preserves all ten events and exactly one receipt.',
  ],
]
const rules = [
  'Count one fresh, good confirmation for BTL-041 after arrival. Ignore repeats and stale timestamps. In this exercise only, inspection clears a hold and a new confirmation is still required.',
  'ERP includes held stock. Compare counted units plus verified overflow and pending issues against ERP. Investigate unexplained gaps. Otherwise verify any open movement before calling stock balanced.',
  'Match serial numbers first. Require both cameras online at 95% confidence or higher. Review conflicts and ineligible evidence. Only matching decisions can pass or reject.',
  'One move advances one minute. Reserve only a free aisle for a waiting fleet. The oldest job of that fleet enters. A reservation lasts until exit. Minutes 5 and 6 freeze travel. Conflicting requests are denied. Wait while a vehicle crosses.',
  'Ignore replayed or older sequence IDs. Over five seconds without fresh good data is stale. Bad quality is uncertain. A gap, reset or first good sample after interruption starts recovery. The next contiguous good sample restores health.',
]
const reasons = [
  'Pickup alone cannot establish receipt.',
  'The robot arrived. There is no confirmation yet.',
  'Event e2 was already accepted.',
  'This confirmation belongs to a different batch.',
  '2000 ms precedes the accepted arrival at 2200 ms.',
  'Signal quality is bad.',
  'A hold now blocks confirmation.',
  'The hold has not been cleared.',
  'Inspection clears the fictional hold. A new confirmation is required.',
  'The lot, quality, order and release state now agree.',
]
const escape = (x) => String(x).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const pad = (n) => String(n).padStart(2, '0')
const table = (headers, data) =>
  '<div class="scroll"><table><thead><tr>' +
  headers.map((x) => '<th>' + escape(x) + '</th>').join('') +
  '</tr></thead><tbody>' +
  data.map((row) => '<tr>' + row.map((x) => '<td>' + escape(x) + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>'
const stats = (pairs) =>
  '<div class="stats">' +
  pairs
    .map(([k, v]) => '<div><small>' + escape(k) + '</small><strong>' + escape(v) + '</strong></div>')
    .join('') +
  '</div>'
const plot = (shapes, h = 155) => '<svg viewBox="0 0 600 ' + h + '" aria-hidden="true">' + shapes + '</svg>'
const btn = (id, label) => '<button id="' + id + '" class="primary">' + label + '</button>'
let current = 0,
  answers = [],
  step = 0,
  moves = [],
  historyLog = [],
  timer,
  series = [],
  minute = 0,
  configuration,
  recorded = false
const storageKey = 'orbit.community.runs.v2'
try {
  const data = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(data)) historyLog = data.slice(-30)
} catch {}
function download(name, obj) {
  const a = document.createElement('a')
  a.download = name + '.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function update() {
  const passed = new Set(historyLog.filter((x) => x.passed).map((x) => x.case))
  $('library').innerHTML = cases
    .map(
      ([name], i) =>
        '<button data-case="' +
        i +
        '" class="' +
        (i === current ? 'active' : '') +
        '"><span>' +
        pad(i + 1) +
        '</span>' +
        name +
        (passed.has(i + 1) ? '<b>✓</b>' : '') +
        '</button>',
    )
    .join('')
  $('library')
    .querySelectorAll('button')
    .forEach((b) => (b.onclick = () => openCase(+b.dataset.case)))
  $('count').textContent = passed.size + ' of 7 passed'
  $('runs').innerHTML = historyLog.length
    ? table(
        ['Challenge', 'Time', 'Outcome', 'Summary'],
        [...historyLog]
          .reverse()
          .map((x) => [x.name, new Date(x.time).toLocaleString(), x.passed ? 'Pass' : 'Retry', x.summary]),
      )
    : '<p>No completed runs yet.</p>'
  $('export').disabled = $('save').disabled = !historyLog.length
  $('history').querySelector('summary').textContent =
    'Run history · ' + historyLog.length + ' attempts · ' + passed.size + '/7 passed'
}
function storeRun(passed, summary, evidence) {
  historyLog.push({
    version: 2,
    case: current + 1,
    name: cases[current][0],
    time: new Date().toISOString(),
    passed,
    summary,
    evidence,
  })
  historyLog = historyLog.slice(-30)
  try {
    localStorage.setItem(storageKey, JSON.stringify(historyLog))
  } catch {}
  update()
}
$('export').onclick = $('save').onclick = () =>
  download('orbit-results', { synthetic: true, runs: historyLog })
$('mobile').innerHTML = cases
  .map(([name], i) => '<option value="' + i + '">' + pad(i + 1) + ' / ' + name + '</option>')
  .join('')
$('mobile').onchange = (e) => openCase(+e.target.value)
$('advance').onclick = () => openCase((current + 1) % 7)
function openCase(i) {
  if (location.hash !== '#' + (i + 1)) {
    try {
      window.history.replaceState(null, '', '#' + (i + 1))
    } catch {}
  }
  clearInterval(timer)
  timer = null
  current = i
  answers = []
  step = 0
  moves = []
  series = []
  minute = 0
  recorded = false
  $('mobile').value = i
  $('intro').innerHTML =
    '<div class="row"><small>Case ' +
    pad(i + 1) +
    ' / 07 &nbsp; · &nbsp; ' +
    cases[i][1] +
    '</small><button id="restart" class="compact">Restart</button></div><h1>' +
    cases[i][0] +
    '</h1><p>' +
    cases[i][2] +
    '</p>'
  $('restart').onclick = () => openCase(i)
  $('advance').textContent = i === 6 ? 'First challenge ↗' : 'Next challenge →'
  $('history').open = false
  update()
  if (i === 3) traffic()
  else if (i === 5) night()
  else if (i === 6) connector()
  else round()
}
const sensors = monitor(signals)
function question() {
  if (current === 0) {
    const r = rows[step],
      x = step ? 536 : 62
    return {
      title: r.status.toUpperCase() + ' · ' + r.batch,
      options: ['Wait', 'Count delivery'],
      correct: score(rows).checks[step].result === 'confirmed' ? 'Count delivery' : 'Wait',
      why: reasons[step],
      data: r,
      scene:
        plot(
          `<path d="M55 56H545" stroke="#97cbbb" stroke-width="4" stroke-dasharray="10 7"/><g transform="translate(${x},0)"><rect x="-24" y="12" width="48" height="34" rx="3" fill="#e5ab5c"/><path d="M0 12V45" stroke="#ffdf9a" stroke-width="7"/><rect x="-35" y="46" width="70" height="19" rx="6" fill="#ffcb77"/><path d="M-25 69h16m18 0h16" stroke="#8bb0ba" stroke-width="7"/></g><text x="10" y="105">DAY STORE</text><text x="590" y="105" text-anchor="end">LINE-SIDE</text>`,
          120,
        ) +
        stats([
          ['Event', r.id],
          ['Vehicle', r.asset],
          ['Time', r.time + ' ms'],
          ['Signal', r.quality],
        ]),
    }
  }
  if (current === 1) {
    const l = lots[step],
      r = reconcile(l)
    return {
      title: r.lot + ' · Bin ' + r.bin,
      options: ['Balanced', 'Verify issue', 'Verify transfer', 'Investigate'],
      correct: r.decision,
      why:
        'Adjusted difference = ' +
        l[3] +
        ' + ' +
        l[4] +
        ' + ' +
        l[5] +
        ' − ' +
        l[2] +
        ' = ' +
        r.gap +
        ' units.',
      data: l,
      scene:
        stats([
          ['ERP units', l[2]],
          ['Bin count', l[3]],
          ['Pending issue', l[4]],
          ['Overflow', l[5]],
        ]) +
        '<p>' +
        l[6] +
        '</p>',
    }
  }
  if (current === 2) {
    const l = inspections[step],
      [correct, why] = inspect(l)
    return {
      title: 'Inspect unit ' + l[0],
      options: ['Accept', 'Reject', 'Review'],
      correct,
      why,
      data: l,
      scene:
        plot(
          [0, 1]
            .map(
              (i) =>
                `<g transform="translate(${i * 300},0)"><rect x="8" y="4" width="284" height="145" rx="7" fill="#0b222b"/><path d="M28 42V22H48M252 22h20v20M28 110v20h20M252 130h20v-20" stroke="#6b9d9c" stroke-width="2" fill="none"/><text x="60" y="33">CAM ${i + 1} · ${l[i ? 3 : 0]}</text><rect x="57" y="53" width="186" height="38" rx="5" fill="${l[1 + i] === 'pass' ? '#a0dfc7' : '#ffd697'}"/><text x="150" y="78" text-anchor="middle" style="fill:#102730">${l[i + 1].toUpperCase()}</text><text x="150" y="123" text-anchor="middle">${l[4 + i]}%</text></g>`,
            )
            .join(''),
        ) +
        stats([
          ['First serial', l[0]],
          ['Second serial', l[3]],
        ]),
    }
  }
  const l = signals[step],
    [correct, why] = sensors[step]
  const dots = signals
    .slice(0, step + 1)
    .filter((r) => r[1] !== null)
    .map(
      ([t, id, val, q]) =>
        `<circle cx="${24 + t * 30}" cy="${120 - val * 0.75}" r="6" fill="${q === 'good' ? '#a3ebd1' : '#ffb351'}"/>`,
    )
    .join('')
  return {
    title: 'T + ' + l[0] + ' s · ' + l[3],
    options: ['Healthy', 'Stale', 'Ignore', 'Uncertain', 'Recovering'],
    correct,
    why,
    data: l,
    scene:
      plot(
        '<path stroke="#6a9196" d="M24 9V125H580"/>' +
          dots +
          '<text x="24" y="150">0 s</text><text x="525" y="150">18 s</text>',
      ) +
      stats([
        ['Sequence', l[1] ?? '—'],
        ['Counter', l[2] ?? '—'],
        ['Previous good', sensors[step - 1]?.[3] ?? '—'],
      ]),
  }
}
function round() {
  const n = [rows.length, lots.length, inspections.length, 0, signals.length][current],
    q = question()
  $('work').innerHTML =
    '<div class="panel"><div class="row"><small>Decision ' +
    (step + 1) +
    ' / ' +
    n +
    '</small><small>' +
    answers.filter((x) => x.match).length +
    ' matched</small></div><div class="track">' +
    Array.from(
      { length: n },
      (_, i) => '<i class="' + (i < step ? (answers[i].match ? 'ok' : 'miss') : '') + '"></i>',
    ).join('') +
    '</div><h2>' +
    q.title +
    '</h2><div class="stage">' +
    q.scene +
    '</div><div class="rule">' +
    rules[current] +
    '</div><div id="options" class="tools">' +
    q.options.map((o) => '<button>' + o + '</button>').join('') +
    '</div><div id="feedback"></div></div><div id="audit"></div>'
  function audit() {
    $('audit').innerHTML = answers.length
      ? '<small>Decision log</small>' +
        table(
          ['#', 'Selected', 'Expected', 'Result'],
          answers.map((a, i) => [i + 1, a.choice, a.correct, a.match ? 'Match' : 'Mismatch']),
        )
      : ''
  }
  audit()
  $('options')
    .querySelectorAll('button')
    .forEach(
      (b) =>
        (b.onclick = () => {
          const choice = b.textContent,
            match = choice === q.correct
          answers.push({ input: q.data, choice, correct: q.correct, match, reason: q.why })
          const total = answers.filter((x) => x.match).length,
            finish = step + 1 === n
          $('options').innerHTML = ''
          document.querySelectorAll('.track i')[step].className = match ? 'ok' : 'miss'
          document.querySelector('.panel .row small:last-child').textContent = total + ' matched'
          $('feedback').innerHTML =
            '<div class="notice ' +
            (match ? '' : 'warn') +
            '"><strong>' +
            (match ? 'Matched' : q.correct) +
            '. </strong>' +
            q.why +
            '</div>' +
            (finish
              ? '<h3>' +
                total +
                ' / ' +
                n +
                ' matched · ' +
                (total === n ? 'Passed' : 'Review and retry') +
                '</h3>'
              : '') +
            btn('next', finish ? 'Run again' : 'Next decision →')
          if (finish) storeRun(total === n, total + '/' + n + ' matched', answers)
          $('next').onclick = () => {
            if (finish) openCase(current)
            else {
              step++
              round()
            }
          }
          $('next').focus({ preventScroll: true })
          audit()
        }),
    )
}
function traffic() {
  const f = fleet(moves),
    passed = f.done === 5 && f.late === 0 && f.denied === 0 && f.tick <= 15
  const summary =
    f.done + '/5 complete · ' + f.tick + ' min · ' + f.late + ' min late · ' + f.denied + ' denied'
  const p = f.active,
    x = p ? 60 + (1 - p.remaining / jobs.find((j) => j[0] === p.id)[2]) * 480 : 0
  const lane = plot(
    `<rect x="34" y="30" width="532" height="70" rx="8" fill="#091e27"/><path d="M50 65H550" stroke="#769292" stroke-dasharray="14 10" stroke-width="3"/><rect x="265" y="10" width="70" height="105" fill="${f.blocked ? '#ee9753' : '#458476'}" opacity=".72"/>${p ? `<g transform="translate(${p.id[0] === 'A' ? x : 600 - x},65)"><rect x="-30" y="-21" width="60" height="42" rx="7" fill="#fece7e"/><text y="6" text-anchor="middle" style="fill:#112730">${p.id}</text></g>` : ''}<text x="34" y="142">A →</text><text x="300" y="142" text-anchor="middle">${f.blocked ? 'CLOSED' : p ? p.remaining + ' MIN LEFT' : 'OPEN'}</text><text x="566" y="142" text-anchor="end">← B</text>`,
  )
  $('work').innerHTML =
    '<div class="panel"><small>Exclusive reservation · aisle 04</small><div class="stage">' +
    stats([
      ['Minute', f.tick],
      ['Delivered', f.done + '/5'],
      ['Late', f.late + ' m'],
      ['Denied', f.denied],
    ]) +
    lane +
    '</div>' +
    table(
      ['Job', 'Ready', 'Travel', 'Due', 'Status'],
      jobs.map(([id, start, d, due]) => [
        id,
        start,
        d,
        due,
        start > f.tick
          ? 'Scheduled'
          : p?.id === id
            ? 'Crossing'
            : f.waiting.some((j) => j[0] === id)
              ? 'Queued'
              : 'Complete',
      ]),
    ) +
    '<p class="rule">' +
    rules[3] +
    '</p>' +
    (moves.length
      ? '<div class="notice ' +
        (f.log.at(-1)[2].startsWith('Denied') ? 'warn' : '') +
        '">' +
        f.log.at(-1)[2] +
        '</div>'
      : '') +
    (f.finished
      ? '<h2>' +
        (passed ? 'Passed' : 'Retry dispatch') +
        '</h2><p>' +
        summary +
        '</p>' +
        btn('again', 'Try again')
      : '<div class="tools" id="fleet">' +
        ['A', 'B', 'Both', 'Wait']
          .map(
            (k) =>
              '<button data-action="' +
              k +
              '">' +
              (k === 'Wait' ? 'Wait 1 min' : 'Request ' + k) +
              '</button>',
          )
          .join('') +
        '</div>') +
    '</div>' +
    table(['Minute', 'Request', 'Decision'], f.log.slice().reverse())
  if (f.finished) {
    storeRun(passed, summary, f.log)
    $('again').onclick = () => openCase(3)
  } else
    $('fleet')
      .querySelectorAll('button')
      .forEach(
        (b) =>
          (b.onclick = () => {
            moves.push(b.dataset.action)
            traffic()
          }),
      )
}
function night() {
  const pick = (id, title, opts) =>
    '<label>' +
    title +
    '<select id="' +
    id +
    '">' +
    opts.map((v) => '<option>' + v + '</option>').join('') +
    '</select></label>'
  $('work').innerHTML =
    '<div class="panel"><div class="flex">' +
    pick('bots', 'AMRs', [1, 2, 3]) +
    pick('buf', 'Buffer slots', [10, 30, 60]) +
    pick('rate', 'Units / min', [1, 2]) +
    pick('maint', 'Maintenance', ['Reactive', 'Preventive']) +
    '</div><p class="rule">600 units available. Each AMR brings up to 10 units every 12 minutes. The supply route closes from 02:00 to 02:30. Preventive service takes 10 minutes at 03:00. Otherwise a breakdown starts at 04:15 and lasts an hour.</p><div id="screen"></div><div class="tools">' +
    btn('play', 'Run shift') +
    '<button id="jump">Advance 30 min</button><button id="finish">Finish shift</button></div><div id="verdict"></div></div><details><summary>Simulation assumptions</summary><p>Periodic deliveries are staggered. One pack consumes one unit. Every 37th processing slot fails inspection, with extra rejects from minute 220 to 254 without service. Estimates use 2 kW base, 1.6 kW per robot, 4 kW plus the speed setting while processing, and 0.012 kWh per delivered unit. This deterministic scenario does not predict plant performance.</p></details>'
  function setup() {
    clearInterval(timer)
    timer = null
    minute = 0
    recorded = false
    configuration = {
      robots: +$('bots').value,
      buffer: +$('buf').value,
      rate: +$('rate').value,
      service: $('maint').value === 'Preventive',
    }
    series = shift(configuration)
    $('verdict').innerHTML = ''
    paint()
  }
  function paint() {
    const r = series[minute - 1] || {
      raw: 600,
      packed: 0,
      queue: 0,
      reject: 0,
      kwh: 0,
      starved: 0,
      down: 0,
      state: 'Ready',
    }
    const path =
      'M20 125 ' +
      series
        .slice(0, minute)
        .map((s) => 'L' + (20 + (s.minute * 560) / 480) + ' ' + (125 - (s.packed * 110) / 600))
        .join(' ')
    $('screen').innerHTML =
      '<div class="stage"><div class="row"><strong>' +
      pad(Math.floor(minute / 60)) +
      ':' +
      pad(minute % 60) +
      '</strong><small>' +
      r.state +
      '</small></div>' +
      plot(
        '<path d="M20 19H580" stroke="#eac37b" stroke-dasharray="8 7"/><path d="' +
          path +
          '" fill="none" stroke="#98eac9" stroke-width="4"/><path d="M20 5V125H580" stroke="#76979c" fill="none"/><text x="24" y="44">580 TARGET</text><text x="20" y="150">00:00</text><text x="528" y="150">08:00</text>',
      ) +
      stats([
        ['Raw', r.raw],
        ['Buffer', r.queue],
        ['Good', r.packed],
        ['Rejects', r.reject],
        ['kWh', r.kwh],
      ]) +
      '</div>' +
      stats([
        ['Starved', r.starved + ' min'],
        ['Downtime', r.down + ' min'],
        ['Energy limit', '85 kWh'],
      ])
    if (minute === 480 && !recorded) {
      recorded = true
      clearInterval(timer)
      timer = null
      const pass = r.packed >= 580 && r.kwh <= 85,
        summary = r.packed + ' good · ' + r.kwh + ' kWh'
      storeRun(pass, summary, { configuration, minutes: series })
      $('verdict').innerHTML =
        '<div class="notice ' +
        (pass ? '' : 'warn') +
        '"><strong>' +
        (pass ? 'Passed' : 'Retry') +
        '</strong> · ' +
        summary +
        '. ' +
        (r.packed < 580 ? 'Check starvation, speed and breakdown losses. ' : '') +
        (r.kwh > 85 ? 'Try fewer vehicles.' : '') +
        '</div>' +
        btn('trace', 'Export minute log')
      $('trace').onclick = () => download('night-shift', { configuration, series })
    }
    $('play').textContent = timer ? 'Pause' : recorded ? 'Run again' : minute ? 'Resume' : 'Run shift'
    $('jump').disabled = $('finish').disabled = recorded
  }
  function advance(n) {
    minute = Math.min(480, minute + n)
    paint()
  }
  $('play').onclick = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    } else {
      if (recorded) setup()
      timer = setInterval(() => advance(4), 100)
    }
    paint()
  }
  $('jump').onclick = () => advance(30)
  $('finish').onclick = () => advance(480)
  for (const id of ['bots', 'buf', 'rate', 'maint']) $(id).onchange = setup
  setup()
}
function connector() {
  $('work').innerHTML =
    '<div class="panel"><small>01 / Get the contract</small><p>Send the ten synthetic events through your adapter in order. Rename fields only. Keep values, types and timestamps unchanged. Use fictional data, never a plant export.</p><div class="flex"><button id="fixture">Download fixture</button><button id="demo">Try example</button></div><hr><small>02 / Map your JSON</small><p>Choose a JSON array up to 128 KiB or paste it below. Processing stays in this tab.</p><input id="file" type="file" accept=".json" aria-label="Synthetic JSON replay"><textarea id="input" rows="5" aria-label="Event JSON" placeholder="Paste the ten records"></textarea><button id="parse">Read fields</button><div id="mapping" class="mapping"></div><div id="validate" class="tools"></div><div id="report"></div></div><p class="muted">A fixture pass only verifies this example. Share steps, software version, custom code and setup time for independent reproduction. Test results omit your input values.</p><a href="https://github.com/yas1i/orbit-handoff/issues/3" rel="noopener" target="_blank">Join the manufacturer challenge ↗</a>'
  let mode = 'Custom replay'
  function clear() {
    mode = 'Custom replay'
    for (const id of ['mapping', 'validate', 'report']) $(id).innerHTML = ''
  }
  function error(msg) {
    $('report').innerHTML = '<p class="notice warn">' + escape(msg) + '</p>'
  }
  function parse() {
    const demo = mode === 'Example'
    clear()
    mode = demo ? 'Example' : 'Custom replay'
    if (new Blob([$('input').value]).size > 131072) return error('Reduce the JSON to 128 KiB or less.')
    let data
    try {
      data = JSON.parse($('input').value)
    } catch {
      return error('Use valid JSON with double-quoted field names.')
    }
    if (!Array.isArray(data) || data.length !== 10) return error('Expected ten records in arrival order.')
    const fields = Object.keys(data[0] || {})
    if (fields.length !== 7 || fields.some((k) => !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k)))
      return error(
        'Use seven field names of up to 64 characters starting with a letter. Only letters, numbers, underscores and hyphens are accepted.',
      )
    const defaults = ['eventId', 'unitName', 'lot', 'bay', 'clockMs', 'state', 'validity']
    $('mapping').innerHTML = keys
      .map(
        (k, i) =>
          '<label>' +
          k +
          '<select id="field' +
          i +
          '"><option value="">Choose field</option>' +
          fields
            .map(
              (f) =>
                '<option ' +
                (f === (fields.includes(k) ? k : defaults[i]) ? 'selected' : '') +
                '>' +
                f +
                '</option>',
            )
            .join('') +
          '</select></label>',
      )
      .join('')
    $('validate').innerHTML = btn('check', 'Check all ten events')
    $('mapping').onchange = () => ($('report').innerHTML = '')
    $('check').onclick = () => {
      const mapping = Object.fromEntries(keys.map((k, i) => [k, $('field' + i).value]))
      try {
        const result = score(data, mapping),
          n = result.checks.filter((c) => c.match).length
        const summary = mode + ' · ' + n + '/10 matched · ' + result.confirmed + ' confirmed'
        $('report').innerHTML =
          '<div class="notice ' +
          (result.passed ? '' : 'warn') +
          '">' +
          summary +
          ' · ' +
          (result.passed ? 'Fixture passed' : 'Mismatch') +
          '</div>' +
          table(
            ['Row', 'Expected', 'Observed', 'Contract'],
            result.checks.map((c) => [c.row, c.expected, c.result, c.match ? 'Exact' : 'Mismatch']),
          ) +
          '<p>Contract checks compare all seven values, even when the observed decision matches.</p>' +
          btn('getMap', 'Download mapping')
        $('getMap').onclick = () => download('mapping', mapping)
        storeRun(result.passed, summary, { mode, ...result })
      } catch (e) {
        error(e.message)
      }
    }
  }
  $('input').oninput = clear
  $('parse').onclick = parse
  $('fixture').onclick = () => download('reference', rows)
  $('demo').onclick = () => {
    mode = 'Example'
    $('input').value = JSON.stringify(vendor, null, 2)
    parse()
  }
  $('file').onchange = async (e) => {
    clear()
    $('input').value = ''
    const f = e.target.files[0]
    if (!f) return
    if (f.size > 131072) return error('File too large. Limit 128 KiB.')
    try {
      const value = await f.text()
      if (current !== 6 || $('file') !== e.target) return
      $('input').value = value
      parse()
    } catch {
      if (current === 6) error('Unable to read the file.')
    }
  }
}
function route() {
  openCase(/^#[1-7]$/.test(location.hash) ? Number(location.hash[1]) - 1 : 0)
}
document.querySelectorAll('[data-paper]').forEach((button) => {
  button.onclick = () => {
    const next = Number(button.dataset.paper) - 1
    if (next !== current) openCase(next)
    else {
      try {
        window.history.replaceState(null, '', '#' + (next + 1))
      } catch {}
    }
    $('intro').scrollIntoView?.()
    $('restart').focus({ preventScroll: true })
  }
})
window.addEventListener('hashchange', () => {
  if (/^#[1-7]$/.test(location.hash)) route()
})
route()
