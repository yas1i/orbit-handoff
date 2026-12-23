import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
import { buildSync } from 'esbuild'
import { createHash } from 'node:crypto'
const react = buildSync({
  entryPoints: ['src/connector.jsx'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  globalName: 'OrbitReact',
  define: { 'process.env.NODE_ENV': '"production"' },
}).outputFiles[0].text
const body = ['challenge.mjs', 'src/engine.mjs', 'src/ui.js']
  .map((f) => read(f).replace(/^export /gm, ''))
  .join('\n')
const code =
  "'use strict';\nconst rows=" +
  read('reference.json') +
  ';\nconst vendor=' +
  read('vendor-example.json') +
  ';\n' +
  react +
  '\n' +
  body
const esc = (x) =>
  String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const papers = JSON.parse(read('src/research.json'))
  .map((p) => {
    if (
      !Number.isInteger(p.record) ||
      p.doi !== '10.5281/zenodo.' + p.record ||
      !Number.isInteger(p.case) ||
      p.case < 1 ||
      p.case > 7
    )
      throw Error('Check the paper identifiers')
    const date = new Date(p.date).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
    return `<article class="panel">
    <small>${esc(p.kind)} · ${date}</small>
    <h3><a href="https://zenodo.org/records/${p.record}" target="_blank" rel="noopener">${esc(p.title)} ↗</a></h3>
    <a class="mono" href="https://doi.org/${p.doi}" target="_blank" rel="noopener">DOI ${p.doi}</a>
    <p>${esc(p.summary)}</p>
    <div class="rule">${esc(p.question)}</div>
    <button class="compact" data-paper="${p.case}">Try 0${p.case} · ${esc(p.challenge)} →</button>
  </article>`
  })
  .join('\n')
const hash = (text) => 'sha256-' + createHash('sha256').update(text).digest('base64')
const html = read('src/shell.html')
  .replace('<!--PAPERS-->', () => papers)
  .replace('/*APP*/', () => code.replace(/<\/script/gi, '<\\/script'))
const notices = [
  'LICENSE',
  'node_modules/react/LICENSE',
  'node_modules/react-dom/LICENSE',
  'node_modules/scheduler/LICENSE',
  'node_modules/three/LICENSE',
  'node_modules/@noble/curves/LICENSE',
  'node_modules/@noble/hashes/LICENSE',
]
  .map((file) => read(file))
  .join('\n')
writeFileSync(
  'index.html',
  html
    .replace('SCRIPT_HASH', hash(html.match(/<script>([\s\S]*?)<\/script>/)[1]))
    .replace('STYLE_HASH', hash(html.match(/<style>([\s\S]*?)<\/style>/)[1])) +
    '\n<!-- WAJD Orbit, React, React DOM, Scheduler, three.js, noble curves and noble hashes licence notices\n' +
    notices +
    '-->\n',
)
