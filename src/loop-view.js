// WAJD Orbit · MIT licensed
// Draws the simulated order loop, one message at a time.
import { saveLog, steps, stories, TRIES } from './loop.mjs'
const icons = [
  'M6 3h9l4 4v14H6zM9 12h6M9 16h6', // order
  'M4 9l8-5 8 5v11H4zM8 20v-6h8v6', // store
  'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4', // quality
  'M5 9h14v8H5zM12 9V5M9 13h.01M15 13h.01M7 20h.01M17 20h.01', // robot
  'M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3M8 8v8M12 8v8M16 8v8', // scan
  'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12l3 3 5-6', // check
  'M4 8h11M12 5l3 3-3 3M20 16H9M12 13l-3 3 3 3', // supply
  'M4 20V10l5 3v-3l5 3v-3l6 3v7zM8 17h.01M12 17h.01M16 17h.01', // line
  'M4 19h16M6 15h5v-5H6zM13 15h5v-5h-5zM9 10h6V5H9z', // pallet
  'M2 6h12v10H2zM14 10h4l3 3v3h-7zM6 19h.01M17 19h.01', // lorry
]
const says = { sent: 'Sent', silent: 'No answer', received: 'Received', lost: 'Answer lost', refused: 'Refused', done: 'Done', stopped: 'Stopped' }
export function loop(root, download) {
  const $ = (s) => root.querySelector(s)
  $('.loop-cases').innerHTML = stories.map((s, i) => `<button data-story="${i}">${s.name}</button>`).join('')
  $('.loop-track').innerHTML = steps.map((s, i) =>
    `<li class="n${i + 1}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg><b>${s.name}</b><small>${s.person ? 'A person decides' : s.to}</small></li>`).join('')
  const nodes = [...root.querySelectorAll('.loop-track li')]
  let story = stories[0], raf = 0, from = 0
  // t runs from 0 to 1. The page and the film both draw through this.
  function draw(t) {
    const { log, at, closed, owner, reason, route, offline } = story.result
    const count = Math.min(log.length, Math.floor(t * (log.length + 1)))
    const seen = log.slice(0, count), now = seen.at(-1)
    nodes.forEach((li, i) => {
      li.querySelector('small').textContent = steps[i].person ? 'A person decides' : offline && i === 5 ? 'Orbit off: by hand' : route[i].to
      const last = seen.filter((x) => x.step === i + 1).at(-1)
      li.dataset.state = !last ? '' : last.state === 'done' ? 'done' : last.state === 'stopped' ? 'stopped' : 'busy'
    })
    const k = now ? now.step - 1 : 0, step = steps[k], mine = seen.filter((x) => x.step === k + 1)
    $('.loop-from').textContent = route[k].from
    $('.loop-to').textContent = route[k].to
    $('.loop-event').textContent = step.on
    $('.loop-id').textContent = `Message M${k + 1}`
    const tries = Math.max(1, ...mine.map((x) => x.attempt || 1))
    const has = (state) => mine.some((x) => x.state === state && (x.attempt || tries) === tries)
    // The four parts of a handshake. An answer only counts once it gets back.
    const repeat = mine.some((x) => x.repeat), got = has('received'), end = has('done') || has('stopped')
    const parts = [['Sent', has('sent')], ['Received', got], [has('refused') ? 'Refused' : 'Answered', has('refused') || (end && !mine.some((x) => x.state === 'silent'))], [has('stopped') ? 'Stopped' : 'Done', end]]
    $('.loop-parts').innerHTML = parts.map(([n, on]) => `<li class="${on ? (n === 'Stopped' || n === 'Refused' ? 'bad' : 'on') : ''}">${n}</li>`).join('')
    const trouble = now && (now.state === 'silent' || now.state === 'lost')
    const note = $('.loop-try')
    note.textContent = repeat ? 'Same ID, so it is not done twice' : trouble ? `${says[now.state]}. Try ${tries} of ${TRIES}` : tries > 1 ? `Try ${tries} of ${TRIES}` : now?.state === 'done' ? `Creates ${now.event}` : ''
    note.className = 'loop-try' + (trouble ? ' warn' : '')
    const over = count === log.length, r = $('.loop-result')
    r.dataset.state = !over ? 'wait' : closed ? 'good' : 'bad'
    r.querySelector('strong').textContent = !over ? `Step ${k + 1} of ${steps.length}` : closed ? story.title : `Stopped at step ${at}`
    r.querySelector('p').textContent = !over ? step.name : closed ? story.text : `${reason} ${owner} decides.`
    root.dataset.closed = over && closed
  }
  function play() {
    if (raf) cancelAnimationFrame(raf)
    from = 0
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(1)
    const length = story.result.log.length * 260
    const tick = (ms) => {
      const t = Math.min(1, (ms - (from ||= ms)) / length)
      draw(t)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
  function choose(i) {
    if (raf) cancelAnimationFrame(raf)
    story = stories[i]
    root.querySelectorAll('[data-story]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.story === i))
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-story]')
    if (b) { choose(+b.dataset.story); play() }
    if (e.target.closest('.loop-save')) download('orbit-order-log', saveLog(story.result))
  })
  choose(0)
  draw(1)
  return { choose, draw }
}
