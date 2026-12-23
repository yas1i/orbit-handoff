// WAJD Orbit · MIT licensed
// Shows the simulated line: parts left, power and right first time.
import { cells, modes, runLine, ORDER, FULL } from './line.mjs'
export function lineView(root) {
  const $ = (s) => root.querySelector(s)
  const runs = modes.map((m) => runLine(m)), longest = Math.max(...runs.map((r) => r.length))
  $('.line-modes').innerHTML = modes.map((m, i) => `<button data-mode="${i}">${m.name}</button>`).join('')
  $('.line-cells').innerHTML = cells.map((c, i) => `<li><b>${i + 1} ${c.name}</b><span class="line-state"></span>
    <div class="line-bin" aria-hidden="true">${c.part ? '<i></i>'.repeat(FULL) : ''}</div><span class="line-left"></span>
    <div class="line-bar"><i></i></div><span class="line-kw"></span></li>`).join('')
  const rows = [...root.querySelectorAll('.line-cells li')]
  let mode = 0, now = 1, raf = 0
  // t runs from 0 to 1 over the longest shift, so the three ways compare fairly.
  function draw(t) {
    now = t
    const frames = runs[mode], f = frames[Math.min(frames.length - 1, Math.floor(t * (longest - 1)))], over = f === frames.at(-1)
    rows.forEach((li, i) => {
      const n = f.bins[i], state = over ? 'Finished' : f.state[i]
      li.dataset.state = state === 'Waiting for parts' ? 'waiting' : state === 'Working' ? 'working' : ''
      li.querySelector('.line-state').textContent = state
      li.querySelectorAll('.line-bin i').forEach((b, k) => b.classList.toggle('on', k < n))
      li.querySelector('.line-left').textContent = n === null ? (cells[i].name === 'Test' ? 'Checks every product' : 'Stacks 12 on each pallet') : f.due[i] !== null ? `${cells[i].part}: ${n} left. Vehicle coming` : `${cells[i].part}: ${n} left`
      li.querySelector('.line-bar i').style.width = (f.kw[i] / 5.5) * 100 + '%'
      li.querySelector('.line-kw').textContent = f.kw[i].toFixed(1) + ' kW'
    })
    const facts = {
      made: `${f.made} of ${ORDER}`,
      first: f.tested ? `${f.passed} of ${f.tested}` : 'None yet',
      energy: f.kwh.toFixed(1) + ' kWh',
      each: f.made ? (f.kwh / f.made).toFixed(2) + ' kWh' : 'None yet',
      time: `${f.minute} min`,
      waited: `${f.waited} min`,
    }
    for (const [k, v] of Object.entries(facts)) $(`[data-fact=${k}]`).textContent = v
    $('[data-fact=waited]').classList.toggle('bad', f.waited > 0)
    $('.line-time').value = t * 1000
  }
  function choose(i) {
    mode = i
    root.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.mode === i))
    $('.line-text').textContent = modes[i].text
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; $('.line-play').textContent = 'Play' }
  function play() {
    stop()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(1)
    let from = 0
    $('.line-play').textContent = 'Pause'
    const tick = (ms) => {
      const t = Math.min(1, (ms - (from ||= ms)) / 12000)
      draw(t)
      if (t < 1) raf = requestAnimationFrame(tick)
      else stop()
    }
    raf = requestAnimationFrame(tick)
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.mode) { choose(+b.dataset.mode); play() }
    else if (raf) stop()
    else play()
  })
  $('.line-time').addEventListener('input', (e) => { stop(); draw(e.target.value / 1000) })
  choose(0)
  draw(1)
  return { choose, draw }
}
